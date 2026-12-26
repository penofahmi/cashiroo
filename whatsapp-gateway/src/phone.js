/**
 * Normalizes an Indonesian or international phone number into digits only (e.g. 628123456789).
 */
export function normalizePhone(raw) {
    const clean = String(raw || '').replace(/[^0-9]/g, '');

    if (clean.startsWith('0')) {
        return `62${clean.slice(1)}`;
    }

    if (clean.startsWith('8')) {
        return `62${clean}`;
    }

    return clean;
}

/**
 * Converts a phone number or JID into a standard WhatsApp individual JID.
 */
export function toWhatsAppJid(phoneOrJid) {
    const raw = String(phoneOrJid || '').trim();

    if (raw.includes('@')) {
        return raw;
    }

    const digits = normalizePhone(raw);

    if (!digits || digits.length < 8) {
        throw new Error('Nomor WhatsApp tidak valid.');
    }

    return `${digits}@s.whatsapp.net`;
}

/**
 * Extracts raw phone digits from a WhatsApp JID (e.g. "628123456789:12@s.whatsapp.net" -> "628123456789").
 */
export function phoneFromJid(jid) {
    return String(jid || '')
        .split('@')[0]
        .split(':')[0]
        .replace(/[^0-9]/g, '');
}
