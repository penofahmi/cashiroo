# Cashiroo — Arsitektur & Roadmap

**Cashiroo** (`penoFahmi/cashiroo`) adalah aplikasi kasir (POS) lokal (*on-premise*, Laragon-ready) yang dirancang **modular berbasis modul/plugin** untuk menangani berbagai bidang usaha keluarga dalam satu aplikasi:

- **Kelontong / Retail** (`retail`)
- **F&B / Warung / Kafe** (`fnb`)
- **Bengkel / Workshop** (`workshop`)
- **WhatsApp Gateway** (`whatsapp`)
- Siap ditambah bidang baru di masa depan (mis. *Laundry*, *Salon*, *Apotek*) tanpa membongkar kode inti.

---

## 1. Tech Stack

- **Backend:** Laravel 13, PHP 8.3+, Laravel Fortify (Auth, 2FA, Passkeys)
- **Frontend:** Inertia.js v3 + React 19 + TypeScript + Tailwind CSS v4 + **shadcn/ui**
- **Database:** MySQL/MariaDB (Laragon lokal) atau SQLite (development/testing cepat)
- **WhatsApp Gateway:** Driver-based (`WhatsAppDriverInterface`), mendukung gateway lokal (Node/Baileys) maupun API pihak ketiga

---

## 2. Prinsip Arsitektur Modular

### Struktur Direktori

```text
app/
├── Core/
│   ├── Context/            # OutletContext (resolver outlet aktif & akses user)
│   ├── Contracts/          # CashirooModuleInterface, WhatsAppDriverInterface
│   ├── Http/
│   │   ├── Controllers/    # OutletController, ModuleController, RoleController, ...
│   │   └── Middleware/     # ResolveOutletContext, EnsureModuleEnabled, EnsureOutletPermission
│   ├── Models/             # Outlet, OutletModule, Role, RolePermission
│   └── Support/            # ModuleRegistry, CorePermissions, ModuleDefinition
├── Modules/
│   ├── Retail/             # RetailModule (Kelontong / Retail)
│   ├── Fnb/                # FnbModule (Warung / Kafe / Resto)
│   ├── Workshop/           # WorkshopModule (Bengkel)
│   └── WhatsApp/           # WhatsAppModule (WA Gateway & Order Inbox)
resources/js/
├── components/ui/          # shadcn/ui standar
├── pages/core/             # Halaman inti (Outlets, Modules, Roles, POS, Shift, Reports)
└── modules/                # Halaman & slot komponen tiap modul
```

### Kontrak Modul (`CashirooModuleInterface`)

Setiap modul baru cukup mengimplementasikan `App\Core\Contracts\CashirooModuleInterface` lalu didaftarkan di `config/cashiroo.php`:

1. **Metadata:** `key()`, `name()`, `description()`, `category()` (`vertical` | `integration`), `icon()`, `businessTypes()`, `dependencies()`
2. **Permissions:** daftar hak akses modul (prefix `<module_key>.*`) yang otomatis masuk ke manajemen Role hanya jika modul aktif di outlet.
3. **Navigation:** daftar menu sidebar yang otomatis tampil hanya jika modul aktif dan user punya permission-nya.
4. **POS Slots:** daftar kemampuan/widget yang disuntikkan ke layar kasir (mis. selector meja, selector SPK, konversi multi-satuan, antrean order WA).
5. **Default Config:** skema pengaturan per outlet untuk modul tersebut.

### Modular RBAC (Role & Permission Dinamis)

- Role dapat bersifat **sistem/preset** (`owner`, `kasir`, `gudang`, `dapur`, `mekanik`, `admin-wa`) atau **custom** per outlet.
- User ditautkan ke outlet melalui tabel `outlet_user` (`outlet_id`, `user_id`, `role_id`).
- Permission dievaluasi terhadap **outlet aktif** + **modul aktif** di outlet tersebut:
  - Jika sebuah modul dimatikan di outlet, permission dan route modul tersebut otomatis diblokir dan disembunyikan dari UI Role.
  - Role `owner` (`*`) atau user `is_super_admin` memiliki akses penuh terhadap seluruh modul yang aktif di outletnya.

---

## 3. Roadmap Bertahap

| Fase | Status | Lingkup |
| :--- | :--- | :--- |
| **Fase 0** | Selesai | Fondasi Laravel 13 + Inertia React + Fortify + shadcn/ui, Multi-Outlet, Module Registry, Modular RBAC, Dynamic Sidebar, Outlet Switcher. |
| **Fase 1** | Berikutnya | **Core POS:** Master Kategori & Item (`product`/`service`), Layar Kasir Cepat, Pembayaran (Tunai/QRIS/Transfer/Split), Shift Kasir, Cetak Struk Thermal, Laporan Harian, Pembelian/Stok Masuk, Auto-Backup DB lokal. |
| **Fase 2** | Rencana | **Modul Kelontong (`retail`):** Barcode scanner & shortcut keyboard, Multi-Satuan & konversi stok, Harga Grosir bertingkat, Buku Kasbon/Piutang, Stok Opname. |
| **Fase 3** | Rencana | **Modul F&B (`fnb`):** Tipe order (Dine-in/Takeaway/Delivery), Manajemen Meja, Varian & Add-on, Open Bill / Hold Order, Tiket Dapur. |
| **Fase 4** | Rencana | **Modul Bengkel (`workshop`):** Data Kendaraan & Riwayat Servis, SPK / Work Order, Nota Gabungan Jasa + Sparepart, Penugasan Mekanik & Komisi. |
| **Fase 5** | Rencana | **Modul WhatsApp (`whatsapp`):** Driver Gateway (Baileys lokal / API), WA Order Inbox → Draft POS, Kirim Struk Digital via WA, Notifikasi Status Otomatis. |

---

## 4. Menjalankan di Laragon (Laptop Lokal)

1. Arahkan document root Laragon ke folder `public/` (atau gunakan *Pretty URLs* Laragon seperti `cashiroo.test`).
2. Salin `.env.example` ke `.env`, sesuaikan kredensial MySQL Laragon:
   ```env
   DB_CONNECTION=mysql
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_DATABASE=cashiroo
   DB_USERNAME=root
   DB_PASSWORD=
   ```
3. Jalankan migrasi & seeder awal:
   ```bash
   php artisan migrate --seed
   npm run build
   ```
