<?php

namespace App\Modules\Retail\Models;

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
    'customer_id',
    'transaction_id',
    'user_id',
    'reference_no',
    'total_amount',
    'paid_amount',
    'remaining_amount',
    'due_date',
    'status',
    'notes',
])]
class CustomerCredit extends Model
{
    protected function casts(): array
    {
        return [
            'total_amount' => 'float',
            'paid_amount' => 'float',
            'remaining_amount' => 'float',
            'due_date' => 'date',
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

    /** @return HasMany<CustomerCreditPayment, $this> */
    public function payments(): HasMany
    {
        return $this->hasMany(CustomerCreditPayment::class);
    }
}
