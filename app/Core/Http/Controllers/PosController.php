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
use App\Modules\Fnb\Models\FnbOrder;
use App\Modules\Fnb\Models\FnbTable;
use App\Modules\Retail\Models\CustomerCredit;
use App\Modules\Retail\Models\ItemUnit;
use App\Modules\Retail\Models\ItemWholesaleTier;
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
        $hasRetail = $outlet?->hasModule('retail') ?? false;
        $hasFnb = $outlet?->hasModule('fnb') ?? false;

        $categories = $outlet
            ? Category::query()
                ->where('outlet_id', $outlet->id)
                ->where('is_active', true)
                ->orderBy('name')
                ->get(['id', 'name', 'type'])
            : collect();

        $itemsQuery = $outlet
            ? Item::query()
                ->where('outlet_id', $outlet->id)
                ->where('is_active', true)
                ->with($hasRetail ? ['category', 'units', 'wholesaleTiers'] : ['category'])
                ->orderBy('name')
                ->get()
            : collect();

        $items = $itemsQuery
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
                'units' => $hasRetail
                    ? $item->units->where('is_active', true)->map(fn (ItemUnit $u): array => [
                        'id' => $u->id,
                        'unit_name' => $u->unit_name,
                        'conversion_qty' => $u->conversion_qty,
                        'sell_price' => $u->sell_price,
                        'barcode' => $u->barcode,
                    ])->values()->all()
                    : [],
                'wholesale_tiers' => $hasRetail
                    ? $item->wholesaleTiers->where('is_active', true)->map(fn (ItemWholesaleTier $t): array => [
                        'id' => $t->id,
                        'min_qty' => $t->min_qty,
                        'unit_price' => $t->unit_price,
                        'label' => $t->label,
                    ])->values()->all()
                    : [],
            ])
            ->values();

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

        $fnbTables = ($outlet && $hasFnb)
            ? FnbTable::query()
                ->where('outlet_id', $outlet->id)
                ->where('is_active', true)
                ->orderBy('area')
                ->orderBy('code')
                ->get(['id', 'code', 'name', 'area', 'status'])
            : collect();

        $openBillsCount = ($outlet && $hasFnb)
            ? FnbOrder::query()
                ->where('outlet_id', $outlet->id)
                ->where('bill_status', 'open')
                ->count()
            : 0;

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
            'fnbTables' => $fnbTables,
            'openBillsCount' => $openBillsCount,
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

        $hasRetail = $outlet->hasModule('retail');
        $allowedMethods = $hasRetail ? ['cash', 'qris', 'transfer', 'kasbon', 'other'] : ['cash', 'qris', 'transfer', 'other'];

        $validated = $request->validate([
            'customer_id' => ['nullable', 'integer', Rule::exists('customers', 'id')->where('outlet_id', $outlet->id)],
            'discount_amount' => ['nullable', 'numeric', 'min:0'],
            'notes' => ['nullable', 'string', 'max:500'],
            'kasbon_due_date' => ['nullable', 'date'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.item_id' => ['required', 'integer', Rule::exists('items', 'id')->where('outlet_id', $outlet->id)],
            'items.*.item_unit_id' => ['nullable', 'integer'],
            'items.*.quantity' => ['required', 'numeric', 'gt:0'],
            'items.*.discount_amount' => ['nullable', 'numeric', 'min:0'],
            'payments' => ['required', 'array', 'min:1'],
            'payments.*.method' => ['required', Rule::in($allowedMethods)],
            'payments.*.amount' => ['required', 'numeric', 'gt:0'],
            'payments.*.reference' => ['nullable', 'string', 'max:100'],
        ]);

        $orderDiscount = (float) ($validated['discount_amount'] ?? 0);

        if ($orderDiscount > 0 && ! $request->user()?->hasOutletPermission($outlet, 'core.pos.discount')) {
            return response()->json(['message' => 'Anda tidak memiliki izin memberikan diskon manual.'], 403);
        }

        $kasbonAmount = round((float) collect($validated['payments'])->where('method', 'kasbon')->sum('amount'), 2);

        if ($kasbonAmount > 0 && empty($validated['customer_id'])) {
            return response()->json(['message' => 'Pilih pelanggan terlebih dahulu untuk pembayaran Kasbon / Piutang.'], 422);
        }

        $activeShift = CashShift::query()
            ->where('outlet_id', $outlet->id)
            ->where('status', 'open')
            ->latest('opened_at')
            ->first();

        $transaction = DB::transaction(function () use ($validated, $outlet, $request, $activeShift, $orderDiscount, $hasRetail, $kasbonAmount): Transaction {
            $subtotal = 0.0;
            $preparedLines = [];

            foreach ($validated['items'] as $line) {
                $item = Item::query()
                    ->where('outlet_id', $outlet->id)
                    ->with($hasRetail ? ['units', 'wholesaleTiers'] : [])
                    ->lockForUpdate()
                    ->findOrFail($line['item_id']);

                $qty = (float) $line['quantity'];
                $lineDiscount = (float) ($line['discount_amount'] ?? 0);

                if ($lineDiscount > 0 && ! $request->user()?->hasOutletPermission($outlet, 'core.pos.discount')) {
                    abort(403, 'Anda tidak memiliki izin memberikan diskon manual.');
                }

                $unitName = $item->unit;
                $unitPrice = $item->sell_price;
                $conversionQty = 1.0;
                $appliedWholesaleLabel = null;

                if ($hasRetail && ! empty($line['item_unit_id'])) {
                    $selectedUnit = $item->units->firstWhere('id', (int) $line['item_unit_id']);

                    if ($selectedUnit && $selectedUnit->is_active) {
                        $unitName = $selectedUnit->unit_name;
                        $unitPrice = $selectedUnit->sell_price;
                        $conversionQty = $selectedUnit->conversion_qty;
                    }
                } elseif ($hasRetail) {
                    $matchedTier = $item->wholesaleTiers
                        ->where('is_active', true)
                        ->filter(fn (ItemWholesaleTier $tier): bool => $qty >= $tier->min_qty)
                        ->sortByDesc('min_qty')
                        ->first();

                    if ($matchedTier) {
                        $unitPrice = $matchedTier->unit_price;
                        $appliedWholesaleLabel = $matchedTier->label;
                    }
                }

                $lineSubtotal = max(0, round(($unitPrice * $qty) - $lineDiscount, 2));
                $subtotal += $lineSubtotal;

                $preparedLines[] = [
                    'item' => $item,
                    'unit_name' => $unitName,
                    'unit_price' => $unitPrice,
                    'conversion_qty' => $conversionQty,
                    'wholesale_label' => $appliedWholesaleLabel,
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
                $stockDeduct = round($line['quantity'] * $line['conversion_qty'], 3);

                $transaction->items()->create([
                    'item_id' => $item->id,
                    'item_name' => $item->name,
                    'item_type' => $item->item_type,
                    'unit' => $line['unit_name'],
                    'quantity' => $line['quantity'],
                    'unit_cost' => round($item->cost_price * $line['conversion_qty'], 2),
                    'unit_price' => $line['unit_price'],
                    'discount_amount' => $line['discount_amount'],
                    'subtotal' => $line['subtotal'],
                    'meta' => [
                        'conversion_qty' => $line['conversion_qty'],
                        'wholesale_label' => $line['wholesale_label'],
                    ],
                ]);

                if ($item->track_stock && $item->item_type === 'product') {
                    $wasLow = $item->isLowStock();
                    $item->forceFill([
                        'stock_qty' => round($item->stock_qty - $stockDeduct, 3),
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

            if ($hasRetail && $kasbonAmount > 0 && ! empty($validated['customer_id'])) {
                CustomerCredit::query()->create([
                    'outlet_id' => $outlet->id,
                    'customer_id' => $validated['customer_id'],
                    'transaction_id' => $transaction->id,
                    'user_id' => $request->user()->id,
                    'reference_no' => 'KSB-'.now()->format('Ymd').'-'.strtoupper(Str::random(4)),
                    'total_amount' => $kasbonAmount,
                    'paid_amount' => 0,
                    'remaining_amount' => $kasbonAmount,
                    'due_date' => $validated['kasbon_due_date'] ?? now()->addDays(14)->toDateString(),
                    'status' => 'unpaid',
                    'notes' => "Kasbon dari nota {$transaction->invoice_number}",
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
                    $conversion = (float) ($line->meta['conversion_qty'] ?? 1);
                    $restoreQty = round($line->quantity * $conversion, 3);

                    $item->forceFill([
                        'stock_qty' => round($item->stock_qty + $restoreQty, 3),
                    ])->save();
                }
            }

            CustomerCredit::query()
                ->where('transaction_id', $transaction->id)
                ->where('paid_amount', 0)
                ->delete();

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
