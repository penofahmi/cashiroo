<?php

namespace App\Modules\WhatsApp\Models;

use App\Core\Models\Customer;
use App\Core\Models\Outlet;
use App\Core\Models\Transaction;
use App\Models\User;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'outlet_id',
    'customer_id',
    'transaction_id',
    'user_id',
    'order_code',
    'sender_name',
    'sender_phone',
    'raw_message',
    'channel',
    'status',
    'estimated_total',
    'notes',
    'received_at',
    'converted_at',
])]
class WhatsAppOrder extends Model
{
    protected $table = 'whatsapp_orders';

    protected function casts(): array
    {
        return [
            'estimated_total' => 'float',
            'received_at' => 'datetime',
            'converted_at' => 'datetime',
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
}
