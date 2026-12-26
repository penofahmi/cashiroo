<?php

namespace App\Modules\Finance\Http\Controllers;

use App\Core\Context\OutletContext;
use App\Core\Models\Customer;
use App\Core\Models\Supplier;
use App\Core\Support\AuditLogger;
use App\Http\Controllers\Controller;
use App\Modules\Finance\Models\FinanceAccount;
use App\Modules\Finance\Models\FinanceDebt;
use App\Modules\Finance\Models\FinanceTransaction;
use App\Modules\Finance\Services\FinanceService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class FinanceCashflowController extends Controller
{
    public function index(Request $request, OutletContext $outletContext, FinanceService $financeService): Response
    {
        $outlet = $outletContext->current();
        $typeFilter = $request->string('type')->toString() ?: 'all';

        if ($outlet) {
            $financeService->ensureDefaultAccounts($outlet);
        }

        $accounts = $outlet
            ? FinanceAccount::query()
                ->where('outlet_id', $outlet->id)
                ->orderByDesc('is_default')
                ->orderBy('code')
                ->get()
                ->map(fn (FinanceAccount $acc): array => [
                    'id' => $acc->id,
                    'code' => $acc->code,
                    'name' => $acc->name,
                    'account_type' => $acc->account_type,
                    'account_number' => $acc->account_number,
                    'opening_balance' => $acc->opening_balance,
                    'current_balance' => $acc->current_balance,
                    'is_default' => $acc->is_default,
                ])
                ->values()
            : collect();

        $transactions = $outlet
            ? FinanceTransaction::query()
                ->where('outlet_id', $outlet->id)
                ->with(['account', 'targetAccount', 'user'])
                ->when(in_array($typeFilter, ['in', 'out', 'transfer'], true), fn ($q) => $q->where('type', $typeFilter))
                ->latest('transacted_at')
                ->limit(50)
                ->get()
                ->map(fn (FinanceTransaction $tx): array => [
                    'id' => $tx->id,
                    'reference_number' => $tx->reference_number,
                    'type' => $tx->type,
                    'category' => $tx->category,
                    'amount' => $tx->amount,
                    'account_name' => $tx->account?->name ?? '-',
                    'target_account_name' => $tx->targetAccount?->name,
                    'description' => $tx->description,
                    'transacted_at' => $tx->transacted_at?->format('d M Y H:i'),
                    'user_name' => $tx->user?->name ?? 'Sistem',
                ])
                ->values()
            : collect();

        $debts = $outlet
            ? FinanceDebt::query()
                ->where('outlet_id', $outlet->id)
                ->orderByRaw("CASE WHEN status = 'paid' THEN 1 ELSE 0 END")
                ->orderBy('due_date')
                ->latest()
                ->limit(40)
                ->get()
                ->map(fn (FinanceDebt $debt): array => [
                    'id' => $debt->id,
                    'code' => $debt->code,
                    'debt_type' => $debt->debt_type,
                    'party_name' => $debt->party_name,
                    'total_amount' => $debt->total_amount,
                    'paid_amount' => $debt->paid_amount,
                    'remaining_amount' => $debt->remaining_amount,
                    'due_date' => $debt->due_date?->format('Y-m-d'),
                    'status' => $debt->status,
                    'notes' => $debt->notes,
                ])
                ->values()
            : collect();

        $monthStart = now()->startOfMonth();
        $totalInMonth = $outlet
            ? (float) FinanceTransaction::query()
                ->where('outlet_id', $outlet->id)
                ->where('type', 'in')
                ->where('transacted_at', '>=', $monthStart)
                ->sum('amount')
            : 0.0;

        $totalOutMonth = $outlet
            ? (float) FinanceTransaction::query()
                ->where('outlet_id', $outlet->id)
                ->where('type', 'out')
                ->where('transacted_at', '>=', $monthStart)
                ->sum('amount')
            : 0.0;

        $summary = [
            'totalBalance' => round((float) $accounts->sum('current_balance'), 2),
            'totalInMonth' => round($totalInMonth, 2),
            'totalOutMonth' => round($totalOutMonth, 2),
            'openPayable' => round((float) $debts->where('debt_type', 'payable')->where('status', '!=', 'paid')->sum('remaining_amount'), 2),
            'openReceivable' => round((float) $debts->where('debt_type', 'receivable')->where('status', '!=', 'paid')->sum('remaining_amount'), 2),
        ];

        $suppliers = $outlet
            ? Supplier::query()->where('outlet_id', $outlet->id)->orderBy('name')->get(['id', 'name'])
            : collect();
        $customers = $outlet
            ? Customer::query()->where('outlet_id', $outlet->id)->orderBy('name')->get(['id', 'name'])
            : collect();

        return Inertia::render('modules/finance/cashflow', [
            'accounts' => $accounts,
            'transactions' => $transactions,
            'debts' => $debts,
            'summary' => $summary,
            'suppliers' => $suppliers,
            'customers' => $customers,
            'filters' => ['type' => $typeFilter],
        ]);
    }

    public function storeAccount(Request $request, OutletContext $outletContext): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet) {
            return back()->with('error', 'Pilih outlet terlebih dahulu.');
        }

        $validated = $request->validate([
            'code' => [
                'required',
                'string',
                'max:30',
                Rule::unique('finance_accounts', 'code')->where('outlet_id', $outlet->id),
            ],
            'name' => ['required', 'string', 'max:120'],
            'account_type' => ['required', Rule::in(['cash', 'bank', 'ewallet', 'qris'])],
            'account_number' => ['nullable', 'string', 'max:60'],
            'opening_balance' => ['nullable', 'numeric'],
        ]);

        $opening = round((float) ($validated['opening_balance'] ?? 0), 2);

        $account = FinanceAccount::query()->create([
            'outlet_id' => $outlet->id,
            'code' => strtoupper(trim($validated['code'])),
            'name' => $validated['name'],
            'account_type' => $validated['account_type'],
            'account_number' => $validated['account_number'] ?? null,
            'opening_balance' => $opening,
            'current_balance' => $opening,
            'is_default' => false,
            'is_active' => true,
        ]);

        AuditLogger::record(
            action: 'finance.account.create',
            description: "Menambah dompet/rekening {$account->name} ({$account->code})",
            outlet: $outlet,
            user: $request->user(),
            moduleKey: 'finance',
            subject: $account,
        );

        return back()->with('success', "Dompet/rekening {$account->name} berhasil ditambahkan.");
    }

    public function destroyAccount(Request $request, FinanceAccount $account, OutletContext $outletContext): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet || $account->outlet_id !== $outlet->id) {
            abort(403);
        }

        if ($account->is_default) {
            return back()->with('error', 'Dompet default tidak dapat dihapus.');
        }

        if ($account->transactions()->exists()) {
            return back()->with('error', 'Dompet yang sudah memiliki riwayat mutasi tidak dapat dihapus.');
        }

        $name = $account->name;
        $account->delete();

        return back()->with('success', "Dompet {$name} dihapus.");
    }

    public function storeTransaction(Request $request, OutletContext $outletContext, FinanceService $financeService): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet) {
            return back()->with('error', 'Pilih outlet terlebih dahulu.');
        }

        $validated = $request->validate([
            'finance_account_id' => ['required', 'integer', Rule::exists('finance_accounts', 'id')->where('outlet_id', $outlet->id)],
            'target_account_id' => ['nullable', 'integer', Rule::exists('finance_accounts', 'id')->where('outlet_id', $outlet->id)],
            'type' => ['required', Rule::in(['in', 'out', 'transfer'])],
            'category' => ['required', 'string', 'max:80'],
            'amount' => ['required', 'numeric', 'gt:0'],
            'transacted_at' => ['nullable', 'date'],
            'description' => ['nullable', 'string', 'max:500'],
        ]);

        $tx = $financeService->recordTransaction($outlet, $validated, $request->user());

        AuditLogger::record(
            action: 'finance.transaction.create',
            description: "Mencatat mutasi {$tx->type} {$tx->category} sebesar Rp ".number_format($tx->amount, 0, ',', '.'),
            outlet: $outlet,
            user: $request->user(),
            moduleKey: 'finance',
            subject: $tx,
        );

        return back()->with('success', "Mutasi {$tx->reference_number} berhasil dicatat.");
    }

    public function storeDebt(Request $request, OutletContext $outletContext): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet) {
            return back()->with('error', 'Pilih outlet terlebih dahulu.');
        }

        $validated = $request->validate([
            'debt_type' => ['required', Rule::in(['payable', 'receivable'])],
            'party_name' => ['required', 'string', 'max:120'],
            'supplier_id' => ['nullable', 'integer', Rule::exists('suppliers', 'id')->where('outlet_id', $outlet->id)],
            'customer_id' => ['nullable', 'integer', Rule::exists('customers', 'id')->where('outlet_id', $outlet->id)],
            'total_amount' => ['required', 'numeric', 'gt:0'],
            'due_date' => ['nullable', 'date'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $total = round((float) $validated['total_amount'], 2);
        $prefix = $validated['debt_type'] === 'payable' ? 'HUT' : 'PIU';

        $debt = FinanceDebt::query()->create([
            'outlet_id' => $outlet->id,
            'supplier_id' => $validated['supplier_id'] ?? null,
            'customer_id' => $validated['customer_id'] ?? null,
            'user_id' => $request->user()?->id,
            'code' => "{$prefix}-".now()->format('Ymd-His').'-'.strtoupper(Str::random(3)),
            'debt_type' => $validated['debt_type'],
            'party_name' => $validated['party_name'],
            'total_amount' => $total,
            'paid_amount' => 0,
            'remaining_amount' => $total,
            'due_date' => $validated['due_date'] ?? null,
            'status' => 'open',
            'notes' => $validated['notes'] ?? null,
        ]);

        AuditLogger::record(
            action: 'finance.debt.create',
            description: "Mencatat {$debt->debt_type} {$debt->code} ({$debt->party_name})",
            outlet: $outlet,
            user: $request->user(),
            moduleKey: 'finance',
            subject: $debt,
        );

        return back()->with('success', "Catatan {$debt->code} berhasil disimpan.");
    }

    public function payDebt(Request $request, FinanceDebt $debt, OutletContext $outletContext, FinanceService $financeService): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet || $debt->outlet_id !== $outlet->id) {
            abort(403);
        }

        if ($debt->status === 'paid' || $debt->remaining_amount <= 0) {
            return back()->with('error', 'Hutang/piutang ini sudah lunas.');
        }

        $validated = $request->validate([
            'finance_account_id' => ['required', 'integer', Rule::exists('finance_accounts', 'id')->where('outlet_id', $outlet->id)],
            'amount' => ['required', 'numeric', 'gt:0', 'lte:'.$debt->remaining_amount],
            'notes' => ['nullable', 'string', 'max:300'],
        ]);

        $payAmount = round((float) $validated['amount'], 2);

        DB::transaction(function () use ($debt, $payAmount): void {
            $newPaid = round($debt->paid_amount + $payAmount, 2);
            $newRemaining = max(0, round($debt->total_amount - $newPaid, 2));

            $debt->update([
                'paid_amount' => $newPaid,
                'remaining_amount' => $newRemaining,
                'status' => $newRemaining <= 0.009 ? 'paid' : 'partial',
            ]);
        });

        $financeService->recordTransaction($outlet, [
            'finance_account_id' => (int) $validated['finance_account_id'],
            'type' => $debt->debt_type === 'payable' ? 'out' : 'in',
            'category' => $debt->debt_type === 'payable' ? 'Pelunasan Hutang' : 'Pelunasan Piutang',
            'amount' => $payAmount,
            'description' => ($debt->debt_type === 'payable' ? 'Bayar hutang ' : 'Terima piutang ')."{$debt->code} ({$debt->party_name})".($validated['notes'] ? " — {$validated['notes']}" : ''),
            'meta' => ['finance_debt_id' => $debt->id],
        ], $request->user());

        AuditLogger::record(
            action: 'finance.debt.pay',
            description: "Mencatat pembayaran {$debt->code} sebesar Rp ".number_format($payAmount, 0, ',', '.'),
            outlet: $outlet,
            user: $request->user(),
            moduleKey: 'finance',
            subject: $debt,
        );

        return back()->with('success', "Pembayaran {$debt->code} sebesar Rp ".number_format($payAmount, 0, ',', '.').' berhasil dicatat.');
    }
}
