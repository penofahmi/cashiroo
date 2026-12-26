<?php

namespace App\Modules\Promo\Http\Controllers;

use App\Core\Context\OutletContext;
use App\Core\Models\Customer;
use App\Core\Support\AuditLogger;
use App\Http\Controllers\Controller;
use App\Modules\Promo\Models\LoyaltyPointLedger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class PromoLoyaltyController extends Controller
{
    public function index(OutletContext $outletContext): Response
    {
        $outlet = $outletContext->current();

        $pointSums = $outlet
            ? LoyaltyPointLedger::query()
                ->where('outlet_id', $outlet->id)
                ->selectRaw('customer_id, COALESCE(SUM(points), 0) as total_points')
                ->groupBy('customer_id')
                ->pluck('total_points', 'customer_id')
            : collect();

        $customers = $outlet
            ? Customer::query()
                ->where('outlet_id', $outlet->id)
                ->where('is_active', true)
                ->orderBy('name')
                ->get(['id', 'name', 'phone'])
                ->map(fn (Customer $c): array => [
                    'id' => $c->id,
                    'name' => $c->name,
                    'phone' => $c->phone,
                    'points_balance' => (int) ($pointSums[$c->id] ?? 0),
                ])
                ->values()
            : collect();

        $ledgers = $outlet
            ? LoyaltyPointLedger::query()
                ->where('outlet_id', $outlet->id)
                ->with(['customer', 'user'])
                ->latest('recorded_at')
                ->limit(40)
                ->get()
                ->map(fn (LoyaltyPointLedger $row): array => [
                    'id' => $row->id,
                    'customer_name' => $row->customer?->name ?? '-',
                    'type' => $row->type,
                    'points' => $row->points,
                    'balance_after' => $row->balance_after,
                    'notes' => $row->notes,
                    'recorded_at' => $row->recorded_at?->format('d M Y H:i'),
                    'user_name' => $row->user?->name ?? 'Sistem',
                ])
                ->values()
            : collect();

        return Inertia::render('modules/promo/loyalty', [
            'customers' => $customers,
            'ledgers' => $ledgers,
            'totalActivePoints' => (int) $customers->sum('points_balance'),
        ]);
    }

    public function adjust(Request $request, OutletContext $outletContext): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet) {
            return back()->with('error', 'Pilih outlet terlebih dahulu.');
        }

        $validated = $request->validate([
            'customer_id' => ['required', 'integer', Rule::exists('customers', 'id')->where('outlet_id', $outlet->id)],
            'type' => ['required', Rule::in(['earn', 'redeem'])],
            'points' => ['required', 'integer', 'min:1'],
            'notes' => ['nullable', 'string', 'max:255'],
        ]);

        $currentBalance = (int) LoyaltyPointLedger::query()
            ->where('outlet_id', $outlet->id)
            ->where('customer_id', $validated['customer_id'])
            ->sum('points');

        $delta = $validated['type'] === 'earn'
            ? (int) $validated['points']
            : -(int) $validated['points'];

        if ($validated['type'] === 'redeem' && $currentBalance < (int) $validated['points']) {
            return back()->withErrors([
                'points' => "Saldo poin pelanggan tidak cukup (tersedia {$currentBalance} poin).",
            ]);
        }

        $balanceAfter = $currentBalance + $delta;

        $ledger = LoyaltyPointLedger::query()->create([
            'outlet_id' => $outlet->id,
            'customer_id' => $validated['customer_id'],
            'user_id' => $request->user()?->id,
            'type' => $validated['type'],
            'points' => $delta,
            'balance_after' => $balanceAfter,
            'notes' => $validated['notes'] ?? ($validated['type'] === 'earn' ? 'Penambahan poin loyalitas' : 'Penukaran poin loyalitas'),
            'recorded_at' => now(),
        ]);

        AuditLogger::record(
            action: 'promo.loyalty.adjust',
            description: "Mutasi poin ({$validated['type']}) sebesar {$delta} poin (saldo akhir: {$balanceAfter})",
            outlet: $outlet,
            user: $request->user(),
            moduleKey: 'promo',
            subject: $ledger,
        );

        return back()->with('success', "Poin pelanggan diperbarui. Saldo poin sekarang: {$balanceAfter}.");
    }
}
