<?php

namespace App\Core\Models;

use App\Models\User;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'outlet_id',
    'user_id',
    'category',
    'level',
    'title',
    'body',
    'action_url',
    'read_at',
])]
class OutletNotification extends Model
{
    protected function casts(): array
    {
        return [
            'read_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<Outlet, $this>
     */
    public function outlet(): BelongsTo
    {
        return $this->belongsTo(Outlet::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @param  Builder<OutletNotification>  $query
     * @return Builder<OutletNotification>
     */
    public function scopeVisibleFor(Builder $query, ?User $user, ?Outlet $outlet): Builder
    {
        return $query
            ->where(function (Builder $q) use ($outlet): void {
                $q->whereNull('outlet_id');

                if ($outlet) {
                    $q->orWhere('outlet_id', $outlet->id);
                }
            })
            ->where(function (Builder $q) use ($user): void {
                $q->whereNull('user_id');

                if ($user) {
                    $q->orWhere('user_id', $user->id);
                }
            });
    }
}
