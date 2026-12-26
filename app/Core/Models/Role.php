<?php

namespace App\Core\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'outlet_id',
    'slug',
    'name',
    'description',
    'is_system',
])]
class Role extends Model
{
    protected function casts(): array
    {
        return [
            'is_system' => 'boolean',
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
     * @return HasMany<RolePermission, $this>
     */
    public function permissions(): HasMany
    {
        return $this->hasMany(RolePermission::class);
    }

    /**
     * @return list<string>
     */
    public function permissionKeys(): array
    {
        if ($this->relationLoaded('permissions')) {
            return $this->permissions->pluck('permission_key')->values()->all();
        }

        return $this->permissions()->pluck('permission_key')->values()->all();
    }

    /**
     * @param  list<string>  $permissionKeys
     */
    public function syncPermissions(array $permissionKeys): void
    {
        $uniqueKeys = array_values(array_unique($permissionKeys));

        $this->permissions()->whereNotIn('permission_key', $uniqueKeys)->delete();

        $existing = $this->permissions()->pluck('permission_key')->all();
        $toInsert = array_diff($uniqueKeys, $existing);

        foreach ($toInsert as $key) {
            $this->permissions()->create(['permission_key' => $key]);
        }

        $this->unsetRelation('permissions');
    }

    public function hasPermission(string $permissionKey): bool
    {
        $keys = $this->permissionKeys();

        return in_array('*', $keys, true) || in_array($permissionKey, $keys, true);
    }
}
