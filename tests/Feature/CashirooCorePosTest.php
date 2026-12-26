<?php

namespace Tests\Feature;

use App\Core\Models\AuditLog;
use App\Core\Models\CashShift;
use App\Core\Models\Category;
use App\Core\Models\Item;
use App\Core\Models\Outlet;
use App\Core\Models\Supplier;
use App\Core\Models\Transaction;
use App\Models\User;
use Database\Seeders\CashirooSetupSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class CashirooCorePosTest extends TestCase
{
    use RefreshDatabase;

    public function test_new_operational_modules_and_accounting_dependency_work(): void
    {
        $this->seed(CashirooSetupSeeder::class);
        $owner = User::query()->where('email', 'owner@cashiroo.local')->firstOrFail();

        // Accounting depends on finance — trying to enable accounting first should fail with flash error
        $this->actingAs($owner)
            ->post('/modules/accounting/toggle', ['is_enabled' => true])
            ->assertRedirect()
            ->assertSessionHas('error');

        $outlet = Outlet::query()->where('code', 'toko-utama')->firstOrFail();
        $this->assertFalse($outlet->hasModule('accounting'));

        // Enable finance first, then accounting succeeds
        $this->actingAs($owner)
            ->post('/modules/finance/toggle', ['is_enabled' => true])
            ->assertRedirect()
            ->assertSessionHas('success');

        $this->actingAs($owner)
            ->post('/modules/accounting/toggle', ['is_enabled' => true])
            ->assertRedirect()
            ->assertSessionHas('success');

        $this->assertTrue($outlet->fresh()->hasModule('accounting'));
    }

    public function test_catalog_and_purchase_stock_in_updates_stock_and_hpp(): void
    {
        $this->seed(CashirooSetupSeeder::class);
        $owner = User::query()->where('email', 'owner@cashiroo.local')->firstOrFail();

        $this->actingAs($owner)
            ->post('/catalog/categories', [
                'name' => 'Oli & Pelumas',
                'type' => 'product',
            ])
            ->assertRedirect();

        $category = Category::query()->where('name', 'Oli & Pelumas')->firstOrFail();

        $this->actingAs($owner)
            ->post('/catalog/items', [
                'category_id' => $category->id,
                'name' => 'Oli Matic 0.8L',
                'sku' => 'OLI-001',
                'barcode' => '899999001',
                'item_type' => 'product',
                'unit' => 'botol',
                'cost_price' => 35000,
                'sell_price' => 48000,
                'stock_qty' => 10,
                'min_stock' => 3,
                'track_stock' => true,
            ])
            ->assertRedirect();

        $item = Item::query()->where('sku', 'OLI-001')->firstOrFail();
        $supplier = Supplier::query()->firstOrFail();

        $this->actingAs($owner)
            ->post('/purchases', [
                'supplier_id' => $supplier->id,
                'notes' => 'Kulakan mingguan',
                'lines' => [
                    [
                        'item_id' => $item->id,
                        'quantity' => 12,
                        'unit_cost' => 36000,
                    ],
                ],
            ])
            ->assertRedirect();

        $item->refresh();
        $this->assertEquals(22.0, $item->stock_qty);
        $this->assertEquals(36000.0, $item->cost_price);
        $this->assertDatabaseHas('audit_logs', ['action' => 'purchase.create']);
    }

    public function test_full_shift_pos_checkout_split_payment_void_and_report_flow(): void
    {
        $this->seed(CashirooSetupSeeder::class);
        $owner = User::query()->where('email', 'owner@cashiroo.local')->firstOrFail();
        $item = Item::query()->where('sku', 'SMB-001')->firstOrFail();
        $initialStock = $item->stock_qty;

        // Open shift
        $this->actingAs($owner)
            ->post('/shifts/open', ['opening_cash' => 200000, 'notes' => 'Shift pagi'])
            ->assertRedirect();

        $shift = CashShift::query()->where('status', 'open')->firstOrFail();

        // Record operational expense
        $this->actingAs($owner)
            ->post('/shifts/movements', [
                'type' => 'out',
                'category' => 'operasional',
                'amount' => 15000,
                'description' => 'Beli plastik kresek',
            ])
            ->assertRedirect();

        // Checkout POS with split payment (Cash + QRIS)
        $response = $this->actingAs($owner)
            ->postJson('/pos/checkout', [
                'discount_amount' => 5000,
                'items' => [
                    [
                        'item_id' => $item->id,
                        'quantity' => 2,
                        'discount_amount' => 0,
                    ],
                ],
                'payments' => [
                    ['method' => 'cash', 'amount' => 100000],
                    ['method' => 'qris', 'amount' => 50000, 'reference' => 'QR-123'],
                ],
            ]);

        // 2 * 75000 = 150000 - 5000 discount = 145000; paid = 150000; change = 5000
        $response->assertOk()
            ->assertJsonPath('receipt.total_amount', 145000)
            ->assertJsonPath('receipt.change_amount', 5000);

        $this->assertEquals($initialStock - 2, $item->fresh()->stock_qty);

        // Reports page loads cleanly
        $this->actingAs($owner)
            ->get('/reports')
            ->assertOk();

        // Audit log page works when audit_log module is active
        $this->actingAs($owner)
            ->get('/modules/audit-log')
            ->assertOk();

        $this->assertTrue(AuditLog::query()->where('action', 'pos.checkout')->exists());

        // Void transaction restores stock
        $transaction = Transaction::query()->latest()->firstOrFail();
        $this->actingAs($owner)
            ->post("/pos/transactions/{$transaction->id}/void", [
                'reason' => 'Pelanggan batal beli',
            ])
            ->assertRedirect();

        $this->assertSame('voided', $transaction->fresh()->status);
        $this->assertEquals($initialStock, $item->fresh()->stock_qty);
        $this->assertTrue(AuditLog::query()->where('action', 'pos.void')->exists());

        // Close shift with expected cash: 200000 opening - 15000 expense (tx was voided) = 185000
        $this->actingAs($owner)
            ->post("/shifts/{$shift->id}/close", [
                'actual_cash' => 185000,
                'send_whatsapp_summary' => true,
            ])
            ->assertRedirect();

        $this->assertSame('closed', $shift->fresh()->status);
        $this->assertEquals(0.0, $shift->fresh()->difference);
    }

    public function test_local_backup_creates_and_downloads_snapshot_file(): void
    {
        Storage::fake('local');
        $this->seed(CashirooSetupSeeder::class);
        $owner = User::query()->where('email', 'owner@cashiroo.local')->firstOrFail();

        $this->actingAs($owner)
            ->post('/backups')
            ->assertRedirect();

        $files = Storage::disk('local')->files('backups');
        $this->assertCount(1, $files);

        $filename = basename($files[0]);

        $this->actingAs($owner)
            ->get("/backups/{$filename}/download")
            ->assertOk();
    }
}
