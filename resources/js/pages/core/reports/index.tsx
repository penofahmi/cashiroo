import { Head, router } from '@inertiajs/react';
import { BarChart3, Filter, TrendingUp } from 'lucide-react';
import { useState } from 'react';
import { PageHeader } from '@/components/common/page-header';
import { LocalBackupCard } from '@/components/reports/local-backup-card';
import { ReportSummaryGrid } from '@/components/reports/report-summary-grid';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { formatQty, formatRupiah, PAYMENT_METHOD_LABELS } from '@/lib/format';
import type {
    LocalBackupRow,
    PaymentBreakdownRow,
    ReportSummary,
    TopItemRow,
} from '@/types';

export default function ReportsIndex({
    filters,
    summary,
    paymentBreakdown,
    topItems,
    backups,
}: {
    filters: { from: string; to: string };
    summary: ReportSummary;
    paymentBreakdown: PaymentBreakdownRow[];
    topItems: TopItemRow[];
    backups: LocalBackupRow[];
}) {
    const [from, setFrom] = useState(filters.from);
    const [to, setTo] = useState(filters.to);

    const applyFilter = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/reports', { from, to }, { preserveState: true });
    };

    return (
        <>
            <Head title="Laporan & Backup Lokal" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Laporan Penjualan & Backup Lokal"
                    description="Pantau omzet, HPP, laba kotor, pengeluaran, estimasi laba bersih, serta cadangkan database lokal Laragon."
                    actions={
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
                    }
                />

                <ReportSummaryGrid summary={summary} />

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

                    <LocalBackupCard backups={backups} />
                </div>
            </div>
        </>
    );
}

ReportsIndex.layout = {
    breadcrumbs: [{ title: 'Laporan & Backup', href: '/reports' }],
};
