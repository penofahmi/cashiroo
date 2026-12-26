import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, Ban, Printer } from 'lucide-react';
import { useState } from 'react';
import {
    type OutletReceiptMeta,
    type ReceiptData,
    ThermalReceiptDialog,
} from '@/components/pos/thermal-receipt-dialog';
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
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useCashiroo } from '@/hooks/use-cashiroo';
import { formatRupiah, PAYMENT_METHOD_LABELS } from '@/lib/format';

type PosHistoryProps = {
    transactions: ReceiptData[];
    outletReceipt: OutletReceiptMeta;
};

export default function PosHistory({
    transactions,
    outletReceipt,
}: PosHistoryProps) {
    const { hasPermission } = useCashiroo();
    const canVoid = hasPermission('core.pos.void');

    const [selectedReceipt, setSelectedReceipt] = useState<ReceiptData | null>(
        null,
    );
    const [voidTarget, setVoidTarget] = useState<ReceiptData | null>(null);

    const voidForm = useForm({ reason: '' });

    const submitVoid = (event: React.FormEvent) => {
        event.preventDefault();

        if (!voidTarget) {
            return;
        }

        voidForm.post(`/pos/transactions/${voidTarget.id}/void`, {
            preserveScroll: true,
            onSuccess: () => {
                voidForm.reset();
                setVoidTarget(null);
            },
        });
    };

    return (
        <>
            <Head title="Riwayat Transaksi" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">
                            Riwayat Transaksi &amp; Nota
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Cetak ulang struk thermal atau batalkan (void) nota
                            yang salah input.
                        </p>
                    </div>
                    <Button asChild variant="outline" size="sm">
                        <Link href="/pos">
                            <ArrowLeft className="mr-2 size-4" />
                            Kembali ke Kasir
                        </Link>
                    </Button>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">
                            50 Transaksi Terakhir
                        </CardTitle>
                        <CardDescription>
                            Pembatalan transaksi otomatis mengembalikan stok
                            barang.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {transactions.length === 0 ? (
                            <div className="rounded-lg border border-dashed py-10 text-center text-sm text-muted-foreground">
                                Belum ada transaksi tercatat di outlet ini.
                            </div>
                        ) : (
                            <div className="space-y-2.5">
                                {transactions.map((tx) => (
                                    <div
                                        key={tx.id}
                                        className="flex flex-col justify-between gap-3 rounded-lg border p-3.5 sm:flex-row sm:items-center"
                                    >
                                        <div className="space-y-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="font-mono text-sm font-semibold">
                                                    {tx.invoice_number}
                                                </span>
                                                <Badge
                                                    variant={
                                                        tx.status === 'voided'
                                                            ? 'destructive'
                                                            : 'secondary'
                                                    }
                                                >
                                                    {tx.status === 'voided'
                                                        ? 'Void / Batal'
                                                        : 'Selesai'}
                                                </Badge>
                                                {tx.payments.map((p, idx) => (
                                                    <Badge
                                                        key={idx}
                                                        variant="outline"
                                                        className="text-[11px]"
                                                    >
                                                        {PAYMENT_METHOD_LABELS[
                                                            p.method
                                                        ] ?? p.method}
                                                    </Badge>
                                                ))}
                                            </div>
                                            <p className="text-xs text-muted-foreground">
                                                {tx.transacted_at} · Kasir:{' '}
                                                {tx.cashier_name} · Pelanggan:{' '}
                                                {tx.customer_name} (
                                                {tx.items.length} item)
                                            </p>
                                            {tx.void_reason && (
                                                <p className="text-xs text-destructive">
                                                    Alasan void:{' '}
                                                    {tx.void_reason}
                                                </p>
                                            )}
                                        </div>

                                        <div className="flex items-center gap-2">
                                            <span className="text-base font-bold">
                                                {formatRupiah(tx.total_amount)}
                                            </span>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() =>
                                                    setSelectedReceipt(tx)
                                                }
                                            >
                                                <Printer className="mr-1.5 size-3.5" />
                                                Struk
                                            </Button>
                                            {canVoid &&
                                                tx.status === 'completed' && (
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        className="text-destructive"
                                                        onClick={() =>
                                                            setVoidTarget(tx)
                                                        }
                                                    >
                                                        <Ban className="mr-1.5 size-3.5" />
                                                        Void
                                                    </Button>
                                                )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>

                <Dialog
                    open={voidTarget !== null}
                    onOpenChange={(open) => !open && setVoidTarget(null)}
                >
                    <DialogContent className="sm:max-w-md">
                        <form onSubmit={submitVoid}>
                            <DialogHeader>
                                <DialogTitle>Batalkan (Void) Nota</DialogTitle>
                                <DialogDescription>
                                    Nota {voidTarget?.invoice_number} akan
                                    dibatalkan dan stok barang akan dikembalikan
                                    otomatis.
                                </DialogDescription>
                            </DialogHeader>
                            <div className="grid gap-2 py-4">
                                <Label htmlFor="void-reason">
                                    Alasan Pembatalan
                                </Label>
                                <Input
                                    id="void-reason"
                                    value={voidForm.data.reason}
                                    onChange={(e) =>
                                        voidForm.setData(
                                            'reason',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="Contoh: Salah input jumlah barang"
                                    required
                                />
                            </div>
                            <DialogFooter>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setVoidTarget(null)}
                                >
                                    Tutup
                                </Button>
                                <Button
                                    type="submit"
                                    variant="destructive"
                                    disabled={voidForm.processing}
                                >
                                    Konfirmasi Void
                                </Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                </Dialog>

                <ThermalReceiptDialog
                    receipt={selectedReceipt}
                    outlet={outletReceipt}
                    onClose={() => setSelectedReceipt(null)}
                />
            </div>
        </>
    );
}

PosHistory.layout = {
    breadcrumbs: [
        { title: 'Kasir (POS)', href: '/pos' },
        { title: 'Riwayat Transaksi', href: '/pos/history' },
    ],
};
