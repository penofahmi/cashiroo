<?php

namespace App\Modules\Accounting\Http\Controllers;

use App\Core\Context\OutletContext;
use App\Core\Support\AuditLogger;
use App\Http\Controllers\Controller;
use App\Modules\Accounting\Models\AccountingAccount;
use App\Modules\Accounting\Services\AccountingService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class AccountingCoaController extends Controller
{
    public function index(OutletContext $outletContext, AccountingService $accountingService): Response
    {
        $outlet = $outletContext->current();

        if ($outlet) {
            $accountingService->ensureDefaultCoa($outlet);
        }

        $accounts = $outlet
            ? AccountingAccount::query()
                ->where('outlet_id', $outlet->id)
                ->withSum('lines', 'debit')
                ->withSum('lines', 'credit')
                ->orderBy('code')
                ->get()
                ->map(function (AccountingAccount $acc): array {
                    $debit = round((float) ($acc->lines_sum_debit ?? 0), 2);
                    $credit = round((float) ($acc->lines_sum_credit ?? 0), 2);
                    $balance = $acc->normal_balance === 'debit'
                        ? round($debit - $credit, 2)
                        : round($credit - $debit, 2);

                    return [
                        'id' => $acc->id,
                        'code' => $acc->code,
                        'name' => $acc->name,
                        'type' => $acc->type,
                        'normal_balance' => $acc->normal_balance,
                        'is_system' => $acc->is_system,
                        'total_debit' => $debit,
                        'total_credit' => $credit,
                        'balance' => $balance,
                    ];
                })
                ->values()
            : collect();

        return Inertia::render('modules/accounting/coa', [
            'accounts' => $accounts,
        ]);
    }

    public function store(Request $request, OutletContext $outletContext): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet) {
            return back()->with('error', 'Pilih outlet terlebih dahulu.');
        }

        $validated = $request->validate([
            'code' => [
                'required',
                'string',
                'max:20',
                Rule::unique('accounting_accounts', 'code')->where('outlet_id', $outlet->id),
            ],
            'name' => ['required', 'string', 'max:120'],
            'type' => ['required', Rule::in(['asset', 'liability', 'equity', 'revenue', 'expense'])],
            'normal_balance' => ['required', Rule::in(['debit', 'credit'])],
        ]);

        $account = AccountingAccount::query()->create([
            'outlet_id' => $outlet->id,
            'code' => trim($validated['code']),
            'name' => $validated['name'],
            'type' => $validated['type'],
            'normal_balance' => $validated['normal_balance'],
            'is_system' => false,
            'is_active' => true,
        ]);

        AuditLogger::record(
            action: 'accounting.coa.create',
            description: "Menambah akun COA {$account->code} — {$account->name}",
            outlet: $outlet,
            user: $request->user(),
            moduleKey: 'accounting',
            subject: $account,
        );

        return back()->with('success', "Akun {$account->code} — {$account->name} berhasil ditambahkan.");
    }

    public function destroy(Request $request, AccountingAccount $account, OutletContext $outletContext): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet || $account->outlet_id !== $outlet->id) {
            abort(403);
        }

        if ($account->is_system) {
            return back()->with('error', 'Akun standar sistem tidak dapat dihapus.');
        }

        if ($account->lines()->exists()) {
            return back()->with('error', 'Akun yang sudah memiliki transaksi jurnal tidak dapat dihapus.');
        }

        $label = "{$account->code} — {$account->name}";
        $account->delete();

        return back()->with('success', "Akun {$label} dihapus.");
    }
}
