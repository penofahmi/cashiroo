<?php

namespace App\Core\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'transaction_id',
    'item_id',
    'item_name',
    'item_type',
    'unit',
    'quantity',
    'unit_cost',
    'unit_price',
    'discount_amount',
    'subtotal',
    'meta',
])]
class TransactionItem extends Model
{
    protected function casts(): array
    {
        return [
            'quantity' => 'float',
            'unit_cost' => 'float',
            'unit_price' => 'float',
            'discount_amount' => 'float',
            'subtotal' => 'float',
            'meta' => 'array',
        ];
    }

    /** @return BelongsTo<Transaction, $this> */
    public function transaction(): BelongsTo
    {
        return $this->belongsTo(Transaction::class);
    }

    /** @return BelongsTo<Item, $this> */
    public function item(): BelongsTo
    {
        return $this->belongsTo(Item::class);
    }
}
