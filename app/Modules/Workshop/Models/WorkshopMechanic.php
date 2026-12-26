<?php

namespace App\Modules\Workshop\Models;

use App\Core\Models\Outlet;
use App\Models\User;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'outlet_id',
    'user_id',
    'name',
    'phone',
    'specialty',
    'commission_percent',
    'is_active',
])]
class WorkshopMechanic extends Model
{
    protected function casts(): array
    {
        return [
            'commission_percent' => 'float',
            'is_active' => 'boolean',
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

    /** @return HasMany<WorkshopWorkOrder, $this> */
    public function workOrders(): HasMany
    {
        return $this->hasMany(WorkshopWorkOrder::class, 'mechanic_id');
    }
}
