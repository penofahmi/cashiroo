<?php

namespace App\Modules\Fnb\Models;

use App\Core\Models\Outlet;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'outlet_id',
    'code',
    'name',
    'area',
    'capacity',
    'status',
    'is_active',
])]
class FnbTable extends Model
{
    protected function casts(): array
    {
        return [
            'capacity' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    /** @return BelongsTo<Outlet, $this> */
    public function outlet(): BelongsTo
    {
        return $this->belongsTo(Outlet::class);
    }

    /** @return HasMany<FnbOrder, $this> */
    public function orders(): HasMany
    {
        return $this->hasMany(FnbOrder::class, 'fnb_table_id');
    }
}
