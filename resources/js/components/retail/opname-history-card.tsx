import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatQty, formatRupiah } from '@/lib/format';
import type { StockOpnameRecord } from '@/types';

export function OpnameHistoryCard({
    history,
}: {
    history: StockOpnameRecord[];
}) {
    return (
        <Card className="h-fit lg:col-span-2">
            <CardHeader>
                <CardTitle className="text-base">
                    Riwayat Stok Opname ({history.length})
                </CardTitle>
            </CardHeader>
            <CardContent>
                {history.length === 0 ? (
                    <p className="py-8 text-center text-xs text-muted-foreground">
                        Belum ada riwayat stok opname.
                    </p>
                ) : (
                    <div className="space-y-3">
                        {history.map((op) => (
                            <div
                                key={op.id}
                                className="space-y-2 rounded-lg border p-3 text-xs"
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <span className="font-mono font-semibold">
                                        {op.opname_code}
                                    </span>
                                    <Badge
                                        variant={
                                            op.total_variance_value < 0
                                                ? 'destructive'
                                                : 'secondary'
                                        }
                                    >
                                        {formatRupiah(op.total_variance_value)}
                                    </Badge>
                                </div>
                                <p className="text-muted-foreground">
                                    {op.opname_date} · {op.user_name} ·{' '}
                                    {op.total_items_checked} item
                                </p>
                                <div className="space-y-1 rounded bg-muted/40 p-2">
                                    {op.items
                                        .filter((l) => l.variance_qty !== 0)
                                        .slice(0, 5)
                                        .map((line, idx) => (
                                            <div
                                                key={idx}
                                                className="flex justify-between"
                                            >
                                                <span>{line.item_name}</span>
                                                <span className="font-medium">
                                                    {formatQty(line.system_qty)}{' '}
                                                    →{' '}
                                                    {formatQty(
                                                        line.physical_qty,
                                                    )}{' '}
                                                    (
                                                    {line.variance_qty > 0
                                                        ? '+'
                                                        : ''}
                                                    {formatQty(
                                                        line.variance_qty,
                                                    )}
                                                    )
                                                </span>
                                            </div>
                                        ))}
                                    {op.items.every(
                                        (l) => l.variance_qty === 0,
                                    ) && (
                                        <p className="text-muted-foreground">
                                            Semua stok cocok (selisih 0).
                                        </p>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
