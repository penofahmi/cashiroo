<?php

namespace App\Core\Http\Controllers;

use App\Core\Context\OutletContext;
use App\Core\Models\AuditLog;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AuditLogController extends Controller
{
    public function index(Request $request, OutletContext $outletContext): Response
    {
        $outlet = $outletContext->current();
        $search = trim($request->string('search')->toString());
        $actionFilter = trim($request->string('action')->toString());

        $query = AuditLog::query()
            ->with('user')
            ->when($outlet, fn ($q) => $q->where('outlet_id', $outlet->id))
            ->when($search !== '', fn ($q) => $q->where(function ($sub) use ($search): void {
                $sub->where('description', 'like', "%{$search}%")
                    ->orWhere('action', 'like', "%{$search}%");
            }))
            ->when($actionFilter !== '' && $actionFilter !== 'all', fn ($q) => $q->where('action', 'like', "{$actionFilter}%"));

        $logs = $query
            ->latest()
            ->limit(100)
            ->get()
            ->map(fn (AuditLog $log): array => [
                'id' => $log->id,
                'module_key' => $log->module_key,
                'action' => $log->action,
                'description' => $log->description,
                'user_name' => $log->user?->name ?? 'Sistem',
                'ip_address' => $log->ip_address,
                'properties' => $log->properties,
                'created_at' => $log->created_at?->format('d M Y H:i:s'),
                'created_at_human' => $log->created_at?->diffForHumans(),
            ])
            ->values();

        return Inertia::render('modules/audit-log/index', [
            'logs' => $logs,
            'filters' => [
                'search' => $search,
                'action' => $actionFilter ?: 'all',
            ],
        ]);
    }
}
