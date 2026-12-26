<?php

namespace App\Core\Support;

final class CorePermissions
{
    /**
     * @return list<array{key: string, label: string, description: string}>
     */
    public static function all(): array
    {
        return [
            [
                'key' => 'core.dashboard.view',
                'label' => 'Lihat Dashboard',
                'description' => 'Mengakses ringkasan operasional outlet.',
            ],
            [
                'key' => 'core.pos.access',
                'label' => 'Akses Kasir (POS)',
                'description' => 'Membuat transaksi penjualan dan mencetak struk.',
            ],
            [
                'key' => 'core.pos.discount',
                'label' => 'Beri Diskon Manual',
                'description' => 'Memberikan potongan harga pada item atau transaksi.',
            ],
            [
                'key' => 'core.pos.void',
                'label' => 'Batalkan / Void Transaksi',
                'description' => 'Membatalkan transaksi yang sudah tercatat.',
            ],
            [
                'key' => 'core.shifts.manage',
                'label' => 'Kelola Shift Kasir',
                'description' => 'Buka kasir, catat kas masuk/keluar, dan tutup kasir.',
            ],
            [
                'key' => 'core.items.manage',
                'label' => 'Kelola Produk & Jasa',
                'description' => 'Menambah, mengubah, dan menghapus katalog item serta kategori.',
            ],
            [
                'key' => 'core.stock.manage',
                'label' => 'Kelola Stok & Pembelian',
                'description' => 'Mencatat stok masuk/kulakan dan penyesuaian stok.',
            ],
            [
                'key' => 'core.reports.view',
                'label' => 'Lihat Laporan',
                'description' => 'Mengakses laporan omzet, laba kotor, dan rekap shift.',
            ],
            [
                'key' => 'core.outlets.manage',
                'label' => 'Kelola Outlet',
                'description' => 'Membuat dan mengubah profil unit usaha/outlet.',
            ],
            [
                'key' => 'core.modules.manage',
                'label' => 'Kelola Modul Outlet',
                'description' => 'Mengaktifkan atau menonaktifkan modul bidang usaha & integrasi.',
            ],
            [
                'key' => 'core.roles.manage',
                'label' => 'Kelola Role & Hak Akses',
                'description' => 'Mengatur role pengguna dan permission modular per outlet.',
            ],
            [
                'key' => 'core.backup.run',
                'label' => 'Backup Database Lokal',
                'description' => 'Membuat dan mengunduh cadangan database lokal.',
            ],
        ];
    }

    /**
     * @return list<string>
     */
    public static function keys(): array
    {
        return array_column(self::all(), 'key');
    }
}
