import { Head, router } from '@inertiajs/react';
import { type FormEvent, useState } from 'react';
import { PageHeader } from '@/components/common/page-header';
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
import { Separator } from '@/components/ui/separator';
import { formatRupiah } from '@/lib/format';
import type { FinanceProfitLossReport } from '@/types';

export default function FinanceProfitLossPage({
    filters,
    report,
}: {
    filters: { from: string; to: string };
    report: FinanceProfitLossReport | null;
}) {
    const [from, setFrom] = useState(filters.from);
    const [to, setTo] = useState(filters.to);

    const applyFilter = (e: FormEvent) => {
        e.preventDefault();
        router.get(
            '/modules/finance/profit-loss',
            { from, to },
            { preserveState: true },
        );
    };

    return (
        <>
            <Head title="Laporan Laba Rugi (Keuangan)" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Laporan Laba Rugi (Profit & Loss)"
                    description="Ringkasan omzet POS, HPP, laba kotor, pendapatan lain, beban operasional, dan laba bersih outlet."
                />

                <form
                    onSubmit={applyFilter}
                    className="flex flex-wrap items-end gap-3 rounded-lg border bg-card p-4"
                >
                    <div className="space-y-1">
                        <Label htmlFor="pnl-from">Dari Tanggal</Label>
                        <Input
                            id="pnl-from"
                            type="date"
                            value={from}
                            onChange={(e) => setFrom(e.target.value)}
                        />
                    </div>
                    <div className="space-y-1">
                        <Label htmlFor="pnl-to">Sampai Tanggal</Label>
                        <Input
                            id="pnl-to"
                            type="date"
                            value={to}
                            onChange={(e) => setTo(e.target.value)}
                        />
                    </div>
                    <Button type="submit">Tampilkan Periode</Button>
                </form>

                {report && (
                    <>
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            <Card>
                                <CardHeader className="pb-2">
                                    <CardDescription>
                                        Omzet POS ({report.pos_transactions_count}{' '}
                                        nota)
                                    </CardDescription>
                                    <CardTitle className="text-xl">
                                        {formatRupiah(report.pos_revenue)}
                                    </CardTitle>
                                </CardHeader>
                            </Card>
                            <Card>
                                <CardHeader className="pb-2">
                                    <CardDescription>
                                        Laba Kotor (Margin{' '}
                                        {report.gross_margin_percent}%)
                                    </CardDescription>
                                    <CardTitle className="text-xl text-emerald-600">
                                        {formatRupiah(report.gross_profit)}
                                    </CardTitle>
                                </CardHeader>
                            </Card>
                            <Card>
                                <CardHeader className="pb-2">
                                    <CardDescription>
                                        Total Beban Operasional
                                    </CardDescription>
                                    <CardTitle className="text-xl text-rose-600">
                                        {formatRupiah(report.total_expenses)}
                                    </CardTitle>
                                </CardHeader>
                            </Card>
                            <Card>
                                <CardHeader className="pb-2">
                                    <CardDescription>
                                        Laba Bersih (Margin{' '}
                                        {report.net_margin_percent}%)
                                    </CardDescription>
                                    <CardTitle
                                        className={`text-xl ${
                                            report.net_profit >= 0
                                                ? 'text-emerald-600'
                                                : 'text-rose-600'
                                        }`}
                                    >
                                        {formatRupiah(report.net_profit)}
                                    </CardTitle>
                                </CardHeader>
                            </Card>
                        </div>

                        <div className="grid gap-6 lg:grid-cols-2">
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-base">
                                        Ikhtisar Laba Rugi
                                    </CardTitle>
                                    <CardDescription>
                                        Periode {filters.from} s.d. {filters.to}
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-3 text-sm">
                                    <div className="flex justify-between">
                                        <span>Pendapatan Penjualan POS</span>
                                        <span className="font-semibold">
                                            {formatRupiah(report.pos_revenue)}
                                        </span>
                                    </div>
                                    <div className="flex justify-between text-muted-foreground">
                                        <span>
                                            Harga Pokok Penjualan (HPP)
                                        </span>
                                        <span>
                                            ({formatRupiah(report.pos_cogs)})
                                        </span>
                                    </div>
                                    <Separator />
                                    <div className="flex justify-between font-semibold">
                                        <span>Laba Kotor</span>
                                        <span className="text-emerald-600">
                                            {formatRupiah(report.gross_profit)}
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span>Pendapatan Lain-lain</span>
                                        <span>
                                            +{formatRupiah(report.other_income)}
                                        </span>
                                    </div>
                                    <div className="flex justify-between text-rose-600">
                                        <span>Beban Keuangan (Kas Keluar)</span>
                                        <span>
                                            -
                                            {formatRupiah(
                                                report.finance_expenses,
                                            )}
                                        </span>
                                    </div>
                                    <div className="flex justify-between text-rose-600">
                                        <span>
                                            Beban Operasional Shift Kasir
                                        </span>
                                        <span>
                                            -
                                            {formatRupiah(
                                                report.shift_expenses,
                                            )}
                                        </span>
                                    </div>
                                    <Separator />
                                    <div className="flex items-center justify-between text-base font-bold">
                                        <span>Laba / (Rugi) Bersih</span>
                                        <Badge
                                            variant={
                                                report.net_profit >= 0
                                                    ? 'default'
                                                    : 'destructive'
                                            }
                                            className="px-3 py-1 text-sm"
                                        >
                                            {formatRupiah(report.net_profit)}
                                        </Badge>
                                    </div>
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-base">
                                        Rincian Beban &amp; Pendapatan Lain
                                    </CardTitle>
                                    <CardDescription>
                                        Pengelompokan berdasarkan kategori
                                        mutasi.
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4 text-sm">
                                    <div className="space-y-2">
                                        <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                                            Beban Operasional
                                        </p>
                                        {report.expense_breakdown.length ===
                                        0 ? (
                                            <p className="text-xs text-muted-foreground">
                                                Tidak ada beban pada periode
                                                ini.
                                            </p>
                                        ) : (
                                            report.expense_breakdown.map(
                                                (row) => (
                                                    <div
                                                        key={row.category}
                                                        className="flex justify-between rounded border px-3 py-2"
                                                    >
                                                        <span>
                                                            {row.category}
                                                        </span>
                                                        <span className="font-semibold text-rose-600">
                                                            {formatRupiah(
                                                                row.amount,
                                                            )}
                                                        </span>
                                                    </div>
                                                ),
                                            )
                                        )}
                                    </div>

                                    <Separator />

                                    <div className="space-y-2">
                                        <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                                            Pendapatan Lain-lain
                                        </p>
                                        {report.income_breakdown.length ===
                                        0 ? (
                                            <p className="text-xs text-muted-foreground">
                                                Tidak ada pendapatan lain pada
                                                periode ini.
                                            </p>
                                        ) : (
                                            report.income_breakdown.map(
                                                (row) => (
                                                    <div
                                                        key={row.category}
                                                        className="flex justify-between rounded border px-3 py-2"
                                                    >
                                                        <span>
                                                            {row.category} (
                                                            {row.count}x)
                                                        </span>
                                                        <span className="font-semibold text-emerald-600">
                                                            {formatRupiah(
                                                                row.amount,
                                                            )}
                                                        </span>
                                                    </div>
                                                ),
                                            )
                                        )}
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    </>
                )}
            </div>
        </>
    );
}

FinanceProfitLossPage.layout = {
    breadcrumbs: [
        { title: 'Laba Rugi', href: '/modules/finance/profit-loss' },
    ],
};
