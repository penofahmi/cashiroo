import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatRupiah } from '@/lib/format';
import type { ReportSummary } from '@/types';

export function ReportSummaryGrid({ summary }: { summary: ReportSummary }) {
    return (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
                <CardHeader className="pb-2">
                    <CardTitle className="text-xs font-medium text-muted-foreground">
                        Omzet Penjualan ({summary.transactionsCount} nota)
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-2xl font-bold">
                        {formatRupiah(summary.grossSales)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                        Diskon: {formatRupiah(summary.totalDiscount)} · Void:{' '}
                        {summary.voidedCount}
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
    );
}
