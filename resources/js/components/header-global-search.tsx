import { router } from '@inertiajs/react';
import { ArrowRight, Compass, Loader2, Search } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useCashiroo } from '@/hooks/use-cashiroo';
import { cn } from '@/lib/utils';

interface SearchResultItem {
    id: string;
    group: string;
    title: string;
    subtitle: string;
    href: string;
}

const CORE_PAGES: Array<{
    title: string;
    subtitle: string;
    href: string;
    permission?: string;
    keywords: string;
}> = [
    {
        title: 'Dashboard',
        subtitle: 'Ringkasan harian outlet & KPI',
        href: '/dashboard',
        keywords: 'beranda home ringkasan omzet',
    },
    {
        title: 'Kasir POS',
        subtitle: 'Layar transaksi penjualan & scan barcode',
        href: '/pos',
        permission: 'core.pos.access',
        keywords: 'kasir jual checkout struk',
    },
    {
        title: 'Riwayat Transaksi',
        subtitle: 'Daftar nota, cetak ulang & void',
        href: '/pos/history',
        permission: 'core.pos.access',
        keywords: 'nota invoice riwayat penjualan',
    },
    {
        title: 'Katalog Produk & Jasa',
        subtitle: 'Kelola barang, harga jual, HPP & stok',
        href: '/catalog',
        permission: 'core.items.manage',
        keywords: 'produk barang jasa stok harga barcode',
    },
    {
        title: 'Kulakan / Pembelian Stok',
        subtitle: 'Catat restok barang dari supplier',
        href: '/purchases',
        permission: 'core.stock.manage',
        keywords: 'kulakan pembelian restok masuk',
    },
    {
        title: 'Pelanggan & Supplier',
        subtitle: 'Master kontak pelanggan & pemasok',
        href: '/contacts',
        permission: 'core.items.manage',
        keywords: 'pelanggan customer supplier kontak',
    },
    {
        title: 'Shift Kasir & Kas',
        subtitle: 'Buka/tutup shift & kas operasional',
        href: '/shifts',
        permission: 'core.shifts.manage',
        keywords: 'shift laci kas pengeluaran harian',
    },
    {
        title: 'Laporan & Backup DB',
        subtitle: 'Rekap penjualan & cadangan database lokal',
        href: '/reports',
        permission: 'core.reports.view',
        keywords: 'laporan report backup export',
    },
    {
        title: 'Outlet & Cabang',
        subtitle: 'Kelola daftar cabang usaha',
        href: '/outlets',
        keywords: 'outlet cabang toko',
    },
    {
        title: 'Pusat Modul',
        subtitle: 'Aktifkan/matikan modul per outlet',
        href: '/modules',
        permission: 'core.modules.manage',
        keywords: 'modul plugin retail fnb bengkel whatsapp keuangan akuntansi promo pegawai',
    },
    {
        title: 'Role & Hak Akses',
        subtitle: 'Atur peran & izin modular RBAC',
        href: '/roles',
        permission: 'core.roles.manage',
        keywords: 'role rbac hak akses user staff',
    },
];

