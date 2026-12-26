import { router } from '@inertiajs/react';
import {
    CheckCircle2,
    MessageCircle,
    Phone,
    Receipt,
    ShoppingCart,
    XCircle,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { formatRupiah, WHATSAPP_ORDER_STATUS_LABELS } from '@/lib/format';
import type { WhatsAppOrderRecord } from '@/types';

const STATUS_BADGE_VARIANTS: Record<
    string,
    'default' | 'secondary' | 'outline' | 'destructive'
> = {
    new: 'default',
    processing: 'secondary',
    converted: 'outline',
    cancelled: 'destructive',
};

export function WaOrderCard({
    order,
    onConvert,
}: {
    order: WhatsAppOrderRecord;
    onConvert: (order: WhatsAppOrderRecord) => void;
}) {
    const updateStatus = (
        status: 'processing' | 'cancelled',
        notifyCustomer = false,
    ) => {
        router.post(
            `/modules/whatsapp/orders/${order.id}/status`,
            {
                status,
                notify_customer: notifyCustomer,
            },
            { preserveScroll: true },
        );
    };

    const isOpen = order.status === 'new' || order.status === 'processing';

    return (
        <Card className="flex flex-col justify-between">
            <CardHeader className="pb-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                        <CardTitle className="flex items-center gap-2 text-base">
                            <MessageCircle className="size-4 text-emerald-600" />
                            {order.sender_name}
                        </CardTitle>
                        <CardDescription className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-mono">{order.order_code}</span>
                            <span>•</span>
                            <span className="inline-flex items-center gap-1">
                                <Phone className="size-3" />
                                {order.sender_phone}
                            </span>
                        </CardDescription>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="outline" className="text-[11px]">
                            {order.channel === 'webhook' ? 'Webhook' : 'Manual'}
                        </Badge>
                        <Badge
                            variant={
                                STATUS_BADGE_VARIANTS[order.status] ?? 'outline'
                            }
                        >
                            {WHATSAPP_ORDER_STATUS_LABELS[order.status] ??
                                order.status}
                        </Badge>
                    </div>
                </div>
            </CardHeader>

            <CardContent className="space-y-3 text-sm">
                <div className="rounded-lg border bg-muted/40 p-3 whitespace-pre-wrap text-xs leading-relaxed">
                    {order.raw_message}
                </div>

                {order.notes && (
                    <p className="text-xs text-muted-foreground">
                        Catatan: {order.notes}
                    </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                    <span>
                        Masuk: {order.received_at ?? '-'}
                        {order.received_human ? ` (${order.received_human})` : ''}
                    </span>
                    {order.invoice_number && (
                        <Badge variant="secondary" className="gap-1 font-mono">
                            <Receipt className="size-3" />
                            {order.invoice_number} •{' '}
                            {formatRupiah(order.estimated_total)}
                        </Badge>
                    )}
                </div>
            </CardContent>

            {isOpen && (
                <CardFooter className="flex flex-wrap gap-2 border-t pt-3">
                    {order.status === 'new' && (
                        <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            onClick={() => updateStatus('processing', true)}
                        >
                            <CheckCircle2 className="mr-1.5 size-3.5" />
                            Proses &amp; Konfirmasi WA
                        </Button>
                    )}
                    <Button
                        type="button"
                        size="sm"
                        onClick={() => onConvert(order)}
                    >
                        <ShoppingCart className="mr-1.5 size-3.5" />
                        Konversi ke Nota POS
                    </Button>
                    <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="ml-auto text-destructive hover:text-destructive"
                        onClick={() => updateStatus('cancelled', false)}
                    >
                        <XCircle className="mr-1 size-3.5" />
                        Batalkan
                    </Button>
                </CardFooter>
            )}
        </Card>
    );
}
