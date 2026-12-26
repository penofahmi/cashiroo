import { useForm } from '@inertiajs/react';
import { useEffect } from 'react';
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
import { formatRupiah } from '@/lib/format';
import type { KasbonRecord } from '@/types';

export function KasbonPaymentDialog({
    credit,
    onClose,
}: {
    credit: KasbonRecord | null;
    onClose: () => void;
}) {
    const form = useForm({
        amount: '',
        method: 'cash',
        reference: '',
        notes: '',
    });

    useEffect(() => {
        if (credit) {
            form.setData({
                amount: String(credit.remaining_amount),
                method: 'cash',
                reference: '',
                notes: '',
            });
        }
    }, [credit]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (!credit) {
            return;
        }

        form.post(`/modules/retail/kasbon/${credit.id}/pay`, {
            preserveScroll: true,
            onSuccess: onClose,
        });
    };

    return (
        <Dialog
            open={credit !== null}
            onOpenChange={(open) => !open && onClose()}
        >
            <DialogContent className="sm:max-w-md">
                <form onSubmit={handleSubmit}>
                    <DialogHeader>
                        <DialogTitle>Bayar Cicilan / Pelunasan</DialogTitle>
                        <DialogDescription>
                            {credit?.customer_name} ({credit?.reference_no}) ·
                            Sisa tagihan:{' '}
                            <strong>
                                {formatRupiah(credit?.remaining_amount)}
                            </strong>
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-3 py-4">
                        <div className="grid gap-1.5">
                            <Label>Nominal Pembayaran (Rp)</Label>
                            <Input
                                type="number"
                                min="1"
                                max={credit?.remaining_amount}
                                value={form.data.amount}
                                onChange={(e) =>
                                    form.setData('amount', e.target.value)
                                }
                                required
                            />
                        </div>
                        <div className="grid gap-1.5">
                            <Label>Metode Bayar</Label>
                            <Select
                                value={form.data.method}
                                onValueChange={(v) => form.setData('method', v)}
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="cash">Tunai</SelectItem>
                                    <SelectItem value="qris">QRIS</SelectItem>
                                    <SelectItem value="transfer">
                                        Transfer Bank
                                    </SelectItem>
                                    <SelectItem value="other">
                                        Lainnya
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="grid gap-1.5">
                            <Label>Catatan (opsional)</Label>
                            <Input
                                value={form.data.notes}
                                onChange={(e) =>
                                    form.setData('notes', e.target.value)
                                }
                                placeholder="Cicilan ke-1 / Lunas"
                            />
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
                        <Button type="submit" disabled={form.processing}>
                            Catat Pembayaran
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