export function HeaderGlobalSearch() {
    const { moduleNavigation, hasPermission } = useCashiroo();
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [remoteResults, setRemoteResults] = useState<SearchResultItem[]>([]);
    const [loading, setLoading] = useState(false);
    const [activeIndex, setActiveIndex] = useState(0);
    const inputRef = useRef<HTMLInputElement | null>(null);

    // Global keyboard shortcut: Ctrl+K / Cmd+K
    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                setOpen((prev) => !prev);
            }
        };

        window.addEventListener('keydown', onKeyDown);

        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);

    useEffect(() => {
        if (open) {
            setTimeout(() => inputRef.current?.focus(), 20);
        } else {
            setQuery('');
            setRemoteResults([]);
            setActiveIndex(0);
        }
    }, [open]);

    // Debounced live search to backend
    useEffect(() => {
        const trimmed = query.trim();

        if (!open || trimmed.length < 2) {
            setRemoteResults([]);
            setLoading(false);

            return;
        }

        const controller = new AbortController();
        setLoading(true);

        const timer = setTimeout(async () => {
            try {
                const res = await fetch(
                    `/search?q=${encodeURIComponent(trimmed)}`,
                    {
                        headers: { Accept: 'application/json' },
                        signal: controller.signal,
                    },
                );

                if (res.ok) {
                    const data = await res.json();
                    setRemoteResults(
                        Array.isArray(data?.results) ? data.results : [],
                    );
                }
            } catch {
                // ignore abort/network error
            } finally {
                setLoading(false);
            }
        }, 220);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [query, open]);

    const menuItems = useMemo<SearchResultItem[]>(() => {
        const core: SearchResultItem[] = CORE_PAGES.filter(
            (p) => !p.permission || hasPermission(p.permission),
        ).map((p) => ({
            id: `core-${p.href}`,
            group: 'Menu Utama',
            title: p.title,
            subtitle: `${p.subtitle} • ${p.keywords}`,
            href: p.href,
        }));

        const modules: SearchResultItem[] = moduleNavigation.flatMap((group) =>
            group.items.map((item) => ({
                id: `mod-${group.module_key}-${item.href}`,
                group: `Modul ${group.module_name}`,
                title: item.title,
                subtitle: group.module_name,
                href: item.href,
            })),
        );

        const allMenus = [...core, ...modules];
        const q = query.trim().toLowerCase();

        if (!q) {
            return allMenus.slice(0, 8).map((item) => ({
                ...item,
                subtitle: item.subtitle.split(' • ')[0],
            }));
        }

        return allMenus
            .filter(
                (item) =>
                    item.title.toLowerCase().includes(q) ||
                    item.subtitle.toLowerCase().includes(q) ||
                    item.group.toLowerCase().includes(q),
            )
            .slice(0, 8)
            .map((item) => ({
                ...item,
                subtitle: item.subtitle.split(' • ')[0],
            }));
    }, [moduleNavigation, hasPermission, query]);

    const combinedResults = useMemo(() => {
        return [...remoteResults, ...menuItems];
    }, [remoteResults, menuItems]);

    useEffect(() => {
        setActiveIndex(0);
    }, [combinedResults.length]);

    const navigateTo = (href: string) => {
        setOpen(false);
        router.visit(href);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (combinedResults.length === 0) {
            return;
        }

        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActiveIndex((prev) => (prev + 1) % combinedResults.length);
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActiveIndex(
                (prev) =>
                    (prev - 1 + combinedResults.length) %
                    combinedResults.length,
            );
        } else if (e.key === 'Enter') {
            e.preventDefault();
            const target = combinedResults[activeIndex];

            if (target) {
                navigateTo(target.href);
            }
        }
    };

    return (
        <>
            <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(true)}
                className="h-9 w-9 justify-center rounded-lg border-border/70 bg-muted/40 px-0 text-muted-foreground shadow-none hover:bg-muted hover:text-foreground md:w-72 md:justify-between md:px-3 lg:w-96"
                aria-label="Pencarian global Cashiroo"
            >
                <span className="flex items-center gap-2 truncate text-xs">
                    <Search className="size-4 shrink-0" />
                    <span className="hidden truncate md:inline">
                        Cari menu, produk, pelanggan, nota...
                    </span>
                </span>
                <kbd className="pointer-events-none hidden h-5 items-center gap-0.5 rounded border bg-background px-1.5 font-mono text-[10px] font-medium text-muted-foreground select-none md:inline-flex">
                    Ctrl K
                </kbd>
            </Button>

            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-xl">
                    <DialogHeader className="sr-only">
                        <DialogTitle>Pencarian Global Cashiroo</DialogTitle>
                        <DialogDescription>
                            Cari halaman, produk, pelanggan, transaksi, SPK,
                            atau order WhatsApp.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="flex items-center border-b px-3">
                        <Search className="mr-2 size-4 shrink-0 text-muted-foreground" />
                        <Input
                            ref={inputRef}
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            onKeyDown={handleKeyDown}
                            placeholder="Ketik nama menu, produk, SKU, pelanggan, nota, plat nomor..."
                            className="h-12 border-0 bg-transparent px-0 text-sm shadow-none focus-visible:ring-0"
                        />
                        {loading && (
                            <Loader2 className="ml-2 size-4 shrink-0 animate-spin text-muted-foreground" />
                        )}
                    </div>

                    <div className="max-h-[60vh] overflow-y-auto p-2">
                        {combinedResults.length === 0 ? (
                            <div className="py-10 text-center text-sm text-muted-foreground">
                                {query.trim().length < 2
                                    ? 'Ketik minimal 2 karakter untuk mencari data outlet.'
                                    : `Tidak ada hasil untuk "${query}".`}
                            </div>
                        ) : (
                            <div className="space-y-1">
                                {combinedResults.map((item, idx) => {
                                    const isActive = idx === activeIndex;

                                    return (
                                        <button
                                            key={item.id}
                                            type="button"
                                            onMouseEnter={() =>
                                                setActiveIndex(idx)
                                            }
                                            onClick={() =>
                                                navigateTo(item.href)
                                            }
                                            className={cn(
                                                'flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left transition-colors',
                                                isActive
                                                    ? 'bg-accent text-accent-foreground'
                                                    : 'hover:bg-muted/60',
                                            )}
                                        >
                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-center gap-2">
                                                    <Compass className="size-3.5 shrink-0 text-primary" />
                                                    <span className="truncate text-sm font-medium">
                                                        {item.title}
                                                    </span>
                                                    <Badge
                                                        variant="outline"
                                                        className="shrink-0 text-[10px]"
                                                    >
                                                        {item.group}
                                                    </Badge>
                                                </div>
                                                <p className="mt-0.5 truncate pl-5 text-xs text-muted-foreground">
                                                    {item.subtitle}
                                                </p>
                                            </div>
                                            <ArrowRight className="size-3.5 shrink-0 text-muted-foreground" />
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    <div className="flex items-center justify-between border-t bg-muted/30 px-3 py-2 text-[11px] text-muted-foreground">
                        <span>Gunakan ↑ ↓ untuk navigasi, Enter untuk buka</span>
                        <span>ESC tutup</span>
                    </div>
                </DialogContent>
            </Dialog>
        </>
    );
}
