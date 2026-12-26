<?php

namespace App\Modules\Accounting;

use App\Core\Contracts\CashirooModuleInterface;

class AccountingModule implements CashirooModuleInterface
{
    public function key(): string
    {
        return 'accounting';
    }

    public function name(): string
    {
        return 'Akuntansi Jurnal Penuh';
    }

    public function description(): string
    {
        return 'Akuntansi double-entry lengkap: Chart of Accounts (COA), Jurnal Umum otomatis & manual, Buku Besar, Neraca Saldo, dan Neraca.';
    }

    public function category(): string
    {
        return 'operations';
    }

    public function icon(): string
    {
        return 'Landmark';
    }

    public function businessTypes(): array
    {
        return ['hybrid'];
    }

    public function dependencies(): array
    {
        return ['finance'];
    }

    public function permissions(): array
    {
        return [
            [
                'key' => 'accounting.coa.manage',
                'label' => 'Kelola Bagan Akun (COA)',
                'description' => 'Membuat dan menyusun daftar akun aset, kewajiban, modal, pendapatan, dan beban.',
            ],
            [
                'key' => 'accounting.journals.manage',
                'label' => 'Kelola Jurnal Umum & Posting',
                'description' => 'Membuat jurnal debit/kredit manual, penyesuaian, dan tutup buku periode.',
            ],
            [
                'key' => 'accounting.statements.view',
                'label' => 'Lihat Buku Besar & Neraca',
                'description' => 'Mengakses Buku Besar (General Ledger), Neraca Saldo, dan Laporan Neraca.',
            ],
        ];
    }

    public function navigation(): array
    {
        return [
            [
                'title' => 'Bagan Akun (COA)',
                'href' => '/modules/accounting/coa',
                'icon' => 'BookOpen',
                'permission' => 'accounting.coa.manage',
                'badge' => 'Rencana',
            ],
            [
                'title' => 'Jurnal Umum',
                'href' => '/modules/accounting/journals',
                'icon' => 'Scale',
                'permission' => 'accounting.journals.manage',
                'badge' => 'Rencana',
            ],
            [
                'title' => 'Buku Besar & Neraca',
                'href' => '/modules/accounting/ledger',
                'icon' => 'Landmark',
                'permission' => 'accounting.statements.view',
                'badge' => 'Rencana',
            ],
        ];
    }

    public function posSlots(): array
    {
        return [
            [
                'slot' => 'pos.accounting.auto_journal',
                'label' => 'Auto-Jurnal Penjualan & HPP',
                'description' => 'Otomatis mencatat jurnal Kas/Piutang, Pendapatan, HPP, dan Persediaan saat checkout.',
            ],
        ];
    }

    public function defaultConfig(): array
    {
        return [
            'auto_post_pos_journals' => true,
            'auto_post_purchase_journals' => true,
            'fiscal_year_start_month' => 1,
        ];
    }
}
