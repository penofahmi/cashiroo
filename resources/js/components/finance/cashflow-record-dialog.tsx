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
import { Textarea } from '@/components/ui/textarea';
import type { FinanceAccountRecord } from '@/types';

const DEFAULT_CATEGORIES: Record<string, string[]> = {
    in: ['Pendapatan Lain-lain', 'Setoran Modal', 'Pengembalian Dana'],
    out: [
        'Beban Operasional',
        'Listrik, Air & Sewa',
        'Gaji & Komisi',
        'Kulakan / Belanja Bahan',
        'Perawatan & Peralatan',
    ],
    transfer: ['Transfer Antar Akun', 'Setor Kas ke Bank', 'Tarik Tunai'],
};

export function CashflowRecordDialog({
    open,
    onOpenChange,
    accounts,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    accounts: FinanceAccountRecord[];
}) {
    const firstAccountId = accounts[0] ? String(accounts[0].id) : '';
    const secondAccountId = accounts[1] ? String(accounts[1].id) : '';

    const form = useForm({
        type: 'out',
        finance_account_id: firstAccountId,
        target_account_id: secondAccountId,
        category: 'Beban Operasional',
        amount: '',
        description: '',
    });

    const handleTypeChange = (type: string) => {
        form.setData('type', type);
        const firstCat = DEFAULT_CATEGORIES[type]?.[0] ?? 'Lainnya';
        form.setData('category', firstCat);
    };

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        form.transform((data) => ({
            ...data,
            finance_account_id: Number(data.finance_account_id || firstAccountId),
            target_account_id:
                data.type === 'transfer'
                    ? Number(data.target_account_id || secondAccountId)
                    : null,
        }));
        form.post('/modules/finance/transactions', {
            preserveScroll: true,
            onSuccess: () => {
                form.reset('amount', 'description');
                onOpenChange(false);
            },
        });
    };

    const categories = DEFAULT_CATEGORIES[form.data.type] ?? ['Lainnya'];

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>Catat Mutasi Arus Kas</DialogTitle>
                    <DialogDescription>
                        Catat pemasukan non-POS, pengeluaran operasional, atau
                        transfer saldo antar dompet/bank.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                            <Label>Jenis Mutasi</Label>
                            <Select
                                value={form.data.type}
                                onValueChange={handleTypeChange}
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="in">
                                        Kas Masuk
                                    </SelectItem>
                                    <SelectItem value="out">
                                        Kas Keluar / Beban
                                    </SelectItem>
                                    <SelectItem value="transfer">
                                        Transfer Antar Dompet
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-1.5">
                            <Label>Kategori</Label>
                            <Select
                                value={form.data.category}
                                onValueChange={(v) =>
                                    form.setData('category', v)
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {categories.map((cat) => (
                                        <SelectItem key={cat} value={cat}>
                                            {cat}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                            <Label>
                                {form.data.type === 'transfer'
                                    ? 'Dompet Asal'
                                    : 'Dompet / Rekening'}
                            </Label>
                            <Select
                                value={
                                    form.data.finance_account_id ||
                                    firstAccountId
                                }
                                onValueChange={(v) =>
                                    form.setData('finance_account_id', v)
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Pilih dompet" />
                                </SelectTrigger>
                                <SelectContent>
                                    {accounts.map((acc) => (
                                        <SelectItem
                                            key={acc.id}
                                            value={String(acc.id)}
                                        >
                                            {acc.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {form.data.type === 'transfer' ? (
                            <div className="space-y-1.5">
                                <Label>Dompet Tujuan</Label>
                                <Select
                                    value={
                                        form.data.target_account_id ||
                                        secondAccountId
                                    }
                                    onValueChange={(v) =>
                                        form.setData('target_account_id', v)
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Pilih tujuan" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {accounts.map((acc) => (
                                            <SelectItem
                                                key={acc.id}
                                                value={String(acc.id)}
                                            >
                                                {acc.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                {form.errors.target_account_id && (
                                    <p className="text-xs text-destructive">
                                        {form.errors.target_account_id}
                                    </p>
                                )}
                            </div>
                        ) : (
                            <div className="space-y-1.5">
                                <Label htmlFor="fin-tx-amount">
                                    Nominal (Rp)
                                </Label>
                                <Input
                                    id="fin-tx-amount"
                                    type="number"
                                    min="1"
                                    value={form.data.amount}
                                    onChange={(e) =>
                                        form.setData('amount', e.target.value)
                                    }
                                    placeholder="150000"
                                    required
                                />
                            </div>
                        )}
                    </div>

                    {form.data.type === 'transfer' && (
                        <div className="space-y-1.5">
                            <Label htmlFor="fin-transfer-amount">
                                Nominal Transfer (Rp)
                            </Label>
                            <Input
                                id="fin-transfer-amount"
                                type="number"
                                min="1"
                                value={form.data.amount}
                                onChange={(e) =>
                                    form.setData('amount', e.target.value)
                                }
                                placeholder="500000"
                                required
                            />
                        </div>
                    )}

                    <div className="space-y-1.5">
                        <Label htmlFor="fin-tx-desc">Keterangan</Label>
                        <Textarea
                            id="fin-tx-desc"
                            rows={2}
                            value={form.data.description}
                            onChange={(e) =>
                                form.setData('description', e.target.value)
                            }
                            placeholder="Contoh: Bayar token listrik bulan ini"
                        />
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
                            {form.processing
                                ? 'Menyimpan...'
                                : 'Simpan Mutasi'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
