<?php

namespace App\Modules\WhatsApp;

use App\Core\Contracts\CashirooModuleInterface;

class WhatsAppModule implements CashirooModuleInterface
{
    public function key(): string
    {
        return 'whatsapp';
    }

    public function name(): string
    {
        return 'WhatsApp Gateway';
    }

    public function description(): string
    {
        return 'Terima pesanan masuk lewat WhatsApp ke antrean POS, kirim struk digital WA, dan notifikasi otomatis status servis/pesanan.';
    }

    public function category(): string
    {
        return 'integration';
    }

    public function icon(): string
    {
        return 'MessageCircle';
    }

    public function businessTypes(): array
    {
        return ['retail', 'fnb', 'workshop', 'hybrid'];
    }

    public function dependencies(): array
    {
        return [];
    }

    public function permissions(): array
    {
        return [
            [
                'key' => 'whatsapp.inbox.handle',
                'label' => 'Kelola Order Masuk WA',
                'description' => 'Melihat pesanan pelanggan via WhatsApp dan mengubahnya jadi transaksi POS.',
            ],
            [
                'key' => 'whatsapp.receipt.send',
                'label' => 'Kirim Struk via WhatsApp',
                'description' => 'Mengirim nota digital ke nomor WhatsApp pelanggan dari layar kasir.',
            ],
            [
                'key' => 'whatsapp.settings.manage',
                'label' => 'Kelola Pengaturan WA Gateway',
                'description' => 'Mengatur driver gateway (lokal Baileys/HTTP API) dan template pesan.',
            ],
        ];
    }

    public function navigation(): array
    {
        return [
            [
                'title' => 'Order Masuk WA',
                'href' => '/modules/whatsapp/inbox',
                'icon' => 'MessageSquarePlus',
                'permission' => 'whatsapp.inbox.handle',
                'badge' => 'Fase 5',
            ],
            [
                'title' => 'Pengaturan WA',
                'href' => '/modules/whatsapp/settings',
                'icon' => 'Webhook',
                'permission' => 'whatsapp.settings.manage',
                'badge' => 'Fase 5',
            ],
        ];
    }

    public function posSlots(): array
    {
        return [
            [
                'slot' => 'pos.inbox.whatsapp_orders',
                'label' => 'Antrean Pesanan WA',
                'description' => 'Tarik pesanan masuk dari WhatsApp langsung ke keranjang kasir.',
            ],
            [
                'slot' => 'pos.receipt.send_whatsapp',
                'label' => 'Kirim Struk Digital WA',
                'description' => 'Kirim struk pembayaran ke nomor WA pelanggan dalam 1 klik.',
            ],
        ];
    }

    public function defaultConfig(): array
    {
        return [
            'driver' => config('cashiroo.whatsapp.default_driver', 'log'),
            'gateway_url' => config('cashiroo.whatsapp.drivers.webhook.base_url'),
            'send_receipt_enabled' => true,
            'order_inbox_enabled' => true,
        ];
    }
}
