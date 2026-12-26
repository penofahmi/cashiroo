import { router } from '@inertiajs/react';
import { PackagePlus, Plus, Trash2 } from 'lucide-react';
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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { formatQty, formatRupiah } from '@/lib/format';
import type { PurchaseProductOption } from '@/types';

type LineDraft = {
    item_id: string;
    quantity: string;
    unit_cost: string;
};

export function PurchaseFormCard({
    suppliers,
    products,
}: {
    suppliers: { id: number; name: string }[];
    products: PurchaseProductOption[];
}) {
    const [supplierId, setSupplierId] = useState<string>('none');
    const [notes, setNotes] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [lines, setLines] = useState<LineDraft[]>(() =>
        products[0]
            ? [
                  {
                      item_id: String(products[0].id),
                      quantity: '10',
                      unit_cost: String(products[0].cost_price),
                  },
              ]
            : [],
    );

    const addLine = () => {
        if (products.length === 0) {
            return;
        }

        setLines((prev) => [
            ...prev,
            {
                item_id: String(products[0].id),
                quantity: '1',
                unit_cost: String(products[0].cost_price),
            },
        ]);
    };

    const updateLine = (idx: number, patch: Partial<LineDraft>) => {
        setLines((prev) =>
            prev.map((row, i) => (i === idx ? { ...row, ...patch } : row)),
        );
    };

    const totalCost = lines.reduce(
        (sum, line) =>
            sum + (Number(line.quantity) || 0) * (Number(line.unit_cost) || 0),
        0,
    );

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (lines.length === 0) {
            return;
        }

        setSubmitting(true);

        router.post(
            '/purchases',
            {
                supplier_id: supplierId === 'none' ? null : Number(supplierId),
                notes: notes.trim() || null,
                lines: lines.map((l) => ({
                    item_id: Number(l.item_id),
                    quantity: Number(l.quantity),
                    unit_cost: Number(l.unit_cost),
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
        <Card className="h-fit lg:col-span-2">
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                    <PackagePlus className="size-4 text-primary" />
                    Input Kulakan Baru
                </CardTitle>
                <CardDescription>
                    Stok produk dan HPP otomatis terbarui saat disimpan.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid gap-1.5">
                        <Label>Supplier</Label>
                        <Select
                            value={supplierId}
                            onValueChange={setSupplierId}
                        >
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="none">
                                    Supplier Umum / Pasar
                                </SelectItem>
                                {suppliers.map((s) => (
                                    <SelectItem key={s.id} value={String(s.id)}>
                                        {s.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-2.5">
                        <div className="flex items-center justify-between">
                            <Label>Daftar Barang</Label>
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={addLine}
                                disabled={products.length === 0}
                            >
                                <Plus className="mr-1 size-3.5" />
                                Baris
                            </Button>
                        </div>

                        {lines.map((line, idx) => (
                            <div
                                key={idx}
                                className="space-y-2 rounded-lg border p-2.5"
                            >
                                <div className="flex gap-1.5">
                                    <Select
                                        value={line.item_id}
                                        onValueChange={(v) => {
                                            const found = products.find(
                                                (p) => String(p.id) === v,
                                            );
                                            updateLine(idx, {
                                                item_id: v,
                                                unit_cost: found
                                                    ? String(found.cost_price)
                                                    : line.unit_cost,
                                            });
                                        }}
                                    >
                                        <SelectTrigger className="h-9">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {products.map((p) => (
                                                <SelectItem
                                                    key={p.id}
                                                    value={String(p.id)}
                                                >
                                                    {p.name} (Stok:{' '}
                                                    {formatQty(p.stock_qty)})
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    {lines.length > 1 && (
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            className="size-9 text-destructive"
                                            onClick={() =>
                                                setLines((prev) =>
                                                    prev.filter(
                                                        (_, i) => i !== idx,
                                                    ),
                                                )
                                            }
                                        >
                                            <Trash2 className="size-4" />
                                        </Button>
                                    )}
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                    <Input
                                        type="number"
                                        step="0.001"
                                        min="0.001"
                                        placeholder="Qty"
                                        value={line.quantity}
                                        onChange={(e) =>
                                            updateLine(idx, {
                                                quantity: e.target.value,
                                            })
                                        }
                                        required
                                    />
                                    <Input
                                        type="number"
                                        min="0"
                                        placeholder="Harga Beli / HPP"
                                        value={line.unit_cost}
                                        onChange={(e) =>
                                            updateLine(idx, {
                                                unit_cost: e.target.value,
                                            })
                                        }
                                        required
                                    />
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="grid gap-1.5">
                        <Label htmlFor="po-notes">Catatan</Label>
                        <Input
                            id="po-notes"
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            placeholder="No. faktur supplier / catatan"
                        />
                    </div>

                    <div className="flex items-center justify-between rounded-lg bg-muted/50 px-3 py-2 text-sm">
                        <span>Total Kulakan</span>
                        <strong className="text-base">
                            {formatRupiah(totalCost)}
                        </strong>
                    </div>

                    <Button
                        type="submit"
                        className="w-full"
                        disabled={submitting || lines.length === 0}
                    >
                        Simpan Stok Masuk
                    </Button>
                </form>
            </CardContent>
        </Card>
    );
}
