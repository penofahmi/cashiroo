<?php

namespace App\Modules\Staff\Models;

use App\Core\Models\Outlet;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StaffPayroll extends Model
{
    protected $fillable = [
        'outlet_id',
        'staff_employee_id',
        'user_id',
        'period_month',
        'days_present',
        'base_salary',
        'allowance_total',
        'bonus_amount',
        'advance_deduction',
        'net_salary',
        'status',
        'paid_at',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'days_present' => 'integer',
            'base_salary' => 'float',
            'allowance_total' => 'float',
            'bonus_amount' => 'float',
            'advance_deduction' => 'float',
            'net_salary' => 'float',
            'paid_at' => 'datetime',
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

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
