<?php

namespace App\Core\Http\Controllers;

use App\Core\Context\OutletContext;
use App\Core\Models\Item;
use App\Core\Models\StockPurchase;
use App\Core\Models\Supplier;
use App\Core\Support\AuditLogger;
use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class PurchaseController extends Controller
{
    public function index(OutletContext $outletContext): Response
    {
        $outlet = $outletContext->current();

        $purchases = $outlet
            ? StockPurchase::query()
                ->where('outlet_id', $outlet->id)
                ->with(['supplier', 'user', 'items.item'])
                ->latest('purchased_at')
                ->limit(30)
                ->get()
                ->map(fn (StockPurchase $purchase): array => [
                    'id' => $purchase->id,
                    'reference_no' => $purchase->reference_no,
                    'supplier_name' => $purchase->supplier?->name ?? 'Supplier Umum',
                    'user_name' => $purchase->user?->name ?? '-',
                    'purchased_at' => $purchase->purchased_at?->format('d M Y H:i'),
                    'total_amount' => $purchase->total_amount,
                    'notes' => $purchase->notes,
                    'items_count' => $purchase->items->count(),
                    'items' => $purchase->items->map(fn ($line): array => [
                        'item_name' => $line->item?->name ?? 'Item terhapus',
                        'quantity' => $line->quantity,
                        'unit_cost' => $line->unit_cost,
                        'subtotal' => $line->subtotal,
                    ])->values()->all(),
                ])
                ->values()
            : collect();

        $suppliers = $outlet
            ? Supplier::query()
                ->where('outlet_id', $outlet->id)
                ->where('is_active', true)
                ->orderBy('name')
                ->get(['id', 'name'])
            : collect();

        $products = $outlet
            ? Item::query()
                ->where('outlet_id', $outlet->id)
                ->where('item_type', 'product')
                ->where('is_active', true)
                ->orderBy('name')
                ->get(['id', 'name', 'sku', 'unit', 'cost_price', 'stock_qty'])
            : collect();

        return Inertia::render('core/purchases/index', [
            'purchases' => $purchases,
            'suppliers' => $suppliers,
            'products' => $products,
        ]);
    }

    public function store(Request $request, OutletContext $outletContext): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet) {
            return back()->with('error', 'Pilih outlet terlebih dahulu.');
        }

        $validated = $request->validate([
            'supplier_id' => ['nullable', 'integer', Rule::exists('suppliers', 'id')->where('outlet_id', $outlet->id)],
            'notes' => ['nullable', 'string', 'max:500'],
            'lines' => ['required', 'array', 'min:1'],
            'lines.*.item_id' => ['required', 'integer', Rule::exists('items', 'id')->where('outlet_id', $outlet->id)],
            'lines.*.quantity' => ['required', 'numeric', 'gt:0'],
            'lines.*.unit_cost' => ['required', 'numeric', 'min:0'],
        ]);

        $purchase = DB::transaction(function () use ($validated, $outlet, $request): StockPurchase {
            $referenceNo = 'PO-'.now()->format('Ymd').'-'.strtoupper(Str::random(4));

            $purchase = StockPurchase::query()->create([
                'outlet_id' => $outlet->id,
                'supplier_id' => $validated['supplier_id'] ?? null,
                'user_id' => $request->user()->id,
                'reference_no' => $referenceNo,
                'purchased_at' => now(),
                'total_amount' => 0,
                'notes' => $validated['notes'] ?? null,
            ]);

            $grandTotal = 0.0;

            foreach ($validated['lines'] as $line) {
                $item = Item::query()->where('outlet_id', $outlet->id)->findOrFail($line['item_id']);
                $qty = (float) $line['quantity'];
                $unitCost = (float) $line['unit_cost'];
                $subtotal = round($qty * $unitCost, 2);

                $purchase->items()->create([
                    'item_id' => $item->id,
                    'quantity' => $qty,
                    'unit_cost' => $unitCost,
                    'subtotal' => $subtotal,
                ]);

                if ($item->track_stock) {
                    $item->forceFill([
                        'stock_qty' => round($item->stock_qty + $qty, 3),
                        'cost_price' => $unitCost,
                    ])->save();
                } else {
                    $item->forceFill(['cost_price' => $unitCost])->save();
                }

                $grandTotal += $subtotal;
            }

            $purchase->update(['total_amount' => round($grandTotal, 2)]);

            return $purchase;
        });

        AuditLogger::record(
            action: 'purchase.create',
            description: "Mencatat pembelian/kulakan {$purchase->reference_no} senilai Rp ".number_format($purchase->total_amount, 0, ',', '.'),
            outlet: $outlet,
            user: $request->user(),
            subject: $purchase,
            properties: ['reference_no' => $purchase->reference_no, 'total_amount' => $purchase->total_amount],
        );

        return back()->with('success', "Kulakan {$purchase->reference_no} berhasil dicatat dan stok diperbarui.");
    }
}
