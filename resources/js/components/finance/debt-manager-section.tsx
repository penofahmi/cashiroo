import { useForm } from '@inertiajs/react';
import { HandCoins, Plus } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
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
import type { FinanceAccountRecord, FinanceDebtRecord } from '@/types';

export function DebtManagerSection({
    debts,
    accounts,
}: {
    debts: FinanceDebtRecord[];
    accounts: FinanceAccountRecord[];
}) {
    const [createOpen, setCreateOpen] = useState(false);
    const [payingDebt, setPayingDebt] = useState<FinanceDebtRecord | null>(
        null,
    );

    const createForm = useForm({
        debt_type: 'payable',
        party_name: '',
        total_amount: '',
        due_date: '',
        notes: '',
    });

    const firstAccountId = accounts[0] ? String(accounts[0].id) : '';
    const payForm = useForm({
        finance_account_id: firstAccountId,
        amount: '',
        notes: '',
    });

    const submitCreate = (e: FormEvent) => {
        e.preventDefault();
        createForm.post('/modules/finance/debts', {
            preserveScroll: true,
            onSuccess: () => {
                createForm.reset();
                setCreateOpen(false);
            },
        });
    };

    const openPayDialog = (debt: FinanceDebtRecord) => {
        setPayingDebt(debt);
        payForm.setData({
            finance_account_id: firstAccountId,
            amount: String(debt.remaining_amount),
            notes: '',
        });
    };

    const submitPay = (e: FormEvent) => {
        e.preventDefault();

        if (!payingDebt) {
            return;
        }

        payForm.transform((data) => ({
            ...data,
            finance_account_id: Number(
                data.finance_account_id || firstAccountId,
            ),
        }));
        payForm.post(`/modules/finance/debts/${payingDebt.id}/pay`, {
            preserveScroll: true,
            onSuccess: () => {
                payForm.reset();
                setPayingDebt(null);
            },
        });
    };

    return (
        <>
            <Card>
                <CardHeader>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <HandCoins className="size-4 text-primary" />
                                Buku Hutang Supplier &amp; Piutang
                            </CardTitle>
                            <CardDescription>
                                Kelola tempo pembayaran kulakan supplier dan
                                piutang non-kasbon outlet.
                            </CardDescription>
                        </div>
                        <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setCreateOpen(true)}
                        >
                            <Plus className="mr-1.5 size-4" />
                            Catat Hutang / Piutang
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    {debts.length === 0 ? (
                        <div className="rounded-lg border border-dashed py-8 text-center text-sm text-muted-foreground">
                            Belum ada catatan hutang supplier atau piutang.
                        </div>
                    ) : (
                        <div className="space-y-2.5">
                            {debts.map((debt) => (
                                <div
                                    key={debt.id}
                                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3 text-sm"
                                >
                                    <div className="space-y-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <Badge
                                                variant={
                                                    debt.debt_type === 'payable'
                                                        ? 'destructive'
                                                        : 'default'
                                                }
                                            >
                                                {debt.debt_type === 'payable'
                                                    ? 'Hutang'
                                                    : 'Piutang'}
                                            </Badge>
                                            <span className="font-semibold">
                                                {debt.party_name}
                                            </span>
                                            <span className="font-mono text-xs text-muted-foreground">
                                                {debt.code}
                                            </span>
                                            <Badge variant="outline">
                                                {debt.status === 'paid'
                                                    ? 'Lunas'
                                                    : debt.status === 'partial'
                                                      ? 'Cicilan'
                                                      : 'Belum Lunas'}
                                            </Badge>
                                        </div>
                                        <p className="text-xs text-muted-foreground">
                                            Total{' '}
                                            {formatRupiah(debt.total_amount)} •
                                            Terbayar{' '}
                                            {formatRupiah(debt.paid_amount)}
                                            {debt.due_date
                                                ? ` • Jatuh tempo ${debt.due_date}`
                                                : ''}
                                        </p>
                                    </div>

                                    <div className="flex items-center gap-3">
                                        <div className="text-right">
                                            <p className="text-[11px] text-muted-foreground">
                                                Sisa
                                            </p>
                                            <p className="font-bold">
                                                {formatRupiah(
                                                    debt.remaining_amount,
                                                )}
                                            </p>
                                        </div>
                                        {debt.status !== 'paid' && (
                                            <Button
                                                size="sm"
                                                onClick={() =>
                                                    openPayDialog(debt)
                                                }
                                            >
                                                {debt.debt_type === 'payable'
                                                    ? 'Bayar'
                                                    : 'Terima'}
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>

            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Catat Hutang / Piutang Baru</DialogTitle>
                        <DialogDescription>
                            Catat tagihan kulakan tempo dari supplier atau
                            piutang usaha.
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={submitCreate} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label>Jenis</Label>
                            <Select
                                value={createForm.data.debt_type}
                                onValueChange={(v) =>
                                    createForm.setData('debt_type', v)
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="payable">
                                        Hutang ke Supplier
                                    </SelectItem>
                                    <SelectItem value="receivable">
                                        Piutang Pelanggan / Pihak Lain
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="debt-party">
                                Nama Supplier / Pihak Terkait
                            </Label>
                            <Input
                                id="debt-party"
                                value={createForm.data.party_name}
                                onChange={(e) =>
                                    createForm.setData(
                                        'party_name',
                                        e.target.value,
                                    )
                                }
                                placeholder="PT Sumber Makmur"
                                required
                            />
                        </div>
                        <div className="grid gap-3 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="debt-total">Nominal (Rp)</Label>
                                <Input
                                    id="debt-total"
                                    type="number"
                                    min="1"
                                    value={createForm.data.total_amount}
                                    onChange={(e) =>
                                        createForm.setData(
                                            'total_amount',
                                            e.target.value,
                                        )
                                    }
                                    required
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="debt-due">Jatuh Tempo</Label>
                                <Input
                                    id="debt-due"
                                    type="date"
                                    value={createForm.data.due_date}
                                    onChange={(e) =>
                                        createForm.setData(
                                            'due_date',
                                            e.target.value,
                                        )
                                    }
                                />
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="debt-notes">Catatan</Label>
                            <Input
                                id="debt-notes"
                                value={createForm.data.notes}
                                onChange={(e) =>
                                    createForm.setData('notes', e.target.value)
                                }
                                placeholder="Faktur #INV-99"
                            />
                        </div>
                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setCreateOpen(false)}
                            >
                                Batal
                            </Button>
                            <Button
                                type="submit"
                                disabled={createForm.processing}
                            >
                                Simpan
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <Dialog
                open={payingDebt !== null}
                onOpenChange={(open) => !open && setPayingDebt(null)}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>
                            {payingDebt?.debt_type === 'payable'
                                ? 'Bayar Hutang'
                                : 'Terima Pembayaran Piutang'}{' '}
                            {payingDebt?.code}
                        </DialogTitle>
                        <DialogDescription>
                            {payingDebt?.party_name} — Sisa{' '}
                            {formatRupiah(payingDebt?.remaining_amount)}
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={submitPay} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label>Dompet / Rekening</Label>
                            <Select
                                value={
                                    payForm.data.finance_account_id ||
                                    firstAccountId
                                }
                                onValueChange={(v) =>
                                    payForm.setData('finance_account_id', v)
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue />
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
                        <div className="space-y-1.5">
                            <Label htmlFor="pay-debt-amount">
                                Nominal Pembayaran (Rp)
                            </Label>
                            <Input
                                id="pay-debt-amount"
                                type="number"
                                min="1"
                                max={payingDebt?.remaining_amount}
                                value={payForm.data.amount}
                                onChange={(e) =>
                                    payForm.setData('amount', e.target.value)
                                }
                                required
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="pay-debt-notes">Catatan</Label>
                            <Input
                                id="pay-debt-notes"
                                value={payForm.data.notes}
                                onChange={(e) =>
                                    payForm.setData('notes', e.target.value)
                                }
                                placeholder="Transfer BCA / Tunai"
                            />
                        </div>
                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setPayingDebt(null)}
                            >
                                Batal
                            </Button>
                            <Button type="submit" disabled={payForm.processing}>
                                Simpan Pembayaran
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
}
