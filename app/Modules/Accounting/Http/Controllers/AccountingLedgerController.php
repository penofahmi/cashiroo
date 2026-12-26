<?php

namespace App\Modules\Accounting\Http\Controllers;

use App\Core\Context\OutletContext;
use App\Http\Controllers\Controller;
use App\Modules\Accounting\Models\AccountingAccount;
use App\Modules\Accounting\Models\JournalEntryLine;
use App\Modules\Accounting\Services\AccountingService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AccountingLedgerController extends Controller
{
    public function index(Request $request, OutletContext $outletContext, AccountingService $accountingService): Response
    {
        $outlet = $outletContext->current();
        $from = $request->string('from')->toString() ?: now()->startOfMonth()->toDateString();
        $to = $request->string('to')->toString() ?: now()->toDateString();
        $selectedAccountId = $request->integer('account_id') ?: null;

        if (! $outlet) {
            return Inertia::render('modules/accounting/ledger', [
                'filters' => ['from' => $from, 'to' => $to, 'account_id' => $selectedAccountId],
                'accounts' => [],
                'ledgerRows' => [],
                'trialBalance' => null,
                'balanceSheet' => null,
            ]);
        }

        $accountingService->ensureDefaultCoa($outlet);

        $accounts = AccountingAccount::query()
            ->where('outlet_id', $outlet->id)
            ->orderBy('code')
            ->get();

        if (! $selectedAccountId && $accounts->isNotEmpty()) {
            $selectedAccountId = $accounts->first()->id;
        }

        $selectedAccount = $accounts->firstWhere('id', $selectedAccountId);

        // 1. General Ledger (Buku Besar) for selected account in [from..to]
        $ledgerRows = [];

        if ($selectedAccount) {
            $lines = JournalEntryLine::query()
                ->where('accounting_account_id', $selectedAccount->id)
                ->whereHas('entry', fn ($q) => $q->where('outlet_id', $outlet->id)->whereBetween('entry_date', [$from, $to]))
                ->with('entry')
                ->get()
                ->sortBy(fn (JournalEntryLine $line): string => ($line->entry?->entry_date?->format('Y-m-d') ?? '').'-'.str_pad((string) $line->journal_entry_id, 10, '0', STR_PAD_LEFT));

            $running = 0.0;

            foreach ($lines as $line) {
                $delta = $selectedAccount->normal_balance === 'debit'
                    ? $line->debit - $line->credit
                    : $line->credit - $line->debit;
                $running = round($running + $delta, 2);

                $ledgerRows[] = [
                    'id' => $line->id,
                    'entry_date' => $line->entry?->entry_date?->format('Y-m-d'),
                    'entry_number' => $line->entry?->entry_number ?? '-',
                    'description' => $line->description ?: ($line->entry?->description ?? '-'),
                    'debit' => $line->debit,
                    'credit' => $line->credit,
                    'running_balance' => $running,
                ];
            }
        }

        // 2. Trial Balance (Neraca Saldo) up to $to
        $sumsUpTo = JournalEntryLine::query()
            ->selectRaw('accounting_account_id, COALESCE(SUM(debit), 0) as sum_debit, COALESCE(SUM(credit), 0) as sum_credit')
            ->whereHas('entry', fn ($q) => $q->where('outlet_id', $outlet->id)->where('entry_date', '<=', $to))
            ->groupBy('accounting_account_id')
            ->get()
            ->keyBy('accounting_account_id');

        $trialRows = [];
        $totalTrialDebit = 0.0;
        $totalTrialCredit = 0.0;

        $assets = [];
        $liabilities = [];
        $equities = [];
        $revenueNet = 0.0;
        $expenseNet = 0.0;

        foreach ($accounts as $acc) {
            $agg = $sumsUpTo->get($acc->id);
            $debit = round((float) ($agg->sum_debit ?? 0), 2);
            $credit = round((float) ($agg->sum_credit ?? 0), 2);

            $net = round($debit - $credit, 2);
            $endingDebit = $net > 0 ? $net : 0.0;
            $endingCredit = $net < 0 ? abs($net) : 0.0;

            $totalTrialDebit = round($totalTrialDebit + $endingDebit, 2);
            $totalTrialCredit = round($totalTrialCredit + $endingCredit, 2);

            $normalBalanceVal = $acc->normal_balance === 'debit'
                ? round($debit - $credit, 2)
                : round($credit - $debit, 2);

            if ($debit > 0 || $credit > 0) {
                $trialRows[] = [
                    'id' => $acc->id,
                    'code' => $acc->code,
                    'name' => $acc->name,
                    'type' => $acc->type,
                    'total_debit' => $debit,
                    'total_credit' => $credit,
                    'ending_debit' => $endingDebit,
                    'ending_credit' => $endingCredit,
                ];
            }

            if ($acc->type === 'asset' && abs($normalBalanceVal) > 0.001) {
                $assets[] = ['code' => $acc->code, 'name' => $acc->name, 'balance' => $normalBalanceVal];
            } elseif ($acc->type === 'liability' && abs($normalBalanceVal) > 0.001) {
                $liabilities[] = ['code' => $acc->code, 'name' => $acc->name, 'balance' => $normalBalanceVal];
            } elseif ($acc->type === 'equity' && abs($normalBalanceVal) > 0.001) {
                $equities[] = ['code' => $acc->code, 'name' => $acc->name, 'balance' => $normalBalanceVal];
            } elseif ($acc->type === 'revenue') {
                $revenueNet = round($revenueNet + $normalBalanceVal, 2);
            } elseif ($acc->type === 'expense') {
                $expenseNet = round($expenseNet + $normalBalanceVal, 2);
            }
        }

        // 3. Balance Sheet (Neraca) as of $to
        $currentPeriodNetIncome = round($revenueNet - $expenseNet, 2);
        $totalAssets = round((float) collect($assets)->sum('balance'), 2);
        $totalLiabilities = round((float) collect($liabilities)->sum('balance'), 2);
        $totalEquityBase = round((float) collect($equities)->sum('balance'), 2);
        $totalEquityWithIncome = round($totalEquityBase + $currentPeriodNetIncome, 2);
        $totalLiabilitiesAndEquity = round($totalLiabilities + $totalEquityWithIncome, 2);

        return Inertia::render('modules/accounting/ledger', [
            'filters' => [
                'from' => $from,
                'to' => $to,
                'account_id' => $selectedAccountId,
            ],
            'accounts' => $accounts->map(fn ($acc): array => [
                'id' => $acc->id,
                'code' => $acc->code,
                'name' => $acc->name,
                'type' => $acc->type,
                'normal_balance' => $acc->normal_balance,
            ])->values(),
            'ledgerRows' => $ledgerRows,
            'trialBalance' => [
                'rows' => $trialRows,
                'total_debit' => $totalTrialDebit,
                'total_credit' => $totalTrialCredit,
                'is_balanced' => abs($totalTrialDebit - $totalTrialCredit) < 0.01,
            ],
            'balanceSheet' => [
                'as_of' => $to,
                'assets' => $assets,
                'liabilities' => $liabilities,
                'equities' => $equities,
                'current_period_net_income' => $currentPeriodNetIncome,
                'total_assets' => $totalAssets,
                'total_liabilities' => $totalLiabilities,
                'total_equity' => $totalEquityWithIncome,
                'total_liabilities_and_equity' => $totalLiabilitiesAndEquity,
                'is_balanced' => abs($totalAssets - $totalLiabilitiesAndEquity) < 0.01,
            ],
        ]);
    }
}
