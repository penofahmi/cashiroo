<?php

namespace App\Core\Support;

use App\Core\Contracts\WhatsAppDriverInterface;
use App\Core\Models\Outlet;
use App\Core\Models\OutletNotification;
use App\Core\Models\Role;
use App\Models\User;
use Illuminate\Support\Str;

class CopilotService
{
    public function __construct(
        protected ModuleRegistry $moduleRegistry,
        protected WhatsAppDriverInterface $whatsAppDriver,
    ) {}

    /**
     * @return array{
     *     reply: string,
     *     suggestions: list<string>,
     *     context: array<string, mixed>
     * }
     */
    public function answer(string $prompt, User $user, ?Outlet $outlet): array
    {
        $normalized = Str::lower(trim($prompt));
        $modules = $this->moduleRegistry->forOutlet($outlet);
        $enabledModules = collect($modules)->where('is_enabled', true)->values();
        $disabledModules = collect($modules)->where('is_enabled', false)->values();
        $waHealth = $this->whatsAppDriver->healthCheck();

        $membersCount = $outlet ? $outlet->users()->count() : 0;
        $rolesCount = Role::query()
            ->where(function ($query) use ($outlet): void {
                $query->whereNull('outlet_id');

                if ($outlet) {
                    $query->orWhere('outlet_id', $outlet->id);
                }
            })
            ->count();

        $unreadNotifications = OutletNotification::query()
            ->visibleFor($user, $outlet)
            ->whereNull('read_at')
            ->count();

        $context = [
            'outlet_name' => $outlet?->name ?? 'Belum dipilih',
            'business_type' => $outlet?->business_type ?? '-',
            'enabled_modules' => $enabledModules->pluck('name')->values()->all(),
            'members_count' => $membersCount,
            'roles_count' => $rolesCount,
            'unread_notifications' => $unreadNotifications,
        ];

        $reply = match (true) {
            Str::contains($normalized, ['ringkas', 'status', 'outlet', 'kesiapan']) => $this->buildStatusReply(
                $outlet,
                $enabledModules->pluck('name')->all(),
                $disabledModules->pluck('name')->all(),
                $membersCount,
                $rolesCount,
                $unreadNotifications,
                $waHealth,
            ),
            Str::contains($normalized, ['modul', 'rekomendasi', 'bidang', 'tambah usaha', 'laundry', 'salon']) => $this->buildModuleAdviceReply(
                $outlet,
                $enabledModules->pluck('name')->all(),
                $disabledModules->pluck('name')->all(),
            ),
            Str::contains($normalized, ['role', 'akses', 'permission', 'kasir', 'mekanik', 'dapur']) => $this->buildRbacReply(
                $outlet,
                $rolesCount,
                $enabledModules->pluck('name')->all(),
            ),
            Str::contains($normalized, ['wa', 'whatsapp', 'pesanan', 'struk']) => $this->buildWhatsAppReply(
                $outlet,
                $waHealth,
            ),
            Str::contains($normalized, ['fase', 'roadmap', 'tahap', 'selanjutnya', 'berikutnya']) => $this->buildRoadmapReply(),
            default => $this->buildGeneralReply($outlet, $enabledModules->pluck('name')->all()),
        };

        return [
            'reply' => $reply,
            'suggestions' => [
                'Ringkas status outlet saat ini',
                'Rekomendasi modul bidang usaha',
                'Cara atur role kasir & mekanik',
                'Status WhatsApp Gateway',
                'Apa rencana Fase 1 berikutnya?',
            ],
            'context' => $context,
        ];
    }

    /**
     * @param  list<string>  $enabledNames
     * @param  list<string>  $disabledNames
     * @param  array<string, mixed>  $waHealth
     */
    protected function buildStatusReply(
        ?Outlet $outlet,
        array $enabledNames,
        array $disabledNames,
        int $membersCount,
        int $rolesCount,
        int $unreadNotifications,
        array $waHealth,
    ): string {
        if (! $outlet) {
            return 'Saat ini belum ada outlet aktif. Buat outlet pertama kamu di menu **Outlet & Unit Usaha** untuk mulai mengaktifkan modul Kelontong, F&B, Bengkel, atau WhatsApp.';
        }

        $enabledList = $enabledNames === [] ? 'Belum ada (Core POS saja)' : implode(', ', $enabledNames);
        $disabledList = $disabledNames === [] ? 'Tidak ada' : implode(', ', $disabledNames);
        $waStatus = ($waHealth['status'] ?? 'unknown').' (driver: '.($this->whatsAppDriver->driverName()).')';

        return "Berikut ringkasan **{$outlet->name}** (`{$outlet->code}`):\n"
            ."- **Bidang Usaha:** {$outlet->business_type}\n"
            ."- **Modul Aktif:** {$enabledList}\n"
            ."- **Modul Belum Aktif:** {$disabledList}\n"
            ."- **Tim & RBAC:** {$membersCount} pengguna terdaftar, {$rolesCount} role tersedia\n"
            ."- **Notifikasi Belum Dibaca:** {$unreadNotifications}\n"
            ."- **WhatsApp Gateway:** {$waStatus}\n\n"
            .'Fondasi Fase 0 sudah siap. Kamu bisa langsung uji pindah outlet, toggle modul, atau lanjut ke Fase 1 (Core POS).';
    }

