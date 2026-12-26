# Catatan Akhir & Handover — Cashiroo v1.0.0

Dokumen ini menjadi catatan lengkap status akhir pengembangan **Cashiroo v1.0** agar proyek mudah dilanjutkan kapan saja di masa mendatang (baik untuk pemakaian harian keluarga di Laragon maupun pengembangan ke v1.1 / v2.0 SaaS).

---

## 1. Status Akhir Rilis v1.0

Seluruh **Fase 0 hingga Fase 7** sudah selesai dibangun dan terverifikasi penuh. **Seluruh 9 modul terdaftar kini 100% live** (tanpa halaman placeholder).

| Fase | Modul / Fondasi | Status | Ringkasan Fitur |
| :--- | :--- | :---: | :--- |
| **Fase 0** | Fondasi Modular, Multi-Outlet, RBAC, Tema, Search & Copilot | Selesai | Multi-outlet + switcher, Module Toggle Center, Role & Permission dinamis per modul, AI Copilot panel kanan, Notifikasi header, 6 Tema Warna + Light/Dark/System, Global Search (`Ctrl+K`), Branding logo pribadi |
| **Fase 1** | Core POS & Log Sistem (`audit_log`) | Selesai | Katalog produk & jasa, pelanggan & supplier, kulakan stok (update HPP & stok), Shift Kasir & kas operasional, layar Kasir POS (scan barcode, split payment, void kembalikan stok, struk thermal 58mm/80mm), laporan penjualan, backup JSON lokal, Log Sistem & Audit |
| **Fase 2** | Modul Kelontong & Retail (`retail`) | Selesai | Multi-satuan & konversi stok (`pcs/pak/dus` + barcode per satuan), harga grosir bertingkat otomatis di POS, Buku Kasbon/Piutang pelanggan + cicilan, Stock Opname + penyesuaian stok otomatis |
| **Fase 3** | Modul F&B (`fnb`) | Selesai | Denah meja per area, modifier/topping menu, Open Bill / Hold Order dari layar POS (`Dine-in`/`Takeaway`/`Delivery`), pelunasan bill, dan Kitchen Display System (KDS) status Antri → Dimasak → Siap → Diantar |
| **Fase 4** | Modul Bengkel (`workshop`) | Selesai | Master kendaraan (plat nomor, KM terakhir, histori), SPK / Work Order gabungan jasa + sparepart, status antrean servis, pelunasan potong stok otomatis, dan perhitungan komisi mekanik |
| **Fase 5** | Modul WhatsApp Gateway (`whatsapp`) + `whatsapp-gateway/` | Selesai | Order Masuk WA (input manual & webhook `POST /webhooks/whatsapp/{outletCode}`), konversi order WA ke nota POS, tombol 1-klik **Kirim Struk Digital WA** di modal struk, driver Log Lokal & HTTP/Baileys, plus layanan Node.js Baileys siap pakai di folder `whatsapp-gateway/` |
| **Fase 6** | Keuangan (`finance`) & Akuntansi Jurnal Penuh (`accounting`) | Selesai | Multi-dompet (Kas Laci, QRIS, Bank) + mutasi masuk/keluar/transfer, Hutang Supplier & Piutang, Laporan Laba Rugi; Akuntansi double-entry lengkap: COA 14 akun standar UMKM, Jurnal Umum manual & auto-sync POS/Kulakan + jurnal pembalik, Buku Besar, Neraca Saldo, dan Neraca (*Balanced*) |
| **Fase 7** | Promo/Loyalty (`promo`) & Pegawai/Absensi (`staff`) | Selesai | Voucher diskon (% / nominal, min belanja, maks diskon, kuota, periode) & paket bundling, endpoint validasi voucher POS, poin loyalitas pelanggan; Direktori pegawai, absensi harian (Check-in/Check-out/Izin), kasbon karyawan, dan slip gaji otomatis berdasarkan hari hadir |

---

## 2. Daftar Migrasi Database (9 File)

