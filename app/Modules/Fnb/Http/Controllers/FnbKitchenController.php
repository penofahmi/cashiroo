<?php

namespace App\Modules\Fnb\Http\Controllers;

use App\Core\Context\OutletContext;
use App\Core\Models\OutletNotification;
use App\Core\Support\AuditLogger;
use App\Http\Controllers\Controller;
use App\Modules\Fnb\Models\FnbOrder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class FnbKitchenController extends Controller
{
    public function index(OutletContext $outletContext): Response
    {
        $outlet = $outletContext->current();

        $orders = $outlet
            ? FnbOrder::query()
                ->where('outlet_id', $outlet->id)
                ->where('bill_status', '!=', 'cancelled')
                ->whereIn('kitchen_status', ['queued', 'cooking', 'ready'])
                ->with(['table', 'customer', 'items'])
                ->orderBy('opened_at')
                ->get()
                ->map(fn (FnbOrder $order): array => [
                    'id' => $order->id,
                    'order_number' => $order->order_number,
                    'order_type' => $order->order_type,
                    'table_name' => $order->table?->name,
                    'table_code' => $order->table?->code,
                    'guest_name' => $order->guest_name ?: ($order->customer?->name ?? 'Tamu'),
                    'kitchen_status' => $order->kitchen_status,
                    'bill_status' => $order->bill_status,
                    'notes' => $order->notes,
                    'opened_at' => $order->opened_at?->format('H:i'),
                    'opened_human' => $order->opened_at?->diffForHumans(),
                    'items' => $order->items->map(fn ($line): array => [
                        'id' => $line->id,
                        'item_name' => $line->item_name,
                        'quantity' => $line->quantity,
                        'unit' => $line->unit,
                        'modifiers' => $line->modifiers ?? [],
                        'kitchen_note' => $line->kitchen_note,
                        'kitchen_status' => $line->kitchen_status,
                    ])->values()->all(),
                ])
                ->values()
            : collect();

        $servedTodayCount = $outlet
            ? FnbOrder::query()
                ->where('outlet_id', $outlet->id)
                ->where('kitchen_status', 'served')
                ->whereDate('opened_at', today())
                ->count()
            : 0;

        return Inertia::render('modules/fnb/kitchen', [
            'orders' => $orders,
            'servedTodayCount' => $servedTodayCount,
        ]);
    }

    public function updateStatus(Request $request, FnbOrder $order, OutletContext $outletContext): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet || $order->outlet_id !== $outlet->id) {
            abort(403);
        }

        $validated = $request->validate([
            'kitchen_status' => ['required', Rule::in(['queued', 'cooking', 'ready', 'served'])],
        ]);

        $nextStatus = $validated['kitchen_status'];

        $order->update(['kitchen_status' => $nextStatus]);
        $order->items()->update(['kitchen_status' => $nextStatus]);

        AuditLogger::record(
            action: 'fnb.kitchen.status',
            description: "Status dapur {$order->order_number} diubah menjadi {$nextStatus}",
            outlet: $outlet,
            user: $request->user(),
            moduleKey: 'fnb',
            subject: $order,
        );

        if ($nextStatus === 'ready') {
            $tableInfo = $order->table?->name ? " ({$order->table->name})" : '';

            OutletNotification::query()->create([
                'outlet_id' => $outlet->id,
                'category' => 'module',
                'level' => 'success',
                'title' => "Pesanan {$order->order_number} siap saji{$tableInfo}",
                'body' => 'Dapur telah menyelesaikan pesanan dan siap diantar ke pelanggan.',
                'action_url' => '/modules/fnb/kitchen',
            ]);
        }

        return back()->with('success', "Status pesanan {$order->order_number} diperbarui.");
    }
}
