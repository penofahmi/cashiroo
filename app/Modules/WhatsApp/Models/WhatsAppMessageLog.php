<?php

namespace App\Modules\WhatsApp\Models;

use App\Core\Models\Outlet;
use App\Models\User;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'outlet_id',
    'user_id',
    'direction',
    'phone',
    'message_type',
    'body',
    'driver',
    'status',
    'external_id',
    'error_message',
    'sent_at',
])]
class WhatsAppMessageLog extends Model
{
    protected $table = 'whatsapp_message_logs';

    protected function casts(): array
    {
        return [
            'sent_at' => 'datetime',
        ];
    }

    /** @return BelongsTo<Outlet, $this> */
    public function outlet(): BelongsTo
    {
        return $this->belongsTo(Outlet::class);
    }

    /** @return BelongsTo<User, $this> */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
