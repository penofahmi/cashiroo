<?php

namespace App\Modules\Workshop\Models;

use App\Core\Models\Customer;
use App\Core\Models\Outlet;
use App\Core\Models\Transaction;
use App\Models\User;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'outlet_id',
    'vehicle_id',
    'customer_id',
    'mechanic_id',
    'transaction_id',
    'user_id',
    'wo_number',
    'plate_number',
    'odometer_km',
    'complaint',
    'diagnosis',
    'status',
    'service_total',
    'parts_total',
    'subtotal',
    'commission_amount',
    'started_at',
    'completed_at',
    'paid_at',
])]
class WorkshopWorkOrder extends Model
{
    protected function casts(): array
    {
        return [
            'odometer_km' => 'integer',
            'service_total' => 'float',
            'parts_total' => 'float',
            'subtotal' => 'float',
            'commission_amount' => 'float',
            'started_at' => 'datetime',
            'completed_at' => 'datetime',
            'paid_at' => 'datetime',
        ];
    }

    /** @return BelongsTo<Outlet, $this> */
    public function outlet(): BelongsTo
    {
        return $this->belongsTo(Outlet::class);
    }

    /** @return BelongsTo<WorkshopVehicle, $this> */
    public function vehicle(): BelongsTo
    {
        return $this->belongsTo(WorkshopVehicle::class, 'vehicle_id');
    }

    /** @return BelongsTo<Customer, $this> */
    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    /** @return BelongsTo<WorkshopMechanic, $this> */
    public function mechanic(): BelongsTo
    {
        return $this->belongsTo(WorkshopMechanic::class, 'mechanic_id');
    }

    /** @return BelongsTo<Transaction, $this> */
    public function transaction(): BelongsTo
    {
        return $this->belongsTo(Transaction::class);
    }

    /** @return BelongsTo<User, $this> */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** @return HasMany<WorkshopWorkOrderItem, $this> */
    public function items(): HasMany
    {
        return $this->hasMany(WorkshopWorkOrderItem::class, 'work_order_id');
    }
}
