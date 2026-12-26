<?php

namespace App\Modules\Finance\Models;

use App\Core\Models\Outlet;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class FinanceAccount extends Model
{
    protected $fillable = [
        'outlet_id',
        'code',
        'name',
        'account_type',
        'account_number',
        'opening_balance',
        'current_balance',
        'is_default',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'opening_balance' => 'float',
            'current_balance' => 'float',
            'is_default' => 'boolean',
            'is_active' => 'boolean',
        ];
    }

    public function outlet(): BelongsTo
    {
        return $this->belongsTo(Outlet::class);
    }

    public function transactions(): HasMany
    {
        return $this->hasMany(FinanceTransaction::class);
    }
}
