<?php

namespace App\Core\Http\Controllers;

use App\Core\Context\OutletContext;
use App\Core\Support\ModuleRegistry;
use App\Http\Controllers\Controller;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(OutletContext $outletContext, ModuleRegistry $registry): Response
    {
        $outlet = $outletContext->current();
        $modules = $registry->forOutlet($outlet);

        return Inertia::render('dashboard', [
            'modules' => $modules,
            'stats' => [
                'totalOutlets' => $outletContext->available()->count(),
                'enabledModulesCount' => collect($modules)->where('is_enabled', true)->count(),
                'registeredModulesCount' => count($modules),
                'activePosSlotsCount' => collect($modules)
                    ->where('is_enabled', true)
                    ->sum(fn (array $module): int => count($module['pos_slots'] ?? [])),
            ],
        ]);
    }
}
