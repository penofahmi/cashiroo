import { router } from '@inertiajs/react';
import { Armchair, Plus, Trash2, Users } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { FNB_KITCHEN_STATUS_LABELS, formatRupiah } from '@/lib/format';
import type { FnbTableOption } from '@/types';

export function FnbTablesGrid({
    tables,
    onCreateOrderForTable,
    onSelectActiveBill,
}: {
    tables: FnbTableOption[];
    onCreateOrderForTable: (table: FnbTableOption) => void;
    onSelectActiveBill: (orderId: number) => void;
}) {
    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                    <Armchair className="size-4 text-primary" />
                    Denah &amp; Status Meja ({tables.length})
                </CardTitle>
                <CardDescription>
                    Klik meja kosong untuk buka Open Bill baru, atau klik meja
                    terisi untuk melihat/membayar tagihan.
                </CardDescription>
            </CardHeader>
            <CardContent>
                {tables.length === 0 ? (
                    <div className="rounded-lg border border-dashed py-8 text-center text-sm text-muted-foreground">
                        Belum ada meja. Tambahkan meja di panel Pengaturan Meja.
                    </div>
                ) : (
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {tables.map((table) => {
                            const isOccupied = table.status === 'occupied';

                            return (
                                <div
                                    key={table.id}
                                    className={`flex flex-col justify-between gap-3 rounded-xl border p-3.5 transition ${
                                        isOccupied
                                            ? 'border-amber-500/50 bg-amber-500/5'
                                            : 'border-emerald-500/30 bg-emerald-500/[0.02]'
                                    }`}
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <div>
                                            <p className="text-sm font-semibold">
                                                {table.name}
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                {table.code} · {table.area} ·{' '}
                                                <Users className="inline size-3" />{' '}
                                                {table.capacity ?? 4}
                                            </p>
                                        </div>
                                        <Badge
                                            variant={
                                                isOccupied
                                                    ? 'destructive'
                                                    : 'secondary'
                                            }
                                        >
                                            {isOccupied ? 'Terisi' : 'Kosong'}
                                        </Badge>
                                    </div>

                                    {table.active_order ? (
                                        <div className="space-y-2 rounded-lg border bg-background/80 p-2.5 text-xs">
                                            <div className="flex items-center justify-between">
                                                <span className="font-mono font-medium">
                                                    {
                                                        table.active_order
                                                            .order_number
                                                    }
                                                </span>
                                                <Badge
                                                    variant="outline"
                                                    className="text-[10px]"
                                                >
                                                    {FNB_KITCHEN_STATUS_LABELS[
                                                        table.active_order
                                                            .kitchen_status
                                                    ] ??
                                                        table.active_order
                                                            .kitchen_status}
                                                </Badge>
                                            </div>
                                            <p className="font-bold text-primary">
                                                {formatRupiah(
                                                    table.active_order.subtotal,
                                                )}
                                            </p>
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                className="h-7 w-full text-xs"
                                                onClick={() =>
                                                    onSelectActiveBill(
                                                        table.active_order!.id,
                                                    )
                                                }
                                            >
                                                Bayar / Kelola Bill
                                            </Button>
                                        </div>
                                    ) : (
                                        <div className="flex gap-1.5">
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                className="h-8 flex-1 text-xs"
                                                onClick={() =>
                                                    onCreateOrderForTable(table)
                                                }
                                            >
                                                <Plus className="mr-1 size-3.5" />
                                                Buka Pesanan
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                className="size-8 text-destructive"
                                                onClick={() =>
                                                    router.delete(
                                                        `/modules/fnb/tables/${table.id}`,
                                                        {
                                                            preserveScroll: true,
                                                        },
                                                    )
                                                }
                                            >
                                                <Trash2 className="size-3.5" />
                                            </Button>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
