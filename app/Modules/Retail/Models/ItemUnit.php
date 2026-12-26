<?php

namespace App\Modules\Retail\Models;

use App\Core\Models\Item;
use App\Core\Models\Outlet;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'outlet_id',
    'item_id',
    'unit_name',
    'conversion_qty',
    'sell_price',
    'barcode',
    'is_active',
])]
class ItemUnit extends Model
{
    protected function casts(): array
    {
        return [
            'conversion_qty' => 'float',
            'sell_price' => 'float',
            'is_active' => 'boolean',
        ];
    }

    /** @return BelongsTo<Outlet, $this> */
    public function outlet(): BelongsTo
    {
        return $this->belongsTo(Outlet::class);
    }

    /** @return BelongsTo<Item, $this> */
    public function item(): BelongsTo
    {
        return $this->belongsTo(Item::class);
    }
}
