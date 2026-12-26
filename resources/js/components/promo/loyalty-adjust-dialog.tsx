import { useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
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
import type { LoyaltyCustomerRecord } from '@/types';

export function LoyaltyAdjustDialog({
    customer,
    onClose,
}: {
    customer: LoyaltyCustomerRecord | null;
    onClose: () => void;
}) {
    const form = useForm({
        type: 'earn',
        points: '10',
        notes: '',
    });

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();

        if (!customer) {
            return;
        }

        form.transform((data) => ({
            customer_id: customer.id,
            type: data.type,
            points: Number(data.points) || 0,
            notes: data.notes,
        }));
        form.post('/modules/promo/loyalty/adjust', {
            preserveScroll: true,
            onSuccess: () => {
                form.reset();
                onClose();
            },
        });
    };

    return (
        <Dialog open={customer !== null} onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Kelola Poin: {customer?.name}</DialogTitle>
                    <DialogDescription>
                        Saldo poin saat ini:{' '}
                        <strong>{customer?.points_balance ?? 0} poin</strong>
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-1.5">
                        <Label>Jenis Mutasi Poin</Label>
                        <Select
                            value={form.data.type}
                            onValueChange={(v) => form.setData('type', v)}
                        >
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="earn">
                                    Tambah Poin (Earn)
                                </SelectItem>
                                <SelectItem value="redeem">
                                    Tukar Poin (Redeem)
                                </SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="loyalty-points">Jumlah Poin</Label>
                        <Input
                            id="loyalty-points"
                            type="number"
                            min="1"
                            value={form.data.points}
                            onChange={(e) =>
                                form.setData('points', e.target.value)
                            }
                            required
                        />
                        {form.errors.points && (
                            <p className="text-xs text-destructive">
                                {form.errors.points}
                            </p>
                        )}
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="loyalty-notes">Keterangan</Label>
                        <Input
                            id="loyalty-notes"
                            value={form.data.notes}
                            onChange={(e) =>
                                form.setData('notes', e.target.value)
                            }
                            placeholder="Bonus belanja / Tukar voucher Rp 10.000"
                        />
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
                            Simpan Poin
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
