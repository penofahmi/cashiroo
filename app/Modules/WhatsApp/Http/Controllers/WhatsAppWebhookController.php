<?php

namespace App\Modules\WhatsApp\Http\Controllers;

use App\Core\Models\Customer;
use App\Core\Models\Outlet;
use App\Core\Models\OutletNotification;
use App\Http\Controllers\Controller;
use App\Modules\WhatsApp\Models\WhatsAppMessageLog;
use App\Modules\WhatsApp\Models\WhatsAppOrder;
use App\Modules\WhatsApp\Services\WhatsAppManager;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class WhatsAppWebhookController extends Controller
{
    public function receive(Request $request, string $outletCode, WhatsAppManager $waManager): JsonResponse
    {
        $outlet = Outlet::query()
            ->with('modules')
            ->where('code', $outletCode)
            ->where('is_active', true)
            ->first();

        if (! $outlet || ! $outlet->hasModule('whatsapp')) {
            return response()->json(['message' => 'Outlet atau modul WhatsApp tidak aktif.'], 404);
        }

        $config = $waManager->configForOutlet($outlet);
        $expectedSecret = (string) ($config['webhook_secret'] ?? '');

        if ($expectedSecret !== '' && ! hash_equals($expectedSecret, (string) $request->header('X-Webhook-Secret', ''))) {
            return response()->json(['message' => 'Unauthorized webhook secret.'], 401);
        }

        $validated = $request->validate([
            'sender_name' => ['nullable', 'string', 'max:120'],
            'sender_phone' => ['required', 'string', 'max:30'],
            'message' => ['required', 'string', 'max:1500'],
        ]);

        $phone = $waManager->normalizePhone($validated['sender_phone']);
        $senderName = ($validated['sender_name'] ?? null) ?: "WA {$phone}";

        $customer = Customer::query()->firstOrCreate(
            [
                'outlet_id' => $outlet->id,
                'phone' => $phone,
            ],
            [
                'name' => $senderName,
                'is_active' => true,
            ],
        );

        $order = WhatsAppOrder::query()->create([
            'outlet_id' => $outlet->id,
            'customer_id' => $customer->id,
            'order_code' => 'WA-'.now()->format('Ymd-His').'-'.strtoupper(Str::random(3)),
            'sender_name' => $senderName,
            'sender_phone' => $phone,
            'raw_message' => $validated['message'],
            'channel' => 'webhook',
            'status' => 'new',
            'received_at' => now(),
        ]);

        WhatsAppMessageLog::query()->create([
            'outlet_id' => $outlet->id,
            'direction' => 'inbound',
            'phone' => $phone,
            'message_type' => 'order_inbound',
            'body' => $validated['message'],
            'driver' => 'webhook',
            'status' => 'sent',
            'sent_at' => now(),
        ]);

        OutletNotification::query()->create([
            'outlet_id' => $outlet->id,
            'category' => 'whatsapp',
            'level' => 'info',
            'title' => "Order WhatsApp baru: {$order->order_code}",
            'body' => "{$senderName}: ".Str::limit($validated['message'], 90),
            'action_url' => '/modules/whatsapp/inbox',
        ]);

        return response()->json([
            'ok' => true,
            'order_code' => $order->order_code,
        ], 201);
    }
}
