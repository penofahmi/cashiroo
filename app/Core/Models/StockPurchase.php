<?php

namespace App\Core\Models;

use App\Models\User;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'outlet_id',
    'supplier_id',
    'user_id',
    'reference_no',
    'purchased_at',
    'total_amount',
    'notes',
])]
class StockPurchase extends Model
{
    protected function casts(): array
    {
        return [
            'purchased_at' => 'datetime',
            'total_amount' => 'float',
        ];
    }

    /** @return BelongsTo<Outlet, $this> */
    public function outlet(): BelongsTo
    {
        return $this->belongsTo(Outlet::class);
    }

    /** @return BelongsTo<Supplier, $this> */
    public function supplier(): BelongsTo
    {
        return $this->belongsTo(Supplier::class);
    }

    /** @return BelongsTo<User, $this> */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** @return HasMany<StockPurchaseItem, $this> */
    public function items(): HasMany
    {
        return $this->hasMany(StockPurchaseItem::class);
    }
}
