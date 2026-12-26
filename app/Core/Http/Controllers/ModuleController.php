<?php

namespace App\Core\Http\Controllers;

use App\Core\Context\OutletContext;
use App\Core\Models\OutletModule;
use App\Core\Models\OutletNotification;
use App\Core\Support\AuditLogger;
use App\Core\Support\ModuleRegistry;
use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ModuleController extends Controller
{
    public function index(OutletContext $outletContext, ModuleRegistry $registry): Response
    {
        $outlet = $outletContext->current();

        return Inertia::render('core/modules/index', [
            'modules' => $registry->forOutlet($outlet),
        ]);
    }

    public function toggle(Request $request, string $moduleKey, OutletContext $outletContext, ModuleRegistry $registry): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet) {
            return back()->with('error', 'Pilih atau buat outlet terlebih dahulu.');
        }

        $module = $registry->get($moduleKey);

        if (! $module) {
            abort(404, "Modul [{$moduleKey}] tidak ditemukan.");
        }

        $validated = $request->validate([
            'is_enabled' => ['required', 'boolean'],
        ]);

        $enable = (bool) $validated['is_enabled'];

        if ($enable) {
            foreach ($module->dependencies() as $dependencyKey) {
                if (! $outlet->hasModule($dependencyKey)) {
                    $depName = $registry->get($dependencyKey)?->name() ?? $dependencyKey;

                    return back()->with('error', "Aktifkan modul [{$depName}] terlebih dahulu sebelum mengaktifkan {$module->name()}.");
                }
            }
        } else {
            foreach ($registry->all() as $otherModule) {
                if (in_array($moduleKey, $otherModule->dependencies(), true) && $outlet->hasModule($otherModule->key())) {
                    return back()->with('error', "Nonaktifkan modul [{$otherModule->name()}] terlebih dahulu karena bergantung pada {$module->name()}.");
                }
            }
        }

        $record = OutletModule::query()->firstOrNew([
            'outlet_id' => $outlet->id,
            'module_key' => $moduleKey,
        ]);

        $record->fill([
            'is_enabled' => $enable,
            'config' => array_merge($module->defaultConfig(), $record->config ?? []),
            'enabled_at' => $enable ? now() : $record->enabled_at,
        ])->save();

        $statusLabel = $enable ? 'diaktifkan' : 'dinonaktifkan';

        OutletNotification::query()->create([
            'outlet_id' => $outlet->id,
            'category' => 'module',
            'level' => $enable ? 'success' : 'info',
            'title' => "Modul {$module->name()} {$statusLabel}",
            'body' => "Modul {$module->name()} baru saja {$statusLabel} untuk outlet {$outlet->name}. Menu sidebar dan izin role telah disesuaikan.",
            'action_url' => '/modules',
        ]);

        AuditLogger::record(
            action: 'module.toggle',
            description: "Modul {$module->name()} {$statusLabel} pada outlet {$outlet->name}",
            outlet: $outlet,
            user: $request->user(),
            moduleKey: $moduleKey,
            properties: ['module_key' => $moduleKey, 'is_enabled' => $enable],
        );

        return back()->with('success', "Modul {$module->name()} berhasil {$statusLabel} untuk {$outlet->name}.");
    }
}
