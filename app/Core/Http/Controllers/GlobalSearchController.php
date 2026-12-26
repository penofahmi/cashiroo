<?php

namespace App\Core\Http\Controllers;

use App\Core\Context\OutletContext;
use App\Core\Models\Customer;
use App\Core\Models\Item;
use App\Core\Models\Transaction;
use App\Http\Controllers\Controller;
use App\Modules\WhatsApp\Models\WhatsAppOrder;
use App\Modules\Workshop\Models\WorkshopWorkOrder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class GlobalSearchController extends Controller
{
    public function __invoke(Request $request, OutletContext $outletContext): JsonResponse
    {
        $outlet = $outletContext->current();
        $user = $request->user();
        $query = trim($request->string('q')->toString());

        if (! $outlet || ! $user || mb_strlen($query) < 2) {
            return response()->json(['results' => []]);
        }

        $like = "%{$query}%";
        $results = [];

        if ($user->hasOutletPermission($outlet, 'core.items.manage') || $user->hasOutletPermission($outlet, 'core.pos.access')) {
            $items = Item::query()
                ->where('outlet_id', $outlet->id)
                ->where('is_active', true)
                ->where(fn ($q) => $q
                    ->where('name', 'like', $like)
                    ->orWhere('sku', 'like', $like)
                    ->orWhere('barcode', 'like', $like))
                ->orderBy('name')
                ->limit(5)
                ->get(['id', 'name', 'sku', 'sell_price', 'stock_qty', 'unit']);

            foreach ($items as $item) {
                $results[] = [
                    'id' => "item-{$item->id}",
                    'group' => 'Produk & Jasa',
                    'title' => $item->name,
                    'subtitle' => ($item->sku ? "{$item->sku} • " : '').'Rp '.number_format($item->sell_price, 0, ',', '.')." • Stok {$item->stock_qty} {$item->unit}",
                    'href' => $user->hasOutletPermission($outlet, 'core.items.manage') ? '/catalog' : '/pos',
                ];
            }
        }

        if ($user->hasOutletPermission($outlet, 'core.items.manage')) {
            $customers = Customer::query()
                ->where('outlet_id', $outlet->id)
                ->where('is_active', true)
                ->where(fn ($q) => $q
                    ->where('name', 'like', $like)
                    ->orWhere('phone', 'like', $like))
                ->orderBy('name')
                ->limit(4)
                ->get(['id', 'name', 'phone']);

            foreach ($customers as $customer) {
                $results[] = [
                    'id' => "customer-{$customer->id}",
                    'group' => 'Pelanggan',
                    'title' => $customer->name,
                    'subtitle' => $customer->phone ?: 'Tanpa nomor HP',
                    'href' => '/contacts',
                ];
            }
        }

        if ($user->hasOutletPermission($outlet, 'core.pos.access')) {
            $transactions = Transaction::query()
                ->where('outlet_id', $outlet->id)
                ->where(fn ($q) => $q
                    ->where('invoice_number', 'like', $like)
                    ->orWhere('notes', 'like', $like))
                ->latest('transacted_at')
                ->limit(4)
                ->get(['id', 'invoice_number', 'total_amount', 'status', 'transacted_at']);

            foreach ($transactions as $tx) {
                $results[] = [
                    'id' => "tx-{$tx->id}",
                    'group' => 'Nota Transaksi',
                    'title' => $tx->invoice_number,
                    'subtitle' => 'Rp '.number_format($tx->total_amount, 0, ',', '.').' • '.($tx->transacted_at?->format('d M Y H:i') ?? '-'),
                    'href' => '/pos/history',
                ];
            }
        }

        if ($outlet->hasModule('workshop') && $user->hasOutletPermission($outlet, 'workshop.work_orders.manage')) {
            $workOrders = WorkshopWorkOrder::query()
                ->where('outlet_id', $outlet->id)
                ->where(fn ($q) => $q
                    ->where('wo_number', 'like', $like)
                    ->orWhere('plate_number', 'like', $like)
                    ->orWhere('complaint', 'like', $like))
                ->latest()
                ->limit(4)
                ->get(['id', 'wo_number', 'plate_number', 'complaint', 'status']);

            foreach ($workOrders as $wo) {
                $results[] = [
                    'id' => "wo-{$wo->id}",
                    'group' => 'SPK Bengkel',
                    'title' => "{$wo->wo_number} ({$wo->plate_number})",
                    'subtitle' => $wo->complaint ?: "Status: {$wo->status}",
                    'href' => '/modules/workshop/work-orders',
                ];
            }
        }

        if ($outlet->hasModule('whatsapp') && $user->hasOutletPermission($outlet, 'whatsapp.inbox.handle')) {
            $waOrders = WhatsAppOrder::query()
                ->where('outlet_id', $outlet->id)
                ->where(fn ($q) => $q
                    ->where('order_code', 'like', $like)
                    ->orWhere('sender_name', 'like', $like)
                    ->orWhere('sender_phone', 'like', $like)
                    ->orWhere('raw_message', 'like', $like))
                ->latest('received_at')
                ->limit(4)
                ->get(['id', 'order_code', 'sender_name', 'sender_phone', 'status']);

            foreach ($waOrders as $order) {
                $results[] = [
                    'id' => "wa-{$order->id}",
                    'group' => 'Order WhatsApp',
                    'title' => "{$order->order_code} — {$order->sender_name}",
                    'subtitle' => "{$order->sender_phone} • {$order->status}",
                    'href' => '/modules/whatsapp/inbox',
                ];
            }
        }

        return response()->json([
            'results' => $results,
        ]);
    }
}
