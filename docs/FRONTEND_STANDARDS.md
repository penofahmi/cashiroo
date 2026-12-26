# Standar Manajemen Folder Frontend Cashiroo

Agar kode frontend tetap modular, bersih, dan mudah di-maintain saat fitur Fase 2–5 bertambah, seluruh file di `resources/js/` mengikuti struktur tanggung jawab berikut:

```text
resources/js/
├── lib/                 # Pure utilities tanpa state React (csrf.ts, format.ts, module-icons.ts, utils.ts)
├── types/               # Definisi tipe TypeScript per domain (auth.ts, cashiroo.ts, pos.ts, navigation.ts)
├── hooks/               # Custom hooks & state bisnis reusable (use-cashiroo.ts, use-pos-cart.ts, use-appearance.tsx)
├── layouts/             # Shell layout halaman (app/, auth/, settings/)
├── components/
│   ├── ui/              # Komponen dasar shadcn/ui (jangan dicampur logika bisnis)
│   ├── common/          # Komponen reusable lintas halaman (page-header.tsx, notification-level-icon.tsx)
│   ├── copilot/         # Panel AI Copilot, Context Provider, Markdown renderer
│   ├── dashboard/       # Widget khusus Dashboard Admin
│   ├── pos/             # Komponen layar Kasir (catalog-grid, cart-panel, checkout-dialog, thermal-receipt-dialog, void-dialog)
│   ├── catalog/         # Komponen Master Kategori & Item
│   ├── shifts/          # Komponen Shift Kasir & Mutasi Kas
│   ├── purchases/       # Komponen Kulakan / Stok Masuk
│   ├── contacts/        # Komponen Pelanggan & Supplier
│   ├── reports/         # Komponen Laporan & Backup Lokal
│   ├── outlets/         # Komponen Manajemen Outlet
│   ├── modules/         # Komponen Modul Bidang
│   └── roles/           # Komponen Role & Anggota Outlet
└── pages/               # Halaman tipis (orchestrator Inertia: <Head>, layout breadcrumbs, susun komponen)
```

## Aturan Penulisan
1. **File di `pages/` harus tipis** — hanya menangani props Inertia, komposisi layout/komponen, dan navigasi/modal level halaman (target ~50–150 baris).
2. **Jangan duplikasi helper** — CSRF token ambil dari `@/lib/csrf`, format mata uang dari `@/lib/format`, dan tipe domain dari `@/types`.
3. **Pisahkan logika kompleks ke `hooks/`** — contoh: alur keranjang & kalkulasi pembayaran POS ada di `hooks/use-pos-cart.ts`.
4. **Komponen domain ditaruh di `components/<domain>/`** menggunakan `kebab-case.tsx`.
5. **Setiap modul baru (Fase 2+)** wajib punya folder komponennya sendiri di `components/<module>/` dan tipe di `types/<module>.ts`.
