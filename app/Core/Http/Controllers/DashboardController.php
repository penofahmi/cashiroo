<?php

namespace App\Core\Http\Controllers;

use App\Core\Context\OutletContext;
use App\Core\Models\CashShift;
use App\Core\Models\Item;
use App\Core\Models\OutletNotification;
use App\Core\Models\Role;
use App\Core\Models\Transaction;
use App\Core\Support\ModuleRegistry;
use App\Http\Controllers\Controller;
use App\Modules\WhatsApp\Services\WhatsAppManager;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(
        Request $request,
        OutletContext $outletContext,
        ModuleRegistry $registry,
        WhatsAppManager $whatsAppManager,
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

        $todaySales = $outlet
            ? (float) Transaction::query()
                ->where('outlet_id', $outlet->id)
                ->where('status', 'completed')
                ->whereDate('transacted_at', today())
                ->sum('total_amount')
            : 0.0;

        $todayTransactionsCount = $outlet
            ? Transaction::query()
                ->where('outlet_id', $outlet->id)
                ->where('status', 'completed')
                ->whereDate('transacted_at', today())
                ->count()
            : 0;

        $lowStockCount = $outlet
            ? Item::query()
                ->where('outlet_id', $outlet->id)
                ->where('item_type', 'product')
                ->where('track_stock', true)
                ->whereColumn('stock_qty', '<=', 'min_stock')
                ->count()
            : 0;

        $hasOpenShift = $outlet
            ? CashShift::query()
                ->where('outlet_id', $outlet->id)
                ->where('status', 'open')
                ->exists()
            : false;

        // 7-day sales overview
        $startDate = now()->subDays(6)->startOfDay();
        $recentCompleted = $outlet
            ? Transaction::query()
                ->where('outlet_id', $outlet->id)
                ->where('status', 'completed')
                ->where('transacted_at', '>=', $startDate)
                ->get(['total_amount', 'transacted_at'])
            : collect();

        $dailyBuckets = [];

        for ($i = 6; $i >= 0; $i--) {
            $day = now()->subDays($i);
            $key = $day->toDateString();
            $dailyBuckets[$key] = [
                'date' => $key,
                'label' => $day->locale('id')->isoFormat('ddd, D/M'),
                'short_label' => $day->locale('id')->isoFormat('ddd'),
                'total' => 0.0,
                'count' => 0,
            ];
        }

        foreach ($recentCompleted as $tx) {
            $key = Carbon::parse($tx->transacted_at)->toDateString();

            if (isset($dailyBuckets[$key])) {
                $dailyBuckets[$key]['total'] = round($dailyBuckets[$key]['total'] + (float) $tx->total_amount, 2);
                $dailyBuckets[$key]['count']++;
            }
        }

        $weeklySales = array_values($dailyBuckets);

        $recentTransactions = $outlet
            ? Transaction::query()
                ->where('outlet_id', $outlet->id)
                ->with(['customer', 'payments'])
                ->latest('transacted_at')
                ->limit(5)
                ->get()
                ->map(fn (Transaction $tx): array => [
                    'id' => $tx->id,
                    'invoice_number' => $tx->invoice_number,
                    'customer_name' => $tx->customer?->name ?? 'Pelanggan Umum',
                    'total_amount' => $tx->total_amount,
                    'status' => $tx->status,
                    'payment_method' => $tx->payments->first()?->method ?? 'cash',
                    'transacted_at' => $tx->transacted_at?->format('d M H:i'),
                ])
                ->values()
            : collect();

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

        $waDriver = $whatsAppManager->driverForOutlet($outlet);
        $waHealth = $waDriver->healthCheck();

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
                'todaySales' => round($todaySales, 2),
                'todayTransactionsCount' => $todayTransactionsCount,
                'lowStockCount' => $lowStockCount,
                'hasOpenShift' => $hasOpenShift,
            ],
            'weeklySales' => $weeklySales,
            'recentTransactions' => $recentTransactions,
            'systemHealth' => [
                'databaseDriver' => (string) config('database.default'),
                'whatsappDriver' => $waDriver->driverName(),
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
