<?php

namespace Tests\Feature;

use App\Core\Models\Item;
use App\Core\Models\Transaction;
use App\Models\User;
use App\Modules\Fnb\Models\FnbModifier;
use App\Modules\Fnb\Models\FnbOrder;
use App\Modules\Fnb\Models\FnbTable;
use Database\Seeders\CashirooSetupSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FnbModuleTest extends TestCase
{
    use RefreshDatabase;

    public function test_fnb_module_full_lifecycle_table_modifiers_open_bill_kitchen_and_settle(): void
    {
        $this->seed(CashirooSetupSeeder::class);
        $owner = User::query()->where('email', 'owner@cashiroo.local')->firstOrFail();

        // Blocked while F&B module is disabled
        $this->actingAs($owner)->get('/modules/fnb/tables')->assertForbidden();
        $this->actingAs($owner)->get('/modules/fnb/kitchen')->assertForbidden();

        // Enable F&B module
        $this->actingAs($owner)
            ->post('/modules/fnb/toggle', ['is_enabled' => true])
            ->assertRedirect();

        $this->actingAs($owner)->get('/modules/fnb/tables')->assertOk();
        $this->actingAs($owner)->get('/modules/fnb/kitchen')->assertOk();

        // Create table & modifier
        $this->actingAs($owner)->post('/modules/fnb/tables', [
            'code' => 'M-01',
            'name' => 'Meja 1',
            'area' => 'Indoor',
            'capacity' => 4,
        ])->assertRedirect();

        $this->actingAs($owner)->post('/modules/fnb/modifiers', [
            'group_name' => 'Topping',
            'name' => 'Telur Ceplok',
            'extra_price' => 5000,
        ])->assertRedirect();

        $table = FnbTable::query()->where('code', 'M-01')->firstOrFail();
        $modifier = FnbModifier::query()->where('name', 'Telur Ceplok')->firstOrFail();
        $item = Item::query()->where('sku', 'MNM-001')->firstOrFail(); // Rp 4.000, stock 48
        $initialStock = $item->stock_qty;

        // Open Dine-in Open Bill with 2 items + Rp 5.000 modifier => 2 * (4000 + 5000) = 18.000
        $this->actingAs($owner)->post('/modules/fnb/orders', [
            'order_type' => 'dine_in',
            'fnb_table_id' => $table->id,
            'guest_name' => 'Pak Andi',
            'items' => [
                [
                    'item_id' => $item->id,
                    'quantity' => 2,
                    'modifier_ids' => [$modifier->id],
                    'kitchen_note' => 'Tanpa es',
                ],
            ],
        ])->assertRedirect();

        $order = FnbOrder::query()->latest()->firstOrFail();
        $this->assertEquals(18000.0, $order->subtotal);
        $this->assertSame('occupied', $table->fresh()->status);
        $this->assertSame('queued', $order->kitchen_status);

        // Append 1 more item (Rp 4.000) => subtotal becomes Rp 22.000
        $this->actingAs($owner)->post("/modules/fnb/orders/{$order->id}/items", [
            'items' => [
                [
                    'item_id' => $item->id,
                    'quantity' => 1,
                ],
            ],
        ])->assertRedirect();

        $this->assertEquals(22000.0, $order->fresh()->subtotal);

        // Kitchen status transitions: queued -> cooking -> ready -> served
        $this->actingAs($owner)
            ->post("/modules/fnb/kitchen/{$order->id}/status", ['kitchen_status' => 'cooking'])
            ->assertRedirect();
        $this->assertSame('cooking', $order->fresh()->kitchen_status);

        $this->actingAs($owner)
            ->post("/modules/fnb/kitchen/{$order->id}/status", ['kitchen_status' => 'ready'])
            ->assertRedirect();
        $this->assertSame('ready', $order->fresh()->kitchen_status);

        // Settle Open Bill with Rp 25.000 cash -> change Rp 3.000, table freed, stock reduced by 3
        $settleRes = $this->actingAs($owner)->postJson("/modules/fnb/orders/{$order->id}/settle", [
            'discount_amount' => 0,
            'payments' => [
                ['method' => 'cash', 'amount' => 25000],
            ],
        ]);

        $settleRes->assertOk()
            ->assertJsonPath('receipt.total_amount', 22000)
            ->assertJsonPath('receipt.change_amount', 3000);

        $this->assertSame('paid', $order->fresh()->bill_status);
        $this->assertSame('available', $table->fresh()->status);
        $this->assertEquals($initialStock - 3, $item->fresh()->stock_qty);
        $this->assertDatabaseHas('transactions', ['id' => $order->fresh()->transaction_id, 'status' => 'completed']);
        $this->assertDatabaseHas('audit_logs', ['action' => 'fnb.open_bill.settle']);
    }

    public function test_cancelling_open_bill_frees_occupied_table(): void
    {
        $this->seed(CashirooSetupSeeder::class);
        $owner = User::query()->where('email', 'owner@cashiroo.local')->firstOrFail();

        $this->actingAs($owner)->post('/modules/fnb/toggle', ['is_enabled' => true]);

        $this->actingAs($owner)->post('/modules/fnb/tables', [
            'code' => 'M-02',
            'name' => 'Meja 2',
            'area' => 'Outdoor',
            'capacity' => 2,
        ]);

        $table = FnbTable::query()->where('code', 'M-02')->firstOrFail();
        $item = Item::query()->where('sku', 'MNM-001')->firstOrFail();

        $this->actingAs($owner)->postJson('/modules/fnb/orders', [
            'order_type' => 'dine_in',
            'fnb_table_id' => $table->id,
            'items' => [['item_id' => $item->id, 'quantity' => 1]],
        ])->assertOk();

        $order = FnbOrder::query()->latest()->firstOrFail();
        $this->assertSame('occupied', $table->fresh()->status);

        $this->actingAs($owner)
            ->post("/modules/fnb/orders/{$order->id}/cancel")
            ->assertRedirect();

        $this->assertSame('cancelled', $order->fresh()->bill_status);
        $this->assertSame('available', $table->fresh()->status);
        $this->assertSame(0, Transaction::query()->count());
    }
}
