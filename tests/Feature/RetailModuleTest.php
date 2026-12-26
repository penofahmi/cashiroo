<?php

namespace Tests\Feature;

use App\Core\Models\Customer;
use App\Core\Models\Item;
use App\Core\Models\Transaction;
use App\Models\User;
use App\Modules\Retail\Models\CustomerCredit;
use App\Modules\Retail\Models\ItemUnit;
use App\Modules\Retail\Models\StockOpname;
use Database\Seeders\CashirooSetupSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RetailModuleTest extends TestCase
{
    use RefreshDatabase;

    public function test_pos_multi_unit_deducts_converted_stock_and_void_restores_full_qty(): void
    {
        $this->seed(CashirooSetupSeeder::class);
        $owner = User::query()->where('email', 'owner@cashiroo.local')->firstOrFail();

        $airMineral = Item::query()->where('sku', 'MNM-001')->firstOrFail();
        $dusUnit = ItemUnit::query()->where('item_id', $airMineral->id)->where('unit_name', 'dus')->firstOrFail();
        $initialStock = $airMineral->stock_qty; // 48 botol

        // Sell 1 dus (= 24 botol @ Rp 78.000)
        $response = $this->actingAs($owner)->postJson('/pos/checkout', [
            'items' => [
                [
                    'item_id' => $airMineral->id,
                    'item_unit_id' => $dusUnit->id,
                    'quantity' => 1,
                ],
            ],
            'payments' => [
                ['method' => 'cash', 'amount' => 80000],
            ],
        ]);

        $response->assertOk()
            ->assertJsonPath('receipt.total_amount', 78000)
            ->assertJsonPath('receipt.change_amount', 2000);

        $this->assertEquals($initialStock - 24, $airMineral->fresh()->stock_qty);

        // Void restores full 24 botol
        $tx = Transaction::query()->latest()->firstOrFail();
        $this->actingAs($owner)
            ->post("/pos/transactions/{$tx->id}/void", ['reason' => 'Salah input dus'])
            ->assertRedirect();

        $this->assertEquals($initialStock, $airMineral->fresh()->stock_qty);
    }

    public function test_pos_wholesale_tier_auto_applies_on_min_qty(): void
    {
        $this->seed(CashirooSetupSeeder::class);
        $owner = User::query()->where('email', 'owner@cashiroo.local')->firstOrFail();
        $airMineral = Item::query()->where('sku', 'MNM-001')->firstOrFail();

        // Buy 6 botol -> wholesale tier Rp 3.500/botol => total Rp 21.000 (normal Rp 24.000)
        $response = $this->actingAs($owner)->postJson('/pos/checkout', [
            'items' => [
                [
                    'item_id' => $airMineral->id,
                    'quantity' => 6,
                ],
            ],
            'payments' => [
                ['method' => 'qris', 'amount' => 21000],
            ],
        ]);

        $response->assertOk()
            ->assertJsonPath('receipt.total_amount', 21000);
    }

    public function test_pos_kasbon_creates_credit_and_supports_installment_payments(): void
    {
        $this->seed(CashirooSetupSeeder::class);
        $owner = User::query()->where('email', 'owner@cashiroo.local')->firstOrFail();
        $customer = Customer::query()->firstOrFail();
        $beras = Item::query()->where('sku', 'SMB-001')->firstOrFail(); // Rp 75.000

        // Kasbon without customer fails
        $this->actingAs($owner)->postJson('/pos/checkout', [
            'items' => [['item_id' => $beras->id, 'quantity' => 1]],
            'payments' => [['method' => 'kasbon', 'amount' => 75000]],
        ])->assertStatus(422);

        // Split payment: Rp 25.000 cash + Rp 50.000 kasbon
        $this->actingAs($owner)->postJson('/pos/checkout', [
            'customer_id' => $customer->id,
            'items' => [['item_id' => $beras->id, 'quantity' => 1]],
            'payments' => [
                ['method' => 'cash', 'amount' => 25000],
                ['method' => 'kasbon', 'amount' => 50000],
            ],
        ])->assertOk();

        $credit = CustomerCredit::query()->where('customer_id', $customer->id)->firstOrFail();
        $this->assertEquals(50000.0, $credit->remaining_amount);
        $this->assertSame('unpaid', $credit->status);

        // Pay partial installment Rp 20.000
        $this->actingAs($owner)
            ->post("/modules/retail/kasbon/{$credit->id}/pay", [
                'amount' => 20000,
                'method' => 'cash',
                'notes' => 'Cicilan pertama',
            ])
            ->assertRedirect();

        $credit->refresh();
        $this->assertSame('partial', $credit->status);
        $this->assertEquals(30000.0, $credit->remaining_amount);

        // Pay off remaining Rp 30.000
        $this->actingAs($owner)
            ->post("/modules/retail/kasbon/{$credit->id}/pay", [
                'amount' => 30000,
                'method' => 'transfer',
                'notes' => 'Pelunasan',
            ])
            ->assertRedirect();

        $credit->refresh();
        $this->assertSame('paid', $credit->status);
        $this->assertEquals(0.0, $credit->remaining_amount);
    }

    public function test_stock_opname_records_variance_and_adjusts_item_stock(): void
    {
        $this->seed(CashirooSetupSeeder::class);
        $owner = User::query()->where('email', 'owner@cashiroo.local')->firstOrFail();
        $beras = Item::query()->where('sku', 'SMB-001')->firstOrFail(); // 20 sak @ cost 68000

        $this->actingAs($owner)
            ->get('/modules/retail/stock-opname')
            ->assertOk();

        $this->actingAs($owner)
            ->post('/modules/retail/stock-opname', [
                'notes' => 'Cek gudang akhir pekan',
                'lines' => [
                    [
                        'item_id' => $beras->id,
                        'physical_qty' => 18,
                    ],
                ],
            ])
            ->assertRedirect();

        $this->assertEquals(18.0, $beras->fresh()->stock_qty);

        $opname = StockOpname::query()->latest()->firstOrFail();
        $this->assertEquals(-136000.0, $opname->total_variance_value);
        $this->assertDatabaseHas('audit_logs', ['action' => 'retail.stock_opname.create']);
    }

    public function test_retail_pricing_crud_and_module_guard(): void
    {
        $this->seed(CashirooSetupSeeder::class);
        $owner = User::query()->where('email', 'owner@cashiroo.local')->firstOrFail();
        $minyak = Item::query()->where('sku', 'SMB-002')->firstOrFail();

        $this->actingAs($owner)->get('/modules/retail/pricing')->assertOk();

        $this->actingAs($owner)->post('/modules/retail/units', [
            'item_id' => $minyak->id,
            'unit_name' => 'karton',
            'conversion_qty' => 12,
            'sell_price' => 205000,
        ])->assertRedirect();

        $this->actingAs($owner)->post('/modules/retail/tiers', [
            'item_id' => $minyak->id,
            'min_qty' => 5,
            'unit_price' => 17200,
        ])->assertRedirect();

        $this->assertDatabaseHas('item_units', ['item_id' => $minyak->id, 'unit_name' => 'karton']);
        $this->assertDatabaseHas('item_wholesale_tiers', ['item_id' => $minyak->id, 'min_qty' => 5]);

        // Disabling retail module blocks access to retail routes
        $this->actingAs($owner)->post('/modules/retail/toggle', ['is_enabled' => false])->assertRedirect();
        $this->actingAs($owner)->get('/modules/retail/kasbon')->assertForbidden();
        $this->actingAs($owner)->get('/modules/retail/pricing')->assertForbidden();
    }
}
