import { Head, useForm } from '@inertiajs/react';
import {
    ArrowDownCircle,
    ArrowUpCircle,
    Clock,
    Lock,
    Unlock,
} from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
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
import { useCashiroo } from '@/hooks/use-cashiroo';
import { formatRupiah } from '@/lib/format';

type ActiveShift = {
    id: number;
    shift_code: string;
    opened_by: string;
    opened_at: string | null;
    opening_cash: number;
    net_cash_sales: number;
    cash_in: number;
    cash_out: number;
    expected_cash: number;
    transactions_count: number;
} | null;

type CashMovementRow = {
    id: number;
    type: 'in' | 'out' | string;
    category: string;
    amount: number;
    description: string;
    user_name: string;
    happened_at: string | null;
};

type ShiftHistoryRow = {
    id: number;
    shift_code: string;
    user_name: string;
    opened_at: string | null;
    closed_at: string | null;
    opening_cash: number;
    expected_cash: number;
    actual_cash: number | null;
    difference: number;
    notes: string | null;
};

export default function ShiftsIndex({
    activeShift,
    movements,
    shiftHistory,
}: {
    activeShift: ActiveShift;
    movements: CashMovementRow[];
    shiftHistory: ShiftHistoryRow[];
}) {
    const { hasModule } = useCashiroo();
    const hasWhatsApp = hasModule('whatsapp');
    const [closeOpen, setCloseOpen] = useState(false);

    const openForm = useForm({
        opening_cash: '200000',
        notes: '',
    });

    const closeForm = useForm({
        actual_cash: activeShift ? String(activeShift.expected_cash) : '0',
        notes: '',
        send_whatsapp_summary: hasWhatsApp,
    });

    const movementForm = useForm({
        type: 'out',
        category: 'operasional',
        amount: '',
        description: '',
    });

    const submitOpen = (e: React.FormEvent) => {
        e.preventDefault();
        openForm.post('/shifts/open', {
            preserveScroll: true,
            onSuccess: () => openForm.reset('notes'),
        });
    };

    const submitClose = (e: React.FormEvent) => {
        e.preventDefault();

        if (!activeShift) {
            return;
        }

        closeForm.post(`/shifts/${activeShift.id}/close`, {
            preserveScroll: true,
            onSuccess: () => setCloseOpen(false),
        });
    };

    const submitMovement = (e: React.FormEvent) => {
        e.preventDefault();
        movementForm.post('/shifts/movements', {
            preserveScroll: true,
            onSuccess: () => movementForm.reset('amount', 'description'),
        });
    };

    return (
        <>
            <Head title="Shift Kasir & Kas Operasional" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">
                        Shift Kasir &amp; Kas Operasional
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        Kelola modal awal laci kasir, catat pengeluaran
                        operasional harian, dan hitung selisih uang saat tutup
                        shift.
                    </p>
                </div>

                <div className="grid gap-6 lg:grid-cols-3">
                    {/* Panel Shift Aktif */}
                    <Card className="lg:col-span-2">
                        <CardHeader>
                            <div className="flex items-center justify-between gap-2">
                                <div>
                                    <CardTitle className="flex items-center gap-2 text-base">
                                        {activeShift ? (
                                            <Unlock className="size-4 text-emerald-500" />
                                        ) : (
                                            <Lock className="size-4 text-muted-foreground" />
                                        )}
                                        Status Shift Kasir
                                    </CardTitle>
                                    <CardDescription>
                                        {activeShift
                                            ? `Dibuka oleh ${activeShift.opened_by} pada ${activeShift.opened_at}`
                                            : 'Belum ada shift aktif. Buka shift terlebih dahulu sebelum memulai transaksi harian.'}
                                    </CardDescription>
                                </div>
                                {activeShift && (
                                    <Badge>{activeShift.shift_code}</Badge>
                                )}
                            </div>
                        </CardHeader>

                        <CardContent>
                            {activeShift ? (
                                <div className="space-y-4">
                                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                                        <div className="rounded-lg border p-3">
                                            <p className="text-xs text-muted-foreground">
                                                Modal Awal
                                            </p>
                                            <p className="text-base font-bold">
                                                {formatRupiah(
                                                    activeShift.opening_cash,
                                                )}
                                            </p>
                                        </div>
                                        <div className="rounded-lg border p-3">
                                            <p className="text-xs text-muted-foreground">
                                                Penjualan Tunai (
                                                {activeShift.transactions_count}{' '}
                                                nota)
                                            </p>
                                            <p className="text-base font-bold text-emerald-600 dark:text-emerald-400">
                                                +
                                                {formatRupiah(
                                                    activeShift.net_cash_sales,
                                                )}
                                            </p>
                                        </div>
                                        <div className="rounded-lg border p-3">
                                            <p className="text-xs text-muted-foreground">
                                                Kas Masuk / Keluar
                                            </p>
                                            <p className="text-xs font-medium">
                                                +{formatRupiah(activeShift.cash_in)}{' '}
                                                / -
                                                {formatRupiah(
                                                    activeShift.cash_out,
                                                )}
                                            </p>
                                        </div>
                                        <div className="rounded-lg border border-primary/40 bg-primary/5 p-3">
                                            <p className="text-xs text-muted-foreground">
                                                Ekspektasi Uang Laci
                                            </p>
                                            <p className="text-base font-bold text-primary">
                                                {formatRupiah(
                                                    activeShift.expected_cash,
                                                )}
                                            </p>
                                        </div>
                                    </div>

                                    <Button
                                        variant="destructive"
                                        onClick={() => {
                                            closeForm.setData(
                                                'actual_cash',
                                                String(
                                                    activeShift.expected_cash,
                                                ),
                                            );
                                            setCloseOpen(true);
                                        }}
                                    >
                                        <Lock className="mr-2 size-4" />
                                        Tutup Shift &amp; Hitung Uang Laci
                                    </Button>
                                </div>
                            ) : (
                                <form
                                    onSubmit={submitOpen}
                                    className="grid gap-4 sm:grid-cols-3"
                                >
                                    <div className="grid gap-1.5">
                                        <Label htmlFor="opening-cash">
                                            Modal Awal Laci (Rp)
                                        </Label>
                                        <Input
                                            id="opening-cash"
                                            type="number"
                                            min="0"
                                            value={openForm.data.opening_cash}
                                            onChange={(e) =>
                                                openForm.setData(
                                                    'opening_cash',
                                                    e.target.value,
                                                )
                                            }
                                            required
                                        />
                                    </div>
                                    <div className="grid gap-1.5">
                                        <Label htmlFor="opening-notes">
                                            Catatan Shift
                                        </Label>
                                        <Input
                                            id="opening-notes"
                                            value={openForm.data.notes}
                                            onChange={(e) =>
                                                openForm.setData(
                                                    'notes',
                                                    e.target.value,
                                                )
                                            }
                                            placeholder="Shift pagi / sore"
                                        />
                                    </div>
                                    <div className="flex items-end">
                                        <Button
                                            type="submit"
                                            className="w-full"
                                            disabled={openForm.processing}
                                        >
                                            <Unlock className="mr-2 size-4" />
                                            Buka Shift Kasir
                                        </Button>
                                    </div>
                                </form>
                            )}
                        </CardContent>
                    </Card>

                    {/* Catat Kas Masuk / Pengeluaran Operasional */}
                    <Card className="h-fit">
                        <CardHeader>
                            <CardTitle className="text-base">
                                Kas Masuk / Pengeluaran
                            </CardTitle>
                            <CardDescription>
                                Catat belanja operasional harian (listrik, es
                                batu, plastik, dll).
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={submitMovement} className="space-y-3">
                                <div className="grid grid-cols-2 gap-2">
                                    <div className="grid gap-1.5">
                                        <Label>Jenis</Label>
                                        <Select
                                            value={movementForm.data.type}
                                            onValueChange={(v) =>
                                                movementForm.setData('type', v)
                                            }
                                        >
                                            <SelectTrigger>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="out">
                                                    Kas Keluar / Beban
                                                </SelectItem>
                                                <SelectItem value="in">
                                                    Kas Masuk / Tambah Modal
                                                </SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="grid gap-1.5">
                                        <Label>Kategori</Label>
                                        <Select
                                            value={movementForm.data.category}
                                            onValueChange={(v) =>
                                                movementForm.setData(
                                                    'category',
                                                    v,
                                                )
                                            }
                                        >
                                            <SelectTrigger>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="operasional">
                                                    Operasional
                                                </SelectItem>
                                                <SelectItem value="listrik_air">
                                                    Listrik / Air / WiFi
                                                </SelectItem>
                                                <SelectItem value="perlengkapan">
                                                    Perlengkapan Toko
                                                </SelectItem>
                                                <SelectItem value="modal">
                                                    Tambah Modal
                                                </SelectItem>
                                                <SelectItem value="lainnya">
                                                    Lainnya
                                                </SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>

                                <div className="grid gap-1.5">
                                    <Label htmlFor="mov-amount">
                                        Nominal (Rp)
                                    </Label>
                                    <Input
                                        id="mov-amount"
                                        type="number"
                                        min="1"
                                        value={movementForm.data.amount}
                                        onChange={(e) =>
                                            movementForm.setData(
                                                'amount',
                                                e.target.value,
                                            )
                                        }
                                        required
                                    />
                                </div>

                                <div className="grid gap-1.5">
                                    <Label htmlFor="mov-desc">Keterangan</Label>
                                    <Input
                                        id="mov-desc"
                                        value={movementForm.data.description}
                                        onChange={(e) =>
                                            movementForm.setData(
                                                'description',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="Contoh: Beli kantong plastik & kertas struk"
                                        required
                                    />
                                </div>

                                <Button
                                    type="submit"
                                    size="sm"
                                    className="w-full"
                                    disabled={movementForm.processing}
                                >
                                    Simpan Mutasi Kas
                                </Button>
                            </form>
                        </CardContent>
                    </Card>
                </div>

                <div className="grid gap-6 lg:grid-cols-2">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">
                                Mutasi Kas Operasional Terakhir
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            {movements.length === 0 ? (
                                <p className="py-6 text-center text-xs text-muted-foreground">
                                    Belum ada mutasi kas tercatat.
                                </p>
                            ) : (
                                <div className="space-y-2">
                                    {movements.map((m) => (
                                        <div
                                            key={m.id}
                                            className="flex items-center justify-between gap-2 rounded-lg border p-3 text-xs"
                                        >
                                            <div className="flex items-start gap-2">
                                                {m.type === 'in' ? (
                                                    <ArrowDownCircle className="mt-0.5 size-4 text-emerald-500" />
                                                ) : (
                                                    <ArrowUpCircle className="mt-0.5 size-4 text-rose-500" />
                                                )}
                                                <div>
                                                    <p className="font-medium">
                                                        {m.description}
                                                    </p>
                                                    <p className="text-muted-foreground">
                                                        {m.happened_at} ·{' '}
                                                        {m.category} ·{' '}
                                                        {m.user_name}
                                                    </p>
                                                </div>
                                            </div>
                                            <span
                                                className={`font-semibold ${
                                                    m.type === 'in'
                                                        ? 'text-emerald-600 dark:text-emerald-400'
                                                        : 'text-rose-600 dark:text-rose-400'
                                                }`}
                                            >
                                                {m.type === 'in' ? '+' : '-'}
                                                {formatRupiah(m.amount)}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <Clock className="size-4 text-primary" />
                                Riwayat Tutup Shift
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            {shiftHistory.length === 0 ? (
                                <p className="py-6 text-center text-xs text-muted-foreground">
                                    Belum ada riwayat shift ditutup.
                                </p>
                            ) : (
                                <div className="space-y-2">
                                    {shiftHistory.map((shift) => (
                                        <div
                                            key={shift.id}
                                            className="rounded-lg border p-3 text-xs"
                                        >
                                            <div className="flex items-center justify-between">
                                                <span className="font-mono font-semibold">
                                                    {shift.shift_code}
                                                </span>
                                                <Badge
                                                    variant={
                                                        shift.difference === 0
                                                            ? 'secondary'
                                                            : 'destructive'
                                                    }
                                                >
                                                    Selisih:{' '}
                                                    {formatRupiah(
                                                        shift.difference,
                                                    )}
                                                </Badge>
                                            </div>
                                            <p className="mt-1 text-muted-foreground">
                                                {shift.opened_at} →{' '}
                                                {shift.closed_at} · Kasir:{' '}
                                                {shift.user_name}
                                            </p>
                                            <p className="mt-1">
                                                Ekspektasi:{' '}
                                                <strong>
                                                    {formatRupiah(
                                                        shift.expected_cash,
                                                    )}
                                                </strong>{' '}
                                                · Aktual:{' '}
                                                <strong>
                                                    {formatRupiah(
                                                        shift.actual_cash,
                                                    )}
                                                </strong>
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>

                <Dialog open={closeOpen} onOpenChange={setCloseOpen}>
                    <DialogContent className="sm:max-w-md">
                        <form onSubmit={submitClose}>
                            <DialogHeader>
                                <DialogTitle>Tutup Shift Kasir</DialogTitle>
                                <DialogDescription>
                                    Ekspektasi uang fisik di laci:{' '}
                                    <strong>
                                        {formatRupiah(
                                            activeShift?.expected_cash,
                                        )}
                                    </strong>
                                </DialogDescription>
                            </DialogHeader>
                            <div className="grid gap-4 py-4">
                                <div className="grid gap-1.5">
                                    <Label htmlFor="actual-cash">
                                        Uang Fisik Aktual di Laci (Rp)
                                    </Label>
                                    <Input
                                        id="actual-cash"
                                        type="number"
                                        min="0"
                                        value={closeForm.data.actual_cash}
                                        onChange={(e) =>
                                            closeForm.setData(
                                                'actual_cash',
                                                e.target.value,
                                            )
                                        }
                                        required
                                    />
                                </div>
                                <div className="grid gap-1.5">
                                    <Label htmlFor="close-notes">
                                        Catatan Tutup Shift
                                    </Label>
                                    <Input
                                        id="close-notes"
                                        value={closeForm.data.notes}
                                        onChange={(e) =>
                                            closeForm.setData(
                                                'notes',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="Opsional"
                                    />
                                </div>
                                {hasWhatsApp && (
                                    <label className="flex cursor-pointer items-center gap-2 text-xs">
                                        <Checkbox
                                            checked={
                                                closeForm.data
                                                    .send_whatsapp_summary
                                            }
                                            onCheckedChange={(checked) =>
                                                closeForm.setData(
                                                    'send_whatsapp_summary',
                                                    checked === true,
                                                )
                                            }
                                        />
                                        <span>
                                            Kirim ringkasan tutup shift ke
                                            WhatsApp outlet/owner
                                        </span>
                                    </label>
                                )}
                            </div>
                            <DialogFooter>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setCloseOpen(false)}
                                >
                                    Batal
                                </Button>
                                <Button
                                    type="submit"
                                    variant="destructive"
                                    disabled={closeForm.processing}
                                >
                                    Konfirmasi Tutup Shift
                                </Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                </Dialog>
            </div>
        </>
    );
}

ShiftsIndex.layout = {
    breadcrumbs: [
        { title: 'Shift Kasir & Kas', href: '/shifts' },
    ],
};
