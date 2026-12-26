<?php

namespace App\Core\Http\Middleware;

use App\Core\Context\OutletContext;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureOutletPermission
{
    public function __construct(
        protected OutletContext $outletContext,
    ) {}

    public function handle(Request $request, Closure $next, string $permission): Response
    {
        $user = $request->user();
        $outlet = $this->outletContext->current() ?? $this->outletContext->resolveForUser($user);

        if (! $user || ! $outlet || ! $user->hasOutletPermission($outlet, $permission)) {
            abort(403, "Anda tidak memiliki izin [{$permission}] pada outlet ini.");
        }

        return $next($request);
    }
}
