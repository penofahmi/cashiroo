<?php

namespace App\Core\Http\Controllers;

use App\Core\Context\OutletContext;
use App\Core\Contracts\WhatsAppDriverInterface;
use App\Core\Models\CashMovement;
use App\Core\Models\CashShift;
use App\Core\Models\OutletNotification;
use App\Core\Models\TransactionPayment;
use App\Core\Support\AuditLogger;
use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ShiftController extends Controller
{
    public function index(OutletContext $outletContext): Response
    {
        $outlet = $outletContext->current();

        $activeShift = $outlet
            ? CashShift::query()
                ->where('outlet_id', $outlet->id)
                ->where('status', 'open')
                ->with(['user', 'movements.user'])
                ->latest('opened_at')
                ->first()
            : null;

        $activeShiftSummary = null;

        if ($activeShift) {
            $cashSales = (float) TransactionPayment::query()
                ->where('method', 'cash')
                ->whereHas('transaction', fn ($q) => $q
                    ->where('cash_shift_id', $activeShift->id)
                    ->where('status', 'completed'))
                ->sum('amount');

            $changeTotal = (float) $activeShift->transactions()
                ->where('status', 'completed')
                ->sum('change_amount');

            $netCashSales = max(0, $cashSales - $changeTotal);
            $cashIn = (float) $activeShift->movements->where('type', 'in')->sum('amount');
            $cashOut = (float) $activeShift->movements->where('type', 'out')->sum('amount');
            $expectedCash = round($activeShift->opening_cash + $netCashSales + $cashIn - $cashOut, 2);

            $activeShiftSummary = [
                'id' => $activeShift->id,
                'shift_code' => $activeShift->shift_code,
                'opened_by' => $activeShift->user?->name ?? '-',
                'opened_at' => $activeShift->opened_at?->format('d M Y H:i'),
                'opening_cash' => $activeShift->opening_cash,
                'net_cash_sales' => $netCashSales,
                'cash_in' => $cashIn,
                'cash_out' => $cashOut,
                'expected_cash' => $expectedCash,
                'transactions_count' => $activeShift->transactions()->where('status', 'completed')->count(),
            ];
        }

        $movements = $outlet
            ? CashMovement::query()
                ->where('outlet_id', $outlet->id)
                ->with('user')
                ->latest('happened_at')
                ->limit(25)
                ->get()
                ->map(fn (CashMovement $m): array => [
                    'id' => $m->id,
                    'type' => $m->type,
                    'category' => $m->category,
                    'amount' => $m->amount,
                    'description' => $m->description,
                    'user_name' => $m->user?->name ?? '-',
                    'happened_at' => $m->happened_at?->format('d M Y H:i'),
                ])
                ->values()
            : collect();

        $shiftHistory = $outlet
            ? CashShift::query()
                ->where('outlet_id', $outlet->id)
                ->where('status', 'closed')
                ->with('user')
                ->latest('closed_at')
                ->limit(15)
                ->get()
                ->map(fn (CashShift $shift): array => [
                    'id' => $shift->id,
                    'shift_code' => $shift->shift_code,
                    'user_name' => $shift->user?->name ?? '-',
                    'opened_at' => $shift->opened_at?->format('d M Y H:i'),
                    'closed_at' => $shift->closed_at?->format('d M Y H:i'),
                    'opening_cash' => $shift->opening_cash,
                    'expected_cash' => $shift->expected_cash,
                    'actual_cash' => $shift->actual_cash,
                    'difference' => $shift->difference,
                    'notes' => $shift->notes,
                ])
                ->values()
            : collect();

        return Inertia::render('core/shifts/index', [
            'activeShift' => $activeShiftSummary,
            'movements' => $movements,
            'shiftHistory' => $shiftHistory,
        ]);
    }

    public function open(Request $request, OutletContext $outletContext): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet) {
            return back()->with('error', 'Pilih outlet terlebih dahulu.');
        }

        $alreadyOpen = CashShift::query()
            ->where('outlet_id', $outlet->id)
            ->where('status', 'open')
            ->exists();

        if ($alreadyOpen) {
            return back()->with('error', 'Sudah ada shift kasir yang sedang aktif pada outlet ini.');
        }

        $validated = $request->validate([
            'opening_cash' => ['required', 'numeric', 'min:0'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $shift = CashShift::query()->create([
            'outlet_id' => $outlet->id,
            'user_id' => $request->user()->id,
            'shift_code' => 'SHF-'.now()->format('Ymd').'-'.strtoupper(Str::random(4)),
            'opened_at' => now(),
            'opening_cash' => (float) $validated['opening_cash'],
            'expected_cash' => (float) $validated['opening_cash'],
            'status' => 'open',
            'notes' => $validated['notes'] ?? null,
        ]);

        AuditLogger::record(
            action: 'shift.open',
            description: "Membuka shift kasir {$shift->shift_code} dengan modal awal Rp ".number_format($shift->opening_cash, 0, ',', '.'),
            outlet: $outlet,
            user: $request->user(),
            subject: $shift,
        );

        return back()->with('success', "Shift kasir {$shift->shift_code} berhasil dibuka.");
    }

    public function recordMovement(Request $request, OutletContext $outletContext): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet) {
            return back()->with('error', 'Pilih outlet terlebih dahulu.');
        }

        $validated = $request->validate([
            'type' => ['required', Rule::in(['in', 'out'])],
            'category' => ['required', 'string', 'max:50'],
            'amount' => ['required', 'numeric', 'gt:0'],
            'description' => ['required', 'string', 'max:255'],
        ]);

        $activeShift = CashShift::query()
            ->where('outlet_id', $outlet->id)
            ->where('status', 'open')
            ->latest('opened_at')
            ->first();

        $movement = CashMovement::query()->create([
            'outlet_id' => $outlet->id,
            'cash_shift_id' => $activeShift?->id,
            'user_id' => $request->user()->id,
            'type' => $validated['type'],
            'category' => $validated['category'],
            'amount' => (float) $validated['amount'],
            'description' => $validated['description'],
            'happened_at' => now(),
        ]);

        $label = $movement->type === 'in' ? 'Kas Masuk' : 'Pengeluaran Operasional';

        AuditLogger::record(
            action: 'shift.cash_movement',
            description: "{$label}: {$movement->description} (Rp ".number_format($movement->amount, 0, ',', '.').')',
            outlet: $outlet,
            user: $request->user(),
            subject: $movement,
        );

        return back()->with('success', "{$label} berhasil dicatat.");
    }

    public function close(
        Request $request,
        CashShift $shift,
        OutletContext $outletContext,
        WhatsAppDriverInterface $whatsAppDriver,
    ): RedirectResponse {
        $outlet = $outletContext->current();

        if (! $outlet || $shift->outlet_id !== $outlet->id) {
            abort(403);
        }

        if ($shift->status !== 'open') {
            return back()->with('error', 'Shift ini sudah ditutup sebelumnya.');
        }

        $validated = $request->validate([
            'actual_cash' => ['required', 'numeric', 'min:0'],
            'notes' => ['nullable', 'string', 'max:500'],
            'send_whatsapp_summary' => ['nullable', 'boolean'],
        ]);

        $cashSales = (float) TransactionPayment::query()
            ->where('method', 'cash')
            ->whereHas('transaction', fn ($q) => $q
                ->where('cash_shift_id', $shift->id)
                ->where('status', 'completed'))
            ->sum('amount');

        $changeTotal = (float) $shift->transactions()
            ->where('status', 'completed')
            ->sum('change_amount');

        $netCashSales = max(0, $cashSales - $changeTotal);
        $cashIn = (float) $shift->movements()->where('type', 'in')->sum('amount');
        $cashOut = (float) $shift->movements()->where('type', 'out')->sum('amount');
        $expectedCash = round($shift->opening_cash + $netCashSales + $cashIn - $cashOut, 2);
        $actualCash = round((float) $validated['actual_cash'], 2);
        $difference = round($actualCash - $expectedCash, 2);

        $shift->update([
            'closed_at' => now(),
            'expected_cash' => $expectedCash,
            'actual_cash' => $actualCash,
            'difference' => $difference,
            'status' => 'closed',
            'notes' => $validated['notes'] ?? $shift->notes,
        ]);

        AuditLogger::record(
            action: 'shift.close',
            description: "Menutup shift {$shift->shift_code} (Ekspektasi Rp ".number_format($expectedCash, 0, ',', '.').', Aktual Rp '.number_format($actualCash, 0, ',', '.').')',
            outlet: $outlet,
            user: $request->user(),
            subject: $shift,
            properties: ['expected_cash' => $expectedCash, 'actual_cash' => $actualCash, 'difference' => $difference],
        );

        OutletNotification::query()->create([
            'outlet_id' => $outlet->id,
            'category' => 'shift',
            'level' => $difference === 0.0 ? 'success' : 'warning',
            'title' => "Shift {$shift->shift_code} ditutup",
            'body' => 'Kas aktual Rp '.number_format($actualCash, 0, ',', '.').' · Selisih Rp '.number_format($difference, 0, ',', '.'),
            'action_url' => '/shifts',
        ]);

        if (($validated['send_whatsapp_summary'] ?? false) && $outlet->hasModule('whatsapp') && $outlet->phone) {
            $summaryText = "Laporan Tutup Shift {$outlet->name} ({$shift->shift_code})\n"
                .'Modal Awal: Rp '.number_format($shift->opening_cash, 0, ',', '.')."\n"
                .'Penjualan Tunai: Rp '.number_format($netCashSales, 0, ',', '.')."\n"
                .'Kas Masuk: Rp '.number_format($cashIn, 0, ',', '.')."\n"
                .'Pengeluaran: Rp '.number_format($cashOut, 0, ',', '.')."\n"
                .'Kas Aktual: Rp '.number_format($actualCash, 0, ',', '.')."\n"
                .'Selisih: Rp '.number_format($difference, 0, ',', '.');

            $whatsAppDriver->sendText($outlet->phone, $summaryText, ['shift_code' => $shift->shift_code]);
        }

        return back()->with('success', "Shift {$shift->shift_code} berhasil ditutup.");
    }
}
