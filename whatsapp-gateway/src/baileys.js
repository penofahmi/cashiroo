import fs from 'node:fs/promises';
import { Boom } from '@hapi/boom';
import makeWASocket, {
    DisconnectReason,
    fetchLatestBaileysVersion,
    useMultiFileAuthState,
} from '@whiskeysockets/baileys';
import pino from 'pino';
import QRCode from 'qrcode';
import qrcodeTerminal from 'qrcode-terminal';
import { config } from './config.js';
import { phoneFromJid, toWhatsAppJid } from './phone.js';

function extractMessageText(message) {
    if (!message) {
        return '';
    }

    if (message.conversation) {
        return message.conversation;
    }

    if (message.extendedTextMessage?.text) {
        return message.extendedTextMessage.text;
    }

    if (message.imageMessage?.caption) {
        return message.imageMessage.caption;
    }

    if (message.videoMessage?.caption) {
        return message.videoMessage.caption;
    }

    if (message.ephemeralMessage?.message) {
        return extractMessageText(message.ephemeralMessage.message);
    }

    return '';
}

export class BaileysGateway {
    constructor() {
        this.sock = null;
        this.status = 'starting';
        this.qrRaw = null;
        this.qrDataUrl = null;
        this.connectedPhone = null;
        this.connectedName = null;
        this.lastError = null;
        this.reconnecting = false;
        this.logger = pino({ level: config.logLevel });
    }

    getState() {
        return {
            ok: true,
            connected: this.status === 'connected',
            status: this.status,
            phone: this.connectedPhone,
            name: this.connectedName,
            has_qr: Boolean(this.qrDataUrl),
            last_error: this.lastError,
        };
    }

    async start() {
        this.status = 'connecting';
        this.lastError = null;

        await fs.mkdir(config.authDir, { recursive: true });
        const { state, saveCreds } = await useMultiFileAuthState(config.authDir);
        const { version } = await fetchLatestBaileysVersion();

        const sock = makeWASocket({
            version,
            auth: state,
            logger: this.logger,
            printQRInTerminal: false,
            browser: ['Cashiroo POS', 'Desktop', '1.0.0'],
            markOnlineOnConnect: false,
        });

        this.sock = sock;

        sock.ev.on('creds.update', saveCreds);

        sock.ev.on('connection.update', async (update) => {
            const { connection, lastDisconnect, qr } = update;

            if (qr) {
                this.status = 'awaiting_qr';
                this.qrRaw = qr;
                this.connectedPhone = null;
                this.connectedName = null;

                try {
                    this.qrDataUrl = await QRCode.toDataURL(qr, { width: 280, margin: 2 });
                } catch {
                    this.qrDataUrl = null;
                }

                console.log('\n[Cashiroo WA] Scan QR berikut di WhatsApp (Perangkat Tertaut) atau buka http://' + config.host + ':' + config.port + '/\n');
                qrcodeTerminal.generate(qr, { small: true });
            }

            if (connection === 'open') {
                this.status = 'connected';
                this.qrRaw = null;
                this.qrDataUrl = null;
                this.lastError = null;
                this.connectedPhone = phoneFromJid(sock.user?.id || '');
                this.connectedName = sock.user?.name || null;

                console.log(`[Cashiroo WA] Terhubung sebagai ${this.connectedName || 'WhatsApp'} (+${this.connectedPhone})`);
            }

            if (connection === 'close') {
                const statusCode = new Boom(lastDisconnect?.error)?.output?.statusCode;
                const loggedOut = statusCode === DisconnectReason.loggedOut;

                this.status = loggedOut ? 'logged_out' : 'disconnected';
                this.connectedPhone = null;
                this.lastError = lastDisconnect?.error?.message || `Disconnected (code ${statusCode ?? 'unknown'})`;

                console.warn(`[Cashiroo WA] Koneksi terputus (${this.lastError}).`);

                if (loggedOut) {
                    console.warn('[Cashiroo WA] Sesi logout. Menghapus auth_info dan meminta QR baru...');
                    await this.clearAuthAndRestart();
                } else if (!this.reconnecting) {
                    this.reconnecting = true;
                    setTimeout(() => {
                        this.reconnecting = false;
                        this.start().catch((err) => {
                            this.lastError = err.message;
                            console.error('[Cashiroo WA] Gagal reconnect:', err.message);
                        });
                    }, 3000);
                }
            }
        });

        sock.ev.on('messages.upsert', async ({ messages, type }) => {
            if (type !== 'notify' || !config.webhookUrl) {
                return;
            }

            for (const msg of messages) {
                await this.handleInboundMessage(msg);
            }
        });
    }

    async handleInboundMessage(msg) {
        try {
            if (!msg.message || msg.key?.fromMe) {
                return;
            }

            const remoteJid = msg.key?.remoteJid || '';

            if (!remoteJid || remoteJid === 'status@broadcast') {
                return;
            }

            if (config.ignoreGroups && remoteJid.endsWith('@g.us')) {
                return;
            }

            const text = extractMessageText(msg.message).trim();

            if (!text) {
                return;
            }

            if (config.orderPrefix && !text.toLowerCase().startsWith(config.orderPrefix)) {
                return;
            }

            const senderPhone = phoneFromJid(remoteJid);
            const senderName = msg.pushName || `WA ${senderPhone}`;

            const headers = {
                'Content-Type': 'application/json',
                Accept: 'application/json',
            };

            if (config.webhookSecret) {
                headers['X-Webhook-Secret'] = config.webhookSecret;
            }

            const response = await fetch(config.webhookUrl, {
                method: 'POST',
                headers,
                body: JSON.stringify({
                    sender_name: senderName,
                    sender_phone: senderPhone,
                    message: text,
                }),
            });

            if (!response.ok) {
                const body = await response.text();
                console.warn(`[Cashiroo WA] Webhook gagal (${response.status}): ${body.slice(0, 180)}`);
            } else {
                const data = await response.json().catch(() => ({}));
                console.log(`[Cashiroo WA] Pesan dari ${senderName} (${senderPhone}) -> Order ${data.order_code || 'OK'}`);
            }
        } catch (err) {
            console.error('[Cashiroo WA] Error meneruskan webhook:', err.message);
        }
    }

    async sendText(phone, message) {
        if (!this.sock || this.status !== 'connected') {
            throw new Error(`WhatsApp belum terhubung (status: ${this.status}). Scan QR terlebih dahulu.`);
        }

        const jid = toWhatsAppJid(phone);
        const result = await this.sock.sendMessage(jid, { text: String(message) });

        return {
            ok: true,
            message_id: result?.key?.id || `wa_${Date.now()}`,
            jid,
        };
    }

    async clearAuthAndRestart() {
        try {
            if (this.sock) {
                this.sock.end(undefined);
                this.sock = null;
            }
        } catch {
            // ignore close error
        }

        await fs.rm(config.authDir, { recursive: true, force: true });
        this.qrRaw = null;
        this.qrDataUrl = null;
        this.connectedPhone = null;
        this.connectedName = null;

        await this.start();
    }

    async logout() {
        try {
            if (this.sock && this.status === 'connected') {
                await this.sock.logout();
            }
        } catch {
            // fallback to local auth cleanup
        }

        await this.clearAuthAndRestart();
    }
}
