<?php

namespace App\Modules\Workshop\Models;

use App\Core\Models\Customer;
use App\Core\Models\Outlet;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'outlet_id',
    'customer_id',
    'plate_number',
    'vehicle_type',
    'brand',
    'model',
    'year',
    'color',
    'last_km',
    'notes',
])]
class WorkshopVehicle extends Model
{
    protected function casts(): array
    {
        return [
            'last_km' => 'integer',
        ];
    }

    /** @return BelongsTo<Outlet, $this> */
    public function outlet(): BelongsTo
    {
        return $this->belongsTo(Outlet::class);
    }

    /** @return BelongsTo<Customer, $this> */
    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    /** @return HasMany<WorkshopWorkOrder, $this> */
    public function workOrders(): HasMany
    {
        return $this->hasMany(WorkshopWorkOrder::class, 'vehicle_id');
    }
}
