import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

export const config = {
    port: Number(process.env.PORT || 3001),
    host: process.env.HOST || '127.0.0.1',
    apiKey: (process.env.API_KEY || '').trim(),
    authDir: path.resolve(rootDir, process.env.AUTH_DIR || './auth_info'),
    webhookUrl: (process.env.CASHIROO_WEBHOOK_URL || '').trim(),
    webhookSecret: (process.env.CASHIROO_WEBHOOK_SECRET || '').trim(),
    orderPrefix: (process.env.ORDER_PREFIX || '').trim().toLowerCase(),
    ignoreGroups: (process.env.IGNORE_GROUPS || 'true').toLowerCase() !== 'false',
    logLevel: process.env.LOG_LEVEL || 'warn',
};
