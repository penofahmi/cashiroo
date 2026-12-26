<?php

namespace App\Core\Http\Controllers;

use App\Core\Context\OutletContext;
use App\Core\Models\Category;
use App\Core\Models\Item;
use App\Core\Support\AuditLogger;
use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class CatalogController extends Controller
{
    public function index(OutletContext $outletContext): Response
    {
        $outlet = $outletContext->current();

        $categories = $outlet
            ? Category::query()
                ->where('outlet_id', $outlet->id)
                ->withCount('items')
                ->orderBy('name')
                ->get()
                ->map(fn (Category $category): array => [
                    'id' => $category->id,
                    'name' => $category->name,
                    'slug' => $category->slug,
                    'type' => $category->type,
                    'color' => $category->color,
                    'is_active' => $category->is_active,
                    'items_count' => $category->items_count ?? 0,
                ])
                ->values()
            : collect();

        $items = $outlet
            ? Item::query()
                ->where('outlet_id', $outlet->id)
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
                    'cost_price' => $item->cost_price,
                    'sell_price' => $item->sell_price,
                    'stock_qty' => $item->stock_qty,
                    'min_stock' => $item->min_stock,
                    'track_stock' => $item->track_stock,
                    'is_active' => $item->is_active,
                    'is_low_stock' => $item->isLowStock(),
                ])
                ->values()
            : collect();

        return Inertia::render('core/catalog/index', [
            'categories' => $categories,
            'items' => $items,
        ]);
    }

    public function storeCategory(Request $request, OutletContext $outletContext): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet) {
            return back()->with('error', 'Pilih outlet terlebih dahulu.');
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:80'],
            'type' => ['required', Rule::in(['all', 'product', 'service'])],
            'color' => ['nullable', 'string', 'max:30'],
        ]);

        $baseSlug = Str::slug($validated['name']);
        $slug = $baseSlug;
        $counter = 1;

        while (Category::query()->where('outlet_id', $outlet->id)->where('slug', $slug)->exists()) {
            $slug = "{$baseSlug}-{$counter}";
            $counter++;
        }

        $category = Category::query()->create([
            'outlet_id' => $outlet->id,
            'name' => $validated['name'],
            'slug' => $slug,
            'type' => $validated['type'],
            'color' => $validated['color'] ?? null,
            'is_active' => true,
        ]);

        AuditLogger::record(
            action: 'catalog.category.create',
            description: "Menambahkan kategori {$category->name}",
            outlet: $outlet,
            user: $request->user(),
            subject: $category,
        );

        return back()->with('success', "Kategori {$category->name} berhasil ditambahkan.");
    }

    public function destroyCategory(Request $request, Category $category, OutletContext $outletContext): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet || $category->outlet_id !== $outlet->id) {
            abort(403);
        }

        $name = $category->name;
        $category->delete();

        AuditLogger::record(
            action: 'catalog.category.delete',
            description: "Menghapus kategori {$name}",
            outlet: $outlet,
            user: $request->user(),
        );

        return back()->with('success', "Kategori {$name} berhasil dihapus.");
    }

    public function storeItem(Request $request, OutletContext $outletContext): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet) {
            return back()->with('error', 'Pilih outlet terlebih dahulu.');
        }

        $validated = $request->validate([
            'category_id' => ['nullable', 'integer', Rule::exists('categories', 'id')->where('outlet_id', $outlet->id)],
            'name' => ['required', 'string', 'max:140'],
            'sku' => ['nullable', 'string', 'max:60'],
            'barcode' => ['nullable', 'string', 'max:80'],
            'item_type' => ['required', Rule::in(['product', 'service'])],
            'unit' => ['required', 'string', 'max:25'],
            'cost_price' => ['required', 'numeric', 'min:0'],
            'sell_price' => ['required', 'numeric', 'min:0'],
            'stock_qty' => ['nullable', 'numeric', 'min:0'],
            'min_stock' => ['nullable', 'numeric', 'min:0'],
            'track_stock' => ['boolean'],
        ]);

        $isProduct = $validated['item_type'] === 'product';
        $trackStock = $isProduct ? (bool) ($validated['track_stock'] ?? true) : false;

        $item = Item::query()->create([
            'outlet_id' => $outlet->id,
            'category_id' => $validated['category_id'] ?? null,
            'name' => $validated['name'],
            'sku' => ($validated['sku'] ?? null) ?: strtoupper(Str::random(6)),
            'barcode' => $validated['barcode'] ?? null,
            'item_type' => $validated['item_type'],
            'unit' => $validated['unit'],
            'cost_price' => (float) $validated['cost_price'],
            'sell_price' => (float) $validated['sell_price'],
            'stock_qty' => $trackStock ? (float) ($validated['stock_qty'] ?? 0) : 0,
            'min_stock' => $trackStock ? (float) ($validated['min_stock'] ?? 5) : 0,
            'track_stock' => $trackStock,
            'is_active' => true,
        ]);

        AuditLogger::record(
            action: 'catalog.item.create',
            description: "Menambahkan item {$item->name} ({$item->item_type})",
            outlet: $outlet,
            user: $request->user(),
            subject: $item,
            properties: ['sell_price' => $item->sell_price, 'stock_qty' => $item->stock_qty],
        );

        return back()->with('success', "Item {$item->name} berhasil ditambahkan.");
    }

    public function updateItem(Request $request, Item $item, OutletContext $outletContext): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet || $item->outlet_id !== $outlet->id) {
            abort(403);
        }

        $validated = $request->validate([
            'category_id' => ['nullable', 'integer', Rule::exists('categories', 'id')->where('outlet_id', $outlet->id)],
            'name' => ['required', 'string', 'max:140'],
            'sku' => ['nullable', 'string', 'max:60'],
            'barcode' => ['nullable', 'string', 'max:80'],
            'item_type' => ['required', Rule::in(['product', 'service'])],
            'unit' => ['required', 'string', 'max:25'],
            'cost_price' => ['required', 'numeric', 'min:0'],
            'sell_price' => ['required', 'numeric', 'min:0'],
            'stock_qty' => ['nullable', 'numeric', 'min:0'],
            'min_stock' => ['nullable', 'numeric', 'min:0'],
            'track_stock' => ['boolean'],
            'is_active' => ['boolean'],
        ]);

        $isProduct = $validated['item_type'] === 'product';
        $trackStock = $isProduct ? (bool) ($validated['track_stock'] ?? true) : false;

        $oldPrice = $item->sell_price;

        $item->update([
            'category_id' => $validated['category_id'] ?? null,
            'name' => $validated['name'],
            'sku' => $validated['sku'] ?? $item->sku,
            'barcode' => $validated['barcode'] ?? null,
            'item_type' => $validated['item_type'],
            'unit' => $validated['unit'],
            'cost_price' => (float) $validated['cost_price'],
            'sell_price' => (float) $validated['sell_price'],
            'stock_qty' => $trackStock ? (float) ($validated['stock_qty'] ?? $item->stock_qty) : 0,
            'min_stock' => $trackStock ? (float) ($validated['min_stock'] ?? $item->min_stock) : 0,
            'track_stock' => $trackStock,
            'is_active' => (bool) ($validated['is_active'] ?? true),
        ]);

        AuditLogger::record(
            action: 'catalog.item.update',
            description: "Memperbarui item {$item->name}",
            outlet: $outlet,
            user: $request->user(),
            subject: $item,
            properties: ['old_sell_price' => $oldPrice, 'new_sell_price' => $item->sell_price],
        );

        return back()->with('success', "Item {$item->name} berhasil diperbarui.");
    }

    public function destroyItem(Request $request, Item $item, OutletContext $outletContext): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet || $item->outlet_id !== $outlet->id) {
            abort(403);
        }

        $name = $item->name;
        $item->delete();

        AuditLogger::record(
            action: 'catalog.item.delete',
            description: "Menghapus item {$name}",
            outlet: $outlet,
            user: $request->user(),
        );

        return back()->with('success', "Item {$name} berhasil dihapus.");
    }
}
