<?php

namespace App\Core\Http\Controllers;

use App\Core\Context\OutletContext;
use App\Core\Support\ModuleRegistry;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ModulePlaceholderController extends Controller
{
    public function __invoke(Request $request, string $section, OutletContext $outletContext, ModuleRegistry $registry): Response
    {
        $moduleKey = (string) $request->route('moduleKey');
        $module = $registry->get($moduleKey);

        if (! $module) {
            abort(404);
        }

        $outlet = $outletContext->current();
        $moduleState = collect($registry->forOutlet($outlet))->firstWhere('key', $moduleKey);

        return Inertia::render('core/modules/workspace', [
            'module' => $moduleState,
            'section' => $section,
        ]);
    }
}
