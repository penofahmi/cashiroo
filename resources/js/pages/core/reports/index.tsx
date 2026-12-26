import { Head, router } from '@inertiajs/react';
import {
    BarChart3,
    DatabaseBackup,
    Download,
    Filter,
    TrendingUp,
} from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useCashiroo } from '@/hooks/use-cashiroo';
import { formatQty, formatRupiah, PAYMENT_METHOD_LABELS } from '@/lib/format';

type ReportProps = {
    filters: { from: string; to: string };
    summary: {
        transactionsCount: number;
        voidedCount: number;
        grossSales: number;
        totalDiscount: number;
        totalCogs: number;
        grossProfit: number;
        operationalExpenses: number;
        estimatedNetProfit: number;
    };
    paymentBreakdown: { method: string; count: number; total: number }[];
    topItems: { item_name: string; unit: string; qty: number; revenue: number }[];
    backups: { filename: string; size_kb: number; created_at: string }[];
};

export default function ReportsIndex({
    filters,
    summary,
    paymentBreakdown,
    topItems,
    backups,
}: ReportProps) {
    const { hasPermission } = useCashiroo();
    const canBackup = hasPermission('core.backup.run');

    const [from, setFrom] = useState(filters.from);
    const [to, setTo] = useState(filters.to);
    const [creatingBackup, setCreatingBackup] = useState(false);

    const applyFilter = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/reports', { from, to }, { preserveState: true });
    };

    const runBackup = () => {
        setCreatingBackup(true);
        router.post(
            '/backups',
            {},
            {
                preserveScroll: true,
                onFinish: () => setCreatingBackup(false),
            },
        );
    };

    return (
        <>
            <Head title="Laporan & Backup Lokal" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">
                            Laporan Penjualan &amp; Backup Lokal
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Pantau omzet, HPP, laba kotor, pengeluaran, estimasi
                            laba bersih, serta cadangkan database lokal Laragon.
                        </p>
                    </div>

                    <form
                        onSubmit={applyFilter}
                        className="flex flex-wrap items-end gap-2"
                    >
                        <div className="grid gap-1">
                            <Label className="text-xs">Dari</Label>
                            <Input
                                type="date"
                                value={from}
                                onChange={(e) => setFrom(e.target.value)}
                                className="h-9"
                            />
                        </div>
                        <div className="grid gap-1">
                            <Label className="text-xs">Sampai</Label>
                            <Input
                                type="date"
                                value={to}
                                onChange={(e) => setTo(e.target.value)}
                                className="h-9"
                            />
                        </div>
                        <Button type="submit" size="sm" className="h-9">
                            <Filter className="mr-1.5 size-3.5" />
                            Terapkan
                        </Button>
                    </form>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-xs font-medium text-muted-foreground">
                                Omzet Penjualan ({summary.transactionsCount}{' '}
                                nota)
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-2xl font-bold">
                                {formatRupiah(summary.grossSales)}
                            </p>
                            <p className="text-xs text-muted-foreground">
                                Diskon: {formatRupiah(summary.totalDiscount)} ·
                                Void: {summary.voidedCount}
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-xs font-medium text-muted-foreground">
                                Laba Kotor (Omzet − HPP)
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                                {formatRupiah(summary.grossProfit)}
                            </p>
                            <p className="text-xs text-muted-foreground">
                                Total HPP: {formatRupiah(summary.totalCogs)}
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-xs font-medium text-muted-foreground">
                                Pengeluaran Operasional
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-2xl font-bold text-rose-600 dark:text-rose-400">
                                {formatRupiah(summary.operationalExpenses)}
                            </p>
                            <p className="text-xs text-muted-foreground">
                                Dari catatan kas keluar harian
                            </p>
                        </CardContent>
                    </Card>

                    <Card className="border-primary/40 bg-primary/5">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-xs font-medium text-muted-foreground">
                                Estimasi Laba Bersih
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-2xl font-bold text-primary">
                                {formatRupiah(summary.estimatedNetProfit)}
                            </p>
                            <p className="text-xs text-muted-foreground">
                                Laba Kotor − Beban Operasional
                            </p>
                        </CardContent>
                    </Card>
                </div>

                <div className="grid gap-6 lg:grid-cols-3">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <BarChart3 className="size-4 text-primary" />
                                Metode Pembayaran
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            {paymentBreakdown.length === 0 ? (
                                <p className="py-6 text-center text-xs text-muted-foreground">
                                    Belum ada transaksi pada periode ini.
                                </p>
                            ) : (
                                <div className="space-y-2.5">
                                    {paymentBreakdown.map((row) => (
                                        <div
                                            key={row.method}
                                            className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm"
                                        >
                                            <div>
                                                <p className="font-medium">
                                                    {PAYMENT_METHOD_LABELS[
                                                        row.method
                                                    ] ?? row.method}
                                                </p>
                                                <p className="text-xs text-muted-foreground">
                                                    {row.count} pembayaran
                                                </p>
                                            </div>
                                            <span className="font-semibold">
                                                {formatRupiah(row.total)}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <TrendingUp className="size-4 text-primary" />
                                Produk &amp; Jasa Terlaris
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            {topItems.length === 0 ? (
                                <p className="py-6 text-center text-xs text-muted-foreground">
                                    Belum ada item terjual pada periode ini.
                                </p>
                            ) : (
                                <div className="space-y-2">
                                    {topItems.map((item, idx) => (
                                        <div
                                            key={idx}
                                            className="flex items-center justify-between rounded-lg border px-3 py-2 text-xs"
                                        >
                                            <div>
                                                <p className="font-medium">
                                                    {item.item_name}
                                                </p>
                                                <p className="text-muted-foreground">
                                                    Terjual:{' '}
                                                    {formatQty(item.qty)}{' '}
                                                    {item.unit}
                                                </p>
                                            </div>
                                            <span className="font-semibold">
                                                {formatRupiah(item.revenue)}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <div className="flex items-center justify-between gap-2">
                                <div>
                                    <CardTitle className="flex items-center gap-2 text-base">
                                        <DatabaseBackup className="size-4 text-primary" />
                                        Backup Lokal
                                    </CardTitle>
                                    <CardDescription>
                                        Snapshot JSON aman untuk laptop Laragon.
                                    </CardDescription>
                                </div>
                                {canBackup && (
                                    <Button
                                        size="sm"
                                        disabled={creatingBackup}
                                        onClick={runBackup}
                                    >
                                        Buat Backup
                                    </Button>
                                )}
                            </div>
                        </CardHeader>
                        <CardContent>
                            {backups.length === 0 ? (
                                <p className="py-6 text-center text-xs text-muted-foreground">
                                    Belum ada file backup. Klik Buat Backup
                                    secara rutin agar data aman.
                                </p>
                            ) : (
                                <div className="space-y-2">
                                    {backups.map((b) => (
                                        <div
                                            key={b.filename}
                                            className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs"
                                        >
                                            <div className="min-w-0">
                                                <p className="truncate font-mono font-medium">
                                                    {b.filename}
                                                </p>
                                                <p className="text-muted-foreground">
                                                    {b.created_at} ·{' '}
                                                    <Badge
                                                        variant="outline"
                                                        className="px-1 py-0 text-[10px]"
                                                    >
                                                        {b.size_kb} KB
                                                    </Badge>
                                                </p>
                                            </div>
                                            {canBackup && (
                                                <Button
                                                    asChild
                                                    variant="ghost"
                                                    size="icon"
                                                    className="size-8 shrink-0"
                                                >
                                                    <a
                                                        href={`/backups/${encodeURIComponent(b.filename)}/download`}
                                                    >
                                                        <Download className="size-4" />
                                                    </a>
                                                </Button>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </>
    );
}

ReportsIndex.layout = {
    breadcrumbs: [
        { title: 'Laporan & Backup', href: '/reports' },
    ],
};
