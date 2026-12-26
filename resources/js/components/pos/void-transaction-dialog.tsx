import { useForm } from '@inertiajs/react';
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
import type { ReceiptData } from '@/types';

export function VoidTransactionDialog({
    transaction,
    onClose,
}: {
    transaction: ReceiptData | null;
    onClose: () => void;
}) {
    const voidForm = useForm({ reason: '' });

    const submitVoid = (event: React.FormEvent) => {
        event.preventDefault();

        if (!transaction) {
            return;
        }

        voidForm.post(`/pos/transactions/${transaction.id}/void`, {
            preserveScroll: true,
            onSuccess: () => {
                voidForm.reset();
                onClose();
            },
        });
    };

    return (
        <Dialog
            open={transaction !== null}
            onOpenChange={(open) => !open && onClose()}
        >
            <DialogContent className="sm:max-w-md">
                <form onSubmit={submitVoid}>
                    <DialogHeader>
                        <DialogTitle>Batalkan (Void) Nota</DialogTitle>
                        <DialogDescription>
                            Nota {transaction?.invoice_number} akan dibatalkan
                            dan stok barang akan dikembalikan otomatis.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-2 py-4">
                        <Label htmlFor="void-reason">Alasan Pembatalan</Label>
                        <Input
                            id="void-reason"
                            value={voidForm.data.reason}
                            onChange={(e) =>
                                voidForm.setData('reason', e.target.value)
                            }
                            placeholder="Contoh: Salah input jumlah barang"
                            required
                        />
                    </div>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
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
    );
}
