import { Bell, Blocks, ShoppingCart, Users } from 'lucide-react';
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
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">
                        Omzet Hari Ini
                    </CardTitle>
                    <ShoppingCart className="size-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">
                        {formatRupiah(stats.todaySales)}
                    </div>
                    <p className="text-xs text-muted-foreground">
                        {stats.todayTransactionsCount} transaksi ·{' '}
                        {stats.hasOpenShift
                            ? 'Shift kasir buka'
                            : 'Shift belum dibuka'}
                    </p>
                </CardContent>
            </Card>

            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">
                        Modul Aktif
                    </CardTitle>
                    <Blocks className="size-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">
                        {stats.enabledModulesCount}{' '}
                        <span className="text-sm font-normal text-muted-foreground">
                            / {stats.registeredModulesCount}
                        </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                        {stats.activePosSlotsCount} slot POS siap pakai
                    </p>
                </CardContent>
            </Card>

            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">
                        Tim &amp; Role RBAC
                    </CardTitle>
                    <Users className="size-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">
                        {stats.membersCount}{' '}
                        <span className="text-sm font-normal text-muted-foreground">
                            anggota
                        </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                        {stats.rolesCount} role preset &amp; custom
                    </p>
                </CardContent>
            </Card>

            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">
                        Notifikasi &amp; Stok
                    </CardTitle>
                    <Bell className="size-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">
                        {stats.unreadNotificationsCount}
                    </div>
                    <p className="text-xs text-muted-foreground">
                        {stats.lowStockCount > 0
                            ? `${stats.lowStockCount} item stok menipis`
                            : 'Semua stok aman'}
                    </p>
                </CardContent>
            </Card>
        </div>
    );
}
