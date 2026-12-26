<?php

namespace App\Core\Http\Controllers;

use App\Core\Context\OutletContext;
use App\Core\Models\Role;
use App\Core\Support\ModuleRegistry;
use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class RoleController extends Controller
{
    public function index(OutletContext $outletContext, ModuleRegistry $registry): Response
    {
        $outlet = $outletContext->current();

        $roles = Role::query()
            ->with('permissions')
            ->where(function ($query) use ($outlet): void {
                $query->whereNull('outlet_id');

                if ($outlet) {
                    $query->orWhere('outlet_id', $outlet->id);
                }
            })
            ->orderByDesc('is_system')
            ->orderBy('name')
            ->get()
            ->map(fn (Role $role): array => [
                'id' => $role->id,
                'outlet_id' => $role->outlet_id,
                'slug' => $role->slug,
                'name' => $role->name,
                'description' => $role->description,
                'is_system' => $role->is_system,
                'permissions' => $role->permissionKeys(),
            ])
            ->values();

        $members = $outlet
            ? $outlet->users()
                ->orderBy('users.name')
                ->get()
                ->map(fn (User $member): array => [
                    'id' => $member->id,
                    'name' => $member->name,
                    'email' => $member->email,
                    'is_super_admin' => $member->is_super_admin,
                    'role_id' => $member->pivot?->role_id,
                ])
                ->values()
            : collect();

        return Inertia::render('core/roles/index', [
            'roles' => $roles,
            'members' => $members,
            'permissionGroups' => $registry->permissionGroupsForOutlet($outlet, onlyEnabled: true),
            'allPermissionGroups' => $registry->permissionGroupsForOutlet($outlet, onlyEnabled: false),
        ]);
    }

    public function store(Request $request, OutletContext $outletContext, ModuleRegistry $registry): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet) {
            return back()->with('error', 'Pilih atau buat outlet terlebih dahulu.');
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:80'],
            'description' => ['nullable', 'string', 'max:255'],
            'permissions' => ['required', 'array', 'min:1'],
            'permissions.*' => ['string', Rule::in($registry->allValidPermissionKeys())],
        ]);

        $baseSlug = Str::slug($validated['name']);
        $slug = $baseSlug;
        $counter = 1;

        while (Role::query()->where('outlet_id', $outlet->id)->where('slug', $slug)->exists()) {
            $slug = "{$baseSlug}-{$counter}";
            $counter++;
        }

        $role = Role::query()->create([
            'outlet_id' => $outlet->id,
            'slug' => $slug,
            'name' => $validated['name'],
            'description' => $validated['description'] ?? null,
            'is_system' => false,
        ]);

        $role->syncPermissions($validated['permissions']);

        return back()->with('success', "Role {$role->name} berhasil ditambahkan.");
    }

    public function update(Request $request, Role $role, OutletContext $outletContext, ModuleRegistry $registry): RedirectResponse
    {
        $outlet = $outletContext->current();

        if ($role->slug === 'owner' && $role->is_system) {
            return back()->with('error', 'Role sistem Owner memiliki akses penuh dan tidak perlu diubah.');
        }

        if ($role->outlet_id !== null && $role->outlet_id !== $outlet?->id) {
            abort(403, 'Role ini bukan milik outlet aktif.');
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:80'],
            'description' => ['nullable', 'string', 'max:255'],
            'permissions' => ['required', 'array'],
            'permissions.*' => ['string', Rule::in($registry->allValidPermissionKeys())],
        ]);

        $role->update([
            'name' => $validated['name'],
            'description' => $validated['description'] ?? null,
        ]);

        $role->syncPermissions($validated['permissions']);

        return back()->with('success', "Role {$role->name} berhasil diperbarui.");
    }

    public function destroy(Role $role, OutletContext $outletContext): RedirectResponse
    {
        $outlet = $outletContext->current();

        if ($role->is_system) {
            return back()->with('error', 'Role bawaan sistem tidak dapat dihapus.');
        }

        if ($role->outlet_id !== $outlet?->id) {
            abort(403, 'Role ini bukan milik outlet aktif.');
        }

        $role->delete();

        return back()->with('success', "Role {$role->name} berhasil dihapus.");
    }

    public function assignMember(Request $request, OutletContext $outletContext): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet) {
            return back()->with('error', 'Pilih atau buat outlet terlebih dahulu.');
        }

        $validated = $request->validate([
            'email' => ['required', 'email', 'exists:users,email'],
            'role_id' => ['required', 'integer', 'exists:roles,id'],
        ]);

        $role = Role::query()->findOrFail($validated['role_id']);

        if ($role->outlet_id !== null && $role->outlet_id !== $outlet->id) {
            abort(403, 'Role tidak berlaku untuk outlet ini.');
        }

        $member = User::query()->where('email', $validated['email'])->firstOrFail();

        $outlet->users()->syncWithoutDetaching([
            $member->id => [
                'role_id' => $role->id,
                'is_default' => $member->current_outlet_id === null,
            ],
        ]);

        $outlet->users()->updateExistingPivot($member->id, [
            'role_id' => $role->id,
        ]);

        if (! $member->current_outlet_id) {
            $member->forceFill(['current_outlet_id' => $outlet->id])->save();
        }

        return back()->with('success', "Akses {$member->name} diperbarui sebagai {$role->name}.");
    }
}
