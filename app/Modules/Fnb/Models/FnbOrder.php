<?php

namespace App\Modules\Fnb\Models;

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
    'fnb_table_id',
    'customer_id',
    'transaction_id',
    'user_id',
    'order_number',
    'order_type',
    'guest_name',
    'kitchen_status',
    'bill_status',
    'subtotal',
    'notes',
    'opened_at',
    'closed_at',
])]
class FnbOrder extends Model
{
    protected function casts(): array
    {
        return [
            'subtotal' => 'float',
            'opened_at' => 'datetime',
            'closed_at' => 'datetime',
        ];
    }

    /** @return BelongsTo<Outlet, $this> */
    public function outlet(): BelongsTo
    {
        return $this->belongsTo(Outlet::class);
    }

    /** @return BelongsTo<FnbTable, $this> */
    public function table(): BelongsTo
    {
        return $this->belongsTo(FnbTable::class, 'fnb_table_id');
    }

    /** @return BelongsTo<Customer, $this> */
    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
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

    /** @return HasMany<FnbOrderItem, $this> */
    public function items(): HasMany
    {
        return $this->hasMany(FnbOrderItem::class, 'fnb_order_id');
    }
}
