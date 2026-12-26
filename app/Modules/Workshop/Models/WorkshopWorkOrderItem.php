<?php

namespace App\Modules\Workshop\Models;

use App\Core\Models\Item;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'work_order_id',
    'item_id',
    'mechanic_id',
    'item_name',
    'line_type',
    'unit',
    'quantity',
    'unit_cost',
    'unit_price',
    'subtotal',
    'commission_percent',
    'commission_amount',
])]
class WorkshopWorkOrderItem extends Model
{
    protected function casts(): array
    {
        return [
            'quantity' => 'float',
            'unit_cost' => 'float',
            'unit_price' => 'float',
            'subtotal' => 'float',
            'commission_percent' => 'float',
            'commission_amount' => 'float',
        ];
    }

    /** @return BelongsTo<WorkshopWorkOrder, $this> */
    public function workOrder(): BelongsTo
    {
        return $this->belongsTo(WorkshopWorkOrder::class, 'work_order_id');
    }

    /** @return BelongsTo<Item, $this> */
    public function item(): BelongsTo
    {
        return $this->belongsTo(Item::class);
    }

    /** @return BelongsTo<WorkshopMechanic, $this> */
    public function mechanic(): BelongsTo
    {
        return $this->belongsTo(WorkshopMechanic::class, 'mechanic_id');
    }
}
