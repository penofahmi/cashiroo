<?php

namespace App\Modules\Staff\Models;

use App\Core\Models\Outlet;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StaffAdvance extends Model
{
    protected $fillable = [
        'outlet_id',
        'staff_employee_id',
        'user_id',
        'amount',
        'remaining_amount',
        'status',
        'given_at',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'float',
            'remaining_amount' => 'float',
            'given_at' => 'date',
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
