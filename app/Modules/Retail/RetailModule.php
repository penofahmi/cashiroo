<?php

namespace App\Modules\Retail;

use App\Core\Contracts\CashirooModuleInterface;

class RetailModule implements CashirooModuleInterface
{
    public function key(): string
    {
        return 'retail';
    }

    public function name(): string
    {
        return 'Kelontong & Retail';
    }

    public function description(): string
    {
        return 'Barcode scanner, multi-satuan & konversi stok (dus/renteng/pcs), harga grosir bertingkat, buku kasbon, dan stok opname.';
    }

    public function category(): string
    {
        return 'vertical';
    }

    public function icon(): string
    {
        return 'ShoppingBasket';
    }

    public function businessTypes(): array
    {
        return ['retail'];
    }

    public function dependencies(): array
    {
        return [];
    }

    public function permissions(): array
    {
        return [
            [
                'key' => 'retail.multi_unit.manage',
                'label' => 'Kelola Multi-Satuan & Grosir',
                'description' => 'Mengatur konversi satuan produk dan harga bertingkat/grosir.',
            ],
            [
                'key' => 'retail.kasbon.manage',
                'label' => 'Kelola Buku Kasbon',
                'description' => 'Mencatat piutang/kasbon pelanggan serta pembayaran cicilan.',
            ],
            [
                'key' => 'retail.stock_opname.manage',
                'label' => 'Lakukan Stok Opname',
                'description' => 'Menyesuaikan stok fisik toko dengan data sistem.',
            ],
        ];
    }

    public function navigation(): array
    {
        return [
            [
                'title' => 'Multi-Satuan & Grosir',
                'href' => '/modules/retail/pricing',
                'icon' => 'ShoppingBasket',
                'permission' => 'retail.multi_unit.manage',
            ],
            [
                'title' => 'Buku Kasbon',
                'href' => '/modules/retail/kasbon',
                'icon' => 'BookText',
                'permission' => 'retail.kasbon.manage',
            ],
            [
                'title' => 'Stok Opname',
                'href' => '/modules/retail/stock-opname',
                'icon' => 'ClipboardCheck',
                'permission' => 'retail.stock_opname.manage',
            ],
        ];
    }

    public function posSlots(): array
    {
        return [
            [
                'slot' => 'pos.item_selector.barcode',
                'label' => 'Scan Barcode & Shortcut Keyboard',
                'description' => 'Input cepat barang menggunakan barcode scanner USB/Bluetooth.',
            ],
            [
                'slot' => 'pos.cart.unit_switcher',
                'label' => 'Pilih Satuan & Harga Grosir',
                'description' => 'Ubah satuan jual (pcs/renteng/dus) dan hitung otomatis harga grosir.',
            ],
            [
                'slot' => 'pos.payment.kasbon',
                'label' => 'Pembayaran Kasbon / Piutang',
                'description' => 'Simpan sisa tagihan ke akun kasbon pelanggan.',
            ],
        ];
    }

    public function defaultConfig(): array
    {
        return [
            'enable_barcode_autofocus' => true,
            'enable_wholesale_pricing' => true,
            'enable_kasbon' => true,
            'low_stock_threshold' => 5,
        ];
    }
}
