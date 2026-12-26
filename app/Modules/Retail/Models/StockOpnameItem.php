<?php

namespace App\Modules\Retail\Models;

use App\Core\Models\Item;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'stock_opname_id',
    'item_id',
    'system_qty',
    'physical_qty',
    'variance_qty',
    'unit_cost',
    'variance_value',
    'notes',
])]
class StockOpnameItem extends Model
{
    protected function casts(): array
    {
        return [
            'system_qty' => 'float',
            'physical_qty' => 'float',
            'variance_qty' => 'float',
            'unit_cost' => 'float',
            'variance_value' => 'float',
        ];
    }

    /** @return BelongsTo<StockOpname, $this> */
    public function opname(): BelongsTo
    {
        return $this->belongsTo(StockOpname::class, 'stock_opname_id');
    }

    /** @return BelongsTo<Item, $this> */
    public function item(): BelongsTo
    {
        return $this->belongsTo(Item::class);
    }
}
