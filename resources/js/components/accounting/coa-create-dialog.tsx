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

export function CoaCreateDialog({
    open,
    onOpenChange,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}) {
    const form = useForm({
        code: '',
        name: '',
        type: 'expense',
        normal_balance: 'debit',
    });

    const handleTypeChange = (type: string) => {
        form.setData('type', type);
        form.setData(
            'normal_balance',
            type === 'asset' || type === 'expense' ? 'debit' : 'credit',
        );
    };

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        form.post('/modules/accounting/coa', {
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
                    <DialogTitle>Tambah Akun COA Baru</DialogTitle>
                    <DialogDescription>
                        Tambahkan akun khusus ke Bagan Akun (Chart of Accounts)
                        outlet.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                            <Label htmlFor="coa-code">Kode Akun</Label>
                            <Input
                                id="coa-code"
                                value={form.data.code}
                                onChange={(e) =>
                                    form.setData('code', e.target.value)
                                }
                                placeholder="5204"
                                required
                            />
                            {form.errors.code && (
                                <p className="text-xs text-destructive">
                                    {form.errors.code}
                                </p>
                            )}
                        </div>
                        <div className="space-y-1.5">
                            <Label>Kelompok Akun</Label>
                            <Select
                                value={form.data.type}
                                onValueChange={handleTypeChange}
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="asset">
                                        Aset / Harta
                                    </SelectItem>
                                    <SelectItem value="liability">
                                        Kewajiban / Hutang
                                    </SelectItem>
                                    <SelectItem value="equity">
                                        Modal / Ekuitas
                                    </SelectItem>
                                    <SelectItem value="revenue">
                                        Pendapatan
                                    </SelectItem>
                                    <SelectItem value="expense">
                                        Beban / HPP
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="coa-name">Nama Akun</Label>
                        <Input
                            id="coa-name"
                            value={form.data.name}
                            onChange={(e) =>
                                form.setData('name', e.target.value)
                            }
                            placeholder="Beban Iklan & Promosi"
                            required
                        />
                    </div>

                    <div className="space-y-1.5">
                        <Label>Saldo Normal</Label>
                        <Select
                            value={form.data.normal_balance}
                            onValueChange={(v) =>
                                form.setData('normal_balance', v)
                            }
                        >
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="debit">Debit</SelectItem>
                                <SelectItem value="credit">Kredit</SelectItem>
                            </SelectContent>
                        </Select>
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
                            {form.processing ? 'Menyimpan...' : 'Simpan Akun'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
