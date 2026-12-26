import express from 'express';
import { BaileysGateway } from './baileys.js';
import { config } from './config.js';

const app = express();
app.use(express.json({ limit: '1mb' }));

const gateway = new BaileysGateway();

function requireApiKey(req, res, next) {
    if (!config.apiKey) {
        return next();
    }

    const headerKey = req.header('X-API-Key') || '';
    const authHeader = req.header('Authorization') || '';
    const bearerKey = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

    if (headerKey === config.apiKey || bearerKey === config.apiKey) {
        return next();
    }

    return res.status(401).json({
        ok: false,
        error: 'Unauthorized: X-API-Key tidak cocok.',
    });
}

app.get('/', (_req, res) => {
    const state = gateway.getState();

    const qrBlock = state.connected
        ? `<div class="badge ok">Terhubung: ${state.name || 'WhatsApp'} (+${state.phone || '-'})</div>`
        : gateway.qrDataUrl
          ? `<p>Scan QR dengan WhatsApp &rarr; <strong>Perangkat Tertaut</strong>:</p><img src="${gateway.qrDataUrl}" alt="WhatsApp QR" class="qr" />`
          : `<div class="badge wait">Status: ${state.status} — Menunggu QR...</div>`;

    res.type('html').send(`<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta http-equiv="refresh" content="5" />
  <title>Cashiroo WhatsApp Gateway (Baileys)</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; background: #0f172a; color: #f8fafc; display: grid; place-items: center; min-height: 100vh; margin: 0; }
    .card { background: #1e293b; border: 1px solid #334155; border-radius: 16px; padding: 28px; max-width: 420px; width: 90%; text-align: center; box-shadow: 0 20px 50px rgba(0,0,0,.35); }
    h1 { font-size: 18px; margin: 0 0 8px; }
    p { font-size: 13px; color: #cbd5e1; }
    .qr { background: #fff; padding: 10px; border-radius: 12px; margin: 12px auto; display: block; }
    .badge { display: inline-block; padding: 8px 14px; border-radius: 999px; font-size: 13px; font-weight: 600; margin: 14px 0; }
    .ok { background: #064e3b; color: #6ee7b7; }
    .wait { background: #451a03; color: #fcd34d; }
    code { font-size: 11px; color: #94a3b8; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Cashiroo WhatsApp Gateway</h1>
    <p>Driver lokal Baileys untuk pengiriman struk &amp; order masuk POS.</p>
    ${qrBlock}
    <div><code>Webhook: ${config.webhookUrl || '(belum diatur)'}</code></div>
  </div>
</body>
</html>`);
});

app.get('/health', (_req, res) => {
    const state = gateway.getState();

    res.status(200).json(state);
});

app.get('/qr', requireApiKey, (_req, res) => {
    res.json({
        status: gateway.status,
        connected: gateway.status === 'connected',
        qr_data_url: gateway.qrDataUrl,
    });
});

app.post('/send-message', requireApiKey, async (req, res) => {
    const { phone, message } = req.body || {};

    if (!phone || !message) {
        return res.status(422).json({
            ok: false,
            error: 'Field phone dan message wajib diisi.',
        });
    }

    try {
        const result = await gateway.sendText(phone, message);

        return res.json(result);
    } catch (err) {
        return res.status(503).json({
            ok: false,
            error: err.message || 'Gagal mengirim pesan WhatsApp.',
        });
    }
});

app.post('/logout', requireApiKey, async (_req, res) => {
    try {
        await gateway.logout();

        return res.json({ ok: true, message: 'Sesi WhatsApp di-reset. Silakan scan QR baru.' });
    } catch (err) {
        return res.status(500).json({ ok: false, error: err.message });
    }
});

app.listen(config.port, config.host, () => {
    console.log(`[Cashiroo WA] Gateway berjalan di http://${config.host}:${config.port}`);
    console.log(`[Cashiroo WA] Buka http://${config.host}:${config.port}/ di browser untuk scan QR.`);

    gateway.start().catch((err) => {
        console.error('[Cashiroo WA] Gagal memulai Baileys:', err.message);
    });
});
