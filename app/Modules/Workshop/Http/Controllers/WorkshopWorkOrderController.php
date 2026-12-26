<?php

namespace App\Modules\Workshop\Http\Controllers;

use App\Core\Context\OutletContext;
use App\Core\Contracts\WhatsAppDriverInterface;
use App\Core\Models\CashShift;
use App\Core\Models\Customer;
use App\Core\Models\Item;
use App\Core\Models\OutletNotification;
use App\Core\Models\Transaction;
use App\Core\Support\AuditLogger;
use App\Http\Controllers\Controller;
use App\Modules\Workshop\Models\WorkshopMechanic;
use App\Modules\Workshop\Models\WorkshopVehicle;
use App\Modules\Workshop\Models\WorkshopWorkOrder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class WorkshopWorkOrderController extends Controller
{
    public function index(Request $request, OutletContext $outletContext): Response
    {
        $outlet = $outletContext->current();
        $statusFilter = $request->string('status')->toString() ?: 'active';

        $workOrders = $outlet
            ? WorkshopWorkOrder::query()
                ->where('outlet_id', $outlet->id)
                ->with(['vehicle', 'customer', 'mechanic', 'items.mechanic', 'transaction'])
                ->when($statusFilter === 'active', fn ($q) => $q->whereIn('status', ['queued', 'in_progress', 'done']))
                ->when($statusFilter === 'completed', fn ($q) => $q->where('status', 'picked_up'))
                ->latest()
                ->limit(50)
                ->get()
                ->map(fn (WorkshopWorkOrder $wo): array => [
                    'id' => $wo->id,
                    'wo_number' => $wo->wo_number,
                    'plate_number' => $wo->plate_number ?: ($wo->vehicle?->plate_number ?? '-'),
                    'vehicle_label' => $wo->vehicle
                        ? trim(($wo->vehicle->brand ?? '').' '.($wo->vehicle->model ?? ''))
                        : null,
                    'customer_name' => $wo->customer?->name ?? 'Pelanggan Umum',
                    'customer_phone' => $wo->customer?->phone,
                    'mechanic_id' => $wo->mechanic_id,
                    'mechanic_name' => $wo->mechanic?->name ?? 'Belum ditugaskan',
                    'odometer_km' => $wo->odometer_km,
                    'complaint' => $wo->complaint,
                    'diagnosis' => $wo->diagnosis,
                    'status' => $wo->status,
                    'service_total' => $wo->service_total,
                    'parts_total' => $wo->parts_total,
                    'subtotal' => $wo->subtotal,
                    'commission_amount' => $wo->commission_amount,
                    'invoice_number' => $wo->transaction?->invoice_number,
                    'created_at' => $wo->created_at?->format('d M Y H:i'),
                    'paid_at' => $wo->paid_at?->format('d M Y H:i'),
                    'items' => $wo->items->map(fn ($line): array => [
                        'id' => $line->id,
                        'item_id' => $line->item_id,
                        'item_name' => $line->item_name,
                        'line_type' => $line->line_type,
                        'unit' => $line->unit,
                        'quantity' => $line->quantity,
                        'unit_price' => $line->unit_price,
                        'subtotal' => $line->subtotal,
                        'mechanic_name' => $line->mechanic?->name,
                        'commission_amount' => $line->commission_amount,
                    ])->values()->all(),
                ])
                ->values()
            : collect();

        $vehicles = $outlet
            ? WorkshopVehicle::query()
                ->where('outlet_id', $outlet->id)
                ->with('customer')
                ->orderBy('plate_number')
                ->get()
                ->map(fn (WorkshopVehicle $v): array => [
                    'id' => $v->id,
                    'plate_number' => $v->plate_number,
                    'vehicle_type' => $v->vehicle_type,
                    'brand' => $v->brand,
                    'model' => $v->model,
                    'last_km' => $v->last_km,
                    'customer_id' => $v->customer_id,
                    'customer_name' => $v->customer?->name,
                ])
                ->values()
            : collect();

        $mechanics = $outlet
            ? WorkshopMechanic::query()
                ->where('outlet_id', $outlet->id)
                ->where('is_active', true)
                ->orderBy('name')
                ->get(['id', 'name', 'specialty', 'commission_percent'])
            : collect();

        $customers = $outlet
            ? Customer::query()
                ->where('outlet_id', $outlet->id)
                ->where('is_active', true)
                ->orderBy('name')
                ->get(['id', 'name', 'phone'])
            : collect();

        $catalogItems = $outlet
            ? Item::query()
                ->where('outlet_id', $outlet->id)
                ->where('is_active', true)
                ->orderBy('item_type')
                ->orderBy('name')
                ->get(['id', 'name', 'item_type', 'unit', 'cost_price', 'sell_price', 'stock_qty'])
            : collect();

        return Inertia::render('modules/workshop/work-orders', [
            'workOrders' => $workOrders,
            'vehicles' => $vehicles,
            'mechanics' => $mechanics,
            'customers' => $customers,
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

    public function store(Request $request, OutletContext $outletContext): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet) {
            return back()->with('error', 'Pilih outlet terlebih dahulu.');
        }

        $validated = $request->validate([
            'vehicle_id' => ['nullable', 'integer', Rule::exists('workshop_vehicles', 'id')->where('outlet_id', $outlet->id)],
            'customer_id' => ['nullable', 'integer', Rule::exists('customers', 'id')->where('outlet_id', $outlet->id)],
            'mechanic_id' => ['nullable', 'integer', Rule::exists('workshop_mechanics', 'id')->where('outlet_id', $outlet->id)],
            'plate_number' => ['nullable', 'string', 'max:25'],
            'odometer_km' => ['nullable', 'integer', 'min:0'],
            'complaint' => ['required', 'string', 'max:1000'],
            'diagnosis' => ['nullable', 'string', 'max:1000'],
            'lines' => ['nullable', 'array'],
            'lines.*.item_id' => ['nullable', 'integer', Rule::exists('items', 'id')->where('outlet_id', $outlet->id)],
            'lines.*.item_name' => ['nullable', 'string', 'max:140'],
            'lines.*.line_type' => ['required_with:lines', Rule::in(['service', 'part'])],
            'lines.*.quantity' => ['required_with:lines', 'numeric', 'gt:0'],
            'lines.*.unit_price' => ['nullable', 'numeric', 'min:0'],
        ]);

        $wo = DB::transaction(function () use ($validated, $outlet, $request): WorkshopWorkOrder {
            $vehicle = ! empty($validated['vehicle_id'])
                ? WorkshopVehicle::query()->where('outlet_id', $outlet->id)->find($validated['vehicle_id'])
                : null;

            $customerId = $validated['customer_id'] ?? $vehicle?->customer_id;
            $plateNumber = strtoupper(trim((string) (($validated['plate_number'] ?? '') ?: ($vehicle?->plate_number ?? ''))));

            if ($vehicle && ! empty($validated['odometer_km']) && (int) $validated['odometer_km'] > $vehicle->last_km) {
                $vehicle->update(['last_km' => (int) $validated['odometer_km']]);
            }

            $wo = WorkshopWorkOrder::query()->create([
                'outlet_id' => $outlet->id,
                'vehicle_id' => $vehicle?->id,
                'customer_id' => $customerId,
                'mechanic_id' => $validated['mechanic_id'] ?? null,
                'user_id' => $request->user()->id,
                'wo_number' => 'SPK-'.now()->format('Ymd-His').'-'.strtoupper(Str::random(3)),
                'plate_number' => $plateNumber ?: null,
                'odometer_km' => $validated['odometer_km'] ?? $vehicle?->last_km,
                'complaint' => $validated['complaint'],
                'diagnosis' => $validated['diagnosis'] ?? null,
                'status' => 'queued',
            ]);

            if (! empty($validated['lines'])) {
                $this->appendLines($wo, $validated['lines'], $outlet->id);
            }

            return $wo;
        });

        AuditLogger::record(
            action: 'workshop.wo.create',
            description: "Membuat SPK {$wo->wo_number} ({$wo->plate_number}) — {$wo->complaint}",
            outlet: $outlet,
            user: $request->user(),
            moduleKey: 'workshop',
            subject: $wo,
        );

        return back()->with('success', "SPK {$wo->wo_number} berhasil dibuat.");
    }

    public function addItem(Request $request, WorkshopWorkOrder $workOrder, OutletContext $outletContext): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet || $workOrder->outlet_id !== $outlet->id) {
            abort(403);
        }

        if (in_array($workOrder->status, ['picked_up', 'cancelled'], true)) {
            return back()->with('error', 'SPK ini sudah ditutup dan tidak dapat diubah.');
        }

        $validated = $request->validate([
            'item_id' => ['nullable', 'integer', Rule::exists('items', 'id')->where('outlet_id', $outlet->id)],
            'item_name' => ['nullable', 'string', 'max:140'],
            'line_type' => ['required', Rule::in(['service', 'part'])],
            'quantity' => ['required', 'numeric', 'gt:0'],
            'unit_price' => ['nullable', 'numeric', 'min:0'],
            'mechanic_id' => ['nullable', 'integer', Rule::exists('workshop_mechanics', 'id')->where('outlet_id', $outlet->id)],
        ]);

        if (empty($validated['item_id']) && empty($validated['item_name'])) {
            return back()->with('error', 'Pilih item dari katalog atau isi nama jasa/sparepart.');
        }

        DB::transaction(function () use ($workOrder, $validated, $outlet): void {
            $this->appendLines($workOrder, [$validated], $outlet->id);
        });

        AuditLogger::record(
            action: 'workshop.wo.add_item',
            description: "Menambah jasa/sparepart ke SPK {$workOrder->wo_number}",
            outlet: $outlet,
            user: $request->user(),
            moduleKey: 'workshop',
            subject: $workOrder,
        );

        return back()->with('success', "Item berhasil ditambahkan ke {$workOrder->wo_number}.");
    }

    public function updateStatus(
        Request $request,
        WorkshopWorkOrder $workOrder,
        OutletContext $outletContext,
        WhatsAppDriverInterface $whatsAppDriver,
    ): RedirectResponse {
        $outlet = $outletContext->current();

        if (! $outlet || $workOrder->outlet_id !== $outlet->id) {
            abort(403);
        }

        $validated = $request->validate([
            'status' => ['required', Rule::in(['queued', 'in_progress', 'done', 'cancelled'])],
            'diagnosis' => ['nullable', 'string', 'max:1000'],
        ]);

        $nextStatus = $validated['status'];

        $workOrder->update([
            'status' => $nextStatus,
            'diagnosis' => $validated['diagnosis'] ?? $workOrder->diagnosis,
            'started_at' => $nextStatus === 'in_progress' && ! $workOrder->started_at ? now() : $workOrder->started_at,
            'completed_at' => $nextStatus === 'done' ? now() : $workOrder->completed_at,
        ]);

        AuditLogger::record(
            action: 'workshop.wo.status',
            description: "Status SPK {$workOrder->wo_number} diubah menjadi {$nextStatus}",
            outlet: $outlet,
            user: $request->user(),
            moduleKey: 'workshop',
            subject: $workOrder,
        );

        if ($nextStatus === 'done') {
            $plate = $workOrder->plate_number ?: '-';

            OutletNotification::query()->create([
                'outlet_id' => $outlet->id,
                'category' => 'module',
                'level' => 'success',
                'title' => "Servis {$workOrder->wo_number} ({$plate}) selesai",
                'body' => 'Kendaraan selesai dikerjakan dan siap diambil / dibayar di kasir.',
                'action_url' => '/modules/workshop/work-orders',
            ]);

            $workOrder->load('customer');

            if ($outlet->hasModule('whatsapp') && $workOrder->customer?->phone) {
                $msg = "Halo {$workOrder->customer->name}, servis kendaraan {$plate} ({$workOrder->wo_number}) di {$outlet->name} sudah SELESAI dan siap diambil. Total tagihan: Rp ".number_format($workOrder->subtotal, 0, ',', '.').'.';
                $whatsAppDriver->sendText($workOrder->customer->phone, $msg, ['wo_number' => $workOrder->wo_number]);
            }
        }

        return back()->with('success', "Status {$workOrder->wo_number} diperbarui.");
    }

    public function settle(Request $request, WorkshopWorkOrder $workOrder, OutletContext $outletContext): JsonResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet || $workOrder->outlet_id !== $outlet->id) {
            abort(403);
        }

        if ($workOrder->status === 'picked_up' || $workOrder->transaction_id !== null) {
            return response()->json(['message' => 'SPK ini sudah dibayar sebelumnya.'], 422);
        }

        if ($workOrder->items()->count() === 0) {
            return response()->json(['message' => 'Tambahkan minimal 1 jasa atau sparepart sebelum melunasi SPK.'], 422);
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

        $transaction = DB::transaction(function () use ($workOrder, $validated, $outlet, $request, $activeShift, $discount): Transaction {
            $workOrder->load(['items', 'vehicle', 'customer', 'mechanic']);

            $subtotal = round((float) $workOrder->items->sum('subtotal'), 2);
            $totalAmount = max(0, round($subtotal - $discount, 2));
            $paidAmount = round((float) collect($validated['payments'])->sum('amount'), 2);

            if ($paidAmount + 0.001 < $totalAmount) {
                abort(422, 'Jumlah pembayaran kurang dari total tagihan SPK.');
            }

            $changeAmount = max(0, round($paidAmount - $totalAmount, 2));

            $transaction = Transaction::query()->create([
                'outlet_id' => $outlet->id,
                'cash_shift_id' => $activeShift?->id,
                'user_id' => $request->user()->id,
                'customer_id' => $workOrder->customer_id,
                'invoice_number' => 'INV-'.now()->format('Ymd-His').'-'.strtoupper(Str::random(3)),
                'transacted_at' => now(),
                'subtotal' => $subtotal,
                'discount_amount' => round($discount, 2),
                'tax_amount' => 0,
                'total_amount' => $totalAmount,
                'paid_amount' => $paidAmount,
                'change_amount' => $changeAmount,
                'status' => 'completed',
                'notes' => "Servis {$workOrder->wo_number} ({$workOrder->plate_number})",
                'meta' => [
                    'wo_number' => $workOrder->wo_number,
                    'plate_number' => $workOrder->plate_number,
                    'mechanic_name' => $workOrder->mechanic?->name,
                ],
            ]);

            foreach ($workOrder->items as $line) {
                $item = $line->item_id ? Item::query()->lockForUpdate()->find($line->item_id) : null;

                $transaction->items()->create([
                    'item_id' => $line->item_id,
                    'item_name' => $line->item_name,
                    'item_type' => $line->line_type === 'service' ? 'service' : 'product',
                    'unit' => $line->unit,
                    'quantity' => $line->quantity,
                    'unit_cost' => $line->unit_cost,
                    'unit_price' => $line->unit_price,
                    'discount_amount' => 0,
                    'subtotal' => $line->subtotal,
                    'meta' => [
                        'line_type' => $line->line_type,
                        'commission_amount' => $line->commission_amount,
                    ],
                ]);

                // Only deduct stock for spareparts (NOT services)
                if ($line->line_type === 'part' && $item && $item->track_stock && $item->item_type === 'product') {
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

            $workOrder->update([
                'transaction_id' => $transaction->id,
                'status' => 'picked_up',
                'completed_at' => $workOrder->completed_at ?? now(),
                'paid_at' => now(),
            ]);

            return $transaction->load(['items', 'payments', 'customer', 'user']);
        });

        AuditLogger::record(
            action: 'workshop.wo.settle',
            description: "Melunasi SPK {$workOrder->wo_number} ke nota {$transaction->invoice_number} (Rp ".number_format($transaction->total_amount, 0, ',', '.').')',
            outlet: $outlet,
            user: $request->user(),
            moduleKey: 'workshop',
            subject: $transaction,
        );

        return response()->json([
            'message' => "SPK {$workOrder->wo_number} berhasil dibayar.",
            'receipt' => [
                'id' => $transaction->id,
                'invoice_number' => $transaction->invoice_number,
                'transacted_at' => $transaction->transacted_at?->format('d M Y H:i'),
                'cashier_name' => $transaction->user?->name ?? '-',
                'customer_name' => ($transaction->customer?->name ?? 'Pelanggan Umum').($workOrder->plate_number ? " ({$workOrder->plate_number})" : ''),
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
     * @param  list<array<string, mixed>>  $lines
     */
    protected function appendLines(WorkshopWorkOrder $wo, array $lines, int $outletId): void
    {
        $defaultMechanic = $wo->mechanic_id
            ? WorkshopMechanic::query()->find($wo->mechanic_id)
            : null;

        foreach ($lines as $line) {
            $catalogItem = ! empty($line['item_id'])
                ? Item::query()->where('outlet_id', $outletId)->find($line['item_id'])
                : null;

            $lineType = $line['line_type'] ?? ($catalogItem?->item_type === 'service' ? 'service' : 'part');
            $itemName = ($line['item_name'] ?? null) ?: ($catalogItem?->name ?? 'Layanan Servis');
            $qty = (float) ($line['quantity'] ?? 1);
            $unitPrice = isset($line['unit_price']) && $line['unit_price'] !== ''
                ? (float) $line['unit_price']
                : ($catalogItem?->sell_price ?? 0.0);
            $unitCost = $lineType === 'part' ? ($catalogItem?->cost_price ?? 0.0) : 0.0;
            $unit = $catalogItem?->unit ?? ($lineType === 'service' ? 'jasa' : 'pcs');
            $subtotal = round($qty * $unitPrice, 2);

            $lineMechanic = ! empty($line['mechanic_id'])
                ? WorkshopMechanic::query()->where('outlet_id', $outletId)->find($line['mechanic_id'])
                : $defaultMechanic;

            $commissionPercent = ($lineType === 'service' && $lineMechanic)
                ? (float) $lineMechanic->commission_percent
                : 0.0;
            $commissionAmount = $commissionPercent > 0
                ? round($subtotal * ($commissionPercent / 100), 2)
                : 0.0;

            $wo->items()->create([
                'item_id' => $catalogItem?->id,
                'mechanic_id' => $lineMechanic?->id,
                'item_name' => $itemName,
                'line_type' => $lineType,
                'unit' => $unit,
                'quantity' => $qty,
                'unit_cost' => $unitCost,
                'unit_price' => $unitPrice,
                'subtotal' => $subtotal,
                'commission_percent' => $commissionPercent,
                'commission_amount' => $commissionAmount,
            ]);
        }

        $wo->load('items');

        $serviceTotal = round((float) $wo->items->where('line_type', 'service')->sum('subtotal'), 2);
        $partsTotal = round((float) $wo->items->where('line_type', 'part')->sum('subtotal'), 2);
        $commissionTotal = round((float) $wo->items->sum('commission_amount'), 2);

        $wo->update([
            'service_total' => $serviceTotal,
            'parts_total' => $partsTotal,
            'subtotal' => round($serviceTotal + $partsTotal, 2),
            'commission_amount' => $commissionTotal,
        ]);
    }
}
