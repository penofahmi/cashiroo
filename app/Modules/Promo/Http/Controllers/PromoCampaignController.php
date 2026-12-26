<?php

namespace App\Modules\Promo\Http\Controllers;

use App\Core\Context\OutletContext;
use App\Core\Models\Item;
use App\Core\Support\AuditLogger;
use App\Http\Controllers\Controller;
use App\Modules\Promo\Models\PromoCampaign;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class PromoCampaignController extends Controller
{
    public function index(OutletContext $outletContext): Response
    {
        $outlet = $outletContext->current();

        $campaigns = $outlet
            ? PromoCampaign::query()
                ->where('outlet_id', $outlet->id)
                ->latest()
                ->get()
                ->map(fn (PromoCampaign $c): array => [
                    'id' => $c->id,
                    'code' => $c->code,
                    'name' => $c->name,
                    'campaign_type' => $c->campaign_type,
                    'discount_type' => $c->discount_type,
                    'discount_value' => $c->discount_value,
                    'min_purchase' => $c->min_purchase,
                    'max_discount' => $c->max_discount,
                    'usage_limit' => $c->usage_limit,
                    'usage_count' => $c->usage_count,
                    'starts_at' => $c->starts_at?->format('Y-m-d'),
                    'ends_at' => $c->ends_at?->format('Y-m-d'),
                    'bundle_items' => $c->bundle_items ?? [],
                    'is_active' => $c->is_active,
                ])
                ->values()
            : collect();

        $catalogItems = $outlet
            ? Item::query()
                ->where('outlet_id', $outlet->id)
                ->where('is_active', true)
                ->orderBy('name')
                ->get(['id', 'name', 'sell_price'])
            : collect();

        return Inertia::render('modules/promo/campaigns', [
            'campaigns' => $campaigns,
            'catalogItems' => $catalogItems,
        ]);
    }

    public function store(Request $request, OutletContext $outletContext): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet) {
            return back()->with('error', 'Pilih outlet terlebih dahulu.');
        }

        $validated = $request->validate([
            'code' => [
                'required',
                'string',
                'max:40',
                Rule::unique('promo_campaigns', 'code')->where('outlet_id', $outlet->id),
            ],
            'name' => ['required', 'string', 'max:120'],
            'campaign_type' => ['required', Rule::in(['voucher', 'bundle'])],
            'discount_type' => ['required', Rule::in(['percent', 'fixed'])],
            'discount_value' => ['required', 'numeric', 'gt:0'],
            'min_purchase' => ['nullable', 'numeric', 'min:0'],
            'max_discount' => ['nullable', 'numeric', 'min:0'],
            'usage_limit' => ['nullable', 'integer', 'min:1'],
            'starts_at' => ['nullable', 'date'],
            'ends_at' => ['nullable', 'date', 'after_or_equal:starts_at'],
            'bundle_items' => ['nullable', 'array'],
            'bundle_items.*' => ['string', 'max:120'],
        ]);

        if ($validated['discount_type'] === 'percent' && (float) $validated['discount_value'] > 100) {
            return back()->withErrors(['discount_value' => 'Diskon persentase tidak boleh lebih dari 100%.']);
        }

        $campaign = PromoCampaign::query()->create([
            'outlet_id' => $outlet->id,
            'code' => strtoupper(trim($validated['code'])),
            'name' => $validated['name'],
            'campaign_type' => $validated['campaign_type'],
            'discount_type' => $validated['discount_type'],
            'discount_value' => round((float) $validated['discount_value'], 2),
            'min_purchase' => round((float) ($validated['min_purchase'] ?? 0), 2),
            'max_discount' => isset($validated['max_discount']) && $validated['max_discount'] !== ''
                ? round((float) $validated['max_discount'], 2)
                : null,
            'usage_limit' => $validated['usage_limit'] ?? null,
            'starts_at' => $validated['starts_at'] ?? null,
            'ends_at' => $validated['ends_at'] ?? null,
            'bundle_items' => $validated['bundle_items'] ?? null,
            'is_active' => true,
        ]);

        AuditLogger::record(
            action: 'promo.campaign.create',
            description: "Membuat promo {$campaign->code} ({$campaign->name})",
            outlet: $outlet,
            user: $request->user(),
            moduleKey: 'promo',
            subject: $campaign,
        );

        return back()->with('success', "Promo {$campaign->code} berhasil dibuat.");
    }

    public function toggle(Request $request, PromoCampaign $campaign, OutletContext $outletContext): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet || $campaign->outlet_id !== $outlet->id) {
            abort(403);
        }

        $campaign->update(['is_active' => ! $campaign->is_active]);

        return back()->with('success', "Status promo {$campaign->code} diperbarui.");
    }

    public function destroy(Request $request, PromoCampaign $campaign, OutletContext $outletContext): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet || $campaign->outlet_id !== $outlet->id) {
            abort(403);
        }

        $code = $campaign->code;
        $campaign->delete();

        return back()->with('success', "Promo {$code} dihapus.");
    }

    public function validateVoucher(Request $request, OutletContext $outletContext): JsonResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet) {
            return response()->json(['message' => 'Outlet tidak ditemukan.'], 422);
        }

        $validated = $request->validate([
            'code' => ['required', 'string', 'max:40'],
            'subtotal' => ['required', 'numeric', 'min:0'],
        ]);

        $campaign = PromoCampaign::query()
            ->where('outlet_id', $outlet->id)
            ->where('code', strtoupper(trim($validated['code'])))
            ->first();

        if (! $campaign || ! $campaign->is_active) {
            return response()->json(['message' => 'Kode promo tidak ditemukan atau tidak aktif.'], 404);
        }

        $discount = $campaign->calculateDiscount((float) $validated['subtotal']);

        if ($discount <= 0) {
            return response()->json([
                'message' => 'Syarat minimal belanja / masa berlaku / kuota voucher belum terpenuhi.',
            ], 422);
        }

        return response()->json([
            'code' => $campaign->code,
            'name' => $campaign->name,
            'discount_amount' => $discount,
        ]);
    }
}
