<?php

namespace App\Modules\Fnb\Models;

use App\Core\Models\Outlet;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'outlet_id',
    'group_name',
    'name',
    'extra_price',
    'is_active',
])]
class FnbModifier extends Model
{
    protected function casts(): array
    {
        return [
            'extra_price' => 'float',
            'is_active' => 'boolean',
        ];
    }

    /** @return BelongsTo<Outlet, $this> */
    public function outlet(): BelongsTo
    {
        return $this->belongsTo(Outlet::class);
    }
}
