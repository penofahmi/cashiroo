# Cashiroo WhatsApp Gateway (Baileys Lokal)

Layanan pendamping Node.js berbasis `@whiskeysockets/baileys` agar Cashiroo di laptop/server lokal (Laragon) dapat:
1. **Mengirim struk digital & konfirmasi pesanan** langsung ke WhatsApp pelanggan (`POST /send-message`).
2. **Menerima chat order masuk** dan meneruskannya ke webhook Cashiroo (`POST /webhooks/whatsapp/{outletCode}`).
3. **Scan QR mudah** baik di terminal maupun langsung di browser (`http://127.0.0.1:3001/`).

---

## Cara Menjalankan di Laragon / Lokal

1. Masuk ke folder `whatsapp-gateway`:
   ```bash
   cd whatsapp-gateway
   ```
2. Salin konfigurasi `.env`:
   ```bash
   cp .env.example .env
   ```
3. Sesuaikan nilai di `.env`:
   - `API_KEY`: samakan dengan kolom **API Key** pada halaman **Pengaturan WA** di Cashiroo.
   - `CASHIROO_WEBHOOK_URL`: salin dari kotak **Endpoint Webhook Masuk** pada halaman **Pengaturan WA** Cashiroo (contoh: `http://cashiroo.test/webhooks/whatsapp/OUTLET-001`).
   - `CASHIROO_WEBHOOK_SECRET`: samakan dengan kolom **Webhook Secret** di Cashiroo.
   - `ORDER_PREFIX` (opsional): kosongkan jika semua chat pribadi ingin masuk ke antrean Order Masuk WA, atau isi misalnya `#pesan` agar hanya pesan berawalan `#pesan` yang diteruskan.
4. Install dependensi (cukup sekali):
   ```bash
   npm install
   ```
5. Jalankan gateway:
   ```bash
   npm start
   ```
6. Buka `http://127.0.0.1:3001/` di browser (atau lihat QR di terminal) lalu scan dengan **WhatsApp → Perangkat Tertaut**.
7. Di Cashiroo, buka **Pengaturan WA**, pilih driver **HTTP Gateway (Baileys / Node Lokal)**, isi Base URL `http://127.0.0.1:3001`, simpan, lalu klik **Kirim Pesan Tes**.

---

## Daftar Endpoint

| Method | Endpoint | Keterangan |
| :--- | :--- | :--- |
| `GET` | `/` | Halaman mini status & scan QR otomatis refresh tiap 5 detik |
| `GET` | `/health` | Cek status koneksi Baileys (`connected`, `awaiting_qr`, `disconnected`) |
| `GET` | `/qr` | Ambil QR dalam bentuk Data URL (butuh `X-API-Key` jika aktif) |
| `POST` | `/send-message` | Kirim pesan teks (`{ "phone": "0812...", "message": "..." }`) |
| `POST` | `/logout` | Putus sesi & hapus `auth_info/` untuk ganti nomor WA |
