<?php

namespace Tests\Feature;

use App\Core\Contracts\WhatsAppDriverInterface;
use App\Core\Models\Outlet;
use App\Core\Models\OutletNotification;
use App\Core\Models\Role;
use App\Core\Support\ModuleRegistry;
use App\Models\User;
use Database\Seeders\CashirooSetupSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CashirooModularFoundationTest extends TestCase
{
    use RefreshDatabase;

    public function test_seeder_sets_up_default_owner_outlet_modules_and_system_roles(): void
    {
        $this->seed(CashirooSetupSeeder::class);

        $owner = User::query()->where('email', 'owner@cashiroo.local')->firstOrFail();
        $outlet = Outlet::query()->where('code', 'toko-utama')->firstOrFail();

        $this->assertTrue($owner->is_super_admin);
        $this->assertSame($outlet->id, $owner->current_outlet_id);
        $this->assertTrue($outlet->hasModule('retail'));
        $this->assertTrue($outlet->hasModule('whatsapp'));
        $this->assertFalse($outlet->hasModule('fnb'));
        $this->assertFalse($outlet->hasModule('workshop'));

        $this->assertDatabaseHas('roles', ['slug' => 'owner', 'is_system' => true]);
        $this->assertDatabaseHas('roles', ['slug' => 'kasir', 'is_system' => true]);
        $this->assertDatabaseHas('roles', ['slug' => 'mekanik', 'is_system' => true]);
    }

    public function test_owner_can_create_multiple_business_outlets_and_switch_context(): void
    {
        $this->seed(CashirooSetupSeeder::class);
        $owner = User::query()->where('email', 'owner@cashiroo.local')->firstOrFail();

        $this->actingAs($owner)
            ->post('/outlets', [
                'name' => 'Warung Kopi Keluarga',
                'business_type' => 'fnb',
                'enabled_modules' => ['fnb', 'whatsapp'],
            ])
            ->assertRedirect();

        $fnbOutlet = Outlet::query()->where('name', 'Warung Kopi Keluarga')->firstOrFail();

        $this->assertTrue($fnbOutlet->hasModule('fnb'));
        $this->assertTrue($fnbOutlet->hasModule('whatsapp'));
        $this->assertFalse($fnbOutlet->hasModule('retail'));
        $this->assertSame($fnbOutlet->id, $owner->fresh()->current_outlet_id);

        $retailOutlet = Outlet::query()->where('code', 'toko-utama')->firstOrFail();

        $this->actingAs($owner)
            ->post('/outlets/switch', ['outlet_id' => $retailOutlet->id])
            ->assertRedirect();

        $this->assertSame($retailOutlet->id, $owner->fresh()->current_outlet_id);
    }

    public function test_toggling_module_controls_route_access_and_dynamic_permission_groups(): void
    {
        $this->seed(CashirooSetupSeeder::class);
        $owner = User::query()->where('email', 'owner@cashiroo.local')->firstOrFail();

        // Workshop module is initially disabled on default retail outlet
        $this->actingAs($owner)
            ->get('/modules/workshop/work-orders')
            ->assertForbidden();

        // Enable workshop module for active outlet
        $this->actingAs($owner)
            ->post('/modules/workshop/toggle', ['is_enabled' => true])
            ->assertRedirect();

        // Route is now accessible
        $this->actingAs($owner)
            ->get('/modules/workshop/work-orders')
            ->assertOk();

        // Permission groups now include workshop permissions
        $outlet = $owner->fresh()->currentOutlet()->with('modules')->firstOrFail();
        $groups = collect(app(ModuleRegistry::class)->permissionGroupsForOutlet($outlet, onlyEnabled: true));

        $this->assertTrue($groups->contains('group', 'core'));
        $this->assertTrue($groups->contains('group', 'retail'));
        $this->assertTrue($groups->contains('group', 'workshop'));
        $this->assertFalse($groups->contains('group', 'fnb'));

        // Disabling workshop module blocks access again
        $this->actingAs($owner)
            ->post('/modules/workshop/toggle', ['is_enabled' => false])
            ->assertRedirect();

        $this->actingAs($owner)
            ->get('/modules/workshop/work-orders')
            ->assertForbidden();
    }

    public function test_modular_rbac_restricts_cashier_and_allows_custom_role_management(): void
    {
        $this->seed(CashirooSetupSeeder::class);
        $owner = User::query()->where('email', 'owner@cashiroo.local')->firstOrFail();
        $outlet = Outlet::query()->where('code', 'toko-utama')->firstOrFail();
        $kasirRole = Role::query()->where('slug', 'kasir')->firstOrFail();

        $cashier = User::factory()->create(['email' => 'kasir@cashiroo.local']);

        // Owner assigns cashier to outlet
        $this->actingAs($owner)
            ->post('/roles/assign-member', [
                'email' => $cashier->email,
                'role_id' => $kasirRole->id,
            ])
            ->assertRedirect();

        $this->assertTrue($cashier->fresh()->hasOutletPermission($outlet, 'core.pos.access'));
        $this->assertFalse($cashier->fresh()->hasOutletPermission($outlet, 'core.modules.manage'));

        // Cashier can access dashboard, but cannot manage modules or roles
        $this->actingAs($cashier->fresh())
            ->get('/dashboard')
            ->assertOk();

        $this->actingAs($cashier->fresh())
            ->get('/modules')
            ->assertForbidden();

        $this->actingAs($cashier->fresh())
            ->get('/roles')
            ->assertForbidden();

        // Owner can create and delete a custom role for the outlet
        $this->actingAs($owner)
            ->post('/roles', [
                'name' => 'Kasir Shift Malam',
                'description' => 'Khusus jaga malam',
                'permissions' => ['core.dashboard.view', 'core.pos.access', 'retail.kasbon.manage'],
            ])
            ->assertRedirect();

        $customRole = Role::query()->where('name', 'Kasir Shift Malam')->firstOrFail();
        $this->assertSame($outlet->id, $customRole->outlet_id);
        $this->assertTrue($customRole->hasPermission('retail.kasbon.manage'));

        $this->actingAs($owner)
            ->delete("/roles/{$customRole->id}")
            ->assertRedirect();

        $this->assertDatabaseMissing('roles', ['id' => $customRole->id]);
    }

    public function test_whatsapp_driver_contract_works_in_local_log_mode(): void
    {
        $driver = app(WhatsAppDriverInterface::class);

        $health = $driver->healthCheck();
        $result = $driver->sendText('6281234567890', 'Tes struk Cashiroo');

        $this->assertSame('log', $driver->driverName());
        $this->assertTrue($health['connected']);
        $this->assertTrue($result['ok']);
        $this->assertNotEmpty($result['message_id']);
    }

    public function test_notifications_can_be_marked_as_read_and_all_read(): void
    {
        $this->seed(CashirooSetupSeeder::class);
        $owner = User::query()->where('email', 'owner@cashiroo.local')->firstOrFail();

        $notification = OutletNotification::query()->whereNull('read_at')->firstOrFail();

        $this->actingAs($owner)
            ->post("/notifications/{$notification->id}/read")
            ->assertRedirect();

        $this->assertNotNull($notification->fresh()->read_at);

        $this->actingAs($owner)
            ->post('/notifications/read-all')
            ->assertRedirect();

        $this->assertSame(0, OutletNotification::query()->whereNull('read_at')->count());
    }

    public function test_local_ai_copilot_answers_with_active_outlet_context(): void
    {
        $this->seed(CashirooSetupSeeder::class);
        $owner = User::query()->where('email', 'owner@cashiroo.local')->firstOrFail();

        $response = $this->actingAs($owner)
            ->postJson('/copilot/ask', [
                'prompt' => 'Ringkas status outlet saat ini',
            ]);

        $response->assertOk()
            ->assertJsonStructure(['reply', 'suggestions', 'context'])
            ->assertJsonPath('context.outlet_name', 'Toko Keluarga Utama');

        $this->assertStringContainsString('Toko Keluarga Utama', (string) $response->json('reply'));
    }
}
