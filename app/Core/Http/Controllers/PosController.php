<?php

namespace App\Core\Http\Controllers;

use App\Core\Context\OutletContext;
use App\Core\Models\CashShift;
use App\Core\Models\Category;
use App\Core\Models\Customer;
use App\Core\Models\Item;
use App\Core\Models\OutletNotification;
use App\Core\Models\Transaction;
use App\Core\Support\AuditLogger;
use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class PosController extends Controller
{
    public function index(OutletContext $outletContext): Response
    {
        $outlet = $outletContext->current();

        $categories = $outlet
            ? Category::query()
                ->where('outlet_id', $outlet->id)
                ->where('is_active', true)
                ->orderBy('name')
                ->get(['id', 'name', 'type'])
            : collect();

        $items = $outlet
            ? Item::query()
                ->where('outlet_id', $outlet->id)
                ->where('is_active', true)
                ->with('category')
                ->orderBy('name')
                ->get()
                ->map(fn (Item $item): array => [
                    'id' => $item->id,
                    'category_id' => $item->category_id,
                    'category_name' => $item->category?->name,
                    'sku' => $item->sku,
                    'barcode' => $item->barcode,
                    'name' => $item->name,
                    'item_type' => $item->item_type,
                    'unit' => $item->unit,
                    'sell_price' => $item->sell_price,
                    'stock_qty' => $item->stock_qty,
                    'track_stock' => $item->track_stock,
                    'is_low_stock' => $item->isLowStock(),
                ])
                ->values()
            : collect();

        $customers = $outlet
            ? Customer::query()
                ->where('outlet_id', $outlet->id)
                ->where('is_active', true)
                ->orderBy('name')
                ->get(['id', 'name', 'phone'])
            : collect();

        $activeShift = $outlet
            ? CashShift::query()
                ->where('outlet_id', $outlet->id)
                ->where('status', 'open')
                ->latest('opened_at')
                ->first(['id', 'shift_code', 'opened_at', 'opening_cash'])
            : null;

        return Inertia::render('core/pos/index', [
            'categories' => $categories,
            'items' => $items,
            'customers' => $customers,
            'activeShift' => $activeShift ? [
                'id' => $activeShift->id,
                'shift_code' => $activeShift->shift_code,
                'opened_at' => $activeShift->opened_at?->format('d M Y H:i'),
                'opening_cash' => $activeShift->opening_cash,
            ] : null,
            'outletReceipt' => $outlet ? [
                'name' => $outlet->name,
                'phone' => $outlet->phone,
                'address' => $outlet->address,
                'receipt_header' => $outlet->receipt_header,
                'receipt_footer' => $outlet->receipt_footer,
            ] : null,
        ]);
    }

    public function checkout(Request $request, OutletContext $outletContext): JsonResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet) {
            return response()->json(['message' => 'Pilih outlet terlebih dahulu.'], 422);
        }

        $validated = $request->validate([
            'customer_id' => ['nullable', 'integer', Rule::exists('customers', 'id')->where('outlet_id', $outlet->id)],
            'discount_amount' => ['nullable', 'numeric', 'min:0'],
            'notes' => ['nullable', 'string', 'max:500'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.item_id' => ['required', 'integer', Rule::exists('items', 'id')->where('outlet_id', $outlet->id)],
            'items.*.quantity' => ['required', 'numeric', 'gt:0'],
            'items.*.discount_amount' => ['nullable', 'numeric', 'min:0'],
            'payments' => ['required', 'array', 'min:1'],
            'payments.*.method' => ['required', Rule::in(['cash', 'qris', 'transfer', 'other'])],
            'payments.*.amount' => ['required', 'numeric', 'gt:0'],
            'payments.*.reference' => ['nullable', 'string', 'max:100'],
        ]);

        $orderDiscount = (float) ($validated['discount_amount'] ?? 0);

        if ($orderDiscount > 0 && ! $request->user()?->hasOutletPermission($outlet, 'core.pos.discount')) {
            return response()->json(['message' => 'Anda tidak memiliki izin memberikan diskon manual.'], 403);
        }

        $activeShift = CashShift::query()
            ->where('outlet_id', $outlet->id)
            ->where('status', 'open')
            ->latest('opened_at')
            ->first();

        $transaction = DB::transaction(function () use ($validated, $outlet, $request, $activeShift, $orderDiscount): Transaction {
            $subtotal = 0.0;
            $preparedLines = [];

            foreach ($validated['items'] as $line) {
                $item = Item::query()->where('outlet_id', $outlet->id)->lockForUpdate()->findOrFail($line['item_id']);
                $qty = (float) $line['quantity'];
                $lineDiscount = (float) ($line['discount_amount'] ?? 0);

                if ($lineDiscount > 0 && ! $request->user()?->hasOutletPermission($outlet, 'core.pos.discount')) {
                    abort(403, 'Anda tidak memiliki izin memberikan diskon manual.');
                }

                $lineSubtotal = max(0, round(($item->sell_price * $qty) - $lineDiscount, 2));
                $subtotal += $lineSubtotal;

                $preparedLines[] = [
                    'item' => $item,
                    'quantity' => $qty,
                    'discount_amount' => $lineDiscount,
                    'subtotal' => $lineSubtotal,
                ];
            }

            $totalAmount = max(0, round($subtotal - $orderDiscount, 2));
            $paidAmount = round(collect($validated['payments'])->sum('amount'), 2);

            if ($paidAmount + 0.001 < $totalAmount) {
                abort(422, 'Jumlah pembayaran kurang dari total belanja.');
            }

            $changeAmount = max(0, round($paidAmount - $totalAmount, 2));

            $transaction = Transaction::query()->create([
                'outlet_id' => $outlet->id,
                'cash_shift_id' => $activeShift?->id,
                'user_id' => $request->user()->id,
                'customer_id' => $validated['customer_id'] ?? null,
                'invoice_number' => 'INV-'.now()->format('Ymd-His').'-'.strtoupper(Str::random(3)),
                'transacted_at' => now(),
                'subtotal' => round($subtotal, 2),
                'discount_amount' => round($orderDiscount, 2),
                'tax_amount' => 0,
                'total_amount' => $totalAmount,
                'paid_amount' => $paidAmount,
                'change_amount' => $changeAmount,
                'status' => 'completed',
                'notes' => $validated['notes'] ?? null,
            ]);

            foreach ($preparedLines as $line) {
                /** @var Item $item */
                $item = $line['item'];

                $transaction->items()->create([
                    'item_id' => $item->id,
                    'item_name' => $item->name,
                    'item_type' => $item->item_type,
                    'unit' => $item->unit,
                    'quantity' => $line['quantity'],
                    'unit_cost' => $item->cost_price,
                    'unit_price' => $item->sell_price,
                    'discount_amount' => $line['discount_amount'],
                    'subtotal' => $line['subtotal'],
                ]);

                if ($item->track_stock && $item->item_type === 'product') {
                    $wasLow = $item->isLowStock();
                    $item->forceFill([
                        'stock_qty' => round($item->stock_qty - $line['quantity'], 3),
                    ])->save();

                    if (! $wasLow && $item->isLowStock()) {
                        OutletNotification::query()->create([
                            'outlet_id' => $outlet->id,
                            'category' => 'stock',
                            'level' => 'warning',
                            'title' => "Stok menipis: {$item->name}",
                            'body' => "Sisa stok {$item->name} tinggal {$item->stock_qty} {$item->unit} (batas minimum {$item->min_stock}).",
                            'action_url' => '/catalog',
                        ]);
                    }
                }
            }

            foreach ($validated['payments'] as $payment) {
                $transaction->payments()->create([
                    'method' => $payment['method'],
                    'amount' => round((float) $payment['amount'], 2),
                    'reference' => $payment['reference'] ?? null,
                    'paid_at' => now(),
                ]);
            }

            return $transaction->load(['items', 'payments', 'customer', 'user']);
        });

        AuditLogger::record(
            action: 'pos.checkout',
            description: "Checkout transaksi {$transaction->invoice_number} senilai Rp ".number_format($transaction->total_amount, 0, ',', '.'),
            outlet: $outlet,
            user: $request->user(),
            subject: $transaction,
            properties: ['invoice_number' => $transaction->invoice_number, 'total_amount' => $transaction->total_amount],
        );

        return response()->json([
            'message' => 'Transaksi berhasil disimpan.',
            'receipt' => $this->formatReceipt($transaction),
        ]);
    }

    public function history(OutletContext $outletContext): Response
    {
        $outlet = $outletContext->current();

        $transactions = $outlet
            ? Transaction::query()
                ->where('outlet_id', $outlet->id)
                ->with(['items', 'payments', 'customer', 'user'])
                ->latest('transacted_at')
                ->limit(50)
                ->get()
                ->map(fn (Transaction $tx): array => $this->formatReceipt($tx))
                ->values()
            : collect();

        return Inertia::render('core/pos/history', [
            'transactions' => $transactions,
            'outletReceipt' => $outlet ? [
                'name' => $outlet->name,
                'phone' => $outlet->phone,
                'address' => $outlet->address,
                'receipt_header' => $outlet->receipt_header,
                'receipt_footer' => $outlet->receipt_footer,
            ] : null,
        ]);
    }

    public function void(Request $request, Transaction $transaction, OutletContext $outletContext): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet || $transaction->outlet_id !== $outlet->id) {
            abort(403);
        }

        if ($transaction->status === 'voided') {
            return back()->with('error', 'Transaksi ini sudah dibatalkan sebelumnya.');
        }

        $validated = $request->validate([
            'reason' => ['required', 'string', 'max:255'],
        ]);

        DB::transaction(function () use ($transaction, $validated, $request): void {
            $transaction->load('items');

            foreach ($transaction->items as $line) {
                if (! $line->item_id) {
                    continue;
                }

                $item = Item::query()->find($line->item_id);

                if ($item && $item->track_stock && $item->item_type === 'product') {
                    $item->forceFill([
                        'stock_qty' => round($item->stock_qty + $line->quantity, 3),
                    ])->save();
                }
            }

            $transaction->update([
                'status' => 'voided',
                'voided_at' => now(),
                'voided_by' => $request->user()->id,
                'void_reason' => $validated['reason'],
            ]);
        });

        AuditLogger::record(
            action: 'pos.void',
            description: "Membatalkan (void) nota {$transaction->invoice_number}: {$validated['reason']}",
            outlet: $outlet,
            user: $request->user(),
            subject: $transaction,
            properties: ['invoice_number' => $transaction->invoice_number, 'reason' => $validated['reason']],
        );

        return back()->with('success', "Transaksi {$transaction->invoice_number} dibatalkan dan stok dikembalikan.");
    }

    /**
     * @return array<string, mixed>
     */
    protected function formatReceipt(Transaction $transaction): array
    {
        return [
            'id' => $transaction->id,
            'invoice_number' => $transaction->invoice_number,
            'transacted_at' => $transaction->transacted_at?->format('d M Y H:i'),
            'cashier_name' => $transaction->user?->name ?? '-',
            'customer_name' => $transaction->customer?->name ?? 'Pelanggan Umum',
            'subtotal' => $transaction->subtotal,
            'discount_amount' => $transaction->discount_amount,
            'total_amount' => $transaction->total_amount,
            'paid_amount' => $transaction->paid_amount,
            'change_amount' => $transaction->change_amount,
            'status' => $transaction->status,
            'notes' => $transaction->notes,
            'void_reason' => $transaction->void_reason,
            'items' => $transaction->items->map(fn ($line): array => [
                'item_name' => $line->item_name,
                'unit' => $line->unit,
                'quantity' => $line->quantity,
                'unit_price' => $line->unit_price,
                'discount_amount' => $line->discount_amount,
                'subtotal' => $line->subtotal,
            ])->values()->all(),
            'payments' => $transaction->payments->map(fn ($payment): array => [
                'method' => $payment->method,
                'amount' => $payment->amount,
                'reference' => $payment->reference,
            ])->values()->all(),
        ];
    }
}
