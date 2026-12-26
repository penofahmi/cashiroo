import { Link } from '@inertiajs/react';
import {
    AlertTriangle,
    Blocks,
    ShoppingCart,
    Users,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatRupiah } from '@/lib/format';

export type DashboardStats = {
    totalOutlets: number;
    enabledModulesCount: number;
    registeredModulesCount: number;
    activePosSlotsCount: number;
    membersCount: number;
    rolesCount: number;
    unreadNotificationsCount: number;
    todaySales: number;
    todayTransactionsCount: number;
    lowStockCount: number;
    hasOpenShift: boolean;
};

export function DashboardKpiGrid({ stats }: { stats: DashboardStats }) {
    return (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Link href="/pos/history" className="group block">
                <Card className="h-full transition-colors group-hover:border-primary/40">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-xs font-medium text-muted-foreground">
                            Omzet Hari Ini
                        </CardTitle>
                        <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <ShoppingCart className="size-4" />
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold tracking-tight">
                            {formatRupiah(stats.todaySales)}
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                            {stats.todayTransactionsCount} transaksi selesai hari
                            ini
                        </p>
                    </CardContent>
                </Card>
            </Link>

            <Link href="/modules" className="group block">
                <Card className="h-full transition-colors group-hover:border-primary/40">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-xs font-medium text-muted-foreground">
                            Modul Aktif Outlet
                        </CardTitle>
                        <div className="flex size-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                            <Blocks className="size-4" />
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold tracking-tight">
                            {stats.enabledModulesCount}
                            <span className="ml-1 text-sm font-normal text-muted-foreground">
                                / {stats.registeredModulesCount}
                            </span>
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                            {stats.activePosSlotsCount} slot integrasi POS aktif
                        </p>
                    </CardContent>
                </Card>
            </Link>

            <Link href="/roles" className="group block">
                <Card className="h-full transition-colors group-hover:border-primary/40">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-xs font-medium text-muted-foreground">
                            Tim &amp; Cabang
                        </CardTitle>
                        <div className="flex size-8 items-center justify-center rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400">
                            <Users className="size-4" />
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold tracking-tight">
                            {stats.membersCount}
                            <span className="ml-1 text-sm font-normal text-muted-foreground">
                                anggota
                            </span>
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                            {stats.totalOutlets} outlet · {stats.rolesCount} role
                            RBAC
                        </p>
                    </CardContent>
                </Card>
            </Link>

            <Link href="/catalog" className="group block">
                <Card className="h-full transition-colors group-hover:border-primary/40">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-xs font-medium text-muted-foreground">
                            Stok &amp; Peringatan
                        </CardTitle>
                        <div
                            className={`flex size-8 items-center justify-center rounded-lg ${
                                stats.lowStockCount > 0
                                    ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                                    : 'bg-muted text-muted-foreground'
                            }`}
                        >
                            <AlertTriangle className="size-4" />
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold tracking-tight">
                            {stats.lowStockCount}
                            <span className="ml-1 text-sm font-normal text-muted-foreground">
                                item menipis
                            </span>
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                            {stats.unreadNotificationsCount} notifikasi belum
                            dibaca
                        </p>
                    </CardContent>
                </Card>
            </Link>
        </div>
    );
}