Seluruh skema tersimpan di `database/migrations/`:
1. `0001_01_01_*` — Tabel standar Laravel (`users`, `cache`, `jobs`, Fortify 2FA).
2. `2026_12_27_000001_create_cashiroo_foundation_tables.php` — `outlets`, `outlet_modules`, `roles`, `role_permissions`, `outlet_user`.
3. `2026_12_27_000002_create_outlet_notifications_table.php` — `outlet_notifications`.
4. `2026_12_27_000003_create_cashiroo_pos_and_audit_tables.php` — `categories`, `items`, `customers`, `suppliers`, `stock_purchases`, `stock_purchase_items`, `cash_shifts`, `cash_movements`, `transactions`, `transaction_items`, `transaction_payments`, `audit_logs`.
5. `2026_12_27_000004_create_retail_module_tables.php` — `item_units`, `item_wholesale_tiers`, `customer_credits`, `customer_credit_payments`, `stock_opnames`, `stock_opname_items`.
6. `2026_12_27_000005_create_fnb_module_tables.php` — `fnb_tables`, `fnb_modifiers`, `fnb_orders`, `fnb_order_items`.
7. `2026_12_27_000006_create_workshop_module_tables.php` — `workshop_vehicles`, `workshop_mechanics`, `workshop_work_orders`, `workshop_work_order_items`.
8. `2026_12_27_000007_create_whatsapp_module_tables.php` — `whatsapp_orders`, `whatsapp_message_logs`.
9. `2026_12_27_000008_create_finance_and_accounting_tables.php` — `finance_accounts`, `finance_transactions`, `finance_debts`, `accounting_accounts`, `journal_entries`, `journal_entry_lines`.
10. `2026_12_27_000009_create_promo_and_staff_tables.php` — `promo_campaigns`, `loyalty_point_ledgers`, `staff_employees`, `staff_attendances`, `staff_advances`, `staff_payrolls`.

---

## 3. Cara Menjalankan Ulang Setelah Lama Tidak Dibuka (Laragon / Lokal)

### A. Menjalankan Aplikasi Cashiroo (Laravel + React)
```bash
# 1. Pastikan MySQL Laragon menyala dan database `cashiroo` sudah ada
composer install
npm install

# 2. Pastikan .env sudah terisi (DB_CONNECTION=mysql, DB_DATABASE=cashiroo)
php artisan migrate
# Jalankan seeder hanya untuk instalasi awal / reset data contoh:
# php artisan db:seed --class=CashirooSetupSeeder

# 3. Build aset frontend (100% offline-ready, tanpa font CDN eksternal)
npm run build

# 4. Jalankan server lokal (atau akses via Virtual Host Laragon http://cashiroo.test)
php artisan serve
```

Akun login default dari seeder:
- **Email:** `owner@cashiroo.local`
- **Password:** `password`

### B. Menjalankan WhatsApp Gateway Lokal (Baileys — Opsional)
```bash
cd whatsapp-gateway
cp .env.example .env
# Samakan API_KEY, CASHIROO_WEBHOOK_URL, dan CASHIROO_WEBHOOK_SECRET dengan Pengaturan WA di Cashiroo
npm install
npm start
```
Buka `http://127.0.0.1:3001/` di browser untuk scan QR WhatsApp, lalu di Cashiroo pilih driver **HTTP Gateway (Baileys / Node Lokal)** pada menu **Pengaturan WA**.

### C. Verifikasi Cepat (Automated Tests)
```bash
./vendor/bin/pint --test
npm run types:check
npm run build
php artisan test
```
Pada rilis v1.0, seluruh **66 PHPUnit tests** lolos 100% pada SQLite in-memory.

---

## 4. Standar Kode & Struktur Proyek

- **Backend Modular:** Core di `app/Core/` dan setiap modul terisolasi di `app/Modules/<NamaModul>/` (didaftarkan di `config/cashiroo.php`). Detail arsitektur ada di [ARCHITECTURE.md](ARCHITECTURE.md).
- **Frontend Modular:** Tipe murni di `resources/js/types/`, helper & label di `resources/js/lib/`, hooks di `resources/js/hooks/`, komponen domain di `resources/js/components/<domain>/`, dan halaman tipis di `resources/js/pages/`. Detail panduan ada di [FRONTEND_STANDARDS.md](FRONTEND_STANDARDS.md).
- **UI Kit:** Murni **shadcn/ui** + Tailwind CSS v4 (tanpa ketergantungan `@elhalc8n/ui`).

---

## 5. Rencana Pengembangan Selanjutnya (Backlog v1.1 / v2.0)

Saat nanti proyek ini dilanjutkan lagi, berikut daftar pengembangan paling bernilai:
1. **v1.1 — Integrasi POS Lanjutan:**
   - Input kode voucher & tombol tukar poin loyalitas langsung di keranjang Kasir POS (`POST /modules/promo/validate-voucher` sudah tersedia).
   - Auto-routing pembayaran POS (`cash`/`qris`/`transfer`) langsung menambah saldo dompet `finance_accounts` secara real-time saat checkout.
   - Export laporan Laba Rugi, Neraca, dan Penjualan ke Excel / PDF siap cetak.
   - Integrasi AI Copilot dengan LLM (Gemini / Ollama lokal) selain engine analitik lokal bawaan.
2. **v2.0 — Persiapan Multi-Tenant SaaS (`elhalc8n`):**
   - Pemisahan `tenant_id` / organisasi, manajemen paket langganan per modul, dan onboarding self-service bila suatu saat Cashiroo diangkat menjadi produk SaaS di bawah organisasi `elhalc8n`.
