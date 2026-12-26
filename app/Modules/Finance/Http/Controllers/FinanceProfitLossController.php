<?php

namespace App\Modules\Finance\Http\Controllers;

use App\Core\Context\OutletContext;
use App\Core\Models\CashMovement;
use App\Core\Models\Transaction;
use App\Core\Models\TransactionItem;
use App\Http\Controllers\Controller;
use App\Modules\Finance\Models\FinanceTransaction;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class FinanceProfitLossController extends Controller
{
    public function index(Request $request, OutletContext $outletContext): Response
    {
        $outlet = $outletContext->current();
        $from = $request->string('from')->toString() ?: now()->startOfMonth()->toDateString();
        $to = $request->string('to')->toString() ?: now()->toDateString();

        $fromAt = Carbon::parse($from)->startOfDay();
        $toAt = Carbon::parse($to)->endOfDay();

        if (! $outlet) {
            return Inertia::render('modules/finance/profit-loss', [
                'filters' => ['from' => $from, 'to' => $to],
                'report' => null,
            ]);
        }

        $completedTxQuery = Transaction::query()
            ->where('outlet_id', $outlet->id)
            ->where('status', 'completed')
            ->whereBetween('transacted_at', [$fromAt, $toAt]);

        $posTransactionsCount = (clone $completedTxQuery)->count();
        $posRevenue = round((float) (clone $completedTxQuery)->sum('total_amount'), 2);
        $txIds = (clone $completedTxQuery)->pluck('id');

        $posCogs = $txIds->isNotEmpty()
            ? round((float) TransactionItem::query()
                ->whereIn('transaction_id', $txIds)
                ->selectRaw('COALESCE(SUM(quantity * unit_cost), 0) as total_cogs')
                ->value('total_cogs'), 2)
            : 0.0;

        $grossProfit = round($posRevenue - $posCogs, 2);

        $financeIn = FinanceTransaction::query()
            ->where('outlet_id', $outlet->id)
            ->where('type', 'in')
            ->whereBetween('transacted_at', [$fromAt, $toAt])
            ->get();

        $financeOut = FinanceTransaction::query()
            ->where('outlet_id', $outlet->id)
            ->where('type', 'out')
            ->whereBetween('transacted_at', [$fromAt, $toAt])
            ->get();

        $shiftOut = CashMovement::query()
            ->where('outlet_id', $outlet->id)
            ->where('type', 'out')
            ->whereBetween('happened_at', [$fromAt, $toAt])
            ->get();

        $otherIncome = round((float) $financeIn->sum('amount'), 2);
        $financeExpenses = round((float) $financeOut->sum('amount'), 2);
        $shiftExpenses = round((float) $shiftOut->sum('amount'), 2);
        $totalExpenses = round($financeExpenses + $shiftExpenses, 2);
        $netProfit = round($grossProfit + $otherIncome - $totalExpenses, 2);

        $grossMargin = $posRevenue > 0 ? round(($grossProfit / $posRevenue) * 100, 1) : 0.0;
        $totalRevenue = round($posRevenue + $otherIncome, 2);
        $netMargin = $totalRevenue > 0 ? round(($netProfit / $totalRevenue) * 100, 1) : 0.0;

        $incomeBreakdown = $financeIn
            ->groupBy('category')
            ->map(fn ($group, $category): array => [
                'category' => (string) $category,
                'amount' => round((float) $group->sum('amount'), 2),
                'count' => $group->count(),
            ])
            ->values()
            ->all();

        $expenseBuckets = [];

        foreach ($financeOut as $row) {
            $key = $row->category;
            $expenseBuckets[$key] = ($expenseBuckets[$key] ?? 0.0) + $row->amount;
        }

        foreach ($shiftOut as $row) {
            $key = 'Kas Shift: '.($row->category ?: 'Operasional');
            $expenseBuckets[$key] = ($expenseBuckets[$key] ?? 0.0) + $row->amount;
        }

        $expenseBreakdown = collect($expenseBuckets)
            ->map(fn (float $amount, string $category): array => [
                'category' => $category,
                'amount' => round($amount, 2),
            ])
            ->sortByDesc('amount')
            ->values()
            ->all();

        return Inertia::render('modules/finance/profit-loss', [
            'filters' => ['from' => $from, 'to' => $to],
            'report' => [
                'pos_transactions_count' => $posTransactionsCount,
                'pos_revenue' => $posRevenue,
                'pos_cogs' => $posCogs,
                'gross_profit' => $grossProfit,
                'gross_margin_percent' => $grossMargin,
                'other_income' => $otherIncome,
                'shift_expenses' => $shiftExpenses,
                'finance_expenses' => $financeExpenses,
                'total_expenses' => $totalExpenses,
                'net_profit' => $netProfit,
                'net_margin_percent' => $netMargin,
                'income_breakdown' => $incomeBreakdown,
                'expense_breakdown' => $expenseBreakdown,
            ],
        ]);
    }
}
