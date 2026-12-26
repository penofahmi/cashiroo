<?php

namespace App\Modules\Retail\Http\Controllers;

use App\Core\Context\OutletContext;
use App\Core\Models\Item;
use App\Core\Support\AuditLogger;
use App\Http\Controllers\Controller;
use App\Modules\Retail\Models\ItemUnit;
use App\Modules\Retail\Models\ItemWholesaleTier;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class RetailPricingController extends Controller
{
    public function index(OutletContext $outletContext): Response
    {
        $outlet = $outletContext->current();

        $products = $outlet
            ? Item::query()
                ->where('outlet_id', $outlet->id)
                ->where('item_type', 'product')
                ->where('is_active', true)
                ->with(['units', 'wholesaleTiers'])
                ->orderBy('name')
                ->get()
                ->map(fn (Item $item): array => [
                    'id' => $item->id,
                    'name' => $item->name,
                    'sku' => $item->sku,
                    'unit' => $item->unit,
                    'cost_price' => $item->cost_price,
                    'sell_price' => $item->sell_price,
                    'stock_qty' => $item->stock_qty,
                    'units' => $item->units->map(fn (ItemUnit $u): array => [
                        'id' => $u->id,
                        'unit_name' => $u->unit_name,
                        'conversion_qty' => $u->conversion_qty,
                        'sell_price' => $u->sell_price,
                        'barcode' => $u->barcode,
                    ])->values()->all(),
                    'wholesale_tiers' => $item->wholesaleTiers->map(fn (ItemWholesaleTier $t): array => [
                        'id' => $t->id,
                        'min_qty' => $t->min_qty,
                        'unit_price' => $t->unit_price,
                        'label' => $t->label,
                    ])->values()->all(),
                ])
                ->values()
            : collect();

        return Inertia::render('modules/retail/pricing', [
            'products' => $products,
        ]);
    }

    public function storeUnit(Request $request, OutletContext $outletContext): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet) {
            return back()->with('error', 'Pilih outlet terlebih dahulu.');
        }

        $validated = $request->validate([
            'item_id' => ['required', 'integer', Rule::exists('items', 'id')->where('outlet_id', $outlet->id)],
            'unit_name' => ['required', 'string', 'max:30'],
            'conversion_qty' => ['required', 'numeric', 'gt:0'],
            'sell_price' => ['required', 'numeric', 'min:0'],
            'barcode' => ['nullable', 'string', 'max:80'],
        ]);

        $item = Item::query()->where('outlet_id', $outlet->id)->findOrFail($validated['item_id']);

        $unit = ItemUnit::query()->updateOrCreate(
            [
                'item_id' => $item->id,
                'unit_name' => $validated['unit_name'],
            ],
            [
                'outlet_id' => $outlet->id,
                'conversion_qty' => (float) $validated['conversion_qty'],
                'sell_price' => (float) $validated['sell_price'],
                'barcode' => ($validated['barcode'] ?? null) ?: null,
                'is_active' => true,
            ],
        );

        AuditLogger::record(
            action: 'retail.unit.save',
            description: "Mengatur satuan {$unit->unit_name} (= {$unit->conversion_qty} {$item->unit}) untuk {$item->name}",
            outlet: $outlet,
            user: $request->user(),
            moduleKey: 'retail',
            subject: $unit,
        );

        return back()->with('success', "Satuan {$unit->unit_name} untuk {$item->name} berhasil disimpan.");
    }

    public function destroyUnit(Request $request, ItemUnit $unit, OutletContext $outletContext): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet || $unit->outlet_id !== $outlet->id) {
            abort(403);
        }

        $name = $unit->unit_name;
        $unit->delete();

        AuditLogger::record(
            action: 'retail.unit.delete',
            description: "Menghapus satuan konversi {$name}",
            outlet: $outlet,
            user: $request->user(),
            moduleKey: 'retail',
        );

        return back()->with('success', "Satuan {$name} berhasil dihapus.");
    }

    public function storeTier(Request $request, OutletContext $outletContext): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet) {
            return back()->with('error', 'Pilih outlet terlebih dahulu.');
        }

        $validated = $request->validate([
            'item_id' => ['required', 'integer', Rule::exists('items', 'id')->where('outlet_id', $outlet->id)],
            'min_qty' => ['required', 'numeric', 'gt:1'],
            'unit_price' => ['required', 'numeric', 'min:0'],
            'label' => ['nullable', 'string', 'max:60'],
        ]);

        $item = Item::query()->where('outlet_id', $outlet->id)->findOrFail($validated['item_id']);

        $tier = ItemWholesaleTier::query()->updateOrCreate(
            [
                'item_id' => $item->id,
                'min_qty' => (float) $validated['min_qty'],
            ],
            [
                'outlet_id' => $outlet->id,
                'unit_price' => (float) $validated['unit_price'],
                'label' => ($validated['label'] ?? null) ?: "Grosir >= {$validated['min_qty']}",
                'is_active' => true,
            ],
        );

        AuditLogger::record(
            action: 'retail.wholesale.save',
            description: "Mengatur harga grosir {$item->name}: min {$tier->min_qty} {$item->unit} @ Rp ".number_format($tier->unit_price, 0, ',', '.'),
            outlet: $outlet,
            user: $request->user(),
            moduleKey: 'retail',
            subject: $tier,
        );

        return back()->with('success', "Harga grosir untuk {$item->name} berhasil disimpan.");
    }

    public function destroyTier(Request $request, ItemWholesaleTier $tier, OutletContext $outletContext): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet || $tier->outlet_id !== $outlet->id) {
            abort(403);
        }

        $tier->delete();

        AuditLogger::record(
            action: 'retail.wholesale.delete',
            description: 'Menghapus tingkat harga grosir produk',
            outlet: $outlet,
            user: $request->user(),
            moduleKey: 'retail',
        );

        return back()->with('success', 'Tingkat harga grosir berhasil dihapus.');
    }
}
