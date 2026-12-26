<?php

namespace Tests\Feature;

use App\Core\Models\Customer;
use App\Core\Models\Item;
use App\Models\User;
use App\Modules\Workshop\Models\WorkshopMechanic;
use App\Modules\Workshop\Models\WorkshopVehicle;
use App\Modules\Workshop\Models\WorkshopWorkOrder;
use Database\Seeders\CashirooSetupSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class WorkshopModuleTest extends TestCase
{
    use RefreshDatabase;

    public function test_workshop_full_lifecycle_vehicle_mechanic_spk_parts_service_commission_and_settle(): void
    {
        $this->seed(CashirooSetupSeeder::class);
        $owner = User::query()->where('email', 'owner@cashiroo.local')->firstOrFail();
        $customer = Customer::query()->firstOrFail();

        // Blocked before enabling workshop module
        $this->actingAs($owner)->get('/modules/workshop/work-orders')->assertForbidden();

        // Enable workshop module
        $this->actingAs($owner)->post('/modules/workshop/toggle', ['is_enabled' => true])->assertRedirect();

        $this->actingAs($owner)->get('/modules/workshop/work-orders')->assertOk();
        $this->actingAs($owner)->get('/modules/workshop/vehicles')->assertOk();
        $this->actingAs($owner)->get('/modules/workshop/commissions')->assertOk();

        // Register vehicle & mechanic (15% service commission)
        $this->actingAs($owner)->post('/modules/workshop/vehicles', [
            'customer_id' => $customer->id,
            'plate_number' => 'b 8899 ksr',
            'vehicle_type' => 'motor',
            'brand' => 'Honda',
            'model' => 'Vario 160',
            'last_km' => 12000,
        ])->assertRedirect();

        $this->actingAs($owner)->post('/modules/workshop/mechanics', [
            'name' => 'Mas Agus',
            'specialty' => 'Mesin & CVT',
            'commission_percent' => 15,
        ])->assertRedirect();

        $vehicle = WorkshopVehicle::query()->where('plate_number', 'B 8899 KSR')->firstOrFail();
        $mechanic = WorkshopMechanic::query()->where('name', 'Mas Agus')->firstOrFail();

        // Create SPK
        $this->actingAs($owner)->post('/modules/workshop/work-orders', [
            'vehicle_id' => $vehicle->id,
            'mechanic_id' => $mechanic->id,
            'odometer_km' => 15400,
            'complaint' => 'Ganti oli & servis CVT',
        ])->assertRedirect();

        $wo = WorkshopWorkOrder::query()->latest()->firstOrFail();
        $this->assertSame('B 8899 KSR', $wo->plate_number);
        $this->assertSame(15400, $vehicle->fresh()->last_km);

        // Add custom Service line (Rp 60.000 -> 15% commission = Rp 9.000)
        $this->actingAs($owner)->post("/modules/workshop/work-orders/{$wo->id}/items", [
            'line_type' => 'service',
            'item_name' => 'Jasa Servis CVT',
            'quantity' => 1,
            'unit_price' => 60000,
        ])->assertRedirect();

        // Add catalog Sparepart line (minyak/item stock 35 -> deducts 2 on settle, 0 commission)
        $part = Item::query()->where('sku', 'SMB-002')->firstOrFail(); // Rp 18.000, stock 35
        $initialStock = $part->stock_qty;

        $this->actingAs($owner)->post("/modules/workshop/work-orders/{$wo->id}/items", [
            'line_type' => 'part',
            'item_id' => $part->id,
            'quantity' => 2,
        ])->assertRedirect();

        $wo->refresh();
        $this->assertEquals(60000.0, $wo->service_total);
        $this->assertEquals(36000.0, $wo->parts_total);
        $this->assertEquals(96000.0, $wo->subtotal);
        $this->assertEquals(9000.0, $wo->commission_amount);

        // Progress status to in_progress -> done (triggers WA + notification)
        $this->actingAs($owner)
            ->post("/modules/workshop/work-orders/{$wo->id}/status", ['status' => 'in_progress'])
            ->assertRedirect();

        $this->actingAs($owner)
            ->post("/modules/workshop/work-orders/{$wo->id}/status", ['status' => 'done'])
            ->assertRedirect();

        $this->assertSame('done', $wo->fresh()->status);

        // Settle SPK with Rp 100.000 cash -> change Rp 4.000, stock deducted by 2
        $res = $this->actingAs($owner)->postJson("/modules/workshop/work-orders/{$wo->id}/settle", [
            'discount_amount' => 0,
            'payments' => [['method' => 'cash', 'amount' => 100000]],
        ]);

        $res->assertOk()
            ->assertJsonPath('receipt.total_amount', 96000)
            ->assertJsonPath('receipt.change_amount', 4000);

        $this->assertSame('picked_up', $wo->fresh()->status);
        $this->assertEquals($initialStock - 2, $part->fresh()->stock_qty);
        $this->assertDatabaseHas('audit_logs', ['action' => 'workshop.wo.settle']);

        // Commission page loads with calculated commission
        $this->actingAs($owner)->get('/modules/workshop/commissions')->assertOk();
    }
}
