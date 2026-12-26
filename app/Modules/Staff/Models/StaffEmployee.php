<?php

namespace App\Modules\Staff\Models;

use App\Core\Models\Outlet;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class StaffEmployee extends Model
{
    protected $fillable = [
        'outlet_id',
        'user_id',
        'employee_code',
        'name',
        'role_title',
        'phone',
        'base_salary',
        'daily_allowance',
        'joined_at',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'base_salary' => 'float',
            'daily_allowance' => 'float',
            'joined_at' => 'date',
            'is_active' => 'boolean',
        ];
    }

    public function outlet(): BelongsTo
    {
        return $this->belongsTo(Outlet::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function attendances(): HasMany
    {
        return $this->hasMany(StaffAttendance::class);
    }

    public function advances(): HasMany
    {
        return $this->hasMany(StaffAdvance::class);
    }

    public function payrolls(): HasMany
    {
        return $this->hasMany(StaffPayroll::class);
    }
}
