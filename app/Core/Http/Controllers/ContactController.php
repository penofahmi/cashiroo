<?php

namespace App\Core\Http\Controllers;

use App\Core\Context\OutletContext;
use App\Core\Models\Customer;
use App\Core\Models\Supplier;
use App\Core\Support\AuditLogger;
use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ContactController extends Controller
{
    public function index(OutletContext $outletContext): Response
    {
        $outlet = $outletContext->current();

        $customers = $outlet
            ? Customer::query()
                ->where('outlet_id', $outlet->id)
                ->orderBy('name')
                ->get()
                ->values()
            : collect();

        $suppliers = $outlet
            ? Supplier::query()
                ->where('outlet_id', $outlet->id)
                ->orderBy('name')
                ->get()
                ->values()
            : collect();

        return Inertia::render('core/contacts/index', [
            'customers' => $customers,
            'suppliers' => $suppliers,
        ]);
    }

    public function storeCustomer(Request $request, OutletContext $outletContext): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet) {
            return back()->with('error', 'Pilih outlet terlebih dahulu.');
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'phone' => ['nullable', 'string', 'max:30'],
            'email' => ['nullable', 'email', 'max:120'],
            'address' => ['nullable', 'string', 'max:500'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $customer = Customer::query()->create([
            'outlet_id' => $outlet->id,
            ...$validated,
            'is_active' => true,
        ]);

        AuditLogger::record(
            action: 'contacts.customer.create',
            description: "Menambahkan pelanggan {$customer->name}",
            outlet: $outlet,
            user: $request->user(),
            subject: $customer,
        );

        return back()->with('success', "Pelanggan {$customer->name} berhasil ditambahkan.");
    }

    public function destroyCustomer(Request $request, Customer $customer, OutletContext $outletContext): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet || $customer->outlet_id !== $outlet->id) {
            abort(403);
        }

        $name = $customer->name;
        $customer->delete();

        AuditLogger::record(
            action: 'contacts.customer.delete',
            description: "Menghapus pelanggan {$name}",
            outlet: $outlet,
            user: $request->user(),
        );

        return back()->with('success', "Pelanggan {$name} berhasil dihapus.");
    }

    public function storeSupplier(Request $request, OutletContext $outletContext): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet) {
            return back()->with('error', 'Pilih outlet terlebih dahulu.');
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'phone' => ['nullable', 'string', 'max:30'],
            'email' => ['nullable', 'email', 'max:120'],
            'address' => ['nullable', 'string', 'max:500'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $supplier = Supplier::query()->create([
            'outlet_id' => $outlet->id,
            ...$validated,
            'is_active' => true,
        ]);

        AuditLogger::record(
            action: 'contacts.supplier.create',
            description: "Menambahkan supplier {$supplier->name}",
            outlet: $outlet,
            user: $request->user(),
            subject: $supplier,
        );

        return back()->with('success', "Supplier {$supplier->name} berhasil ditambahkan.");
    }

    public function destroySupplier(Request $request, Supplier $supplier, OutletContext $outletContext): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet || $supplier->outlet_id !== $outlet->id) {
            abort(403);
        }

        $name = $supplier->name;
        $supplier->delete();

        AuditLogger::record(
            action: 'contacts.supplier.delete',
            description: "Menghapus supplier {$name}",
            outlet: $outlet,
            user: $request->user(),
        );

        return back()->with('success', "Supplier {$name} berhasil dihapus.");
    }
}
