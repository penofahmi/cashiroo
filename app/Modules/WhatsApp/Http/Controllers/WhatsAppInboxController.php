<?php

namespace App\Modules\WhatsApp\Http\Controllers;

use App\Core\Context\OutletContext;
use App\Core\Models\CashShift;
use App\Core\Models\Customer;
use App\Core\Models\Item;
use App\Core\Models\Transaction;
use App\Core\Support\AuditLogger;
use App\Http\Controllers\Controller;
use App\Modules\WhatsApp\Models\WhatsAppOrder;
use App\Modules\WhatsApp\Services\WhatsAppManager;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class WhatsAppInboxController extends Controller
{
    public function index(Request $request, OutletContext $outletContext): Response
    {
        $outlet = $outletContext->current();
        $statusFilter = $request->string('status')->toString() ?: 'open';

        $orders = $outlet
            ? WhatsAppOrder::query()
                ->where('outlet_id', $outlet->id)
                ->with(['customer', 'transaction'])
                ->when($statusFilter === 'open', fn ($q) => $q->whereIn('status', ['new', 'processing']))
                ->when($statusFilter === 'converted', fn ($q) => $q->where('status', 'converted'))
                ->latest('received_at')
                ->limit(50)
                ->get()
                ->map(fn (WhatsAppOrder $order): array => [
                    'id' => $order->id,
                    'order_code' => $order->order_code,
                    'sender_name' => $order->sender_name,
                    'sender_phone' => $order->sender_phone,
                    'raw_message' => $order->raw_message,
                    'channel' => $order->channel,
                    'status' => $order->status,
                    'estimated_total' => $order->estimated_total,
                    'notes' => $order->notes,
                    'invoice_number' => $order->transaction?->invoice_number,
                    'received_at' => $order->received_at?->format('d M Y H:i'),
                    'received_human' => $order->received_at?->diffForHumans(),
                ])
                ->values()
            : collect();

        $catalogItems = $outlet
            ? Item::query()
                ->where('outlet_id', $outlet->id)
                ->where('is_active', true)
                ->orderBy('name')
                ->get(['id', 'name', 'unit', 'sell_price', 'item_type', 'stock_qty'])
            : collect();

        return Inertia::render('modules/whatsapp/inbox', [
            'orders' => $orders,
            'catalogItems' => $catalogItems,
            'filters' => ['status' => $statusFilter],
            'outletReceipt' => $outlet ? [
                'name' => $outlet->name,
                'phone' => $outlet->phone,
                'address' => $outlet->address,
                'receipt_header' => $outlet->receipt_header,
                'receipt_footer' => $outlet->receipt_footer,
            ] : null,
        ]);
    }

    public function storeOrder(Request $request, OutletContext $outletContext, WhatsAppManager $waManager): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet) {
            return back()->with('error', 'Pilih outlet terlebih dahulu.');
        }

        $validated = $request->validate([
            'sender_name' => ['required', 'string', 'max:120'],
            'sender_phone' => ['required', 'string', 'max:30'],
            'raw_message' => ['required', 'string', 'max:1500'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $phone = $waManager->normalizePhone($validated['sender_phone']);

        $customer = Customer::query()
            ->where('outlet_id', $outlet->id)
            ->where('phone', $phone)
            ->first();

        if (! $customer) {
            $customer = Customer::query()->create([
                'outlet_id' => $outlet->id,
                'name' => $validated['sender_name'],
                'phone' => $phone,
                'is_active' => true,
            ]);
        }

        $order = WhatsAppOrder::query()->create([
            'outlet_id' => $outlet->id,
            'customer_id' => $customer->id,
            'user_id' => $request->user()?->id,
            'order_code' => 'WA-'.now()->format('Ymd-His').'-'.strtoupper(Str::random(3)),
            'sender_name' => $validated['sender_name'],
            'sender_phone' => $phone,
            'raw_message' => $validated['raw_message'],
            'channel' => 'manual',
            'status' => 'new',
            'notes' => $validated['notes'] ?? null,
            'received_at' => now(),
        ]);

        AuditLogger::record(
            action: 'whatsapp.order.create',
            description: "Mencatat order WhatsApp {$order->order_code} dari {$order->sender_name}",
            outlet: $outlet,
            user: $request->user(),
            moduleKey: 'whatsapp',
            subject: $order,
        );

        return back()->with('success', "Order WhatsApp {$order->order_code} masuk antrean.");
    }

    public function updateStatus(Request $request, WhatsAppOrder $order, OutletContext $outletContext, WhatsAppManager $waManager): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet || $order->outlet_id !== $outlet->id) {
            abort(403);
        }

        $validated = $request->validate([
            'status' => ['required', Rule::in(['new', 'processing', 'cancelled'])],
            'notify_customer' => ['nullable', 'boolean'],
        ]);

        $order->update([
            'status' => $validated['status'],
            'user_id' => $request->user()?->id,
        ]);

        if (($validated['notify_customer'] ?? false) && $validated['status'] === 'processing') {
            $waManager->sendForOutlet(
                outlet: $outlet,
                phone: $order->sender_phone,
                message: "Halo {$order->sender_name}, pesanan Anda ({$order->order_code}) di {$outlet->name} sedang kami proses. Terima kasih!",
                messageType: 'order_confirm',
                user: $request->user(),
                metadata: ['order_code' => $order->order_code],
            );
        }

        return back()->with('success', "Status {$order->order_code} diperbarui.");
    }

    public function convertToSale(Request $request, WhatsAppOrder $order, OutletContext $outletContext, WhatsAppManager $waManager): JsonResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet || $order->outlet_id !== $outlet->id) {
            abort(403);
        }

        if ($order->status === 'converted' || $order->transaction_id !== null) {
            return response()->json(['message' => 'Order WhatsApp ini sudah dikonversi menjadi transaksi.'], 422);
        }

        $validated = $request->validate([
            'items' => ['required', 'array', 'min:1'],
            'items.*.item_id' => ['required', 'integer', Rule::exists('items', 'id')->where('outlet_id', $outlet->id)],
            'items.*.quantity' => ['required', 'numeric', 'gt:0'],
            'payment_method' => ['required', Rule::in(['cash', 'qris', 'transfer', 'other'])],
            'paid_amount' => ['required', 'numeric', 'gt:0'],
            'send_whatsapp_receipt' => ['nullable', 'boolean'],
        ]);

        $activeShift = CashShift::query()
            ->where('outlet_id', $outlet->id)
            ->where('status', 'open')
            ->latest('opened_at')
            ->first();

        $transaction = DB::transaction(function () use ($order, $validated, $outlet, $request, $activeShift): Transaction {
            $subtotal = 0.0;
            $prepared = [];

            foreach ($validated['items'] as $line) {
                $item = Item::query()->where('outlet_id', $outlet->id)->lockForUpdate()->findOrFail($line['item_id']);
                $qty = (float) $line['quantity'];
                $lineSubtotal = round($item->sell_price * $qty, 2);
                $subtotal += $lineSubtotal;

                $prepared[] = [
                    'item' => $item,
                    'quantity' => $qty,
                    'subtotal' => $lineSubtotal,
                ];
            }

            $totalAmount = round($subtotal, 2);
            $paidAmount = round((float) $validated['paid_amount'], 2);

            if ($paidAmount + 0.001 < $totalAmount) {
                abort(422, 'Nominal bayar kurang dari total pesanan.');
            }

            $changeAmount = max(0, round($paidAmount - $totalAmount, 2));

            $transaction = Transaction::query()->create([
                'outlet_id' => $outlet->id,
                'cash_shift_id' => $activeShift?->id,
                'user_id' => $request->user()->id,
                'customer_id' => $order->customer_id,
                'invoice_number' => 'INV-'.now()->format('Ymd-His').'-'.strtoupper(Str::random(3)),
                'transacted_at' => now(),
                'subtotal' => $totalAmount,
                'discount_amount' => 0,
                'tax_amount' => 0,
                'total_amount' => $totalAmount,
                'paid_amount' => $paidAmount,
                'change_amount' => $changeAmount,
                'status' => 'completed',
                'notes' => "Order WhatsApp {$order->order_code} ({$order->sender_name})",
                'meta' => [
                    'source' => 'whatsapp',
                    'wa_order_code' => $order->order_code,
                    'sender_phone' => $order->sender_phone,
                ],
            ]);

            foreach ($prepared as $line) {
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
                    'discount_amount' => 0,
                    'subtotal' => $line['subtotal'],
                ]);

                if ($item->track_stock && $item->item_type === 'product') {
                    $item->forceFill([
                        'stock_qty' => round($item->stock_qty - $line['quantity'], 3),
                    ])->save();
                }
            }

            $transaction->payments()->create([
                'method' => $validated['payment_method'],
                'amount' => $paidAmount,
                'paid_at' => now(),
            ]);

            $order->update([
                'transaction_id' => $transaction->id,
                'status' => 'converted',
                'estimated_total' => $totalAmount,
                'converted_at' => now(),
                'user_id' => $request->user()->id,
            ]);

            return $transaction->load(['items', 'payments', 'customer', 'user']);
        });

        if ($validated['send_whatsapp_receipt'] ?? true) {
            $receiptText = $waManager->formatReceiptText($outlet, $transaction);
            $waManager->sendForOutlet(
                outlet: $outlet,
                phone: $order->sender_phone,
                message: $receiptText,
                messageType: 'receipt',
                user: $request->user(),
                metadata: ['invoice_number' => $transaction->invoice_number],
            );
        }

        AuditLogger::record(
            action: 'whatsapp.order.convert',
            description: "Mengonversi order WA {$order->order_code} menjadi nota {$transaction->invoice_number}",
            outlet: $outlet,
            user: $request->user(),
            moduleKey: 'whatsapp',
            subject: $transaction,
        );

        return response()->json([
            'message' => "Order {$order->order_code} berhasil diproses menjadi nota {$transaction->invoice_number}.",
            'receipt' => [
                'id' => $transaction->id,
                'invoice_number' => $transaction->invoice_number,
                'transacted_at' => $transaction->transacted_at?->format('d M Y H:i'),
                'cashier_name' => $transaction->user?->name ?? '-',
                'customer_name' => $order->sender_name,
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

    public function sendReceipt(Request $request, Transaction $transaction, OutletContext $outletContext, WhatsAppManager $waManager): JsonResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet || $transaction->outlet_id !== $outlet->id) {
            abort(403);
        }

        $validated = $request->validate([
            'phone' => ['required', 'string', 'max:30'],
        ]);

        $receiptText = $waManager->formatReceiptText($outlet, $transaction);
        $log = $waManager->sendForOutlet(
            outlet: $outlet,
            phone: $validated['phone'],
            message: $receiptText,
            messageType: 'receipt',
            user: $request->user(),
            metadata: ['invoice_number' => $transaction->invoice_number],
        );

        AuditLogger::record(
            action: 'whatsapp.receipt.send',
            description: "Mengirim struk {$transaction->invoice_number} ke WhatsApp {$log->phone} ({$log->status})",
            outlet: $outlet,
            user: $request->user(),
            moduleKey: 'whatsapp',
            subject: $transaction,
        );

        if ($log->status !== 'sent') {
            return response()->json([
                'message' => $log->error_message ?? 'Gagal mengirim struk ke WhatsApp.',
            ], 502);
        }

        return response()->json([
            'message' => "Struk {$transaction->invoice_number} berhasil dikirim ke WhatsApp {$log->phone} (driver: {$log->driver}).",
        ]);
    }
}
