<?php

namespace Database\Seeders;

use App\Core\Models\Outlet;
use App\Core\Models\OutletModule;
use App\Core\Models\OutletNotification;
use App\Core\Models\Role;
use App\Core\Support\ModuleRegistry;
use App\Models\User;
use Illuminate\Database\Seeder;

class CashirooSetupSeeder extends Seeder
{
    public function run(): void
    {
        /** @var ModuleRegistry $registry */
        $registry = app(ModuleRegistry::class);

        $ownerRole = $this->upsertSystemRole(
            slug: 'owner',
            name: 'Owner',
            description: 'Akses penuh ke seluruh outlet, modul, laporan, dan pengaturan.',
            permissions: ['*'],
        );

        $this->upsertSystemRole(
            slug: 'kasir',
            name: 'Kasir',
            description: 'Mengoperasikan kasir harian, shift kasir, dan order masuk WhatsApp.',
            permissions: [
                'core.dashboard.view',
                'core.pos.access',
                'core.shifts.manage',
                'retail.kasbon.manage',
                'fnb.open_bill.manage',
                'fnb.tables.manage',
                'whatsapp.inbox.handle',
                'whatsapp.receipt.send',
            ],
        );

        $this->upsertSystemRole(
            slug: 'gudang',
            name: 'Admin Gudang',
            description: 'Mengelola master produk, pembelian/kulakan, dan stok opname.',
            permissions: [
                'core.dashboard.view',
                'core.items.manage',
                'core.stock.manage',
                'retail.multi_unit.manage',
                'retail.stock_opname.manage',
            ],
        );

        $this->upsertSystemRole(
            slug: 'dapur',
            name: 'Staf Dapur (F&B)',
            description: 'Melihat antrean tiket dapur dan memperbarui status masakan.',
            permissions: [
                'core.dashboard.view',
                'fnb.kitchen.view',
            ],
        );

        $this->upsertSystemRole(
            slug: 'mekanik',
            name: 'Mekanik (Bengkel)',
            description: 'Mengelola SPK/Work Order dan riwayat kendaraan pelanggan.',
            permissions: [
                'core.dashboard.view',
                'workshop.work_orders.manage',
                'workshop.vehicles.manage',
            ],
        );

        $outlet = Outlet::query()->firstOrCreate(
            ['code' => 'toko-utama'],
            [
                'name' => 'Toko Keluarga Utama',
                'business_type' => 'retail',
                'phone' => '081200000000',
                'address' => 'Alamat Toko Keluarga',
                'receipt_header' => 'Terima kasih telah berbelanja di Toko Keluarga Utama',
                'receipt_footer' => 'Barang yang sudah dibeli tidak dapat dikembalikan',
                'is_active' => true,
            ],
        );

        foreach ($registry->all() as $module) {
            $shouldEnable = in_array($module->key(), ['retail', 'whatsapp'], true);

            OutletModule::query()->firstOrCreate(
                [
                    'outlet_id' => $outlet->id,
                    'module_key' => $module->key(),
                ],
                [
                    'is_enabled' => $shouldEnable,
                    'config' => $module->defaultConfig(),
                    'enabled_at' => $shouldEnable ? now() : null,
                ],
            );
        }

        $owner = User::query()->firstOrCreate(
            ['email' => 'owner@cashiroo.local'],
            [
                'name' => 'Owner Cashiroo',
                'password' => 'password',
                'email_verified_at' => now(),
                'is_super_admin' => true,
                'current_outlet_id' => $outlet->id,
            ],
        );

        $owner->outlets()->syncWithoutDetaching([
            $outlet->id => [
                'role_id' => $ownerRole->id,
                'is_default' => true,
            ],
        ]);

        if (OutletNotification::query()->where('outlet_id', $outlet->id)->doesntExist()) {
            OutletNotification::query()->create([
                'outlet_id' => $outlet->id,
                'category' => 'system',
                'level' => 'success',
                'title' => 'Selamat datang di Cashiroo',
                'body' => 'Outlet default Toko Keluarga Utama siap digunakan dengan modul Kelontong & WhatsApp aktif.',
                'action_url' => '/modules',
            ]);

            OutletNotification::query()->create([
                'outlet_id' => $outlet->id,
                'category' => 'whatsapp',
                'level' => 'info',
                'title' => 'WhatsApp Gateway mode simulasi lokal',
                'body' => 'Driver lokal aktif agar aman dicoba offline di Laragon. Hubungkan gateway Baileys/HTTP di Fase 5.',
                'action_url' => '/modules/whatsapp/settings',
            ]);

            OutletNotification::query()->create([
                'outlet_id' => $outlet->id,
                'category' => 'system',
                'level' => 'warning',
                'title' => 'Siapkan role kasir & anggota keluarga',
                'body' => 'Atur role Kasir, Gudang, Dapur, atau Mekanik di menu Role & Hak Akses sebelum operasional harian.',
                'action_url' => '/roles',
            ]);
        }
    }

    /**
     * @param  list<string>  $permissions
     */
    protected function upsertSystemRole(string $slug, string $name, string $description, array $permissions): Role
    {
        $role = Role::query()->updateOrCreate(
            [
                'outlet_id' => null,
                'slug' => $slug,
            ],
            [
                'name' => $name,
                'description' => $description,
                'is_system' => true,
            ],
        );

        $role->syncPermissions($permissions);

        return $role;
    }
}
