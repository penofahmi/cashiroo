export type WhatsAppOrderStatus =
    | 'new'
    | 'processing'
    | 'converted'
    | 'cancelled';

export interface WhatsAppOrderRecord {
    id: number;
    order_code: string;
    sender_name: string;
    sender_phone: string;
    raw_message: string;
    channel: 'webhook' | 'manual' | string;
    status: WhatsAppOrderStatus;
    estimated_total: number;
    notes: string | null;
    invoice_number: string | null;
    received_at: string | null;
    received_human: string | null;
}

export interface WhatsAppCatalogItemOption {
    id: number;
    name: string;
    unit: string;
    sell_price: number;
    item_type: 'product' | 'service';
    stock_qty: number;
}

export interface WhatsAppConfig {
    driver: 'log' | 'webhook' | string;
    gateway_url: string;
    api_key: string;
    webhook_secret: string;
    send_receipt_enabled: boolean;
    order_inbox_enabled: boolean;
    auto_confirm_order: boolean;
}

export interface WhatsAppHealth {
    ok: boolean;
    driver: string;
    message: string;
}

export interface WhatsAppMessageLogRecord {
    id: number;
    direction: 'inbound' | 'outbound' | string;
    phone: string;
    message_type: string;
    body: string;
    driver: string;
    status: 'sent' | 'failed' | string;
    error_message: string | null;
    sent_at: string | null;
    user_name: string;
}
