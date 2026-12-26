<?php

namespace App\Core\Models;

use App\Modules\Retail\Models\ItemUnit;
use App\Modules\Retail\Models\ItemWholesaleTier;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

#[Fillable([
    'outlet_id',
    'category_id',
    'sku',
    'barcode',
    'name',
    'item_type',
    'unit',
    'cost_price',
    'sell_price',
    'stock_qty',
    'min_stock',
    'track_stock',
    'is_active',
    'meta',
])]
class Item extends Model
{
    use SoftDeletes;

    protected function casts(): array
    {
        return [
            'cost_price' => 'float',
            'sell_price' => 'float',
            'stock_qty' => 'float',
            'min_stock' => 'float',
            'track_stock' => 'boolean',
            'is_active' => 'boolean',
            'meta' => 'array',
        ];
    }

    /** @return BelongsTo<Outlet, $this> */
    public function outlet(): BelongsTo
    {
        return $this->belongsTo(Outlet::class);
    }

    /** @return BelongsTo<Category, $this> */
    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    /** @return HasMany<ItemUnit, $this> */
    public function units(): HasMany
    {
        return $this->hasMany(ItemUnit::class)->orderBy('conversion_qty');
    }

    /** @return HasMany<ItemWholesaleTier, $this> */
    public function wholesaleTiers(): HasMany
    {
        return $this->hasMany(ItemWholesaleTier::class)->orderBy('min_qty');
    }

    public function isLowStock(): bool
    {
        return $this->track_stock && $this->item_type === 'product' && $this->stock_qty <= $this->min_stock;
    }
}
