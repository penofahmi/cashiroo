<?php

namespace Tests\Feature;

use App\Core\Models\Item;
use App\Core\Models\Outlet;
use App\Core\Models\Transaction;
use App\Models\User;
use App\Modules\WhatsApp\Models\WhatsAppMessageLog;
use App\Modules\WhatsApp\Models\WhatsAppOrder;
use Database\Seeders\CashirooSetupSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class WhatsAppModuleTest extends TestCase
{
    use RefreshDatabase;

    public function test_whatsapp_module_full_lifecycle_settings_webhook_inbox_convert_and_send_receipt(): void
    {
        $this->seed(CashirooSetupSeeder::class);
        $owner = User::query()->where('email', 'owner@cashiroo.local')->firstOrFail();
        $outlet = Outlet::query()->firstOrFail();

        // Ensure module guard blocks access when disabled
        $this->actingAs($owner)->post('/modules/whatsapp/toggle', ['is_enabled' => false])->assertRedirect();
        $this->actingAs($owner)->get('/modules/whatsapp/inbox')->assertForbidden();
        $this->actingAs($owner)->get('/modules/whatsapp/settings')->assertForbidden();

        // Enable WhatsApp module
        $this->actingAs($owner)->post('/modules/whatsapp/toggle', ['is_enabled' => true])->assertRedirect();
        $this->actingAs($owner)->get('/modules/whatsapp/inbox')->assertOk();
        $this->actingAs($owner)->get('/modules/whatsapp/settings')->assertOk();

        // Update settings with webhook secret & log driver
        $this->actingAs($owner)->post('/modules/whatsapp/settings', [
            'driver' => 'log',
            'gateway_url' => 'http://127.0.0.1:3001',
            'api_key' => '',
            'webhook_secret' => 'rahasia-wa-123',
            'send_receipt_enabled' => true,
            'order_inbox_enabled' => true,
            'auto_confirm_order' => true,
        ])->assertRedirect();

        // Send test message -> phone normalized to 62...
        $this->actingAs($owner)->post('/modules/whatsapp/settings/test', [
            'phone' => '081234567890',
            'message' => 'Halo tes Cashiroo',
        ])->assertRedirect();

        $this->assertDatabaseHas('whatsapp_message_logs', [
            'outlet_id' => $outlet->id,
            'direction' => 'outbound',
            'phone' => '6281234567890',
            'message_type' => 'test',
            'status' => 'sent',
        ]);

        // Webhook rejects missing / wrong secret
        $this->postJson("/webhooks/whatsapp/{$outlet->code}", [
            'sender_name' => 'Ibu Ratna',
            'sender_phone' => '081999888777',
            'message' => 'Pesan minyak 2 pcs',
        ])->assertUnauthorized();

        // Webhook accepts valid secret and creates order, inbound log, and notification
        $webhookRes = $this->withHeaders([
            'X-Webhook-Secret' => 'rahasia-wa-123',
        ])->postJson("/webhooks/whatsapp/{$outlet->code}", [
            'sender_name' => 'Ibu Ratna',
            'sender_phone' => '081999888777',
            'message' => 'Pesan minyak goreng 2 pcs ya',
        ]);

        $webhookRes->assertCreated()->assertJsonPath('ok', true);

        $webhookOrder = WhatsAppOrder::query()->where('channel', 'webhook')->latest()->firstOrFail();
        $this->assertSame('6281999888777', $webhookOrder->sender_phone);
        $this->assertSame('new', $webhookOrder->status);

        $this->assertDatabaseHas('whatsapp_message_logs', [
            'outlet_id' => $outlet->id,
            'direction' => 'inbound',
            'phone' => '6281999888777',
            'message_type' => 'order_inbound',
        ]);

        $this->assertDatabaseHas('outlet_notifications', [
            'outlet_id' => $outlet->id,
            'category' => 'whatsapp',
        ]);

        // Update order status to processing with customer WA notification
        $this->actingAs($owner)->post("/modules/whatsapp/orders/{$webhookOrder->id}/status", [
            'status' => 'processing',
            'notify_customer' => true,
        ])->assertRedirect();

        $this->assertSame('processing', $webhookOrder->fresh()->status);
        $this->assertDatabaseHas('whatsapp_message_logs', [
            'outlet_id' => $outlet->id,
            'direction' => 'outbound',
            'phone' => '6281999888777',
            'message_type' => 'order_confirm',
        ]);

        // Convert WhatsApp order into POS Transaction
        $item = Item::query()->where('sku', 'SMB-002')->firstOrFail();
        $initialStock = $item->stock_qty;
        $expectedTotal = (int) round($item->sell_price * 2);

        $convertRes = $this->actingAs($owner)->postJson("/modules/whatsapp/orders/{$webhookOrder->id}/convert", [
            'items' => [
                ['item_id' => $item->id, 'quantity' => 2],
            ],
            'payment_method' => 'cash',
            'paid_amount' => $expectedTotal + 4000,
            'send_whatsapp_receipt' => true,
        ]);

        $convertRes->assertOk()
            ->assertJsonPath('receipt.total_amount', $expectedTotal)
            ->assertJsonPath('receipt.change_amount', 4000);

        $webhookOrder->refresh();
        $this->assertSame('converted', $webhookOrder->status);
        $this->assertNotNull($webhookOrder->transaction_id);
        $this->assertEquals($initialStock - 2, $item->fresh()->stock_qty);

        // Converting again is rejected
        $this->actingAs($owner)->postJson("/modules/whatsapp/orders/{$webhookOrder->id}/convert", [
            'items' => [['item_id' => $item->id, 'quantity' => 1]],
            'payment_method' => 'cash',
            'paid_amount' => $item->sell_price,
        ])->assertUnprocessable();

        // Manual order creation works
        $this->actingAs($owner)->post('/modules/whatsapp/orders', [
            'sender_name' => 'Pak Hendra',
            'sender_phone' => '085611223344',
            'raw_message' => 'Beli beras 1 sak',
            'notes' => 'Ambil sore',
        ])->assertRedirect();

        $this->assertDatabaseHas('whatsapp_orders', [
            'outlet_id' => $outlet->id,
            'sender_phone' => '6285611223344',
            'channel' => 'manual',
        ]);

        // 1-click send receipt from POS modal
        $transaction = Transaction::query()->findOrFail($webhookOrder->transaction_id);
        $sendRes = $this->actingAs($owner)->postJson("/modules/whatsapp/receipts/{$transaction->id}/send", [
            'phone' => '081200009999',
        ]);

        $sendRes->assertOk();
        $this->assertDatabaseHas('whatsapp_message_logs', [
            'outlet_id' => $outlet->id,
            'direction' => 'outbound',
            'phone' => '6281200009999',
            'message_type' => 'receipt',
            'status' => 'sent',
        ]);

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'whatsapp.receipt.send',
        ]);

        $this->assertGreaterThanOrEqual(4, WhatsAppMessageLog::query()->count());
    }
}
