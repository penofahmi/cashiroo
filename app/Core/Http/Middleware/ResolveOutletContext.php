<?php

namespace App\Core\Http\Middleware;

use App\Core\Context\OutletContext;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class ResolveOutletContext
{
    public function __construct(
        protected OutletContext $outletContext,
    ) {}

    public function handle(Request $request, Closure $next): Response
    {
        $this->outletContext->resolveForUser($request->user());

        return $next($request);
    }
}
