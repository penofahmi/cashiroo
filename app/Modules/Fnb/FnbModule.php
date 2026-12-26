<?php

namespace App\Modules\Fnb;

use App\Core\Contracts\CashirooModuleInterface;

class FnbModule implements CashirooModuleInterface
{
    public function key(): string
    {
        return 'fnb';
    }

    public function name(): string
    {
        return 'F&B / Warung & Kafe';
    }

    public function description(): string
    {
        return 'Tipe pesanan (Dine-in, Takeaway, Delivery), manajemen meja, varian & topping/add-on, open bill, dan tiket dapur.';
    }

    public function category(): string
    {
        return 'vertical';
    }

    public function icon(): string
    {
        return 'UtensilsCrossed';
    }

    public function businessTypes(): array
    {
        return ['fnb'];
    }

    public function dependencies(): array
    {
        return [];
    }

    public function permissions(): array
    {
        return [
            [
                'key' => 'fnb.tables.manage',
                'label' => 'Kelola Meja',
                'description' => 'Mengatur denah/nomor meja dan status keterisian.',
            ],
            [
                'key' => 'fnb.open_bill.manage',
                'label' => 'Kelola Open Bill / Hold Order',
                'description' => 'Menyimpan pesanan terbuka dan menambah item sebelum bayar.',
            ],
            [
                'key' => 'fnb.kitchen.view',
                'label' => 'Akses Layar & Tiket Dapur',
                'description' => 'Melihat antrean pesanan dapur dan memperbarui status masak.',
            ],
        ];
    }

    public function navigation(): array
    {
        return [
            [
                'title' => 'Meja & Open Bill',
                'href' => '/modules/fnb/tables',
                'icon' => 'Armchair',
                'permission' => 'fnb.tables.manage',
                'badge' => 'Fase 3',
            ],
            [
                'title' => 'Antrean Dapur',
                'href' => '/modules/fnb/kitchen',
                'icon' => 'ChefHat',
                'permission' => 'fnb.kitchen.view',
                'badge' => 'Fase 3',
            ],
        ];
    }

    public function posSlots(): array
    {
        return [
            [
                'slot' => 'pos.order_meta.dining_mode',
                'label' => 'Mode Pesanan & Nomor Meja',
                'description' => 'Pilih Dine-in (nomor meja), Takeaway, atau Delivery.',
            ],
            [
                'slot' => 'pos.cart.modifiers',
                'label' => 'Varian, Level & Add-on',
                'description' => 'Tambahkan catatan masak, level pedas, dan topping berbayar.',
            ],
            [
                'slot' => 'pos.actions.open_bill',
                'label' => 'Simpan Open Bill & Cetak Tiket Dapur',
                'description' => 'Gantung transaksi sampai pelanggan selesai makan.',
            ],
        ];
    }

    public function defaultConfig(): array
    {
        return [
            'enable_tables' => true,
            'enable_open_bill' => true,
            'enable_kitchen_ticket' => true,
            'default_order_type' => 'dine_in',
        ];
    }
}
