import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatQty, formatRupiah } from '@/lib/format';
import type { PurchaseRecord } from '@/types';

export function PurchaseHistoryCard({
    purchases,
}: {
    purchases: PurchaseRecord[];
}) {
    return (
        <Card className="lg:col-span-3">
            <CardHeader>
                <CardTitle className="text-base">
                    Riwayat Kulakan ({purchases.length})
                </CardTitle>
            </CardHeader>
            <CardContent>
                {purchases.length === 0 ? (
                    <p className="py-10 text-center text-sm text-muted-foreground">
                        Belum ada riwayat pembelian stok.
                    </p>
                ) : (
                    <div className="space-y-3">
                        {purchases.map((po) => (
                            <div
                                key={po.id}
                                className="space-y-2 rounded-lg border p-3.5 text-xs"
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2">
                                        <span className="font-mono text-sm font-semibold">
                                            {po.reference_no}
                                        </span>
                                        <Badge variant="secondary">
                                            {po.supplier_name}
                                        </Badge>
                                    </div>
                                    <span className="text-sm font-bold">
                                        {formatRupiah(po.total_amount)}
                                    </span>
                                </div>
                                <p className="text-muted-foreground">
                                    {po.purchased_at} · Oleh: {po.user_name}
                                </p>
                                <div className="space-y-1 rounded bg-muted/40 p-2">
                                    {po.items.map((item, idx) => (
                                        <div
                                            key={idx}
                                            className="flex justify-between"
                                        >
                                            <span>
                                                {item.item_name} (
                                                {formatQty(item.quantity)} x{' '}
                                                {formatRupiah(item.unit_cost)})
                                            </span>
                                            <span className="font-medium">
                                                {formatRupiah(item.subtotal)}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
