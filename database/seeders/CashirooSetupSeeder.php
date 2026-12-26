<?php

namespace Database\Seeders;

use App\Core\Models\Category;
use App\Core\Models\Customer;
use App\Core\Models\Item;
use App\Core\Models\Outlet;
use App\Core\Models\OutletModule;
use App\Core\Models\OutletNotification;
use App\Core\Models\Role;
use App\Core\Models\Supplier;
use App\Core\Support\ModuleRegistry;
use App\Models\User;
use App\Modules\Retail\Models\ItemUnit;
use App\Modules\Retail\Models\ItemWholesaleTier;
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
            $shouldEnable = in_array($module->key(), ['retail', 'whatsapp', 'audit_log'], true);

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

        if (Category::query()->where('outlet_id', $outlet->id)->doesntExist()) {
            $catSembako = Category::query()->create([
                'outlet_id' => $outlet->id,
                'name' => 'Sembako & Harian',
                'slug' => 'sembako-harian',
                'type' => 'product',
            ]);

            $catMinuman = Category::query()->create([
                'outlet_id' => $outlet->id,
                'name' => 'Minuman & Snack',
                'slug' => 'minuman-snack',
                'type' => 'product',
            ]);

            $catJasa = Category::query()->create([
                'outlet_id' => $outlet->id,
                'name' => 'Layanan & Jasa',
                'slug' => 'layanan-jasa',
                'type' => 'service',
            ]);

            Item::query()->create([
                'outlet_id' => $outlet->id,
                'category_id' => $catSembako->id,
                'sku' => 'SMB-001',
                'barcode' => '899100100001',
                'name' => 'Beras Premium 5kg',
                'item_type' => 'product',
                'unit' => 'sak',
                'cost_price' => 68000,
                'sell_price' => 75000,
                'stock_qty' => 20,
                'min_stock' => 5,
                'track_stock' => true,
            ]);

            Item::query()->create([
                'outlet_id' => $outlet->id,
                'category_id' => $catSembako->id,
                'sku' => 'SMB-002',
                'barcode' => '899100100002',
                'name' => 'Minyak Goreng 1L',
                'item_type' => 'product',
                'unit' => 'pouch',
                'cost_price' => 15500,
                'sell_price' => 18000,
                'stock_qty' => 35,
                'min_stock' => 8,
                'track_stock' => true,
            ]);

            $airMineral = Item::query()->create([
                'outlet_id' => $outlet->id,
                'category_id' => $catMinuman->id,
                'sku' => 'MNM-001',
                'barcode' => '899100200001',
                'name' => 'Air Mineral 600ml',
                'item_type' => 'product',
                'unit' => 'botol',
                'cost_price' => 2500,
                'sell_price' => 4000,
                'stock_qty' => 48,
                'min_stock' => 12,
                'track_stock' => true,
            ]);

            ItemUnit::query()->create([
                'outlet_id' => $outlet->id,
                'item_id' => $airMineral->id,
                'unit_name' => 'dus',
                'conversion_qty' => 24,
                'sell_price' => 78000,
                'barcode' => '899100200024',
                'is_active' => true,
            ]);

            ItemWholesaleTier::query()->create([
                'outlet_id' => $outlet->id,
                'item_id' => $airMineral->id,
                'min_qty' => 6,
                'unit_price' => 3500,
                'label' => 'Grosir 6+ botol',
                'is_active' => true,
            ]);

            Item::query()->create([
                'outlet_id' => $outlet->id,
                'category_id' => $catJasa->id,
                'sku' => 'JSA-001',
                'name' => 'Jasa Antar Lokal',
                'item_type' => 'service',
                'unit' => 'kali',
                'cost_price' => 0,
                'sell_price' => 5000,
                'stock_qty' => 0,
                'min_stock' => 0,
                'track_stock' => false,
            ]);

            Customer::query()->create([
                'outlet_id' => $outlet->id,
                'name' => 'Pelanggan Tetap',
                'phone' => '081234567890',
                'address' => 'Sekitar Toko',
            ]);

            Supplier::query()->create([
                'outlet_id' => $outlet->id,
                'name' => 'Agen Grosir Makmur',
                'phone' => '081298765432',
                'address' => 'Pasar Induk',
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
