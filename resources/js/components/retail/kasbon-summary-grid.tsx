import { BookText, CheckCircle2, Users } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatRupiah } from '@/lib/format';
import type { KasbonSummary } from '@/types';

export function KasbonSummaryGrid({ summary }: { summary: KasbonSummary }) {
    return (
        <div className="grid gap-4 sm:grid-cols-3">
            <Card className="border-amber-500/40 bg-amber-500/5">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-xs font-medium text-muted-foreground">
                        Total Piutang / Kasbon Aktif
                    </CardTitle>
                    <BookText className="size-4 text-amber-500" />
                </CardHeader>
                <CardContent>
                    <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">
                        {formatRupiah(summary.totalReceivable)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                        {summary.openEntriesCount} catatan belum lunas
                    </p>
                </CardContent>
            </Card>

            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-xs font-medium text-muted-foreground">
                        Pelanggan Memiliki Kasbon
                    </CardTitle>
                    <Users className="size-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <p className="text-2xl font-bold">
                        {summary.activeDebtorsCount}
                    </p>
                    <p className="text-xs text-muted-foreground">
                        Pelanggan aktif dengan tagihan berjalan
                    </p>
                </CardContent>
            </Card>

            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-xs font-medium text-muted-foreground">
                        Total Cicilan / Pelunasan Masuk
                    </CardTitle>
                    <CheckCircle2 className="size-4 text-emerald-500" />
                </CardHeader>
                <CardContent>
                    <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                        {formatRupiah(summary.totalCollected)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                        Akumulasi pembayaran kasbon diterima
                    </p>
                </CardContent>
            </Card>
        </div>
    );
}
