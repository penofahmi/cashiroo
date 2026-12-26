<?php

namespace App\Modules\Promo;

use App\Core\Contracts\CashirooModuleInterface;

class PromoModule implements CashirooModuleInterface
{
    public function key(): string
    {
        return 'promo';
    }

    public function name(): string
    {
        return 'Promo, Bundling & Loyalty';
    }

    public function description(): string
    {
        return 'Atur voucher diskon, promo jam tertentu, paket bundling (kombo F&B / paket servis bengkel), dan poin loyalitas pelanggan.';
    }

    public function category(): string
    {
        return 'growth';
    }

    public function icon(): string
    {
        return 'TicketPercent';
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
                'key' => 'promo.campaigns.manage',
                'label' => 'Kelola Promo & Voucher',
                'description' => 'Membuat kode voucher, diskon otomatis, dan paket bundling.',
            ],
            [
                'key' => 'promo.loyalty.manage',
                'label' => 'Kelola Poin Pelanggan',
                'description' => 'Mengatur aturan perolehan serta penukaran poin pelanggan.',
            ],
        ];
    }

    public function navigation(): array
    {
        return [
            [
                'title' => 'Promo & Bundling',
                'href' => '/modules/promo/campaigns',
                'icon' => 'TicketPercent',
                'permission' => 'promo.campaigns.manage',
                'badge' => 'Rencana',
            ],
            [
                'title' => 'Poin Pelanggan',
                'href' => '/modules/promo/loyalty',
                'icon' => 'Gift',
                'permission' => 'promo.loyalty.manage',
                'badge' => 'Rencana',
            ],
        ];
    }

    public function posSlots(): array
    {
        return [
            [
                'slot' => 'pos.cart.voucher_apply',
                'label' => 'Terapkan Voucher & Bundling',
                'description' => 'Input kode promo atau pilih paket bundling langsung di keranjang kasir.',
            ],
            [
                'slot' => 'pos.customer.loyalty_points',
                'label' => 'Tukar Poin Loyalitas',
                'description' => 'Potong total belanja dengan saldo poin pelanggan.',
            ],
        ];
    }

    public function defaultConfig(): array
    {
        return [
            'enable_vouchers' => true,
            'enable_loyalty_points' => false,
            'points_per_amount' => 10000,
        ];
    }
}
