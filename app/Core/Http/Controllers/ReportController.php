<?php

namespace App\Core\Http\Controllers;

use App\Core\Context\OutletContext;
use App\Core\Models\CashMovement;
use App\Core\Models\Transaction;
use App\Core\Models\TransactionItem;
use App\Core\Models\TransactionPayment;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class ReportController extends Controller
{
    public function index(Request $request, OutletContext $outletContext): Response
    {
        $outlet = $outletContext->current();

        $fromDate = $request->string('from')->toString() ?: now()->startOfMonth()->toDateString();
        $toDate = $request->string('to')->toString() ?: now()->toDateString();

        $from = Carbon::parse($fromDate)->startOfDay();
        $to = Carbon::parse($toDate)->endOfDay();

        $summary = [
            'transactionsCount' => 0,
            'voidedCount' => 0,
            'grossSales' => 0.0,
            'totalDiscount' => 0.0,
            'totalCogs' => 0.0,
            'grossProfit' => 0.0,
            'operationalExpenses' => 0.0,
            'estimatedNetProfit' => 0.0,
        ];

        $paymentBreakdown = [];
        $topItems = [];

        if ($outlet) {
            $completedTxQuery = Transaction::query()
                ->where('outlet_id', $outlet->id)
                ->where('status', 'completed')
                ->whereBetween('transacted_at', [$from, $to]);

            $completedIds = (clone $completedTxQuery)->pluck('id');

            $grossSales = (float) (clone $completedTxQuery)->sum('total_amount');
            $totalDiscount = (float) (clone $completedTxQuery)->sum('discount_amount');
            $transactionsCount = $completedIds->count();

            $voidedCount = Transaction::query()
                ->where('outlet_id', $outlet->id)
                ->where('status', 'voided')
                ->whereBetween('transacted_at', [$from, $to])
                ->count();

            $totalCogs = (float) TransactionItem::query()
                ->whereIn('transaction_id', $completedIds)
                ->selectRaw('COALESCE(SUM(quantity * unit_cost), 0) as cogs')
                ->value('cogs');

            $operationalExpenses = (float) CashMovement::query()
                ->where('outlet_id', $outlet->id)
                ->where('type', 'out')
                ->whereBetween('happened_at', [$from, $to])
                ->sum('amount');

            $grossProfit = round($grossSales - $totalCogs, 2);
            $estimatedNetProfit = round($grossProfit - $operationalExpenses, 2);

            $summary = [
                'transactionsCount' => $transactionsCount,
                'voidedCount' => $voidedCount,
                'grossSales' => round($grossSales, 2),
                'totalDiscount' => round($totalDiscount, 2),
                'totalCogs' => round($totalCogs, 2),
                'grossProfit' => $grossProfit,
                'operationalExpenses' => round($operationalExpenses, 2),
                'estimatedNetProfit' => $estimatedNetProfit,
            ];

            $paymentBreakdown = TransactionPayment::query()
                ->whereIn('transaction_id', $completedIds)
                ->selectRaw('method, COUNT(*) as count, COALESCE(SUM(amount), 0) as total')
                ->groupBy('method')
                ->get()
                ->map(fn ($row): array => [
                    'method' => (string) $row->method,
                    'count' => (int) $row->count,
                    'total' => round((float) $row->total, 2),
                ])
                ->values()
                ->all();

            $topItems = TransactionItem::query()
                ->whereIn('transaction_id', $completedIds)
                ->selectRaw('item_name, unit, COALESCE(SUM(quantity), 0) as qty, COALESCE(SUM(subtotal), 0) as revenue')
                ->groupBy('item_name', 'unit')
                ->orderByDesc('revenue')
                ->limit(10)
                ->get()
                ->map(fn ($row): array => [
                    'item_name' => (string) $row->item_name,
                    'unit' => (string) $row->unit,
                    'qty' => round((float) $row->qty, 3),
                    'revenue' => round((float) $row->revenue, 2),
                ])
                ->values()
                ->all();
        }

        $disk = Storage::disk('local');
        $backups = collect($disk->exists('backups') ? $disk->files('backups') : [])
            ->filter(fn (string $path): bool => str_ends_with($path, '.json'))
            ->sortDesc()
            ->take(10)
            ->map(fn (string $path): array => [
                'filename' => basename($path),
                'size_kb' => round($disk->size($path) / 1024, 1),
                'created_at' => Carbon::createFromTimestamp($disk->lastModified($path))->format('d M Y H:i'),
            ])
            ->values()
            ->all();

        return Inertia::render('core/reports/index', [
            'filters' => [
                'from' => $fromDate,
                'to' => $toDate,
            ],
            'summary' => $summary,
            'paymentBreakdown' => $paymentBreakdown,
            'topItems' => $topItems,
            'backups' => $backups,
        ]);
    }
}
