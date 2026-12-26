<?php

namespace App\Core\Http\Controllers;

use App\Core\Context\OutletContext;
use App\Core\Models\Outlet;
use App\Core\Models\OutletModule;
use App\Core\Models\OutletNotification;
use App\Core\Models\Role;
use App\Core\Support\ModuleRegistry;
use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class OutletController extends Controller
{
    public function index(Request $request, OutletContext $outletContext, ModuleRegistry $registry): Response
    {
        $currentOutlet = $outletContext->current();

        if ($currentOutlet && ! $request->user()?->hasOutletPermission($currentOutlet, 'core.outlets.manage')) {
            abort(403, 'Anda tidak memiliki izin [core.outlets.manage] pada outlet ini.');
        }

        $outlets = $outletContext->available()
            ->loadCount('users')
            ->map(fn (Outlet $outlet): array => [
                'id' => $outlet->id,
                'code' => $outlet->code,
                'name' => $outlet->name,
                'business_type' => $outlet->business_type,
                'phone' => $outlet->phone,
                'address' => $outlet->address,
                'receipt_header' => $outlet->receipt_header,
                'receipt_footer' => $outlet->receipt_footer,
                'is_active' => $outlet->is_active,
                'users_count' => $outlet->users_count ?? 0,
                'enabled_modules' => $outlet->enabledModuleKeys(),
            ])
            ->values();

        return Inertia::render('core/outlets/index', [
            'outlets' => $outlets,
            'modules' => $registry->forOutlet(null),
            'businessTypes' => config('cashiroo.business_types', []),
        ]);
    }

    public function store(Request $request, OutletContext $outletContext, ModuleRegistry $registry): RedirectResponse
    {
        $currentOutlet = $outletContext->current();

        if ($currentOutlet && ! $request->user()?->hasOutletPermission($currentOutlet, 'core.outlets.manage')) {
            abort(403, 'Anda tidak memiliki izin [core.outlets.manage] pada outlet ini.');
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'code' => ['nullable', 'string', 'max:60', 'alpha_dash', Rule::unique('outlets', 'code')],
            'business_type' => ['required', 'string', 'max:50'],
            'phone' => ['nullable', 'string', 'max:30'],
            'address' => ['nullable', 'string', 'max:500'],
            'receipt_header' => ['nullable', 'string', 'max:255'],
            'receipt_footer' => ['nullable', 'string', 'max:255'],
            'enabled_modules' => ['nullable', 'array'],
            'enabled_modules.*' => ['string', Rule::in($registry->keys())],
        ]);

        $user = $request->user();

        DB::transaction(function () use ($validated, $user, $registry): void {
            $baseCode = Str::slug(($validated['code'] ?? '') ?: $validated['name']);
            $code = $baseCode;
            $suffix = 1;

            while (Outlet::withTrashed()->where('code', $code)->exists()) {
                $code = "{$baseCode}-{$suffix}";
                $suffix++;
            }

            $outlet = Outlet::query()->create([
                'code' => $code,
                'name' => $validated['name'],
                'business_type' => $validated['business_type'],
                'phone' => $validated['phone'] ?? null,
                'address' => $validated['address'] ?? null,
                'receipt_header' => $validated['receipt_header'] ?? null,
                'receipt_footer' => $validated['receipt_footer'] ?? null,
                'is_active' => true,
            ]);

            $enabledKeys = $validated['enabled_modules']
                ?? $registry->recommendedForBusinessType($validated['business_type']);

            foreach ($registry->all() as $module) {
                $isEnabled = in_array($module->key(), $enabledKeys, true);

                OutletModule::query()->create([
                    'outlet_id' => $outlet->id,
                    'module_key' => $module->key(),
                    'is_enabled' => $isEnabled,
                    'config' => $module->defaultConfig(),
                    'enabled_at' => $isEnabled ? now() : null,
                ]);
            }

            if ($user) {
                $ownerRole = Role::query()
                    ->whereNull('outlet_id')
                    ->where('slug', 'owner')
                    ->first();

                if (! $ownerRole) {
                    $ownerRole = Role::query()->create([
                        'outlet_id' => null,
                        'slug' => 'owner',
                        'name' => 'Owner',
                        'description' => 'Akses penuh ke seluruh outlet dan modul.',
                        'is_system' => true,
                    ]);
                    $ownerRole->syncPermissions(['*']);
                }

                $user->outlets()->syncWithoutDetaching([
                    $outlet->id => [
                        'role_id' => $ownerRole->id,
                        'is_default' => $user->current_outlet_id === null,
                    ],
                ]);

                $user->forceFill(['current_outlet_id' => $outlet->id])->save();
            }

            OutletNotification::query()->create([
                'outlet_id' => $outlet->id,
                'category' => 'system',
                'level' => 'success',
                'title' => "Outlet {$outlet->name} siap digunakan",
                'body' => 'Outlet baru berhasil dibuat bersama konfigurasi modul awal. Kamu dapat mengatur modul atau menambahkan anggota outlet kapan saja.',
                'action_url' => '/modules',
            ]);
        });

        return back()->with('success', 'Outlet baru berhasil dibuat dan diaktifkan.');
    }

    public function update(Request $request, Outlet $outlet, OutletContext $outletContext): RedirectResponse
    {
        if (! $outletContext->available()->contains('id', $outlet->id)) {
            abort(403, 'Anda tidak memiliki akses ke outlet ini.');
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'business_type' => ['required', 'string', 'max:50'],
            'phone' => ['nullable', 'string', 'max:30'],
            'address' => ['nullable', 'string', 'max:500'],
            'receipt_header' => ['nullable', 'string', 'max:255'],
            'receipt_footer' => ['nullable', 'string', 'max:255'],
        ]);

        $outlet->update($validated);

        return back()->with('success', "Profil outlet {$outlet->name} berhasil diperbarui.");
    }

    public function switch(Request $request, OutletContext $outletContext): RedirectResponse
    {
        $validated = $request->validate([
            'outlet_id' => ['required', 'integer', 'exists:outlets,id'],
        ]);

        $targetOutlet = $outletContext->available()->firstWhere('id', (int) $validated['outlet_id']);

        if (! $targetOutlet) {
            abort(403, 'Anda tidak terdaftar di outlet yang dipilih.');
        }

        $request->user()?->forceFill([
            'current_outlet_id' => $targetOutlet->id,
        ])->save();

        return back()->with('success', "Berpindah ke outlet {$targetOutlet->name}.");
    }
}
