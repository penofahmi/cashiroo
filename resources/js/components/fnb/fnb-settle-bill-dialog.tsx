import { router } from '@inertiajs/react';
import { Banknote } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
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
import type { FnbOpenBill, ReceiptData } from '@/types';

export function FnbSettleBillDialog({
    bill,
    onClose,
    onSettled,
}: {
    bill: FnbOpenBill | null;
    onClose: () => void;
    onSettled: (receipt: ReceiptData | null) => void;
}) {
    const [method, setMethod] = useState<'cash' | 'qris' | 'transfer'>('cash');
    const [amount, setAmount] = useState('');
    const [discount, setDiscount] = useState('0');
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (bill) {
            setMethod('cash');
            setDiscount('0');
            setAmount(String(bill.subtotal));
        }
    }, [bill]);

    const parsedDiscount = Math.max(0, Number(discount) || 0);
    const totalDue = Math.max(0, (bill?.subtotal ?? 0) - parsedDiscount);
    const paidNum = Number(amount) || 0;
    const change = Math.max(0, paidNum - totalDue);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!bill || paidNum < totalDue) {
            toast.error('Nominal bayar kurang dari total tagihan.');

            return;
        }

        setSubmitting(true);

        try {
            const response = await fetch(`/modules/fnb/orders/${bill.id}/settle`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': getCsrfToken(),
                },
                body: JSON.stringify({
                    discount_amount: parsedDiscount,
                    payments: [{ method, amount: paidNum }],
                }),
            });

            const data = (await response.json()) as {
                message?: string;
                receipt?: ReceiptData;
            };

            if (!response.ok) {
                toast.error(data.message ?? 'Pelunasan gagal diproses.');

                return;
            }

            toast.success(data.message ?? 'Open Bill berhasil dilunasi!');
            onClose();
            onSettled(data.receipt ?? null);
            router.reload();
        } catch {
            toast.error('Terjadi kesalahan saat melunasi Open Bill.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Dialog open={bill !== null} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-md">
                <form onSubmit={(e) => void handleSubmit(e)}>
                    <DialogHeader>
                        <DialogTitle>Bayar Open Bill</DialogTitle>
                        <DialogDescription>
                            {bill?.order_number}
                            {bill?.table_name ? ` · ${bill.table_name}` : ''} ·
                            Subtotal:{' '}
                            <strong>{formatRupiah(bill?.subtotal)}</strong>
                        </DialogDescription>
                    </DialogHeader>

                    <div className="grid gap-3 py-4">
                        <div className="grid grid-cols-2 gap-2">
                            <div className="grid gap-1.5">
                                <Label>Metode Bayar</Label>
                                <Select
                                    value={method}
                                    onValueChange={(v) =>
                                        setMethod(
                                            v as 'cash' | 'qris' | 'transfer',
                                        )
                                    }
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
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="grid gap-1.5">
                                <Label>Diskon (Rp)</Label>
                                <Input
                                    type="number"
                                    min="0"
                                    value={discount}
                                    onChange={(e) =>
                                        setDiscount(e.target.value)
                                    }
                                />
                            </div>
                        </div>

                        <div className="grid gap-1.5">
                            <Label>Nominal Dibayar (Rp)</Label>
                            <Input
                                type="number"
                                min="0"
                                value={amount}
                                onChange={(e) => setAmount(e.target.value)}
                                required
                            />
                        </div>

                        <div className="space-y-1 rounded-lg bg-muted/50 p-3 text-sm">
                            <div className="flex justify-between">
                                <span>Total Tagihan</span>
                                <strong>{formatRupiah(totalDue)}</strong>
                            </div>
                            <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                                <span>Kembalian</span>
                                <strong>{formatRupiah(change)}</strong>
                            </div>
                        </div>
                    </div>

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
                            disabled={submitting || paidNum < totalDue}
                        >
                            <Banknote className="mr-2 size-4" />
                            Lunasi &amp; Cetak Struk
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
