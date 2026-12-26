<?php

namespace App\Core\Http\Controllers;

use App\Core\Context\OutletContext;
use App\Core\Models\AuditLog;
use App\Core\Models\CashMovement;
use App\Core\Models\CashShift;
use App\Core\Models\Category;
use App\Core\Models\Customer;
use App\Core\Models\Item;
use App\Core\Models\Outlet;
use App\Core\Models\StockPurchase;
use App\Core\Models\Supplier;
use App\Core\Models\Transaction;
use App\Core\Support\AuditLogger;
use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class BackupController extends Controller
{
    public function create(Request $request, OutletContext $outletContext): RedirectResponse
    {
        $outlet = $outletContext->current();

        $payload = [
            'app' => 'Cashiroo',
            'exported_at' => now()->toISOString(),
            'exported_by' => $request->user()?->email,
            'outlet_scope' => $outlet?->code ?? 'all',
            'data' => [
                'outlets' => Outlet::query()->with('modules')->get()->toArray(),
                'categories' => Category::query()->when($outlet, fn ($q) => $q->where('outlet_id', $outlet->id))->get()->toArray(),
                'items' => Item::withTrashed()->when($outlet, fn ($q) => $q->where('outlet_id', $outlet->id))->get()->toArray(),
                'customers' => Customer::withTrashed()->when($outlet, fn ($q) => $q->where('outlet_id', $outlet->id))->get()->toArray(),
                'suppliers' => Supplier::withTrashed()->when($outlet, fn ($q) => $q->where('outlet_id', $outlet->id))->get()->toArray(),
                'cash_shifts' => CashShift::query()->when($outlet, fn ($q) => $q->where('outlet_id', $outlet->id))->get()->toArray(),
                'cash_movements' => CashMovement::query()->when($outlet, fn ($q) => $q->where('outlet_id', $outlet->id))->get()->toArray(),
                'stock_purchases' => StockPurchase::query()->with('items')->when($outlet, fn ($q) => $q->where('outlet_id', $outlet->id))->get()->toArray(),
                'transactions' => Transaction::query()->with(['items', 'payments'])->when($outlet, fn ($q) => $q->where('outlet_id', $outlet->id))->get()->toArray(),
                'audit_logs' => AuditLog::query()->when($outlet, fn ($q) => $q->where('outlet_id', $outlet->id))->latest()->limit(500)->get()->toArray(),
            ],
        ];

        $filename = 'cashiroo-backup-'.($outlet?->code ?? 'all').'-'.now()->format('Ymd-His').'.json';
        Storage::disk('local')->put("backups/{$filename}", json_encode($payload, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));

        AuditLogger::record(
            action: 'backup.create',
            description: "Membuat cadangan database lokal ({$filename})",
            outlet: $outlet,
            user: $request->user(),
            properties: ['filename' => $filename],
        );

        return back()->with('success', "Backup lokal {$filename} berhasil dibuat.");
    }

    public function download(string $filename): StreamedResponse
    {
        $safeFilename = basename($filename);
        $path = "backups/{$safeFilename}";

        if (! Storage::disk('local')->exists($path)) {
            abort(404, 'File backup tidak ditemukan.');
        }

        return Storage::disk('local')->download($path, $safeFilename);
    }
}
