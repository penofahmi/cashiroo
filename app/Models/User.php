<?php

namespace App\Models;

use App\Core\Models\Outlet;
use App\Core\Models\Role;
use Database\Factories\UserFactory;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Carbon;
use Laravel\Fortify\Contracts\PasskeyUser;
use Laravel\Fortify\PasskeyAuthenticatable;
use Laravel\Fortify\TwoFactorAuthenticatable;

/**
 * @property int $id
 * @property string $name
 * @property string $email
 * @property Carbon|null $email_verified_at
 * @property string $password
 * @property bool $is_super_admin
 * @property int|null $current_outlet_id
 * @property string|null $two_factor_secret
 * @property string|null $two_factor_recovery_codes
 * @property Carbon|null $two_factor_confirmed_at
 * @property string|null $remember_token
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['name', 'email', 'password', 'is_super_admin', 'current_outlet_id'])]
#[Hidden(['password', 'two_factor_secret', 'two_factor_recovery_codes', 'remember_token'])]
class User extends Authenticatable implements MustVerifyEmail, PasskeyUser
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable, PasskeyAuthenticatable, TwoFactorAuthenticatable;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'is_super_admin' => 'boolean',
            /* @chisel-2fa */
            'two_factor_confirmed_at' => 'datetime',
            /* @end-chisel-2fa */
        ];
    }

    /**
     * @return BelongsTo<Outlet, $this>
     */
    public function currentOutlet(): BelongsTo
    {
        return $this->belongsTo(Outlet::class, 'current_outlet_id');
    }

    /**
     * @return BelongsToMany<Outlet, $this>
     */
    public function outlets(): BelongsToMany
    {
        return $this->belongsToMany(Outlet::class, 'outlet_user')
            ->withPivot(['role_id', 'is_default'])
            ->withTimestamps();
    }

    public function roleForOutlet(?Outlet $outlet): ?Role
    {
        if (! $outlet) {
            return null;
        }

        $membership = $this->outlets()
            ->where('outlets.id', $outlet->id)
            ->first();

        if (! $membership || ! $membership->pivot?->role_id) {
            return null;
        }

        return Role::query()
            ->with('permissions')
            ->find($membership->pivot->role_id);
    }

    /**
     * @return list<string>
     */
    public function permissionsForOutlet(?Outlet $outlet): array
    {
        if ($this->is_super_admin) {
            return ['*'];
        }

        $role = $this->roleForOutlet($outlet);

        return $role ? $role->permissionKeys() : [];
    }

    public function hasOutletPermission(?Outlet $outlet, string $permission): bool
    {
        if ($this->is_super_admin) {
            return true;
        }

        $permissions = $this->permissionsForOutlet($outlet);

        return in_array('*', $permissions, true) || in_array($permission, $permissions, true);
    }
}
