# Cashiroo

**Cashiroo** adalah aplikasi kasir (POS) lokal yang modular untuk mendukung berbagai bidang usaha (Kelontong/Retail, F&B, Bengkel, dan bidang baru lainnya) dengan integrasi WhatsApp Gateway dan sistem Role/Permission dinamis.

## Stack

- **Laravel 13** + **Laravel Fortify**
- **Inertia.js v3** + **React 19** + **TypeScript**
- **Tailwind CSS v4** + **shadcn/ui**
- **MySQL / MariaDB** (Laragon) atau **SQLite**

## Instalasi Cepat

```bash
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate --seed
npm install
npm run build
```

## Akun Default (Seeder)

- **Email:** `owner@cashiroo.local`
- **Password:** `password`

Dokumentasi arsitektur modular dan roadmap lengkap tersedia di [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
