import { router } from '@inertiajs/react';
import { Check, ChefHat, Clock, Flame, Printer } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardFooter,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { FNB_ORDER_TYPE_LABELS, formatQty } from '@/lib/format';
import type { FnbKitchenStatus, FnbOpenBill } from '@/types';

export function KitchenTicketCard({ order }: { order: FnbOpenBill }) {
    const updateStatus = (nextStatus: FnbKitchenStatus) => {
        router.post(
            `/modules/fnb/kitchen/${order.id}/status`,
            { kitchen_status: nextStatus },
            { preserveScroll: true },
        );
    };

    const printTicket = () => {
        const win = window.open('', '_blank', 'width=360,height=520');

        if (!win) {
            return;
        }

        const rows = order.items
            .map((item) => {
                const mods = item.modifiers.map((m) => m.name).join(', ');

                return `<div style="margin-bottom:6px;">
                    <div style="font-weight:700;font-size:13px;">${formatQty(item.quantity)}x ${item.item_name}</div>
                    ${mods ? `<div style="font-size:11px;">+ ${mods}</div>` : ''}
                    ${item.kitchen_note ? `<div style="font-size:11px;font-style:italic;">Catatan: ${item.kitchen_note}</div>` : ''}
                </div>`;
            })
            .join('');

        win.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Tiket Dapur ${order.order_number}</title>
            <style>@page{margin:4mm;size:58mm auto;}body{font-family:monospace;width:58mm;margin:0 auto;font-size:12px;}.line{border-top:1px dashed #000;margin:6px 0;}</style>
            </head><body>
            <div style="text-align:center;font-weight:700;font-size:14px;">TIKET DAPUR</div>
            <div class="line"></div>
            <div>No: ${order.order_number}</div>
            <div>Tipe: ${FNB_ORDER_TYPE_LABELS[order.order_type] ?? order.order_type}${order.table_name ? ` · ${order.table_name}` : ''}</div>
            <div>Tamu: ${order.guest_name} · ${order.opened_at ?? ''}</div>
            <div class="line"></div>
            ${rows}
            <div class="line"></div>
            </body></html>`);
        win.document.close();
        win.focus();
        setTimeout(() => {
            win.print();
            win.close();
        }, 120);
    };

    return (
        <Card className="flex flex-col justify-between">
            <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                    <div>
                        <CardTitle className="font-mono text-sm">
                            {order.order_number}
                        </CardTitle>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            <Badge variant="secondary">
                                {FNB_ORDER_TYPE_LABELS[order.order_type] ??
                                    order.order_type}
                            </Badge>
                            {order.table_name && (
                                <Badge variant="outline">
                                    {order.table_name}
                                </Badge>
                            )}
                        </div>
                    </div>
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-8"
                        onClick={printTicket}
                        title="Cetak Tiket Dapur"
                    >
                        <Printer className="size-4" />
                    </Button>
                </div>
                <p className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock className="size-3" />
                    {order.opened_at} ({order.opened_human}) ·{' '}
                    {order.guest_name}
                </p>
            </CardHeader>

            <CardContent className="space-y-2 text-xs">
                {order.items.map((item) => (
                    <div
                        key={item.id}
                        className="rounded-md border bg-muted/40 p-2"
                    >
                        <p className="text-sm font-semibold">
                            {formatQty(item.quantity)}x {item.item_name}
                        </p>
                        {item.modifiers.length > 0 && (
                            <p className="text-muted-foreground">
                                +{' '}
                                {item.modifiers.map((m) => m.name).join(', ')}
                            </p>
                        )}
                        {item.kitchen_note && (
                            <p className="mt-0.5 font-medium text-amber-600 italic dark:text-amber-400">
                                Catatan: {item.kitchen_note}
                            </p>
                        )}
                    </div>
                ))}
            </CardContent>

            <CardFooter className="pt-2">
                {order.kitchen_status === 'queued' && (
                    <Button
                        size="sm"
                        className="w-full"
                        onClick={() => updateStatus('cooking')}
                    >
                        <Flame className="mr-1.5 size-4" />
                        Mulai Masak
                    </Button>
                )}
                {order.kitchen_status === 'cooking' && (
                    <Button
                        size="sm"
                        variant="secondary"
                        className="w-full"
                        onClick={() => updateStatus('ready')}
                    >
                        <ChefHat className="mr-1.5 size-4" />
                        Tandai Siap Saji
                    </Button>
                )}
                {order.kitchen_status === 'ready' && (
                    <Button
                        size="sm"
                        variant="outline"
                        className="w-full"
                        onClick={() => updateStatus('served')}
                    >
                        <Check className="mr-1.5 size-4" />
                        Selesai Diantar
                    </Button>
                )}
            </CardFooter>
        </Card>
    );
}
