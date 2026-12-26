<?php

namespace App\Modules\Workshop\Http\Controllers;

use App\Core\Context\OutletContext;
use App\Core\Models\Customer;
use App\Core\Support\AuditLogger;
use App\Http\Controllers\Controller;
use App\Modules\Workshop\Models\WorkshopVehicle;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class WorkshopVehicleController extends Controller
{
    public function index(Request $request, OutletContext $outletContext): Response
    {
        $outlet = $outletContext->current();
        $search = trim($request->string('search')->toString());

        $vehicles = $outlet
            ? WorkshopVehicle::query()
                ->where('outlet_id', $outlet->id)
                ->with(['customer', 'workOrders' => fn ($q) => $q->latest()->limit(5)])
                ->withCount('workOrders')
                ->when($search !== '', fn ($q) => $q->where(function ($sub) use ($search): void {
                    $sub->where('plate_number', 'like', "%{$search}%")
                        ->orWhere('brand', 'like', "%{$search}%")
                        ->orWhere('model', 'like', "%{$search}%");
                }))
                ->orderBy('plate_number')
                ->get()
                ->map(fn (WorkshopVehicle $v): array => [
                    'id' => $v->id,
                    'plate_number' => $v->plate_number,
                    'vehicle_type' => $v->vehicle_type,
                    'brand' => $v->brand,
                    'model' => $v->model,
                    'year' => $v->year,
                    'color' => $v->color,
                    'last_km' => $v->last_km,
                    'notes' => $v->notes,
                    'customer_name' => $v->customer?->name ?? 'Tanpa Pemilik',
                    'customer_phone' => $v->customer?->phone,
                    'work_orders_count' => $v->work_orders_count ?? 0,
                    'recent_services' => $v->workOrders->map(fn ($wo): array => [
                        'id' => $wo->id,
                        'wo_number' => $wo->wo_number,
                        'complaint' => $wo->complaint,
                        'status' => $wo->status,
                        'subtotal' => $wo->subtotal,
                        'odometer_km' => $wo->odometer_km,
                        'created_at' => $wo->created_at?->format('d M Y'),
                    ])->values()->all(),
                ])
                ->values()
            : collect();

        $customers = $outlet
            ? Customer::query()
                ->where('outlet_id', $outlet->id)
                ->where('is_active', true)
                ->orderBy('name')
                ->get(['id', 'name', 'phone'])
            : collect();

        return Inertia::render('modules/workshop/vehicles', [
            'vehicles' => $vehicles,
            'customers' => $customers,
            'filters' => ['search' => $search],
        ]);
    }

    public function store(Request $request, OutletContext $outletContext): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet) {
            return back()->with('error', 'Pilih outlet terlebih dahulu.');
        }

        $validated = $request->validate([
            'customer_id' => ['nullable', 'integer', Rule::exists('customers', 'id')->where('outlet_id', $outlet->id)],
            'plate_number' => ['required', 'string', 'max:25'],
            'vehicle_type' => ['required', Rule::in(['motor', 'mobil', 'lainnya'])],
            'brand' => ['nullable', 'string', 'max:60'],
            'model' => ['nullable', 'string', 'max:80'],
            'year' => ['nullable', 'string', 'max:10'],
            'color' => ['nullable', 'string', 'max:40'],
            'last_km' => ['nullable', 'integer', 'min:0'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $plate = strtoupper(trim($validated['plate_number']));

        $vehicle = WorkshopVehicle::query()->updateOrCreate(
            [
                'outlet_id' => $outlet->id,
                'plate_number' => $plate,
            ],
            [
                'customer_id' => $validated['customer_id'] ?? null,
                'vehicle_type' => $validated['vehicle_type'],
                'brand' => $validated['brand'] ?? null,
                'model' => $validated['model'] ?? null,
                'year' => $validated['year'] ?? null,
                'color' => $validated['color'] ?? null,
                'last_km' => (int) ($validated['last_km'] ?? 0),
                'notes' => $validated['notes'] ?? null,
            ],
        );

        AuditLogger::record(
            action: 'workshop.vehicle.save',
            description: "Menyimpan data kendaraan {$vehicle->plate_number} ({$vehicle->brand} {$vehicle->model})",
            outlet: $outlet,
            user: $request->user(),
            moduleKey: 'workshop',
            subject: $vehicle,
        );

        return back()->with('success', "Kendaraan {$vehicle->plate_number} berhasil disimpan.");
    }

    public function destroy(Request $request, WorkshopVehicle $vehicle, OutletContext $outletContext): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet || $vehicle->outlet_id !== $outlet->id) {
            abort(403);
        }

        $plate = $vehicle->plate_number;
        $vehicle->delete();

        return back()->with('success', "Kendaraan {$plate} berhasil dihapus.");
    }
}
