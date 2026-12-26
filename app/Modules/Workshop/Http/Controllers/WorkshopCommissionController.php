<?php

namespace App\Modules\Workshop\Http\Controllers;

use App\Core\Context\OutletContext;
use App\Core\Support\AuditLogger;
use App\Http\Controllers\Controller;
use App\Modules\Workshop\Models\WorkshopMechanic;
use App\Modules\Workshop\Models\WorkshopWorkOrderItem;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Inertia\Inertia;
use Inertia\Response;

class WorkshopCommissionController extends Controller
{
    public function index(Request $request, OutletContext $outletContext): Response
    {
        $outlet = $outletContext->current();
        $fromDate = $request->string('from')->toString() ?: now()->startOfMonth()->toDateString();
        $toDate = $request->string('to')->toString() ?: now()->toDateString();

        $from = Carbon::parse($fromDate)->startOfDay();
        $to = Carbon::parse($toDate)->endOfDay();

        $mechanics = $outlet
            ? WorkshopMechanic::query()
                ->where('outlet_id', $outlet->id)
                ->orderBy('name')
                ->get()
            : collect();

        $commissionSummary = [];

        if ($outlet) {
            $paidServiceLines = WorkshopWorkOrderItem::query()
                ->where('line_type', 'service')
                ->whereNotNull('mechanic_id')
                ->whereHas('workOrder', fn ($q) => $q
                    ->where('outlet_id', $outlet->id)
                    ->where('status', 'picked_up')
                    ->whereBetween('paid_at', [$from, $to]))
                ->with('workOrder')
                ->get()
                ->groupBy('mechanic_id');

            foreach ($mechanics as $mechanic) {
                $lines = $paidServiceLines->get($mechanic->id, collect());

                $commissionSummary[] = [
                    'id' => $mechanic->id,
                    'name' => $mechanic->name,
                    'phone' => $mechanic->phone,
                    'specialty' => $mechanic->specialty,
                    'commission_percent' => $mechanic->commission_percent,
                    'is_active' => $mechanic->is_active,
                    'jobs_count' => $lines->pluck('work_order_id')->unique()->count(),
                    'service_revenue' => round((float) $lines->sum('subtotal'), 2),
                    'total_commission' => round((float) $lines->sum('commission_amount'), 2),
                ];
            }
        }

        return Inertia::render('modules/workshop/commissions', [
            'mechanics' => $commissionSummary,
            'filters' => [
                'from' => $fromDate,
                'to' => $toDate,
            ],
        ]);
    }

    public function storeMechanic(Request $request, OutletContext $outletContext): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet) {
            return back()->with('error', 'Pilih outlet terlebih dahulu.');
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'phone' => ['nullable', 'string', 'max:30'],
            'specialty' => ['nullable', 'string', 'max:80'],
            'commission_percent' => ['required', 'numeric', 'min:0', 'max:100'],
        ]);

        $mechanic = WorkshopMechanic::query()->create([
            'outlet_id' => $outlet->id,
            'name' => $validated['name'],
            'phone' => $validated['phone'] ?? null,
            'specialty' => $validated['specialty'] ?? null,
            'commission_percent' => (float) $validated['commission_percent'],
            'is_active' => true,
        ]);

        AuditLogger::record(
            action: 'workshop.mechanic.create',
            description: "Menambahkan mekanik {$mechanic->name} (komisi {$mechanic->commission_percent}%)",
            outlet: $outlet,
            user: $request->user(),
            moduleKey: 'workshop',
            subject: $mechanic,
        );

        return back()->with('success', "Mekanik {$mechanic->name} berhasil ditambahkan.");
    }

    public function destroyMechanic(Request $request, WorkshopMechanic $mechanic, OutletContext $outletContext): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet || $mechanic->outlet_id !== $outlet->id) {
            abort(403);
        }

        $name = $mechanic->name;
        $mechanic->delete();

        return back()->with('success', "Mekanik {$name} berhasil dihapus.");
    }
}
