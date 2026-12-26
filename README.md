<p align="center">
  <img src="public/logo.png" alt="Cashiroo Logo" width="84" />
</p>

<h1 align="center">Cashiroo v1.0</h1>

<p align="center">
  <strong>Aplikasi Kasir (POS) Modular Lokal / On-Premise untuk Multi-Bidang Usaha</strong><br />
  Kelontong &amp; Retail · F&amp;B · Bengkel · WhatsApp Gateway (Baileys) · Keuangan &amp; Akuntansi Jurnal Penuh
</p>

---

## Ringkasan

**Cashiroo** adalah aplikasi POS web berbasis **Laravel 13 + Inertia.js v3 + React 19** yang dirancang untuk berjalan stabil di server lokal (seperti **Laragon** di laptop/PC toko, 100% offline-friendly tanpa CDN font eksternal) dengan arsitektur **modular per outlet**.

Setiap outlet/cabang dapat menyalakan atau mematikan modul sesuai bidang usahanya, mengatur hak akses tim secara granular (RBAC dinamis per modul), memilih **6 tema warna + mode Terang/Gelap**, mencari data lintas menu via **Global Search (`Ctrl+K`)**, serta berkonsultasi dengan **AI Copilot** lokal.

---

## Fitur Utama (v1.0 — 9/9 Modul Live)

### Core POS & Fondasi
- **Multi-Outlet & Module Toggle Center** — Kelola banyak cabang dengan konfigurasi modul berbeda-beda.
- **Modular RBAC** — Role & permission otomatis menyesuaikan modul yang aktif.
- **Layar Kasir POS** — Scan barcode, split payment, diskon terkontrol izin, void (otomatis mengembalikan stok), dan cetak struk thermal **58mm / 80mm**.
- **Master Katalog, Kulakan & Shift Kasir** — Stok, HPP, pemasok, buka/tutup shift kasir, kas operasional, laporan penjualan, dan **Backup Database JSON Lokal**.
- **UX Modern** — Dashboard ringkas (KPI, tren penjualan 7 hari, transaksi terbaru), Global Search (`Ctrl+K`), Notifikasi Outlet, AI Copilot panel kanan, serta 6 preset Tema Warna + Light/Dark/System.

### 9 Modul Opsional Terpasang
1. **Kelontong & Retail (`retail`)** — Multi-satuan & konversi stok, harga grosir bertingkat otomatis, Buku Kasbon/Piutang pelanggan, dan Stock Opname.
2. **F&B / Resto (`fnb`)** — Manajemen meja, modifier/topping, Open Bill / Hold Order dari POS (`Dine-in`/`Takeaway`/`Delivery`), dan Kitchen Display (KDS).
3. **Bengkel (`workshop`)** — Master kendaraan & histori KM, SPK/Work Order gabungan jasa & sparepart, pelunasan otomatis, dan komisi mekanik.
4. **WhatsApp Gateway (`whatsapp`)** — Antrean Order Masuk WA (manual & webhook), konversi ke nota POS, tombol 1-klik **Kirim Struk Digital WA**, plus layanan pendamping **Baileys** di folder [`whatsapp-gateway/`](whatsapp-gateway/README.md).
5. **Keuangan & Arus Kas (`finance`)** — Multi-dompet (Kas, Bank, QRIS), mutasi masuk/keluar/transfer, buku hutang supplier & piutang, dan Laporan Laba Rugi.
6. **Akuntansi Jurnal Penuh (`accounting`)** — Double-entry lengkap: Bagan Akun (COA), Jurnal Umum manual & sinkronisasi otomatis POS/Kulakan, jurnal pembalik, Buku Besar, Neraca Saldo, dan Neraca (*Balanced*).
7. **Promo, Bundling & Loyalty (`promo`)** — Kode voucher diskon, paket bundling, dan buku poin loyalitas pelanggan.
8. **Pegawai, Absensi & Gaji (`staff`)** — Direktori pegawai, absensi harian (Check-in/Check-out/Izin), kasbon karyawan, dan slip gaji otomatis.
9. **Log Sistem & Audit (`audit_log`)** — Jejak audit seluruh aktivitas kritis lintas modul.

---

## Tech Stack

- **Backend:** Laravel 13, Laravel Fortify, PHP 8.3+
- **Frontend:** Inertia.js v3, React 19, TypeScript, Tailwind CSS v4, **shadcn/ui**, Lucide Icons
- **Database:** MySQL / MariaDB (Laragon) atau SQLite
- **WhatsApp Gateway:** Node.js 20+, Express, `@whiskeysockets/baileys` (`whatsapp-gateway/`)

---

## Instalasi Cepat (Laragon / Lokal)

```bash
# 1. Clone & install dependensi
git clone https://github.com/penofahmi/cashiroo.git
cd cashiroo
composer install
npm install

# 2. Konfigurasi environment
cp .env.example .env
php artisan key:generate
# Sesuaikan koneksi MySQL/SQLite pada .env

# 3. Migrasi database & data awal
php artisan migrate
php artisan db:seed --class=CashirooSetupSeeder

# 4. Build aset frontend
npm run build

# 5. Jalankan server (atau gunakan Virtual Host Laragon)
php artisan serve
```

### Menjalankan WhatsApp Gateway Baileys (Opsional)

```bash
cd whatsapp-gateway
cp .env.example .env
npm install
npm start
```
Buka `http://127.0.0.1:3001/` untuk scan QR WhatsApp. Panduan lengkap tersedia di [`whatsapp-gateway/README.md`](whatsapp-gateway/README.md).

---

## Akun Default (Seeder)

- **Email:** `owner@cashiroo.local`
- **Password:** `password`

---

## Dokumentasi

- [Catatan Akhir & Handover Cashiroo v1.0](docs/RELEASE_NOTES_V1.md)
- [Arsitektur Modular Cashiroo](docs/ARCHITECTURE.md)
- [Standar Penulisan Frontend](docs/FRONTEND_STANDARDS.md)
- [Panduan WhatsApp Gateway (Baileys)](whatsapp-gateway/README.md)
