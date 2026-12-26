<?php

namespace App\Modules\Finance;

use App\Core\Contracts\CashirooModuleInterface;

class FinanceModule implements CashirooModuleInterface
{
    public function key(): string
    {
        return 'finance';
    }

    public function name(): string
    {
        return 'Keuangan & Arus Kas';
    }

    public function description(): string
    {
        return 'Kelola multi-dompet/rekening (Laci Kas, Kas Toko, Bank, QRIS), mutasi antar akun, hutang supplier, piutang pelanggan, dan Laba Rugi.';
    }

    public function category(): string
    {
        return 'operations';
    }

    public function icon(): string
    {
        return 'Wallet';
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
                'key' => 'finance.accounts.manage',
                'label' => 'Kelola Dompet & Rekening',
                'description' => 'Mengatur akun kas, bank, saldo QRIS, dan transfer antar akun.',
            ],
            [
                'key' => 'finance.cashflow.manage',
                'label' => 'Kelola Arus Kas & Hutang/Piutang',
                'description' => 'Mencatat mutasi kas, pelunasan hutang supplier, dan piutang pelanggan.',
            ],
            [
                'key' => 'finance.pnl.view',
                'label' => 'Lihat Laporan Laba Rugi',
                'description' => 'Mengakses laporan Profit & Loss outlet dan ringkasan arus kas.',
            ],
        ];
    }

    public function navigation(): array
    {
        return [
            [
                'title' => 'Arus Kas & Dompet',
                'href' => '/modules/finance/cashflow',
                'icon' => 'Wallet',
                'permission' => 'finance.cashflow.manage',
                'badge' => 'Rencana',
            ],
            [
                'title' => 'Laba Rugi',
                'href' => '/modules/finance/profit-loss',
                'icon' => 'TrendingUp',
                'permission' => 'finance.pnl.view',
                'badge' => 'Rencana',
            ],
        ];
    }

    public function posSlots(): array
    {
        return [
            [
                'slot' => 'pos.payment.account_routing',
                'label' => 'Pemetaan Rekening Pembayaran',
                'description' => 'Arahkan pembayaran Tunai, QRIS, dan Transfer otomatis ke dompet/rekening masing-masing.',
            ],
        ];
    }

    public function defaultConfig(): array
    {
        return [
            'default_cash_account' => 'Kas Laci Kasir',
            'default_qris_account' => 'Dompet QRIS',
            'default_transfer_account' => 'Rekening Bank Utama',
        ];
    }
}
