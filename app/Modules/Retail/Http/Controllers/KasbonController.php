<?php

namespace App\Modules\Retail\Http\Controllers;

use App\Core\Context\OutletContext;
use App\Core\Models\Customer;
use App\Core\Models\OutletNotification;
use App\Core\Support\AuditLogger;
use App\Http\Controllers\Controller;
use App\Modules\Retail\Models\CustomerCredit;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class KasbonController extends Controller
{
    public function index(Request $request, OutletContext $outletContext): Response
    {
        $outlet = $outletContext->current();
        $statusFilter = $request->string('status')->toString() ?: 'open';

        $credits = $outlet
            ? CustomerCredit::query()
                ->where('outlet_id', $outlet->id)
                ->with(['customer', 'transaction', 'payments.user'])
                ->when($statusFilter === 'open', fn ($q) => $q->whereIn('status', ['unpaid', 'partial']))
                ->when($statusFilter === 'paid', fn ($q) => $q->where('status', 'paid'))
                ->latest()
                ->limit(60)
                ->get()
                ->map(fn (CustomerCredit $credit): array => [
                    'id' => $credit->id,
                    'reference_no' => $credit->reference_no,
                    'customer_id' => $credit->customer_id,
                    'customer_name' => $credit->customer?->name ?? '-',
                    'customer_phone' => $credit->customer?->phone,
                    'invoice_number' => $credit->transaction?->invoice_number,
                    'total_amount' => $credit->total_amount,
                    'paid_amount' => $credit->paid_amount,
                    'remaining_amount' => $credit->remaining_amount,
                    'due_date' => $credit->due_date?->format('Y-m-d'),
                    'status' => $credit->status,
                    'notes' => $credit->notes,
                    'created_at' => $credit->created_at?->format('d M Y H:i'),
                    'payments' => $credit->payments->map(fn ($p): array => [
                        'id' => $p->id,
                        'amount' => $p->amount,
                        'method' => $p->method,
                        'reference' => $p->reference,
                        'paid_at' => $p->paid_at?->format('d M Y H:i'),
                        'user_name' => $p->user?->name ?? '-',
                    ])->values()->all(),
                ])
                ->values()
            : collect();

        $allCreditsQuery = $outlet
            ? CustomerCredit::query()->where('outlet_id', $outlet->id)
            : null;

        $summary = [
            'totalReceivable' => $allCreditsQuery ? round((float) (clone $allCreditsQuery)->whereIn('status', ['unpaid', 'partial'])->sum('remaining_amount'), 2) : 0.0,
            'activeDebtorsCount' => $allCreditsQuery ? (clone $allCreditsQuery)->whereIn('status', ['unpaid', 'partial'])->distinct('customer_id')->count('customer_id') : 0,
            'openEntriesCount' => $allCreditsQuery ? (clone $allCreditsQuery)->whereIn('status', ['unpaid', 'partial'])->count() : 0,
            'totalCollected' => $allCreditsQuery ? round((float) (clone $allCreditsQuery)->sum('paid_amount'), 2) : 0.0,
        ];

        $customers = $outlet
            ? Customer::query()
                ->where('outlet_id', $outlet->id)
                ->where('is_active', true)
                ->orderBy('name')
                ->get(['id', 'name', 'phone'])
            : collect();

        return Inertia::render('modules/retail/kasbon', [
            'credits' => $credits,
            'summary' => $summary,
            'customers' => $customers,
            'filters' => ['status' => $statusFilter],
        ]);
    }

    public function store(Request $request, OutletContext $outletContext): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet) {
            return back()->with('error', 'Pilih outlet terlebih dahulu.');
        }

        $validated = $request->validate([
            'customer_id' => ['required', 'integer', Rule::exists('customers', 'id')->where('outlet_id', $outlet->id)],
            'total_amount' => ['required', 'numeric', 'gt:0'],
            'due_date' => ['nullable', 'date'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $amount = round((float) $validated['total_amount'], 2);

        $credit = CustomerCredit::query()->create([
            'outlet_id' => $outlet->id,
            'customer_id' => $validated['customer_id'],
            'user_id' => $request->user()->id,
            'reference_no' => 'KSB-'.now()->format('Ymd').'-'.strtoupper(Str::random(4)),
            'total_amount' => $amount,
            'paid_amount' => 0,
            'remaining_amount' => $amount,
            'due_date' => $validated['due_date'] ?? null,
            'status' => 'unpaid',
            'notes' => $validated['notes'] ?? null,
        ]);

        AuditLogger::record(
            action: 'retail.kasbon.create',
            description: "Mencatat kasbon {$credit->reference_no} senilai Rp ".number_format($amount, 0, ',', '.'),
            outlet: $outlet,
            user: $request->user(),
            moduleKey: 'retail',
            subject: $credit,
        );

        return back()->with('success', "Kasbon {$credit->reference_no} berhasil dicatat.");
    }

    public function pay(Request $request, CustomerCredit $credit, OutletContext $outletContext): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet || $credit->outlet_id !== $outlet->id) {
            abort(403);
        }

        if ($credit->status === 'paid' || $credit->remaining_amount <= 0) {
            return back()->with('error', 'Kasbon ini sudah lunas.');
        }

        $validated = $request->validate([
            'amount' => ['required', 'numeric', 'gt:0', 'lte:'.$credit->remaining_amount],
            'method' => ['required', Rule::in(['cash', 'qris', 'transfer', 'other'])],
            'reference' => ['nullable', 'string', 'max:100'],
            'notes' => ['nullable', 'string', 'max:255'],
        ]);

        $payAmount = round((float) $validated['amount'], 2);

        DB::transaction(function () use ($credit, $validated, $payAmount, $request): void {
            $credit->payments()->create([
                'user_id' => $request->user()->id,
                'amount' => $payAmount,
                'method' => $validated['method'],
                'reference' => $validated['reference'] ?? null,
                'paid_at' => now(),
                'notes' => $validated['notes'] ?? null,
            ]);

            $newPaid = round($credit->paid_amount + $payAmount, 2);
            $newRemaining = max(0, round($credit->total_amount - $newPaid, 2));
            $newStatus = $newRemaining <= 0 ? 'paid' : 'partial';

            $credit->update([
                'paid_amount' => $newPaid,
                'remaining_amount' => $newRemaining,
                'status' => $newStatus,
            ]);
        });

        $credit->refresh();

        AuditLogger::record(
            action: 'retail.kasbon.pay',
            description: "Pembayaran kasbon {$credit->reference_no} sebesar Rp ".number_format($payAmount, 0, ',', '.')." (Status: {$credit->status})",
            outlet: $outlet,
            user: $request->user(),
            moduleKey: 'retail',
            subject: $credit,
        );

        if ($credit->status === 'paid') {
            OutletNotification::query()->create([
                'outlet_id' => $outlet->id,
                'category' => 'module',
                'level' => 'success',
                'title' => "Kasbon {$credit->reference_no} lunas",
                'body' => 'Seluruh tagihan kasbon telah dilunasi.',
                'action_url' => '/modules/retail/kasbon',
            ]);
        }

        return back()->with('success', 'Pembayaran kasbon berhasil dicatat.');
    }
}
