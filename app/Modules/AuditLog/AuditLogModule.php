<?php

namespace App\Modules\AuditLog;

use App\Core\Contracts\CashirooModuleInterface;

class AuditLogModule implements CashirooModuleInterface
{
    public function key(): string
    {
        return 'audit_log';
    }

    public function name(): string
    {
        return 'Log Aktivitas Sistem';
    }

    public function description(): string
    {
        return 'Jejak audit lengkap setiap transaksi, void nota, buka/tutup shift, perubahan harga/stok, dan pengaturan modul & role.';
    }

    public function category(): string
    {
        return 'operations';
    }

    public function icon(): string
    {
        return 'History';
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
                'key' => 'audit_log.view',
                'label' => 'Lihat Log Aktivitas Sistem',
                'description' => 'Memantau seluruh jejak audit operasional dan keamanan outlet.',
            ],
        ];
    }

    public function navigation(): array
    {
        return [
            [
                'title' => 'Log Aktivitas',
                'href' => '/modules/audit-log',
                'icon' => 'History',
                'permission' => 'audit_log.view',
            ],
        ];
    }

    public function posSlots(): array
    {
        return [
            [
                'slot' => 'pos.security.audit_trail',
                'label' => 'Audit Otomatis Kasir & Void',
                'description' => 'Merekam pelaku, waktu, dan alasan setiap transaksi serta pembatalan nota.',
            ],
        ];
    }

    public function defaultConfig(): array
    {
        return [
            'retention_days' => 90,
            'log_pos_checkout' => true,
            'log_void_transactions' => true,
            'log_stock_changes' => true,
        ];
    }
}
