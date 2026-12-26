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

export function WalletCreateDialog({
    open,
    onOpenChange,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}) {
    const form = useForm({
        code: '',
        name: '',
        account_type: 'bank',
        account_number: '',
        opening_balance: '0',
    });

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        form.post('/modules/finance/accounts', {
            preserveScroll: true,
            onSuccess: () => {
                form.reset();
                onOpenChange(false);
            },
        });
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Tambah Dompet / Rekening</DialogTitle>
                    <DialogDescription>
                        Tambahkan akun kas brankas, rekening bank, QRIS, atau
                        e-wallet outlet.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                            <Label htmlFor="fin-acc-code">Kode Akun</Label>
                            <Input
                                id="fin-acc-code"
                                value={form.data.code}
                                onChange={(e) =>
                                    form.setData('code', e.target.value)
                                }
                                placeholder="BCA-01"
                                required
                            />
                            {form.errors.code && (
                                <p className="text-xs text-destructive">
                                    {form.errors.code}
                                </p>
                            )}
                        </div>
                        <div className="space-y-1.5">
                            <Label>Tipe Dompet</Label>
                            <Select
                                value={form.data.account_type}
                                onValueChange={(v) =>
                                    form.setData('account_type', v)
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="cash">
                                        Kas Tunai
                                    </SelectItem>
                                    <SelectItem value="bank">
                                        Rekening Bank
                                    </SelectItem>
                                    <SelectItem value="qris">
                                        Dompet QRIS
                                    </SelectItem>
                                    <SelectItem value="ewallet">
                                        E-Wallet
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="fin-acc-name">Nama Dompet / Bank</Label>
                        <Input
                            id="fin-acc-name"
                            value={form.data.name}
                            onChange={(e) =>
                                form.setData('name', e.target.value)
                            }
                            placeholder="Bank BCA Operasional"
                            required
                        />
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                            <Label htmlFor="fin-acc-number">
                                No. Rekening (Opsional)
                            </Label>
                            <Input
                                id="fin-acc-number"
                                value={form.data.account_number}
                                onChange={(e) =>
                                    form.setData(
                                        'account_number',
                                        e.target.value,
                                    )
                                }
                                placeholder="1234567890"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="fin-acc-balance">Saldo Awal</Label>
                            <Input
                                id="fin-acc-balance"
                                type="number"
                                value={form.data.opening_balance}
                                onChange={(e) =>
                                    form.setData(
                                        'opening_balance',
                                        e.target.value,
                                    )
                                }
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
                        <Button type="submit" disabled={form.processing}>
                            {form.processing ? 'Menyimpan...' : 'Simpan Dompet'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
