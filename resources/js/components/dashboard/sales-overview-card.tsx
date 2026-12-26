import { Link } from '@inertiajs/react';
import { ArrowRight, Receipt, TrendingUp } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { formatRupiah, PAYMENT_METHOD_LABELS } from '@/lib/format';

export type WeeklySalePoint = {
    date: string;
    label: string;
    short_label: string;
    total: number;
    count: number;
};

export type DashboardRecentTx = {
    id: number;
    invoice_number: string;
    customer_name: string;
    total_amount: number;
    status: string;
    payment_method: string;
    transacted_at: string | null;
};

export function SalesOverviewCard({
    weeklySales,
    recentTransactions,
}: {
    weeklySales: WeeklySalePoint[];
    recentTransactions: DashboardRecentTx[];
}) {
    const totalWeek = weeklySales.reduce((acc, day) => acc + day.total, 0);
    const totalTxWeek = weeklySales.reduce((acc, day) => acc + day.count, 0);
    const maxVal = Math.max(...weeklySales.map((d) => d.total), 1);

    return (
        <div className="grid gap-6 xl:grid-cols-5">
            <Card className="xl:col-span-3">
                <CardHeader className="pb-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <TrendingUp className="size-4 text-primary" />
                                Tren Penjualan 7 Hari Terakhir
                            </CardTitle>
                            <CardDescription>
                                Total 7 hari:{' '}
                                <strong className="text-foreground">
                                    {formatRupiah(totalWeek)}
                                </strong>{' '}
                                ({totalTxWeek} transaksi)
                            </CardDescription>
                        </div>
                        <Button asChild variant="ghost" size="sm">
                            <Link href="/reports">
                                Detail
                                <ArrowRight className="ml-1 size-3.5" />
                            </Link>
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="flex h-44 items-end justify-between gap-2 pt-4">
                        {weeklySales.map((day, idx) => {
                            const heightPercent =
                                day.total > 0
                                    ? Math.max(
                                          12,
                                          Math.round(
                                              (day.total / maxVal) * 100,
                                          ),
                                      )
                                    : 4;
                            const isToday = idx === weeklySales.length - 1;

                            return (
                                <div
                                    key={day.date}
                                    className="group flex h-full flex-1 flex-col items-center justify-end gap-1.5"
                                    title={`${day.label}: ${formatRupiah(day.total)} (${day.count} nota)`}
                                >
                                    <span className="text-[10px] font-medium text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100">
                                        {day.total > 0
                                            ? formatRupiah(day.total)
                                            : 'Rp0'}
                                    </span>
                                    <div className="flex w-full flex-1 items-end justify-center">
                                        <div
                                            className={`w-full max-w-10 rounded-t-md transition-all ${
                                                isToday
                                                    ? 'bg-primary'
                                                    : day.total > 0
                                                      ? 'bg-primary/45 group-hover:bg-primary/75'
                                                      : 'bg-muted'
                                            }`}
                                            style={{
                                                height: `${heightPercent}%`,
                                            }}
                                        />
                                    </div>
                                    <span
                                        className={`text-[11px] ${
                                            isToday
                                                ? 'font-semibold text-primary'
                                                : 'text-muted-foreground'
                                        }`}
                                    >
                                        {day.short_label}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                </CardContent>
            </Card>

            <Card className="xl:col-span-2">
                <CardHeader className="pb-3">
                    <div className="flex items-center justify-between gap-2">
                        <div>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <Receipt className="size-4 text-primary" />
                                Transaksi Terbaru
                            </CardTitle>
                            <CardDescription>
                                5 nota terakhir outlet aktif.
                            </CardDescription>
                        </div>
                        <Button asChild variant="ghost" size="sm">
                            <Link href="/pos/history">
                                Semua
                                <ArrowRight className="ml-1 size-3.5" />
                            </Link>
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    {recentTransactions.length === 0 ? (
                        <div className="rounded-lg border border-dashed py-10 text-center text-xs text-muted-foreground">
                            Belum ada transaksi tercatat hari ini.
                        </div>
                    ) : (
                        <div className="space-y-2.5">
                            {recentTransactions.map((tx) => (
                                <div
                                    key={tx.id}
                                    className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs"
                                >
                                    <div className="min-w-0">
                                        <p className="truncate font-mono font-semibold">
                                            {tx.invoice_number}
                                        </p>
                                        <p className="truncate text-muted-foreground">
                                            {tx.customer_name} ·{' '}
                                            {tx.transacted_at}
                                        </p>
                                    </div>
                                    <div className="shrink-0 text-right">
                                        <p className="font-semibold">
                                            {formatRupiah(tx.total_amount)}
                                        </p>
                                        <Badge
                                            variant={
                                                tx.status === 'voided'
                                                    ? 'destructive'
                                                    : 'secondary'
                                            }
                                            className="mt-0.5 px-1.5 py-0 text-[10px]"
                                        >
                                            {tx.status === 'voided'
                                                ? 'Void'
                                                : (PAYMENT_METHOD_LABELS[
                                                      tx.payment_method
                                                  ] ?? tx.payment_method)}
                                        </Badge>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
