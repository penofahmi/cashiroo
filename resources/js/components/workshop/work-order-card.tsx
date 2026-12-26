import { router } from '@inertiajs/react';
import { Banknote, CheckCircle2, Play, Plus, Wrench } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardFooter,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    formatQty,
    formatRupiah,
    WORKSHOP_STATUS_LABELS,
} from '@/lib/format';
import type { WorkshopWorkOrderRecord } from '@/types';

export function WorkOrderCard({
    workOrder,
    onAddItem,
    onSettle,
}: {
    workOrder: WorkshopWorkOrderRecord;
    onAddItem: (wo: WorkshopWorkOrderRecord) => void;
    onSettle: (wo: WorkshopWorkOrderRecord) => void;
}) {
    const updateStatus = (status: string) => {
        router.post(
            `/modules/workshop/work-orders/${workOrder.id}/status`,
            { status },
            { preserveScroll: true },
        );
    };

    const isEditable =
        workOrder.status !== 'picked_up' && workOrder.status !== 'cancelled';

    return (
        <Card>
            <CardHeader className="pb-3">
                <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
                    <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                            <CardTitle className="font-mono text-sm">
                                {workOrder.wo_number}
                            </CardTitle>
                            <Badge variant="outline" className="font-mono">
                                {workOrder.plate_number}
                            </Badge>
                            {workOrder.vehicle_label && (
                                <Badge variant="secondary">
                                    {workOrder.vehicle_label}
                                </Badge>
                            )}
                            <Badge
                                variant={
                                    workOrder.status === 'done' ||
                                    workOrder.status === 'picked_up'
                                        ? 'default'
                                        : workOrder.status === 'cancelled'
                                          ? 'destructive'
                                          : 'secondary'
                                }
                            >
                                {WORKSHOP_STATUS_LABELS[workOrder.status] ??
                                    workOrder.status}
                            </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">
                            Pelanggan: {workOrder.customer_name} · Mekanik:{' '}
                            <strong className="text-foreground">
                                {workOrder.mechanic_name}
                            </strong>
                            {workOrder.odometer_km
                                ? ` · ${workOrder.odometer_km.toLocaleString('id-ID')} km`
                                : ''}{' '}
                            · {workOrder.created_at}
                        </p>
                    </div>

                    <div className="text-right">
                        <p className="text-base font-bold text-primary">
                            {formatRupiah(workOrder.subtotal)}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                            Jasa {formatRupiah(workOrder.service_total)} · Part{' '}
                            {formatRupiah(workOrder.parts_total)}
                        </p>
                    </div>
                </div>
            </CardHeader>

            <CardContent className="space-y-3 text-xs">
                <div className="rounded-lg border bg-muted/30 p-2.5">
                    <p className="font-medium text-foreground">
                        Keluhan: {workOrder.complaint}
                    </p>
                    {workOrder.diagnosis && (
                        <p className="mt-1 text-muted-foreground">
                            Diagnosa: {workOrder.diagnosis}
                        </p>
                    )}
                </div>

                {workOrder.items.length === 0 ? (
                    <p className="py-2 text-center text-muted-foreground">
                        Belum ada rincian jasa / sparepart.
                    </p>
                ) : (
                    <div className="space-y-1 rounded-lg bg-muted/40 p-2.5">
                        {workOrder.items.map((line) => (
                            <div
                                key={line.id}
                                className="flex items-center justify-between gap-2"
                            >
                                <div className="flex items-center gap-1.5">
                                    <Badge
                                        variant={
                                            line.line_type === 'service'
                                                ? 'secondary'
                                                : 'outline'
                                        }
                                        className="px-1.5 py-0 text-[10px]"
                                    >
                                        {line.line_type === 'service'
                                            ? 'Jasa'
                                            : 'Part'}
                                    </Badge>
                                    <span>
                                        {formatQty(line.quantity)}x{' '}
                                        {line.item_name}
                                    </span>
                                </div>
                                <span className="font-medium">
                                    {formatRupiah(line.subtotal)}
                                </span>
                            </div>
                        ))}
                    </div>
                )}

                {workOrder.commission_amount > 0 && (
                    <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
                        <Wrench className="size-3" />
                        Estimasi komisi mekanik:{' '}
                        <strong>
                            {formatRupiah(workOrder.commission_amount)}
                        </strong>
                    </p>
                )}
            </CardContent>

            {isEditable && (
                <CardFooter className="flex flex-wrap justify-between gap-2 pt-0">
                    <div className="flex flex-wrap gap-1.5">
                        <Button
                            size="sm"
                            variant="outline"
                            onClick={() => onAddItem(workOrder)}
                        >
                            <Plus className="mr-1 size-3.5" />
                            Tambah Jasa / Part
                        </Button>
                        {workOrder.status === 'queued' && (
                            <Button
                                size="sm"
                                variant="secondary"
                                onClick={() => updateStatus('in_progress')}
                            >
                                <Play className="mr-1 size-3.5" />
                                Mulai Kerjakan
                            </Button>
                        )}
                        {(workOrder.status === 'queued' ||
                            workOrder.status === 'in_progress') && (
                            <Button
                                size="sm"
                                variant="secondary"
                                onClick={() => updateStatus('done')}
                            >
                                <CheckCircle2 className="mr-1 size-3.5" />
                                Tandai Selesai
                            </Button>
                        )}
                    </div>

                    <Button
                        size="sm"
                        disabled={workOrder.items.length === 0}
                        onClick={() => onSettle(workOrder)}
                    >
                        <Banknote className="mr-1.5 size-3.5" />
                        Bayar &amp; Cetak Nota
                    </Button>
                </CardFooter>
            )}
        </Card>
    );
}
