<?php

namespace App\Modules\Staff\Models;

use App\Core\Models\Outlet;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StaffAttendance extends Model
{
    protected $fillable = [
        'outlet_id',
        'staff_employee_id',
        'attendance_date',
        'status',
        'check_in_at',
        'check_out_at',
        'work_minutes',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'attendance_date' => 'date',
            'check_in_at' => 'datetime',
            'check_out_at' => 'datetime',
            'work_minutes' => 'integer',
        ];
    }

    public function outlet(): BelongsTo
    {
        return $this->belongsTo(Outlet::class);
    }

    public function employee(): BelongsTo
    {
        return $this->belongsTo(StaffEmployee::class, 'staff_employee_id');
    }
}
