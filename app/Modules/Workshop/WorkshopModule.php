<?php

namespace App\Modules\Workshop;

use App\Core\Contracts\CashirooModuleInterface;

class WorkshopModule implements CashirooModuleInterface
{
    public function key(): string
    {
        return 'workshop';
    }

    public function name(): string
    {
        return 'Bengkel & Servis';
    }

    public function description(): string
    {
        return 'Data kendaraan & riwayat servis, SPK / Work Order, nota gabungan jasa + sparepart, penugasan mekanik, dan komisi.';
    }

    public function category(): string
    {
        return 'vertical';
    }

    public function icon(): string
    {
        return 'Wrench';
    }

    public function businessTypes(): array
    {
        return ['workshop'];
    }

    public function dependencies(): array
    {
        return [];
    }

    public function permissions(): array
    {
        return [
            [
                'key' => 'workshop.work_orders.manage',
                'label' => 'Kelola SPK / Work Order',
                'description' => 'Membuat, memperbarui status servis, dan mengonversi SPK ke kasir.',
            ],
            [
                'key' => 'workshop.vehicles.manage',
                'label' => 'Kelola Data Kendaraan',
                'description' => 'Mencatat plat nomor, tipe kendaraan, kilometer, dan riwayat servis.',
            ],
            [
                'key' => 'workshop.mechanics.manage',
                'label' => 'Kelola Mekanik & Komisi',
                'description' => 'Menugaskan mekanik pada SPK dan melihat rekap komisi jasa.',
            ],
        ];
    }

    public function navigation(): array
    {
        return [
            [
                'title' => 'SPK / Work Order',
                'href' => '/modules/workshop/work-orders',
                'icon' => 'ClipboardList',
                'permission' => 'workshop.work_orders.manage',
                'badge' => 'Fase 4',
            ],
            [
                'title' => 'Kendaraan & Riwayat',
                'href' => '/modules/workshop/vehicles',
                'icon' => 'Car',
                'permission' => 'workshop.vehicles.manage',
                'badge' => 'Fase 4',
            ],
            [
                'title' => 'Komisi Mekanik',
                'href' => '/modules/workshop/commissions',
                'icon' => 'BadgePercent',
                'permission' => 'workshop.mechanics.manage',
                'badge' => 'Fase 4',
            ],
        ];
    }

    public function posSlots(): array
    {
        return [
            [
                'slot' => 'pos.order_meta.work_order',
                'label' => 'Tautkan SPK / Plat Nomor',
                'description' => 'Tarik daftar jasa dan sparepart dari SPK yang siap dibayar.',
            ],
            [
                'slot' => 'pos.cart.mechanic_tag',
                'label' => 'Tag Mekanik per Jasa',
                'description' => 'Tentukan mekanik pelaksana untuk perhitungan komisi otomatis.',
            ],
        ];
    }

    public function defaultConfig(): array
    {
        return [
            'default_mechanic_commission_percent' => 10,
            'require_plate_number' => true,
            'auto_notify_whatsapp_on_done' => false,
        ];
    }
}
