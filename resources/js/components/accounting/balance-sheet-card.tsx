import { Badge } from '@/components/ui/badge';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { formatRupiah } from '@/lib/format';
import type { BalanceSheetData } from '@/types';

export function BalanceSheetCard({ data }: { data: BalanceSheetData }) {
    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-card px-4 py-3 text-sm">
                <span>
                    Posisi Neraca per <strong>{data.as_of}</strong>
                </span>
                <Badge variant={data.is_balanced ? 'default' : 'destructive'}>
                    {data.is_balanced
                        ? 'Neraca Seimbang (Aset = Kewajiban + Ekuitas)'
                        : 'Tidak Seimbang'}
                </Badge>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">
                            Aktiva / Aset
                        </CardTitle>
                        <CardDescription>
                            Kas, Bank, Piutang, Persediaan &amp; Inventaris
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-2 text-sm">
                        {data.assets.length === 0 ? (
                            <p className="text-xs text-muted-foreground">
                                Belum ada saldo aset tercatat.
                            </p>
                        ) : (
                            data.assets.map((row) => (
                                <div
                                    key={row.code}
                                    className="flex justify-between rounded border px-3 py-2"
                                >
                                    <span>
                                        <span className="mr-2 font-mono text-xs text-muted-foreground">
                                            {row.code}
                                        </span>
                                        {row.name}
                                    </span>
                                    <span className="font-mono font-semibold">
                                        {formatRupiah(row.balance)}
                                    </span>
                                </div>
                            ))
                        )}
                        <Separator />
                        <div className="flex justify-between pt-1 text-base font-bold">
                            <span>Total Aset</span>
                            <span>{formatRupiah(data.total_assets)}</span>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">
                            Pasiva (Kewajiban &amp; Ekuitas)
                        </CardTitle>
                        <CardDescription>
                            Hutang Usaha, Modal Pemilik &amp; Laba Tahun
                            Berjalan
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3 text-sm">
                        <div className="space-y-1.5">
                            <p className="text-xs font-semibold text-muted-foreground uppercase">
                                Kewajiban
                            </p>
                            {data.liabilities.length === 0 ? (
                                <p className="text-xs text-muted-foreground">
                                    Tidak ada saldo kewajiban.
                                </p>
                            ) : (
                                data.liabilities.map((row) => (
                                    <div
                                        key={row.code}
                                        className="flex justify-between rounded border px-3 py-2"
                                    >
                                        <span>
                                            <span className="mr-2 font-mono text-xs text-muted-foreground">
                                                {row.code}
                                            </span>
                                            {row.name}
                                        </span>
                                        <span className="font-mono font-semibold">
                                            {formatRupiah(row.balance)}
                                        </span>
                                    </div>
                                ))
                            )}
                        </div>

                        <div className="space-y-1.5">
                            <p className="text-xs font-semibold text-muted-foreground uppercase">
                                Ekuitas / Modal
                            </p>
                            {data.equities.map((row) => (
                                <div
                                    key={row.code}
                                    className="flex justify-between rounded border px-3 py-2"
                                >
                                    <span>
                                        <span className="mr-2 font-mono text-xs text-muted-foreground">
                                            {row.code}
                                        </span>
                                        {row.name}
                                    </span>
                                    <span className="font-mono font-semibold">
                                        {formatRupiah(row.balance)}
                                    </span>
                                </div>
                            ))}
                            <div className="flex justify-between rounded border bg-muted/30 px-3 py-2">
                                <span>Laba / (Rugi) Periode Berjalan</span>
                                <span className="font-mono font-semibold">
                                    {formatRupiah(
                                        data.current_period_net_income,
                                    )}
                                </span>
                            </div>
                        </div>

                        <Separator />
                        <div className="flex justify-between pt-1 text-base font-bold">
                            <span>Total Kewajiban + Ekuitas</span>
                            <span>
                                {formatRupiah(
                                    data.total_liabilities_and_equity,
                                )}
                            </span>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