    /**
     * @param  list<string>  $enabledNames
     * @param  list<string>  $disabledNames
     */
    protected function buildModuleAdviceReply(?Outlet $outlet, array $enabledNames, array $disabledNames): string
    {
        $outletLabel = $outlet?->name ?? 'outlet ini';
        $enabledText = $enabledNames === [] ? 'belum ada modul aktif' : implode(', ', $enabledNames);
        $disabledText = $disabledNames === [] ? 'semua modul sudah aktif' : implode(', ', $disabledNames);

        return "Untuk **{$outletLabel}**, modul yang sedang aktif adalah **{$enabledText}** (tersedia untuk diaktifkan: {$disabledText}).\n\n"
            ."Panduan kombinasi modul:\n"
            ."- **Toko Kelontong:** aktifkan `Kelontong & Retail` + `WhatsApp Gateway`.\n"
            ."- **Warung / Kafe:** aktifkan `F&B / Warung & Kafe` + `WhatsApp Gateway`.\n"
            ."- **Bengkel:** aktifkan `Bengkel & Servis` + `WhatsApp Gateway`.\n"
            .'- **Bidang Baru (mis. Laundry/Salon):** cukup tambahkan class baru yang mengimplementasikan `CashirooModuleInterface` lalu daftarkan di `config/cashiroo.php`.';
    }

    /**
     * @param  list<string>  $enabledNames
     */
    protected function buildRbacReply(?Outlet $outlet, int $rolesCount, array $enabledNames): string
    {
        $outletLabel = $outlet?->name ?? 'outlet aktif';
        $activeText = $enabledNames === [] ? 'Core Cashiroo' : 'Core Cashiroo + '.implode(', ', $enabledNames);

        return "Sistem RBAC di **{$outletLabel}** saat ini memiliki **{$rolesCount} role** (preset + custom).\n\n"
            ."Permission yang tampil di halaman **Role & Hak Akses** otomatis mengikuti modul aktif (**{$activeText}**):\n"
            ."- Gunakan preset **Kasir** untuk transaksi harian & shift.\n"
            ."- Gunakan preset **Admin Gudang** untuk produk & stok opname.\n"
            ."- Gunakan preset **Staf Dapur** (F&B) atau **Mekanik** (Bengkel) sesuai usaha.\n"
            .'- Kamu juga bisa membuat role custom baru dan menugaskan email pengguna langsung di panel Anggota Outlet.';
    }

    /**
     * @param  array<string, mixed>  $waHealth
     */
    protected function buildWhatsAppReply(?Outlet $outlet, array $waHealth): string
    {
        $isEnabled = $outlet?->hasModule('whatsapp') ?? false;
        $state = $isEnabled ? 'Aktif pada outlet ini' : 'Belum diaktifkan pada outlet ini';
        $driver = $this->whatsAppDriver->driverName();
        $status = $waHealth['status'] ?? 'unknown';

        return "Status **WhatsApp Gateway**:\n"
            ."- **Modul Outlet:** {$state}\n"
            ."- **Driver Saat Ini:** `{$driver}` ({$status})\n\n"
            .'Arsitekturnya memakai `WhatsAppDriverInterface`, jadi di Fase 5 nanti kamu bisa sambungkan ke gateway Baileys lokal di laptop Laragon atau API provider (Fonnte/WAHA) untuk terima order WA masuk ke POS dan kirim struk digital.';
    }

    protected function buildRoadmapReply(): string
    {
        return "Urutan pengembangan Cashiroo setelah Fase 0:\n"
            ."1. **Fase 1 — Core POS:** Master Kategori & Item, Layar Kasir Cepat, Pembayaran (Tunai/QRIS/Transfer/Split), Shift Kasir, Struk Thermal, Laporan Harian, & Backup DB Lokal.\n"
            ."2. **Fase 2 — Modul Kelontong:** Barcode, Multi-Satuan, Harga Grosir, Buku Kasbon, Stok Opname.\n"
            ."3. **Fase 3 — Modul F&B:** Dine-in/Takeaway/Delivery, Meja, Varian/Topping, Open Bill, Tiket Dapur.\n"
            ."4. **Fase 4 — Modul Bengkel:** Kendaraan, SPK/Work Order, Jasa+Sparepart, Komisi Mekanik.\n"
            .'5. **Fase 5 — WhatsApp Gateway:** WA Order Inbox → POS, Kirim Struk WA, Notifikasi Otomatis.';
    }

    /**
     * @param  list<string>  $enabledNames
     */
    protected function buildGeneralReply(?Outlet $outlet, array $enabledNames): string
    {
        $outletLabel = $outlet?->name ?? 'Cashiroo';
        $count = count($enabledNames);

        return "Halo! Saya **Cashiroo AI Copilot** (mode lokal offline-ready). Saat ini kamu berada di **{$outletLabel}** dengan **{$count} modul aktif**.\n\n"
            .'Kamu bisa tanyakan tentang status outlet, rekomendasi modul usaha (Kelontong/F&B/Bengkel), pengaturan role & permission, WhatsApp Gateway, atau roadmap Fase 1–5.';
    }
}
