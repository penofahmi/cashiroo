import { router } from '@inertiajs/react';
import { Plus, Trash2 } from 'lucide-react';
import { type FormEvent, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { getCsrfToken } from '@/lib/csrf';
import { formatRupiah } from '@/lib/format';
import type {
    ReceiptData,
    WhatsAppCatalogItemOption,
    WhatsAppOrderRecord,
} from '@/types';

interface DraftLine {
    item_id: string;
    quantity: string;
}

export function WaConvertOrderDialog({
    order,
    catalogItems,
    onClose,
    onConverted,
}: {
    order: WhatsAppOrderRecord | null;
    catalogItems: WhatsAppCatalogItemOption[];
    onClose: () => void;
    onConverted: (receipt: ReceiptData) => void;
}) {
    const [lines, setLines] = useState<DraftLine[]>([]);
    const [paymentMethod, setPaymentMethod] = useState<string>('cash');
    const [paidAmount, setPaidAmount] = useState<string>('');
    const [sendReceipt, setSendReceipt] = useState<boolean>(true);
    const [submitting, setSubmitting] = useState<boolean>(false);

    useEffect(() => {
        if (order) {
            const defaultItemId = catalogItems[0]
                ? String(catalogItems[0].id)
                : '';
            setLines([{ item_id: defaultItemId, quantity: '1' }]);
            setPaymentMethod('cash');
            setPaidAmount('');
            setSendReceipt(true);
        }
    }, [order, catalogItems]);

    const itemMap = useMemo(() => {
        const map = new Map<number, WhatsAppCatalogItemOption>();
        catalogItems.forEach((item) => map.set(item.id, item));

        return map;
    }, [catalogItems]);

    const computedTotal = useMemo(() => {
        return lines.reduce((sum, line) => {
            const item = itemMap.get(Number(line.item_id));
            const qty = Number(line.quantity);

            if (!item || !Number.isFinite(qty) || qty <= 0) {
                return sum;
            }

            return sum + item.sell_price * qty;
        }, 0);
    }, [lines, itemMap]);

    const effectivePaid =
        paidAmount.trim() === '' ? computedTotal : Number(paidAmount);

    const addLine = () => {
        const fallbackId = catalogItems[0] ? String(catalogItems[0].id) : '';
        setLines((prev) => [...prev, { item_id: fallbackId, quantity: '1' }]);
    };

    const removeLine = (index: number) => {
        setLines((prev) => prev.filter((_, idx) => idx !== index));
    };

    const updateLine = (
        index: number,
        field: keyof DraftLine,
        value: string,
    ) => {
        setLines((prev) =>
            prev.map((row, idx) =>
                idx === index ? { ...row, [field]: value } : row,
            ),
        );
    };

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();

        if (!order) {
            return;
        }

        const preparedItems = lines
            .map((line) => ({
                item_id: Number(line.item_id),
                quantity: Number(line.quantity),
            }))
            .filter(
                (row) =>
                    row.item_id > 0 &&
                    Number.isFinite(row.quantity) &&
                    row.quantity > 0,
            );

        if (preparedItems.length === 0) {
            toast.error('Pilih minimal satu item untuk dikonversi.');

            return;
        }

        if (!Number.isFinite(effectivePaid) || effectivePaid < computedTotal) {
            toast.error('Nominal bayar kurang dari total transaksi.');

            return;
        }

        setSubmitting(true);

        try {
            const response = await fetch(
                `/modules/whatsapp/orders/${order.id}/convert`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Accept: 'application/json',
                        'X-CSRF-TOKEN': getCsrfToken(),
                    },
                    body: JSON.stringify({
                        items: preparedItems,
                        payment_method: paymentMethod,
                        paid_amount: effectivePaid,
                        send_whatsapp_receipt: sendReceipt,
                    }),
                },
            );

            const payload = await response.json();

            if (!response.ok) {
                toast.error(
                    payload?.message ?? 'Gagal mengonversi order WhatsApp.',
                );

                return;
            }

            toast.success(
                payload?.message ?? 'Order berhasil dikonversi ke nota POS.',
            );
            onClose();

            if (payload?.receipt) {
                onConverted(payload.receipt as ReceiptData);
            }

            router.reload({ only: ['orders'] });
        } catch {
            toast.error('Terjadi kesalahan jaringan saat memproses order.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Dialog open={order !== null} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle>
                        Konversi Order {order?.order_code} ke Nota POS
                    </DialogTitle>
                    <DialogDescription>
                        Pelanggan: {order?.sender_name} ({order?.sender_phone})
                    </DialogDescription>
                </DialogHeader>

                {order && (
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="rounded-lg border bg-muted/40 p-3 text-xs">
                            <p className="mb-1 font-semibold text-muted-foreground">
                                Pesan Asli WhatsApp:
                            </p>
                            <p className="whitespace-pre-wrap">
                                {order.raw_message}
                            </p>
                        </div>

                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <Label>Pilih Item Katalog</Label>
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={addLine}
                                    disabled={catalogItems.length === 0}
                                >
                                    <Plus className="mr-1 size-3.5" />
                                    Tambah Baris
                                </Button>
                            </div>

                            {catalogItems.length === 0 ? (
                                <p className="rounded-md border border-dashed p-3 text-xs text-muted-foreground">
                                    Belum ada produk aktif di katalog outlet
                                    ini.
                                </p>
                            ) : (
                                <div className="space-y-2">
                                    {lines.map((line, index) => {
                                        const selectedItem = itemMap.get(
                                            Number(line.item_id),
                                        );
                                        const subtotal =
                                            (selectedItem?.sell_price ?? 0) *
                                            (Number(line.quantity) || 0);

                                        return (
                                            <div
                                                key={index}
                                                className="grid grid-cols-12 items-center gap-2"
                                            >
                                                <div className="col-span-6">
                                                    <Select
                                                        value={line.item_id}
                                                        onValueChange={(val) =>
                                                            updateLine(
                                                                index,
                                                                'item_id',
                                                                val,
                                                            )
                                                        }
                                                    >
                                                        <SelectTrigger>
                                                            <SelectValue placeholder="Pilih item" />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            {catalogItems.map(
                                                                (item) => (
                                                                    <SelectItem
                                                                        key={
                                                                            item.id
                                                                        }
                                                                        value={String(
                                                                            item.id,
                                                                        )}
                                                                    >
                                                                        {
                                                                            item.name
                                                                        }{' '}
                                                                        (
                                                                        {formatRupiah(
                                                                            item.sell_price,
                                                                        )}
                                                                        )
                                                                    </SelectItem>
                                                                ),
                                                            )}
                                                        </SelectContent>
                                                    </Select>
                                                </div>
                                                <div className="col-span-2">
                                                    <Input
                                                        type="number"
                                                        step="0.001"
                                                        min="0.001"
                                                        value={line.quantity}
                                                        onChange={(e) =>
                                                            updateLine(
                                                                index,
                                                                'quantity',
                                                                e.target.value,
                                                            )
                                                        }
                                                    />
                                                </div>
                                                <div className="col-span-3 text-right text-xs font-semibold">
                                                    {formatRupiah(subtotal)}
                                                </div>
                                                <div className="col-span-1 flex justify-end">
                                                    <Button
                                                        type="button"
                                                        size="icon"
                                                        variant="ghost"
                                                        disabled={
                                                            lines.length <= 1
                                                        }
                                                        onClick={() =>
                                                            removeLine(index)
                                                        }
                                                    >
                                                        <Trash2 className="size-4 text-muted-foreground" />
                                                    </Button>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        <div className="flex items-center justify-between rounded-lg bg-muted/50 px-3 py-2.5 text-sm font-semibold">
                            <span>Total Transaksi</span>
                            <span className="text-base">
                                {formatRupiah(computedTotal)}
                            </span>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label>Metode Pembayaran</Label>
                                <Select
                                    value={paymentMethod}
                                    onValueChange={setPaymentMethod}
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="cash">
                                            Tunai
                                        </SelectItem>
                                        <SelectItem value="qris">
                                            QRIS
                                        </SelectItem>
                                        <SelectItem value="transfer">
                                            Transfer Bank
                                        </SelectItem>
                                        <SelectItem value="other">
                                            Lainnya
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-1.5">
                                <div className="flex items-center justify-between">
                                    <Label htmlFor="wa-paid-amount">
                                        Nominal Bayar
                                    </Label>
                                    <button
                                        type="button"
                                        className="text-[11px] font-medium text-primary hover:underline"
                                        onClick={() =>
                                            setPaidAmount(String(computedTotal))
                                        }
                                    >
                                        Uang Pas
                                    </button>
                                </div>
                                <Input
                                    id="wa-paid-amount"
                                    type="number"
                                    min="0"
                                    value={paidAmount}
                                    onChange={(e) =>
                                        setPaidAmount(e.target.value)
                                    }
                                    placeholder={String(computedTotal)}
                                />
                            </div>
                        </div>

                        <label className="flex items-center gap-2 text-sm">
                            <Checkbox
                                checked={sendReceipt}
                                onCheckedChange={(checked) =>
                                    setSendReceipt(Boolean(checked))
                                }
                            />
                            <span>
                                Kirim struk digital otomatis ke WhatsApp{' '}
                                {order.sender_phone}
                            </span>
                        </label>

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={onClose}
                            >
                                Batal
                            </Button>
                            <Button
                                type="submit"
                                disabled={
                                    submitting || catalogItems.length === 0
                                }
                            >
                                {submitting
                                    ? 'Memproses...'
                                    : 'Buat Nota & Selesaikan'}
                            </Button>
                        </DialogFooter>
                    </form>
                )}
            </DialogContent>
        </Dialog>
    );
}
