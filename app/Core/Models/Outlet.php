<?php

namespace App\Core\Models;

use App\Models\User;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

#[Fillable([
    'code',
    'name',
    'business_type',
    'phone',
    'address',
    'receipt_header',
    'receipt_footer',
    'settings',
    'is_active',
])]
class Outlet extends Model
{
    use SoftDeletes;

    protected function casts(): array
    {
        return [
            'settings' => 'array',
            'is_active' => 'boolean',
        ];
    }

    /**
     * @return HasMany<OutletModule, $this>
     */
    public function modules(): HasMany
    {
        return $this->hasMany(OutletModule::class);
    }

    /**
     * @return HasMany<Role, $this>
     */
    public function roles(): HasMany
    {
        return $this->hasMany(Role::class);
    }

    /**
     * @return BelongsToMany<User, $this>
     */
    public function users(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'outlet_user')
            ->withPivot(['role_id', 'is_default'])
            ->withTimestamps();
    }

    /**
     * @return list<string>
     */
    public function enabledModuleKeys(): array
    {
        return $this->modules
            ->where('is_enabled', true)
            ->pluck('module_key')
            ->values()
            ->all();
    }

    public function hasModule(string $moduleKey): bool
    {
        if ($this->relationLoaded('modules')) {
            return $this->modules->contains(
                fn (OutletModule $module): bool => $module->module_key === $moduleKey && $module->is_enabled,
            );
        }

        return $this->modules()
            ->where('module_key', $moduleKey)
            ->where('is_enabled', true)
            ->exists();
    }
}
