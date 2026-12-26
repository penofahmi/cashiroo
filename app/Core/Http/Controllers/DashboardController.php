<?php

namespace App\Core\Http\Controllers;

use App\Core\Context\OutletContext;
use App\Core\Contracts\WhatsAppDriverInterface;
use App\Core\Models\OutletNotification;
use App\Core\Models\Role;
use App\Core\Support\ModuleRegistry;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(
        Request $request,
        OutletContext $outletContext,
        ModuleRegistry $registry,
        WhatsAppDriverInterface $whatsAppDriver,
    ): Response {
        $user = $request->user();
        $outlet = $outletContext->current();
        $modules = $registry->forOutlet($outlet);

        $membersCount = $outlet ? $outlet->users()->count() : 0;
        $rolesCount = Role::query()
            ->where(function ($query) use ($outlet): void {
                $query->whereNull('outlet_id');

                if ($outlet) {
                    $query->orWhere('outlet_id', $outlet->id);
                }
            })
            ->count();

        $notificationsQuery = OutletNotification::query()->visibleFor($user, $outlet);
        $unreadNotificationsCount = (clone $notificationsQuery)->whereNull('read_at')->count();
        $recentNotifications = (clone $notificationsQuery)
            ->latest()
            ->limit(5)
            ->get()
            ->map(fn (OutletNotification $item): array => [
                'id' => $item->id,
                'category' => $item->category,
                'level' => $item->level,
                'title' => $item->title,
                'body' => $item->body,
                'action_url' => $item->action_url,
                'read_at' => $item->read_at?->toISOString(),
                'created_at_human' => $item->created_at?->diffForHumans(),
            ])
            ->values();

        $waHealth = $whatsAppDriver->healthCheck();

        return Inertia::render('dashboard', [
            'modules' => $modules,
            'stats' => [
                'totalOutlets' => $outletContext->available()->count(),
                'enabledModulesCount' => collect($modules)->where('is_enabled', true)->count(),
                'registeredModulesCount' => count($modules),
                'activePosSlotsCount' => collect($modules)
                    ->where('is_enabled', true)
                    ->sum(fn (array $module): int => count($module['pos_slots'] ?? [])),
                'membersCount' => $membersCount,
                'rolesCount' => $rolesCount,
                'unreadNotificationsCount' => $unreadNotificationsCount,
            ],
            'systemHealth' => [
                'databaseDriver' => (string) config('database.default'),
                'whatsappDriver' => $whatsAppDriver->driverName(),
                'whatsappStatus' => (string) ($waHealth['status'] ?? 'unknown'),
                'whatsappConnected' => (bool) ($waHealth['connected'] ?? false),
                'phpVersion' => PHP_VERSION,
                'laravelVersion' => app()->version(),
                'appEnv' => (string) config('app.env'),
            ],
            'recentNotifications' => $recentNotifications,
        ]);
    }
}
