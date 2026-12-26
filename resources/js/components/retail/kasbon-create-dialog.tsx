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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import type { ContactRecord } from '@/types';

export function KasbonCreateDialog({
    open,
    onOpenChange,
    customers,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    customers: ContactRecord[];
}) {
    const form = useForm({
        customer_id: customers[0] ? String(customers[0].id) : '',
        total_amount: '',
        due_date: '',
        notes: '',
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post('/modules/retail/kasbon', {
            preserveScroll: true,
            onSuccess: () => {
                form.reset('total_amount', 'due_date', 'notes');
                onOpenChange(false);
            },
        });
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                <form onSubmit={handleSubmit}>
                    <DialogHeader>
                        <DialogTitle>Catat Kasbon Manual</DialogTitle>
                        <DialogDescription>
                            Catat piutang pelanggan secara manual (kasbon dari
                            kasir tercatat otomatis saat checkout).
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-3 py-4">
                        <div className="grid gap-1.5">
                            <Label>Pelanggan</Label>
                            <Select
                                value={form.data.customer_id}
                                onValueChange={(v) =>
                                    form.setData('customer_id', v)
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Pilih pelanggan" />
                                </SelectTrigger>
                                <SelectContent>
                                    {customers.map((c) => (
                                        <SelectItem
                                            key={c.id}
                                            value={String(c.id)}
                                        >
                                            {c.name}
                                            {c.phone ? ` (${c.phone})` : ''}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="grid gap-1.5">
                            <Label>Nominal Kasbon (Rp)</Label>
                            <Input
                                type="number"
                                min="1"
                                value={form.data.total_amount}
                                onChange={(e) =>
                                    form.setData('total_amount', e.target.value)
                                }
                                required
                            />
                        </div>
                        <div className="grid gap-1.5">
                            <Label>Jatuh Tempo (opsional)</Label>
                            <Input
                                type="date"
                                value={form.data.due_date}
                                onChange={(e) =>
                                    form.setData('due_date', e.target.value)
                                }
                            />
                        </div>
                        <div className="grid gap-1.5">
                            <Label>Catatan</Label>
                            <Input
                                value={form.data.notes}
                                onChange={(e) =>
                                    form.setData('notes', e.target.value)
                                }
                                placeholder="Contoh: Belanja sembako bulanan"
                            />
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
                            type="submit"
                            disabled={form.processing || !form.data.customer_id}
                        >
                            Simpan Kasbon
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
