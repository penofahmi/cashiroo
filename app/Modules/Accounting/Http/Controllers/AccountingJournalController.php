<?php

namespace App\Modules\Accounting\Http\Controllers;

use App\Core\Context\OutletContext;
use App\Core\Models\StockPurchase;
use App\Core\Models\Transaction;
use App\Core\Support\AuditLogger;
use App\Http\Controllers\Controller;
use App\Modules\Accounting\Models\AccountingAccount;
use App\Modules\Accounting\Models\JournalEntry;
use App\Modules\Accounting\Services\AccountingService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class AccountingJournalController extends Controller
{
    public function index(Request $request, OutletContext $outletContext, AccountingService $accountingService): Response
    {
        $outlet = $outletContext->current();
        $sourceFilter = $request->string('source')->toString() ?: 'all';

        if ($outlet) {
            $accountingService->ensureDefaultCoa($outlet);
        }

        $accounts = $outlet
            ? AccountingAccount::query()
                ->where('outlet_id', $outlet->id)
                ->where('is_active', true)
                ->orderBy('code')
                ->get(['id', 'code', 'name', 'type', 'normal_balance'])
            : collect();

        $journals = $outlet
            ? JournalEntry::query()
                ->where('outlet_id', $outlet->id)
                ->with(['lines.account', 'user'])
                ->when($sourceFilter !== 'all', fn ($q) => $q->where('source_type', $sourceFilter))
                ->latest('entry_date')
                ->latest('id')
                ->limit(50)
                ->get()
                ->map(fn (JournalEntry $entry): array => [
                    'id' => $entry->id,
                    'entry_number' => $entry->entry_number,
                    'entry_date' => $entry->entry_date?->format('Y-m-d'),
                    'description' => $entry->description,
                    'source_type' => $entry->source_type,
                    'total_debit' => $entry->total_debit,
                    'total_credit' => $entry->total_credit,
                    'status' => $entry->status,
                    'user_name' => $entry->user?->name ?? 'Sistem',
                    'lines' => $entry->lines->map(fn ($line): array => [
                        'id' => $line->id,
                        'account_code' => $line->account?->code ?? '-',
                        'account_name' => $line->account?->name ?? '-',
                        'description' => $line->description,
                        'debit' => $line->debit,
                        'credit' => $line->credit,
                    ])->values()->all(),
                ])
                ->values()
            : collect();

        $unpostedSales = 0;
        $unpostedPurchases = 0;

        if ($outlet) {
            $postedSaleIds = JournalEntry::query()
                ->where('outlet_id', $outlet->id)
                ->where('source_type', 'pos_sale')
                ->pluck('source_id')
                ->filter()
                ->all();

            $unpostedSales = Transaction::query()
                ->where('outlet_id', $outlet->id)
                ->where('status', 'completed')
                ->where('total_amount', '>', 0)
                ->when(count($postedSaleIds) > 0, fn ($q) => $q->whereNotIn('id', $postedSaleIds))
                ->count();

            $postedPurchaseIds = JournalEntry::query()
                ->where('outlet_id', $outlet->id)
                ->where('source_type', 'stock_purchase')
                ->pluck('source_id')
                ->filter()
                ->all();

            $unpostedPurchases = StockPurchase::query()
                ->where('outlet_id', $outlet->id)
                ->where('total_amount', '>', 0)
                ->when(count($postedPurchaseIds) > 0, fn ($q) => $q->whereNotIn('id', $postedPurchaseIds))
                ->count();
        }

        return Inertia::render('modules/accounting/journals', [
            'accounts' => $accounts,
            'journals' => $journals,
            'filters' => ['source' => $sourceFilter],
            'unpostedCounts' => [
                'sales' => $unpostedSales,
                'purchases' => $unpostedPurchases,
            ],
        ]);
    }

    public function store(Request $request, OutletContext $outletContext, AccountingService $accountingService): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet) {
            return back()->with('error', 'Pilih outlet terlebih dahulu.');
        }

        $validated = $request->validate([
            'entry_date' => ['required', 'date'],
            'description' => ['required', 'string', 'max:255'],
            'lines' => ['required', 'array', 'min:2'],
            'lines.*.accounting_account_id' => ['required', 'integer', Rule::exists('accounting_accounts', 'id')->where('outlet_id', $outlet->id)],
            'lines.*.description' => ['nullable', 'string', 'max:255'],
            'lines.*.debit' => ['nullable', 'numeric', 'min:0'],
            'lines.*.credit' => ['nullable', 'numeric', 'min:0'],
        ]);

        $entry = $accountingService->postJournal(
            outlet: $outlet,
            entryDate: $validated['entry_date'],
            description: $validated['description'],
            lines: $validated['lines'],
            sourceType: 'manual',
            user: $request->user(),
        );

        AuditLogger::record(
            action: 'accounting.journal.create',
            description: "Membuat jurnal umum {$entry->entry_number}: {$entry->description}",
            outlet: $outlet,
            user: $request->user(),
            moduleKey: 'accounting',
            subject: $entry,
        );

        return back()->with('success', "Jurnal {$entry->entry_number} berhasil diposting.");
    }

    public function syncPos(Request $request, OutletContext $outletContext, AccountingService $accountingService): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet) {
            return back()->with('error', 'Pilih outlet terlebih dahulu.');
        }

        $result = $accountingService->syncFromPosAndPurchases($outlet, $request->user());
        $total = $result['sales_posted'] + $result['purchases_posted'];

        if ($total === 0) {
            return back()->with('success', 'Semua penjualan POS & kulakan sudah tersinkronisasi ke jurnal.');
        }

        AuditLogger::record(
            action: 'accounting.journal.sync_pos',
            description: "Sinkronisasi auto-jurnal: {$result['sales_posted']} penjualan POS & {$result['purchases_posted']} kulakan",
            outlet: $outlet,
            user: $request->user(),
            moduleKey: 'accounting',
        );

        return back()->with('success', "Berhasil memposting {$result['sales_posted']} jurnal penjualan POS dan {$result['purchases_posted']} jurnal kulakan.");
    }

    public function reverse(Request $request, JournalEntry $journal, OutletContext $outletContext, AccountingService $accountingService): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet || $journal->outlet_id !== $outlet->id) {
            abort(403);
        }

        $reversal = $accountingService->reverseJournal($journal, $request->user());

        AuditLogger::record(
            action: 'accounting.journal.reverse',
            description: "Membuat jurnal pembalik {$reversal->entry_number} untuk {$journal->entry_number}",
            outlet: $outlet,
            user: $request->user(),
            moduleKey: 'accounting',
            subject: $reversal,
        );

        return back()->with('success', "Jurnal pembalik {$reversal->entry_number} berhasil diposting.");
    }
}
