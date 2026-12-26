<?php

namespace App\Modules\Finance\Models;

use App\Core\Models\Outlet;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class FinanceTransaction extends Model
{
    protected $fillable = [
        'outlet_id',
        'finance_account_id',
        'target_account_id',
        'user_id',
        'reference_number',
        'type',
        'category',
        'amount',
        'transacted_at',
        'description',
        'meta',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'float',
            'transacted_at' => 'datetime',
            'meta' => 'array',
        ];
    }

    public function outlet(): BelongsTo
    {
        return $this->belongsTo(Outlet::class);
    }

    public function account(): BelongsTo
    {
        return $this->belongsTo(FinanceAccount::class, 'finance_account_id');
    }

    public function targetAccount(): BelongsTo
    {
        return $this->belongsTo(FinanceAccount::class, 'target_account_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
