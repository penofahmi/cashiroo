<?php

namespace App\Http\Middleware;

use App\Core\Context\OutletContext;
use App\Core\Support\ModuleRegistry;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    public function __construct(
        protected OutletContext $outletContext,
        protected ModuleRegistry $moduleRegistry,
    ) {}

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();
        $currentOutlet = $this->outletContext->current();
        $availableOutlets = $this->outletContext->available();

        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'auth' => [
                'user' => $user,
            ],
            'cashiroo' => [
                'currentOutlet' => $currentOutlet ? [
                    'id' => $currentOutlet->id,
                    'code' => $currentOutlet->code,
                    'name' => $currentOutlet->name,
                    'business_type' => $currentOutlet->business_type,
                    'enabled_modules' => $currentOutlet->enabledModuleKeys(),
                ] : null,
                'outlets' => $availableOutlets->map(fn ($outlet) => [
                    'id' => $outlet->id,
                    'code' => $outlet->code,
                    'name' => $outlet->name,
                    'business_type' => $outlet->business_type,
                    'enabled_modules' => $outlet->enabledModuleKeys(),
                ])->values()->all(),
                'permissions' => $user ? $user->permissionsForOutlet($currentOutlet) : [],
                'moduleNavigation' => $this->moduleRegistry->navigationForUser($user, $currentOutlet),
                'businessTypes' => config('cashiroo.business_types', []),
            ],
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
            ],
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
        ];
    }
}
