<?php

namespace App\Modules\Fnb\Http\Controllers;

use App\Core\Context\OutletContext;
use App\Core\Models\CashShift;
use App\Core\Models\Customer;
use App\Core\Models\Item;
use App\Core\Models\OutletNotification;
use App\Core\Models\Transaction;
use App\Core\Support\AuditLogger;
use App\Http\Controllers\Controller;
use App\Modules\Fnb\Models\FnbModifier;
use App\Modules\Fnb\Models\FnbOrder;
use App\Modules\Fnb\Models\FnbTable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class FnbTableAndOrderController extends Controller
{
    public function index(OutletContext $outletContext): Response
    {
        $outlet = $outletContext->current();

        $openOrders = $outlet
            ? FnbOrder::query()
                ->where('outlet_id', $outlet->id)
                ->where('bill_status', 'open')
                ->with(['table', 'customer', 'user', 'items'])
                ->latest('opened_at')
                ->get()
            : collect();

        $openByTable = $openOrders->whereNotNull('fnb_table_id')->keyBy('fnb_table_id');

        $tables = $outlet
            ? FnbTable::query()
                ->where('outlet_id', $outlet->id)
                ->where('is_active', true)
                ->orderBy('area')
                ->orderBy('code')
                ->get()
                ->map(function (FnbTable $table) use ($openByTable): array {
                    $activeOrder = $openByTable->get($table->id);

                    return [
                        'id' => $table->id,
                        'code' => $table->code,
                        'name' => $table->name,
                        'area' => $table->area,
                        'capacity' => $table->capacity,
                        'status' => $activeOrder ? 'occupied' : $table->status,
                        'active_order' => $activeOrder ? [
                            'id' => $activeOrder->id,
                            'order_number' => $activeOrder->order_number,
                            'guest_name' => $activeOrder->guest_name,
                            'subtotal' => $activeOrder->subtotal,
                            'kitchen_status' => $activeOrder->kitchen_status,
                            'items_count' => $activeOrder->items->count(),
                        ] : null,
                    ];
                })
                ->values()
            : collect();

        $formattedOpenBills = $openOrders
            ->map(fn (FnbOrder $order): array => [
                'id' => $order->id,
                'order_number' => $order->order_number,
                'order_type' => $order->order_type,
                'table_id' => $order->fnb_table_id,
                'table_name' => $order->table?->name,
                'table_code' => $order->table?->code,
                'customer_id' => $order->customer_id,
                'customer_name' => $order->customer?->name,
                'guest_name' => $order->guest_name ?: ($order->customer?->name ?? 'Tamu'),
                'kitchen_status' => $order->kitchen_status,
                'bill_status' => $order->bill_status,
                'subtotal' => $order->subtotal,
                'notes' => $order->notes,
                'opened_at' => $order->opened_at?->format('d M Y H:i'),
                'opened_human' => $order->opened_at?->diffForHumans(),
                'items' => $order->items->map(fn ($line): array => [
                    'id' => $line->id,
                    'item_id' => $line->item_id,
                    'item_name' => $line->item_name,
                    'unit' => $line->unit,
                    'quantity' => $line->quantity,
                    'unit_price' => $line->unit_price,
                    'modifiers_total' => $line->modifiers_total,
                    'modifiers' => $line->modifiers ?? [],
                    'kitchen_note' => $line->kitchen_note,
                    'subtotal' => $line->subtotal,
                    'kitchen_status' => $line->kitchen_status,
                ])->values()->all(),
            ])
            ->values();

        $modifiers = $outlet
            ? FnbModifier::query()
                ->where('outlet_id', $outlet->id)
                ->where('is_active', true)
                ->orderBy('group_name')
                ->orderBy('name')
                ->get(['id', 'group_name', 'name', 'extra_price'])
            : collect();

        $menuItems = $outlet
            ? Item::query()
                ->where('outlet_id', $outlet->id)
                ->where('is_active', true)
                ->orderBy('name')
                ->get(['id', 'name', 'unit', 'sell_price', 'item_type'])
            : collect();

        $customers = $outlet
            ? Customer::query()
                ->where('outlet_id', $outlet->id)
                ->where('is_active', true)
                ->orderBy('name')
                ->get(['id', 'name', 'phone'])
            : collect();

        return Inertia::render('modules/fnb/tables', [
            'tables' => $tables,
            'openBills' => $formattedOpenBills,
            'modifiers' => $modifiers,
            'menuItems' => $menuItems,
            'customers' => $customers,
            'outletReceipt' => $outlet ? [
                'name' => $outlet->name,
                'phone' => $outlet->phone,
                'address' => $outlet->address,
                'receipt_header' => $outlet->receipt_header,
                'receipt_footer' => $outlet->receipt_footer,
            ] : null,
        ]);
    }

    public function storeTable(Request $request, OutletContext $outletContext): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet) {
            return back()->with('error', 'Pilih outlet terlebih dahulu.');
        }

        $validated = $request->validate([
            'code' => ['required', 'string', 'max:20', Rule::unique('fnb_tables', 'code')->where('outlet_id', $outlet->id)],
            'name' => ['required', 'string', 'max:60'],
            'area' => ['nullable', 'string', 'max:50'],
            'capacity' => ['required', 'integer', 'min:1', 'max:50'],
        ]);

        $table = FnbTable::query()->create([
            'outlet_id' => $outlet->id,
            'code' => strtoupper($validated['code']),
            'name' => $validated['name'],
            'area' => ($validated['area'] ?? null) ?: 'Utama',
            'capacity' => (int) $validated['capacity'],
            'status' => 'available',
            'is_active' => true,
        ]);

        AuditLogger::record(
            action: 'fnb.table.create',
            description: "Menambahkan meja {$table->name} ({$table->code})",
            outlet: $outlet,
            user: $request->user(),
            moduleKey: 'fnb',
            subject: $table,
        );

        return back()->with('success', "Meja {$table->name} berhasil ditambahkan.");
    }

    public function destroyTable(Request $request, FnbTable $table, OutletContext $outletContext): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet || $table->outlet_id !== $outlet->id) {
            abort(403);
        }

        $hasOpenBill = $table->orders()->where('bill_status', 'open')->exists();

        if ($hasOpenBill) {
            return back()->with('error', 'Meja sedang memiliki Open Bill aktif dan tidak dapat dihapus.');
        }

        $name = $table->name;
        $table->delete();

        return back()->with('success', "Meja {$name} berhasil dihapus.");
    }

    public function storeModifier(Request $request, OutletContext $outletContext): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet) {
            return back()->with('error', 'Pilih outlet terlebih dahulu.');
        }

        $validated = $request->validate([
            'group_name' => ['required', 'string', 'max:60'],
            'name' => ['required', 'string', 'max:80'],
            'extra_price' => ['required', 'numeric', 'min:0'],
        ]);

        $modifier = FnbModifier::query()->create([
            'outlet_id' => $outlet->id,
            'group_name' => $validated['group_name'],
            'name' => $validated['name'],
            'extra_price' => (float) $validated['extra_price'],
            'is_active' => true,
        ]);

        AuditLogger::record(
            action: 'fnb.modifier.create',
            description: "Menambahkan varian/topping {$modifier->group_name}: {$modifier->name}",
            outlet: $outlet,
            user: $request->user(),
            moduleKey: 'fnb',
            subject: $modifier,
        );

        return back()->with('success', "Varian/topping {$modifier->name} berhasil disimpan.");
    }

    public function destroyModifier(Request $request, FnbModifier $modifier, OutletContext $outletContext): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet || $modifier->outlet_id !== $outlet->id) {
            abort(403);
        }

        $modifier->delete();

        return back()->with('success', 'Varian/topping berhasil dihapus.');
    }

    public function storeOrder(Request $request, OutletContext $outletContext): RedirectResponse|JsonResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet) {
            return $request->expectsJson()
                ? response()->json(['message' => 'Pilih outlet terlebih dahulu.'], 422)
                : back()->with('error', 'Pilih outlet terlebih dahulu.');
        }

        $validated = $request->validate([
            'order_type' => ['required', Rule::in(['dine_in', 'takeaway', 'delivery'])],
            'fnb_table_id' => ['nullable', 'integer', Rule::exists('fnb_tables', 'id')->where('outlet_id', $outlet->id)],
            'customer_id' => ['nullable', 'integer', Rule::exists('customers', 'id')->where('outlet_id', $outlet->id)],
            'guest_name' => ['nullable', 'string', 'max:100'],
            'notes' => ['nullable', 'string', 'max:500'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.item_id' => ['required', 'integer', Rule::exists('items', 'id')->where('outlet_id', $outlet->id)],
            'items.*.quantity' => ['required', 'numeric', 'gt:0'],
            'items.*.modifier_ids' => ['nullable', 'array'],
            'items.*.modifier_ids.*' => ['integer'],
            'items.*.kitchen_note' => ['nullable', 'string', 'max:255'],
        ]);

        $order = DB::transaction(function () use ($validated, $outlet, $request): FnbOrder {
            $tableId = $validated['order_type'] === 'dine_in' ? ($validated['fnb_table_id'] ?? null) : null;

            $order = FnbOrder::query()->create([
                'outlet_id' => $outlet->id,
                'fnb_table_id' => $tableId,
                'customer_id' => $validated['customer_id'] ?? null,
                'user_id' => $request->user()->id,
                'order_number' => 'FNB-'.now()->format('Ymd-His').'-'.strtoupper(Str::random(3)),
                'order_type' => $validated['order_type'],
                'guest_name' => $validated['guest_name'] ?? null,
                'kitchen_status' => 'queued',
                'bill_status' => 'open',
                'subtotal' => 0,
                'notes' => $validated['notes'] ?? null,
                'opened_at' => now(),
            ]);

            $subtotal = $this->attachItemsToOrder($order, $validated['items'], $outlet->id);
            $order->update(['subtotal' => round($subtotal, 2)]);

            if ($tableId) {
                FnbTable::query()->whereKey($tableId)->update(['status' => 'occupied']);
            }

            return $order->load(['table', 'items']);
        });

        AuditLogger::record(
            action: 'fnb.open_bill.create',
            description: "Membuka Open Bill {$order->order_number} ({$order->order_type}) senilai Rp ".number_format($order->subtotal, 0, ',', '.'),
            outlet: $outlet,
            user: $request->user(),
            moduleKey: 'fnb',
            subject: $order,
        );

        if ($request->expectsJson()) {
            return response()->json([
                'message' => "Open Bill {$order->order_number} disimpan & dikirim ke antrean dapur.",
                'order' => $order,
            ]);
        }

        return back()->with('success', "Open Bill {$order->order_number} berhasil dibuat & masuk antrean dapur.");
    }

    public function addOrderItem(Request $request, FnbOrder $order, OutletContext $outletContext): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet || $order->outlet_id !== $outlet->id) {
            abort(403);
        }

        if ($order->bill_status !== 'open') {
            return back()->with('error', 'Pesanan ini sudah ditutup dan tidak dapat ditambah item.');
        }

        $validated = $request->validate([
            'items' => ['required', 'array', 'min:1'],
            'items.*.item_id' => ['required', 'integer', Rule::exists('items', 'id')->where('outlet_id', $outlet->id)],
            'items.*.quantity' => ['required', 'numeric', 'gt:0'],
            'items.*.modifier_ids' => ['nullable', 'array'],
            'items.*.modifier_ids.*' => ['integer'],
            'items.*.kitchen_note' => ['nullable', 'string', 'max:255'],
        ]);

        DB::transaction(function () use ($order, $validated, $outlet): void {
            $addedSubtotal = $this->attachItemsToOrder($order, $validated['items'], $outlet->id);
            $newSubtotal = round($order->subtotal + $addedSubtotal, 2);

            $order->update([
                'subtotal' => $newSubtotal,
                'kitchen_status' => 'queued',
            ]);
        });

        AuditLogger::record(
            action: 'fnb.open_bill.add_item',
            description: "Menambah item pesanan pada Open Bill {$order->order_number}",
            outlet: $outlet,
            user: $request->user(),
            moduleKey: 'fnb',
            subject: $order,
        );

        return back()->with('success', "Item tambahan berhasil masuk ke {$order->order_number}.");
    }

    public function cancelOrder(Request $request, FnbOrder $order, OutletContext $outletContext): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet || $order->outlet_id !== $outlet->id) {
            abort(403);
        }

        if ($order->bill_status !== 'open') {
            return back()->with('error', 'Open Bill ini sudah tidak aktif.');
        }

        DB::transaction(function () use ($order): void {
            $order->update([
                'bill_status' => 'cancelled',
                'closed_at' => now(),
            ]);

            if ($order->fnb_table_id) {
                $stillOccupied = FnbOrder::query()
                    ->where('fnb_table_id', $order->fnb_table_id)
                    ->where('bill_status', 'open')
                    ->exists();

                if (! $stillOccupied) {
                    FnbTable::query()->whereKey($order->fnb_table_id)->update(['status' => 'available']);
                }
            }
        });

        AuditLogger::record(
            action: 'fnb.open_bill.cancel',
            description: "Membatalkan Open Bill {$order->order_number}",
            outlet: $outlet,
            user: $request->user(),
            moduleKey: 'fnb',
            subject: $order,
        );

        return back()->with('success', "Open Bill {$order->order_number} dibatalkan.");
    }

    public function settleOrder(Request $request, FnbOrder $order, OutletContext $outletContext): JsonResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet || $order->outlet_id !== $outlet->id) {
            abort(403);
        }

        if ($order->bill_status !== 'open') {
            return response()->json(['message' => 'Open Bill ini sudah ditutup.'], 422);
        }

        $validated = $request->validate([
            'discount_amount' => ['nullable', 'numeric', 'min:0'],
            'payments' => ['required', 'array', 'min:1'],
            'payments.*.method' => ['required', Rule::in(['cash', 'qris', 'transfer', 'other'])],
            'payments.*.amount' => ['required', 'numeric', 'gt:0'],
            'payments.*.reference' => ['nullable', 'string', 'max:100'],
        ]);

        $discount = (float) ($validated['discount_amount'] ?? 0);

        if ($discount > 0 && ! $request->user()?->hasOutletPermission($outlet, 'core.pos.discount')) {
            return response()->json(['message' => 'Anda tidak memiliki izin memberikan diskon manual.'], 403);
        }

        $activeShift = CashShift::query()
            ->where('outlet_id', $outlet->id)
            ->where('status', 'open')
            ->latest('opened_at')
            ->first();

        $transaction = DB::transaction(function () use ($order, $validated, $outlet, $request, $activeShift, $discount): Transaction {
            $order->load(['items', 'table']);

            $subtotal = round((float) $order->items->sum('subtotal'), 2);
            $totalAmount = max(0, round($subtotal - $discount, 2));
            $paidAmount = round((float) collect($validated['payments'])->sum('amount'), 2);

            if ($paidAmount + 0.001 < $totalAmount) {
                abort(422, 'Jumlah pembayaran kurang dari total tagihan Open Bill.');
            }

            $changeAmount = max(0, round($paidAmount - $totalAmount, 2));

            $transaction = Transaction::query()->create([
                'outlet_id' => $outlet->id,
                'cash_shift_id' => $activeShift?->id,
                'user_id' => $request->user()->id,
                'customer_id' => $order->customer_id,
                'invoice_number' => 'INV-'.now()->format('Ymd-His').'-'.strtoupper(Str::random(3)),
                'transacted_at' => now(),
                'subtotal' => $subtotal,
                'discount_amount' => round($discount, 2),
                'tax_amount' => 0,
                'total_amount' => $totalAmount,
                'paid_amount' => $paidAmount,
                'change_amount' => $changeAmount,
                'status' => 'completed',
                'notes' => "Pelunasan {$order->order_number} ({$order->order_type})",
                'meta' => [
                    'fnb_order_number' => $order->order_number,
                    'order_type' => $order->order_type,
                    'table_name' => $order->table?->name,
                    'guest_name' => $order->guest_name,
                ],
            ]);

            foreach ($order->items as $line) {
                $item = $line->item_id ? Item::query()->lockForUpdate()->find($line->item_id) : null;
                $effectivePrice = round($line->unit_price + $line->modifiers_total, 2);

                $modifierNames = collect($line->modifiers ?? [])->pluck('name')->implode(', ');
                $displayName = $modifierNames !== '' ? "{$line->item_name} ({$modifierNames})" : $line->item_name;

                $transaction->items()->create([
                    'item_id' => $line->item_id,
                    'item_name' => $displayName,
                    'item_type' => $item?->item_type ?? 'product',
                    'unit' => $line->unit,
                    'quantity' => $line->quantity,
                    'unit_cost' => $item?->cost_price ?? 0,
                    'unit_price' => $effectivePrice,
                    'discount_amount' => 0,
                    'subtotal' => $line->subtotal,
                    'meta' => [
                        'modifiers' => $line->modifiers,
                        'kitchen_note' => $line->kitchen_note,
                    ],
                ]);

                if ($item && $item->track_stock && $item->item_type === 'product') {
                    $item->forceFill([
                        'stock_qty' => round($item->stock_qty - $line->quantity, 3),
                    ])->save();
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

            $order->update([
                'transaction_id' => $transaction->id,
                'bill_status' => 'paid',
                'closed_at' => now(),
            ]);

            if ($order->fnb_table_id) {
                $stillOccupied = FnbOrder::query()
                    ->where('fnb_table_id', $order->fnb_table_id)
                    ->where('bill_status', 'open')
                    ->exists();

                if (! $stillOccupied) {
                    FnbTable::query()->whereKey($order->fnb_table_id)->update(['status' => 'available']);
                }
            }

            return $transaction->load(['items', 'payments', 'customer', 'user']);
        });

        AuditLogger::record(
            action: 'fnb.open_bill.settle',
            description: "Melunasi Open Bill {$order->order_number} ke nota {$transaction->invoice_number} (Rp ".number_format($transaction->total_amount, 0, ',', '.').')',
            outlet: $outlet,
            user: $request->user(),
            moduleKey: 'fnb',
            subject: $transaction,
        );

        OutletNotification::query()->create([
            'outlet_id' => $outlet->id,
            'category' => 'module',
            'level' => 'success',
            'title' => "Open Bill {$order->order_number} lunas",
            'body' => "Nota {$transaction->invoice_number} sebesar Rp ".number_format($transaction->total_amount, 0, ',', '.').' telah dibayar.',
            'action_url' => '/pos/history',
        ]);

        return response()->json([
            'message' => "Open Bill {$order->order_number} berhasil dibayar.",
            'receipt' => [
                'id' => $transaction->id,
                'invoice_number' => $transaction->invoice_number,
                'transacted_at' => $transaction->transacted_at?->format('d M Y H:i'),
                'cashier_name' => $transaction->user?->name ?? '-',
                'customer_name' => $order->guest_name ?: ($transaction->customer?->name ?? 'Pelanggan Umum'),
                'subtotal' => $transaction->subtotal,
                'discount_amount' => $transaction->discount_amount,
                'total_amount' => $transaction->total_amount,
                'paid_amount' => $transaction->paid_amount,
                'change_amount' => $transaction->change_amount,
                'status' => $transaction->status,
                'notes' => $transaction->notes,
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
            ],
        ]);
    }

    /**
     * @param  list<array<string, mixed>>  $itemsPayload
     */
    protected function attachItemsToOrder(FnbOrder $order, array $itemsPayload, int $outletId): float
    {
        $totalAdded = 0.0;

        foreach ($itemsPayload as $line) {
            $item = Item::query()->where('outlet_id', $outletId)->findOrFail($line['item_id']);
            $qty = (float) $line['quantity'];
            $modifierIds = $line['modifier_ids'] ?? [];

            $selectedModifiers = $modifierIds !== []
                ? FnbModifier::query()
                    ->where('outlet_id', $outletId)
                    ->whereIn('id', $modifierIds)
                    ->get()
                    ->map(fn (FnbModifier $m): array => [
                        'id' => $m->id,
                        'group_name' => $m->group_name,
                        'name' => $m->name,
                        'extra_price' => $m->extra_price,
                    ])
                    ->values()
                    ->all()
                : [];

            $modifiersTotal = round((float) collect($selectedModifiers)->sum('extra_price'), 2);
            $lineSubtotal = round(($item->sell_price + $modifiersTotal) * $qty, 2);

            $order->items()->create([
                'item_id' => $item->id,
                'item_name' => $item->name,
                'unit' => $item->unit,
                'quantity' => $qty,
                'unit_price' => $item->sell_price,
                'modifiers_total' => $modifiersTotal,
                'modifiers' => $selectedModifiers,
                'kitchen_note' => ($line['kitchen_note'] ?? null) ?: null,
                'subtotal' => $lineSubtotal,
                'kitchen_status' => 'queued',
            ]);

            $totalAdded += $lineSubtotal;
        }

        return $totalAdded;
    }
}
