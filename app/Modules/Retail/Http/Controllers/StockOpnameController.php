<?php

namespace App\Modules\Retail\Http\Controllers;

use App\Core\Context\OutletContext;
use App\Core\Models\Item;
use App\Core\Models\OutletNotification;
use App\Core\Support\AuditLogger;
use App\Http\Controllers\Controller;
use App\Modules\Retail\Models\StockOpname;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class StockOpnameController extends Controller
{
    public function index(OutletContext $outletContext): Response
    {
        $outlet = $outletContext->current();

        $products = $outlet
            ? Item::query()
                ->where('outlet_id', $outlet->id)
                ->where('item_type', 'product')
                ->where('track_stock', true)
                ->where('is_active', true)
                ->orderBy('name')
                ->get(['id', 'name', 'sku', 'unit', 'cost_price', 'stock_qty', 'min_stock'])
            : collect();

        $history = $outlet
            ? StockOpname::query()
                ->where('outlet_id', $outlet->id)
                ->with(['user', 'items.item'])
                ->latest('opname_date')
                ->limit(20)
                ->get()
                ->map(fn (StockOpname $opname): array => [
                    'id' => $opname->id,
                    'opname_code' => $opname->opname_code,
                    'opname_date' => $opname->opname_date?->format('d M Y H:i'),
                    'user_name' => $opname->user?->name ?? '-',
                    'total_items_checked' => $opname->total_items_checked,
                    'total_variance_value' => $opname->total_variance_value,
                    'notes' => $opname->notes,
                    'items' => $opname->items->map(fn ($line): array => [
                        'item_name' => $line->item?->name ?? 'Item terhapus',
                        'system_qty' => $line->system_qty,
                        'physical_qty' => $line->physical_qty,
                        'variance_qty' => $line->variance_qty,
                        'variance_value' => $line->variance_value,
                    ])->values()->all(),
                ])
                ->values()
            : collect();

        return Inertia::render('modules/retail/stock-opname', [
            'products' => $products,
            'history' => $history,
        ]);
    }

    public function store(Request $request, OutletContext $outletContext): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet) {
            return back()->with('error', 'Pilih outlet terlebih dahulu.');
        }

        $validated = $request->validate([
            'notes' => ['nullable', 'string', 'max:500'],
            'lines' => ['required', 'array', 'min:1'],
            'lines.*.item_id' => ['required', 'integer', Rule::exists('items', 'id')->where('outlet_id', $outlet->id)],
            'lines.*.physical_qty' => ['required', 'numeric', 'min:0'],
            'lines.*.notes' => ['nullable', 'string', 'max:255'],
        ]);

        $opname = DB::transaction(function () use ($validated, $outlet, $request): StockOpname {
            $opname = StockOpname::query()->create([
                'outlet_id' => $outlet->id,
                'user_id' => $request->user()->id,
                'opname_code' => 'OPN-'.now()->format('Ymd').'-'.strtoupper(Str::random(4)),
                'opname_date' => now(),
                'total_items_checked' => count($validated['lines']),
                'total_variance_value' => 0,
                'notes' => $validated['notes'] ?? null,
            ]);

            $totalVarianceValue = 0.0;

            foreach ($validated['lines'] as $line) {
                $item = Item::query()->where('outlet_id', $outlet->id)->lockForUpdate()->findOrFail($line['item_id']);
                $systemQty = (float) $item->stock_qty;
                $physicalQty = (float) $line['physical_qty'];
                $varianceQty = round($physicalQty - $systemQty, 3);
                $varianceValue = round($varianceQty * $item->cost_price, 2);

                $opname->items()->create([
                    'item_id' => $item->id,
                    'system_qty' => $systemQty,
                    'physical_qty' => $physicalQty,
                    'variance_qty' => $varianceQty,
                    'unit_cost' => $item->cost_price,
                    'variance_value' => $varianceValue,
                    'notes' => $line['notes'] ?? null,
                ]);

                $item->forceFill(['stock_qty' => $physicalQty])->save();
                $totalVarianceValue += $varianceValue;
            }

            $opname->update(['total_variance_value' => round($totalVarianceValue, 2)]);

            return $opname;
        });

        AuditLogger::record(
            action: 'retail.stock_opname.create',
            description: "Menyelesaikan stok opname {$opname->opname_code} ({$opname->total_items_checked} item, selisih nilai Rp ".number_format($opname->total_variance_value, 0, ',', '.').')',
            outlet: $outlet,
            user: $request->user(),
            moduleKey: 'retail',
            subject: $opname,
        );

        if ($opname->total_variance_value !== 0.0) {
            OutletNotification::query()->create([
                'outlet_id' => $outlet->id,
                'category' => 'stock',
                'level' => $opname->total_variance_value < 0 ? 'warning' : 'info',
                'title' => "Stok Opname {$opname->opname_code} selesai",
                'body' => 'Nilai selisih stok: Rp '.number_format($opname->total_variance_value, 0, ',', '.'),
                'action_url' => '/modules/retail/stock-opname',
            ]);
        }

        return back()->with('success', "Stok opname {$opname->opname_code} berhasil disimpan dan stok disesuaikan.");
    }
}
