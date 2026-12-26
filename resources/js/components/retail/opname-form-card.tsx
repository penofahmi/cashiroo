import { router } from '@inertiajs/react';
import { ClipboardCheck } from 'lucide-react';
import { useState } from 'react';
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
import { formatQty, formatRupiah } from '@/lib/format';
import type { OpnameProductOption } from '@/types';

export function OpnameFormCard({
    products,
}: {
    products: OpnameProductOption[];
}) {
    const [counts, setCounts] = useState<Record<number, string>>(() =>
        Object.fromEntries(products.map((p) => [p.id, String(p.stock_qty)])),
    );
    const [notes, setNotes] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const changedLines = products
        .map((p) => {
            const physical = Number(counts[p.id] ?? p.stock_qty);
            const variance = Number.isFinite(physical)
                ? physical - p.stock_qty
                : 0;

            return {
                item: p,
                physical: Number.isFinite(physical) ? physical : p.stock_qty,
                variance,
                varianceValue: variance * p.cost_price,
            };
        });

    const totalVarianceValue = changedLines.reduce(
        (sum, line) => sum + line.varianceValue,
        0,
    );

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (products.length === 0) {
            return;
        }

        setSubmitting(true);

        router.post(
            '/modules/retail/stock-opname',
            {
                notes: notes.trim() || null,
                lines: changedLines.map((line) => ({
                    item_id: line.item.id,
                    physical_qty: line.physical,
                })),
            },
            {
                preserveScroll: true,
                onSuccess: () => setNotes(''),
                onFinish: () => setSubmitting(false),
            },
        );
    };

    return (
        <Card className="lg:col-span-3">
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                    <ClipboardCheck className="size-4 text-primary" />
                    Input Hitung Fisik Stok ({products.length} produk)
                </CardTitle>
                <CardDescription>
                    Masukkan jumlah stok fisik di rak/gudang. Selisih otomatis
                    disesuaikan saat disimpan.
                </CardDescription>
            </CardHeader>
            <CardContent>
                {products.length === 0 ? (
                    <p className="py-8 text-center text-sm text-muted-foreground">
                        Belum ada produk dengan pelacakan stok.
                    </p>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="max-h-96 space-y-2 overflow-y-auto pr-1">
                            {changedLines.map((line) => (
                                <div
                                    key={line.item.id}
                                    className="grid items-center gap-2 rounded-lg border p-3 sm:grid-cols-12"
                                >
                                    <div className="sm:col-span-5">
                                        <p className="text-sm font-medium">
                                            {line.item.name}
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                            Sistem:{' '}
                                            <strong>
                                                {formatQty(line.item.stock_qty)}{' '}
                                                {line.item.unit}
                                            </strong>{' '}
                                            · HPP:{' '}
                                            {formatRupiah(line.item.cost_price)}
                                        </p>
                                    </div>
                                    <div className="sm:col-span-3">
                                        <Label className="text-[11px]">
                                            Stok Fisik
                                        </Label>
                                        <Input
                                            type="number"
                                            step="0.001"
                                            min="0"
                                            className="mt-1 h-8"
                                            value={
                                                counts[line.item.id] ??
                                                String(line.item.stock_qty)
                                            }
                                            onChange={(e) =>
                                                setCounts((prev) => ({
                                                    ...prev,
                                                    [line.item.id]:
                                                        e.target.value,
                                                }))
                                            }
                                        />
                                    </div>
                                    <div className="text-right text-xs sm:col-span-4">
                                        <p
                                            className={`font-semibold ${
                                                line.variance === 0
                                                    ? 'text-muted-foreground'
                                                    : line.variance > 0
                                                      ? 'text-emerald-600 dark:text-emerald-400'
                                                      : 'text-rose-600 dark:text-rose-400'
                                            }`}
                                        >
                                            Selisih:{' '}
                                            {line.variance > 0 ? '+' : ''}
                                            {formatQty(line.variance)}{' '}
                                            {line.item.unit}
                                        </p>
                                        <p className="text-muted-foreground">
                                            {formatRupiah(line.varianceValue)}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="grid gap-1.5">
                            <Label htmlFor="opname-notes">
                                Catatan Stok Opname
                            </Label>
                            <Input
                                id="opname-notes"
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                placeholder="Contoh: Cek stok akhir bulan"
                            />
                        </div>

                        <div className="flex items-center justify-between rounded-lg bg-muted/50 px-3 py-2 text-sm">
                            <span>Total Nilai Selisih</span>
                            <strong
                                className={
                                    totalVarianceValue < 0
                                        ? 'text-rose-600 dark:text-rose-400'
                                        : 'text-emerald-600 dark:text-emerald-400'
                                }
                            >
                                {formatRupiah(totalVarianceValue)}
                            </strong>
                        </div>

                        <Button
                            type="submit"
                            className="w-full"
                            disabled={submitting}
                        >
                            Simpan &amp; Sesuaikan Stok Sistem
                        </Button>
                    </form>
                )}
            </CardContent>
        </Card>
    );
}
