<?php

namespace App\Modules\Fnb\Models;

use App\Core\Models\Item;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'fnb_order_id',
    'item_id',
    'item_name',
    'unit',
    'quantity',
    'unit_price',
    'modifiers_total',
    'modifiers',
    'kitchen_note',
    'subtotal',
    'kitchen_status',
])]
class FnbOrderItem extends Model
{
    protected function casts(): array
    {
        return [
            'quantity' => 'float',
            'unit_price' => 'float',
            'modifiers_total' => 'float',
            'modifiers' => 'array',
            'subtotal' => 'float',
        ];
    }

    /** @return BelongsTo<FnbOrder, $this> */
    public function order(): BelongsTo
    {
        return $this->belongsTo(FnbOrder::class, 'fnb_order_id');
    }

    /** @return BelongsTo<Item, $this> */
    public function item(): BelongsTo
    {
        return $this->belongsTo(Item::class);
    }
}
