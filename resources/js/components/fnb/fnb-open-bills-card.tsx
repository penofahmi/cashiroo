import { router } from '@inertiajs/react';
import { Banknote, Plus, Receipt, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    FNB_KITCHEN_STATUS_LABELS,
    FNB_ORDER_TYPE_LABELS,
    formatQty,
    formatRupiah,
} from '@/lib/format';
import type { FnbOpenBill } from '@/types';

export function FnbOpenBillsCard({
    openBills,
    onAddItem,
    onSettle,
}: {
    openBills: FnbOpenBill[];
    onAddItem: (bill: FnbOpenBill) => void;
    onSettle: (bill: FnbOpenBill) => void;
}) {
    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                    <Receipt className="size-4 text-primary" />
                    Open Bill / Hold Order Aktif ({openBills.length})
                </CardTitle>
                <CardDescription>
                    Pesanan yang masih terbuka — pelanggan bisa tambah menu
                    kapan saja sebelum dibayar.
                </CardDescription>
            </CardHeader>
            <CardContent>
                {openBills.length === 0 ? (
                    <div className="rounded-lg border border-dashed py-8 text-center text-sm text-muted-foreground">
                        Belum ada Open Bill aktif saat ini.
                    </div>
                ) : (
                    <div className="space-y-3">
                        {openBills.map((bill) => (
                            <div
                                key={bill.id}
                                className="space-y-2.5 rounded-xl border p-3.5 text-xs"
                            >
                                <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                                    <div className="space-y-0.5">
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            <span className="font-mono text-sm font-semibold">
                                                {bill.order_number}
                                            </span>
                                            <Badge variant="secondary">
                                                {FNB_ORDER_TYPE_LABELS[
                                                    bill.order_type
                                                ] ?? bill.order_type}
                                            </Badge>
                                            {bill.table_name && (
                                                <Badge variant="outline">
                                                    {bill.table_name}
                                                </Badge>
                                            )}
                                            <Badge variant="outline">
                                                Dapur:{' '}
                                                {FNB_KITCHEN_STATUS_LABELS[
                                                    bill.kitchen_status
                                                ] ?? bill.kitchen_status}
                                            </Badge>
                                        </div>
                                        <p className="text-muted-foreground">
                                            Tamu: {bill.guest_name} · Dibuka{' '}
                                            {bill.opened_at} (
                                            {bill.opened_human})
                                        </p>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-1.5">
                                        <span className="mr-1 text-base font-bold text-primary">
                                            {formatRupiah(bill.subtotal)}
                                        </span>
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() => onAddItem(bill)}
                                        >
                                            <Plus className="mr-1 size-3.5" />
                                            Tambah Menu
                                        </Button>
                                        <Button
                                            size="sm"
                                            onClick={() => onSettle(bill)}
                                        >
                                            <Banknote className="mr-1 size-3.5" />
                                            Bayar
                                        </Button>
                                        <Button
                                            size="icon"
                                            variant="ghost"
                                            className="size-8 text-destructive"
                                            title="Batalkan Open Bill"
                                            onClick={() => {
                                                if (
                                                    window.confirm(
                                                        `Batalkan Open Bill ${bill.order_number}?`,
                                                    )
                                                ) {
                                                    router.post(
                                                        `/modules/fnb/orders/${bill.id}/cancel`,
                                                        {},
                                                        {
                                                            preserveScroll: true,
                                                        },
                                                    );
                                                }
                                            }}
                                        >
                                            <XCircle className="size-4" />
                                        </Button>
                                    </div>
                                </div>

                                <div className="space-y-1 rounded-lg bg-muted/40 p-2.5">
                                    {bill.items.map((line) => (
                                        <div
                                            key={line.id}
                                            className="flex items-start justify-between gap-2"
                                        >
                                            <div>
                                                <span className="font-medium">
                                                    {formatQty(line.quantity)}x{' '}
                                                    {line.item_name}
                                                </span>
                                                {line.modifiers.length > 0 && (
                                                    <span className="ml-1 text-muted-foreground">
                                                        (
                                                        {line.modifiers
                                                            .map((m) => m.name)
                                                            .join(', ')}
                                                        )
                                                    </span>
                                                )}
                                                {line.kitchen_note && (
                                                    <p className="text-[11px] text-amber-600 italic dark:text-amber-400">
                                                        Catatan:{' '}
                                                        {line.kitchen_note}
                                                    </p>
                                                )}
                                            </div>
                                            <span className="font-medium">
                                                {formatRupiah(line.subtotal)}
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
