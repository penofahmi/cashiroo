import { QrCode, Split, Trash2 } from 'lucide-react';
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
import type { PaymentDraft, PaymentMethod } from '@/types';

type PosCheckoutDialogProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    totalAmount: number;
    totalPaid: number;
    remainingAmount: number;
    changeAmount: number;
    payments: PaymentDraft[];
    onSetPayments: (payments: PaymentDraft[]) => void;
    onUpdatePayment: (index: number, patch: Partial<PaymentDraft>) => void;
    onRemovePayment: (index: number) => void;
    onAddSplitPayment: () => void;
    notes: string;
    onNotesChange: (value: string) => void;
    submitting: boolean;
    hasRetail: boolean;
    hasCustomerSelected: boolean;
    onConfirm: () => void;
};

export function PosCheckoutDialog({
    open,
    onOpenChange,
    totalAmount,
    totalPaid,
    remainingAmount,
    changeAmount,
    payments,
    onSetPayments,
    onUpdatePayment,
    onRemovePayment,
    onAddSplitPayment,
    notes,
    onNotesChange,
    submitting,
    hasRetail,
    hasCustomerSelected,
    onConfirm,
}: PosCheckoutDialogProps) {
    const quickCashOptions = [
        totalAmount,
        Math.ceil(totalAmount / 10000) * 10000,
        50000,
        100000,
    ].filter((v, i, arr) => v > 0 && arr.indexOf(v) === i);

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>Pembayaran Kasir</DialogTitle>
                    <DialogDescription>
                        Total tagihan:{' '}
                        <span className="font-semibold text-foreground">
                            {formatRupiah(totalAmount)}
                        </span>
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 py-2">
                    <div className="flex flex-wrap gap-1.5">
                        {quickCashOptions.map((amount) => (
                            <Button
                                key={amount}
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                    onSetPayments([
                                        {
                                            method: 'cash',
                                            amount: String(amount),
                                            reference: '',
                                        },
                                    ])
                                }
                            >
                                {amount === totalAmount
                                    ? 'Uang Pas'
                                    : formatRupiah(amount)}
                            </Button>
                        ))}
                    </div>

                    <div className="space-y-3">
                        {payments.map((payment, index) => (
                            <div
                                key={index}
                                className="grid gap-2 rounded-lg border p-3 sm:grid-cols-12"
                            >
                                <div className="sm:col-span-4">
                                    <Label className="text-xs">Metode</Label>
                                    <Select
                                        value={payment.method}
                                        onValueChange={(value) =>
                                            onUpdatePayment(index, {
                                                method: value as PaymentMethod,
                                            })
                                        }
                                    >
                                        <SelectTrigger className="mt-1 h-9">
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
                                            {hasRetail && (
                                                <SelectItem value="kasbon">
                                                    Kasbon / Piutang
                                                </SelectItem>
                                            )}
                                            <SelectItem value="other">
                                                Lainnya
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="sm:col-span-4">
                                    <Label className="text-xs">
                                        Nominal (Rp)
                                    </Label>
                                    <Input
                                        type="number"
                                        min="0"
                                        className="mt-1 h-9"
                                        value={payment.amount}
                                        onChange={(e) =>
                                            onUpdatePayment(index, {
                                                amount: e.target.value,
                                            })
                                        }
                                    />
                                </div>

                                <div className="sm:col-span-4">
                                    <Label className="text-xs">
                                        Ref / Catatan
                                    </Label>
                                    <div className="mt-1 flex gap-1">
                                        <Input
                                            className="h-9"
                                            placeholder="Opsional"
                                            value={payment.reference}
                                            onChange={(e) =>
                                                onUpdatePayment(index, {
                                                    reference: e.target.value,
                                                })
                                            }
                                        />
                                        {payments.length > 1 && (
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                className="size-9 text-destructive"
                                                onClick={() =>
                                                    onRemovePayment(index)
                                                }
                                            >
                                                <Trash2 className="size-4" />
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    {hasRetail &&
                        payments.some((p) => p.method === 'kasbon') &&
                        !hasCustomerSelected && (
                            <p className="rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
                                Pembayaran Kasbon wajib memilih nama pelanggan
                                terlebih dahulu di panel Keranjang.
                            </p>
                        )}

                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={onAddSplitPayment}
                    >
                        <Split className="mr-1.5 size-3.5" />
                        Tambah Split Payment (QRIS / Transfer)
                    </Button>

                    <div className="grid gap-1.5">
                        <Label className="text-xs">
                            Catatan Transaksi (opsional)
                        </Label>
                        <Input
                            value={notes}
                            onChange={(e) => onNotesChange(e.target.value)}
                            placeholder="Catatan singkat nota..."
                        />
                    </div>

                    <div className="space-y-1 rounded-lg bg-muted/50 p-3 text-sm">
                        <div className="flex justify-between">
                            <span>Total Dibayar</span>
                            <span className="font-semibold">
                                {formatRupiah(totalPaid)}
                            </span>
                        </div>
                        {remainingAmount > 0 ? (
                            <div className="flex justify-between text-destructive">
                                <span>Kurang Bayar</span>
                                <span className="font-bold">
                                    {formatRupiah(remainingAmount)}
                                </span>
                            </div>
                        ) : (
                            <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                                <span>Kembalian</span>
                                <span className="font-bold">
                                    {formatRupiah(changeAmount)}
                                </span>
                            </div>
                        )}
                    </div>
                </div>

                <DialogFooter>
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                    >
                        Batal
                    </Button>
                    <Button
                        type="button"
                        disabled={submitting || remainingAmount > 0}
                        onClick={onConfirm}
                    >
                        <QrCode className="mr-2 size-4" />
                        Selesaikan Transaksi
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
