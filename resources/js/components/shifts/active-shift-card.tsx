import { useForm } from '@inertiajs/react';
import { Lock, Unlock } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { formatRupiah } from '@/lib/format';
import type { ActiveShiftSummary } from '@/types';

export function ActiveShiftCard({
    activeShift,
    onRequestClose,
}: {
    activeShift: ActiveShiftSummary | null;
    onRequestClose: () => void;
}) {
    const openForm = useForm({ opening_cash: '200000', notes: '' });

    const submitOpen = (e: React.FormEvent) => {
        e.preventDefault();
        openForm.post('/shifts/open', {
            preserveScroll: true,
            onSuccess: () => openForm.reset('notes'),
        });
    };

    return (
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
                                ? `Dibuka oleh ${activeShift.opened_by ?? '-'} pada ${activeShift.opened_at ?? '-'}`
                                : 'Belum ada shift aktif. Buka shift terlebih dahulu sebelum memulai transaksi harian.'}
                        </CardDescription>
                    </div>
                    {activeShift && <Badge>{activeShift.shift_code}</Badge>}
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
                                    {formatRupiah(activeShift.opening_cash)}
                                </p>
                            </div>
                            <div className="rounded-lg border p-3">
                                <p className="text-xs text-muted-foreground">
                                    Penjualan Tunai (
                                    {activeShift.transactions_count ?? 0} nota)
                                </p>
                                <p className="text-base font-bold text-emerald-600 dark:text-emerald-400">
                                    +{formatRupiah(activeShift.net_cash_sales)}
                                </p>
                            </div>
                            <div className="rounded-lg border p-3">
                                <p className="text-xs text-muted-foreground">
                                    Kas Masuk / Keluar
                                </p>
                                <p className="text-xs font-medium">
                                    +{formatRupiah(activeShift.cash_in)} / -
                                    {formatRupiah(activeShift.cash_out)}
                                </p>
                            </div>
                            <div className="rounded-lg border border-primary/40 bg-primary/5 p-3">
                                <p className="text-xs text-muted-foreground">
                                    Ekspektasi Uang Laci
                                </p>
                                <p className="text-base font-bold text-primary">
                                    {formatRupiah(activeShift.expected_cash)}
                                </p>
                            </div>
                        </div>

                        <Button variant="destructive" onClick={onRequestClose}>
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
                            <Label htmlFor="opening-notes">Catatan Shift</Label>
                            <Input
                                id="opening-notes"
                                value={openForm.data.notes}
                                onChange={(e) =>
                                    openForm.setData('notes', e.target.value)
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
    );
}
