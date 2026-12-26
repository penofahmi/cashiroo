import { router } from '@inertiajs/react';
import { Plus, Trash2 } from 'lucide-react';
import { type FormEvent, useMemo, useState } from 'react';
import { Badge } from '@/components/ui/badge';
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
import type { AccountingAccountOption } from '@/types';

interface DraftJournalLine {
    accounting_account_id: string;
    description: string;
    debit: string;
    credit: string;
}

export function JournalCreateDialog({
    open,
    onOpenChange,
    accounts,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    accounts: AccountingAccountOption[];
}) {
    const firstId = accounts[0] ? String(accounts[0].id) : '';
    const secondId = accounts[1] ? String(accounts[1].id) : firstId;

    const [entryDate, setEntryDate] = useState(
        new Date().toISOString().slice(0, 10),
    );
    const [description, setDescription] = useState('');
    const [lines, setLines] = useState<DraftJournalLine[]>([
        { accounting_account_id: firstId, description: '', debit: '', credit: '' },
        { accounting_account_id: secondId, description: '', debit: '', credit: '' },
    ]);
    const [submitting, setSubmitting] = useState(false);

    const totals = useMemo(() => {
        const debit = lines.reduce(
            (sum, row) => sum + (Number(row.debit) || 0),
            0,
        );
        const credit = lines.reduce(
            (sum, row) => sum + (Number(row.credit) || 0),
            0,
        );
        const diff = Math.abs(debit - credit);

        return {
            debit,
            credit,
            diff,
            isBalanced: debit > 0 && diff < 0.01,
        };
    }, [lines]);

    const addLine = () => {
        setLines((prev) => [
            ...prev,
            {
                accounting_account_id: firstId,
                description: '',
                debit: '',
                credit: '',
            },
        ]);
    };

    const removeLine = (index: number) => {
        setLines((prev) => prev.filter((_, idx) => idx !== index));
    };

    const updateLine = (
        index: number,
        field: keyof DraftJournalLine,
        value: string,
    ) => {
        setLines((prev) =>
            prev.map((row, idx) => {
                if (idx !== index) {
                    return row;
                }

                if (field === 'debit' && Number(value) > 0) {
                    return { ...row, debit: value, credit: '' };
                }

                if (field === 'credit' && Number(value) > 0) {
                    return { ...row, credit: value, debit: '' };
                }

                return { ...row, [field]: value };
            }),
        );
    };

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();

        if (!totals.isBalanced) {
            return;
        }

        setSubmitting(true);
        router.post(
            '/modules/accounting/journals',
            {
                entry_date: entryDate,
                description,
                lines: lines.map((line) => ({
                    accounting_account_id: Number(
                        line.accounting_account_id || firstId,
                    ),
                    description: line.description || null,
                    debit: Number(line.debit) || 0,
                    credit: Number(line.credit) || 0,
                })),
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setDescription('');
                    setLines([
                        {
                            accounting_account_id: firstId,
                            description: '',
                            debit: '',
                            credit: '',
                        },
                        {
                            accounting_account_id: secondId,
                            description: '',
                            debit: '',
                            credit: '',
                        },
                    ]);
                    onOpenChange(false);
                },
                onFinish: () => setSubmitting(false),
            },
        );
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
                <DialogHeader>
                    <DialogTitle>Buat Jurnal Umum (Double-Entry)</DialogTitle>
                    <DialogDescription>
                        Pastikan total Debit dan total Kredit seimbang sebelum
                        posting jurnal.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid gap-3 sm:grid-cols-3">
                        <div className="space-y-1.5">
                            <Label htmlFor="jrn-date">Tanggal Jurnal</Label>
                            <Input
                                id="jrn-date"
                                type="date"
                                value={entryDate}
                                onChange={(e) => setEntryDate(e.target.value)}
                                required
                            />
                        </div>
                        <div className="space-y-1.5 sm:col-span-2">
                            <Label htmlFor="jrn-desc">Uraian Jurnal</Label>
                            <Input
                                id="jrn-desc"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                placeholder="Contoh: Setoran modal awal pemilik ke kas toko"
                                required
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <Label>Baris Akun Debit / Kredit</Label>
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={addLine}
                            >
                                <Plus className="mr-1 size-3.5" />
                                Tambah Baris
                            </Button>
                        </div>

                        <div className="space-y-2">
                            {lines.map((line, index) => (
                                <div
                                    key={index}
                                    className="grid grid-cols-12 items-center gap-2"
                                >
                                    <div className="col-span-5">
                                        <Select
                                            value={
                                                line.accounting_account_id ||
                                                firstId
                                            }
                                            onValueChange={(v) =>
                                                updateLine(
                                                    index,
                                                    'accounting_account_id',
                                                    v,
                                                )
                                            }
                                        >
                                            <SelectTrigger>
                                                <SelectValue placeholder="Pilih akun COA" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {accounts.map((acc) => (
                                                    <SelectItem
                                                        key={acc.id}
                                                        value={String(acc.id)}
                                                    >
                                                        {acc.code} — {acc.name}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="col-span-3">
                                        <Input
                                            type="number"
                                            min="0"
                                            placeholder="Debit"
                                            value={line.debit}
                                            onChange={(e) =>
                                                updateLine(
                                                    index,
                                                    'debit',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                    </div>
                                    <div className="col-span-3">
                                        <Input
                                            type="number"
                                            min="0"
                                            placeholder="Kredit"
                                            value={line.credit}
                                            onChange={(e) =>
                                                updateLine(
                                                    index,
                                                    'credit',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                    </div>
                                    <div className="col-span-1 flex justify-end">
                                        <Button
                                            type="button"
                                            size="icon"
                                            variant="ghost"
                                            disabled={lines.length <= 2}
                                            onClick={() => removeLine(index)}
                                        >
                                            <Trash2 className="size-4 text-muted-foreground" />
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/40 px-4 py-3 text-sm">
                        <div className="flex gap-6">
                            <span>
                                Total Debit:{' '}
                                <strong>{formatRupiah(totals.debit)}</strong>
                            </span>
                            <span>
                                Total Kredit:{' '}
                                <strong>{formatRupiah(totals.credit)}</strong>
                            </span>
                        </div>
                        <Badge
                            variant={
                                totals.isBalanced ? 'default' : 'destructive'
                            }
                        >
                            {totals.isBalanced
                                ? 'Seimbang (Balanced)'
                                : `Selisih ${formatRupiah(totals.diff)}`}
                        </Badge>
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
                            disabled={submitting || !totals.isBalanced}
                        >
                            {submitting ? 'Memposting...' : 'Posting Jurnal'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
