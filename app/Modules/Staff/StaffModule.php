<?php

namespace App\Modules\Staff;

use App\Core\Contracts\CashirooModuleInterface;

class StaffModule implements CashirooModuleInterface
{
    public function key(): string
    {
        return 'staff';
    }

    public function name(): string
    {
        return 'Pegawai, Absensi & Gaji';
    }

    public function description(): string
    {
        return 'Kelola data pegawai/staf toko, absensi masuk-pulang, kasbon karyawan, serta rekap gaji dan komisi berkala.';
    }

    public function category(): string
    {
        return 'operations';
    }

    public function icon(): string
    {
        return 'UsersRound';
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
                'key' => 'staff.attendance.manage',
                'label' => 'Kelola Absensi Pegawai',
                'description' => 'Mencatat dan meninjau kehadiran harian staf outlet.',
            ],
            [
                'key' => 'staff.payroll.manage',
                'label' => 'Kelola Gaji & Kasbon Staf',
                'description' => 'Menghitung gaji berkala, potongan kasbon, dan rekap komisi.',
            ],
        ];
    }

    public function navigation(): array
    {
        return [
            [
                'title' => 'Absensi Pegawai',
                'href' => '/modules/staff/attendance',
                'icon' => 'CalendarClock',
                'permission' => 'staff.attendance.manage',
                'badge' => 'Rencana',
            ],
            [
                'title' => 'Gaji & Kasbon Staf',
                'href' => '/modules/staff/payroll',
                'icon' => 'Banknote',
                'permission' => 'staff.payroll.manage',
                'badge' => 'Rencana',
            ],
        ];
    }

    public function posSlots(): array
    {
        return [
            [
                'slot' => 'pos.shift.attendance_sync',
                'label' => 'Sinkron Absensi Buka Shift',
                'description' => 'Tandai kehadiran kasir otomatis saat membuka shift harian.',
            ],
        ];
    }

    public function defaultConfig(): array
    {
        return [
            'auto_checkin_on_shift_open' => true,
            'payroll_cycle' => 'monthly',
        ];
    }
}
