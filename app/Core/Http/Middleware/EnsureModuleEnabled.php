<?php

namespace App\Core\Http\Middleware;

use App\Core\Context\OutletContext;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureModuleEnabled
{
    public function __construct(
        protected OutletContext $outletContext,
    ) {}

    public function handle(Request $request, Closure $next, string $moduleKey): Response
    {
        $outlet = $this->outletContext->current() ?? $this->outletContext->resolveForUser($request->user());

        if (! $outlet || ! $outlet->hasModule($moduleKey)) {
            abort(403, "Modul [{$moduleKey}] tidak aktif pada outlet ini.");
        }

        return $next($request);
    }
}
