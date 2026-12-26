import { useForm } from '@inertiajs/react';
import { useEffect } from 'react';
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
import type {
    WorkshopCatalogItemOption,
    WorkshopMechanicOption,
    WorkshopWorkOrderRecord,
} from '@/types';

export function WorkOrderAddItemDialog({
    workOrder,
    onClose,
    catalogItems,
    mechanics,
}: {
    workOrder: WorkshopWorkOrderRecord | null;
    onClose: () => void;
    catalogItems: WorkshopCatalogItemOption[];
    mechanics: WorkshopMechanicOption[];
}) {
    const form = useForm({
        line_type: 'service',
        item_id: 'custom',
        item_name: '',
        quantity: '1',
        unit_price: '',
        mechanic_id: 'default',
    });

    useEffect(() => {
        if (workOrder) {
            form.setData({
                line_type: 'service',
                item_id: 'custom',
                item_name: '',
                quantity: '1',
                unit_price: '',
                mechanic_id: workOrder.mechanic_id
                    ? String(workOrder.mechanic_id)
                    : 'default',
            });
        }
    }, [workOrder]);

    const handleCatalogChange = (value: string) => {
        if (value === 'custom') {
            form.setData('item_id', 'custom');

            return;
        }

        const found = catalogItems.find((i) => String(i.id) === value);

        if (found) {
            form.setData((prev) => ({
                ...prev,
                item_id: value,
                item_name: found.name,
                line_type: found.item_type === 'service' ? 'service' : 'part',
                unit_price: String(found.sell_price),
            }));
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (!workOrder) {
            return;
        }

        form.transform((data) => ({
            line_type: data.line_type,
            item_id: data.item_id === 'custom' ? null : Number(data.item_id),
            item_name: data.item_name.trim() || null,
            quantity: Number(data.quantity) || 1,
            unit_price: data.unit_price !== '' ? Number(data.unit_price) : null,
            mechanic_id:
                data.mechanic_id === 'default'
                    ? null
                    : Number(data.mechanic_id),
        }));

        form.post(`/modules/workshop/work-orders/${workOrder.id}/items`, {
            preserveScroll: true,
            onSuccess: onClose,
        });
    };

    return (
        <Dialog
            open={workOrder !== null}
            onOpenChange={(open) => !open && onClose()}
        >
            <DialogContent className="sm:max-w-md">
                <form onSubmit={handleSubmit}>
                    <DialogHeader>
                        <DialogTitle>Tambah Jasa / Sparepart</DialogTitle>
                        <DialogDescription>
                            SPK {workOrder?.wo_number} (
                            {workOrder?.plate_number}) — Sparepart akan memotong
                            stok saat pelunasan, Jasa dihitung komisi mekanik.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="grid gap-3 py-4">
                        <div className="grid gap-1.5">
                            <Label>Pilih dari Katalog (opsional)</Label>
                            <Select
                                value={form.data.item_id}
                                onValueChange={handleCatalogChange}
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="custom">
                                        Input Jasa / Part Custom
                                    </SelectItem>
                                    {catalogItems.map((item) => (
                                        <SelectItem
                                            key={item.id}
                                            value={String(item.id)}
                                        >
                                            [
                                            {item.item_type === 'service'
                                                ? 'Jasa'
                                                : 'Part'}
                                            ] {item.name} (
                                            {formatRupiah(item.sell_price)})
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                            <div className="grid gap-1.5">
                                <Label>Jenis</Label>
                                <Select
                                    value={form.data.line_type}
                                    onValueChange={(v) =>
                                        form.setData('line_type', v)
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="service">
                                            Ongkos Jasa
                                        </SelectItem>
                                        <SelectItem value="part">
                                            Sparepart (Potong Stok)
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="grid gap-1.5">
                                <Label>Mekanik (untuk Jasa)</Label>
                                <Select
                                    value={form.data.mechanic_id}
                                    onValueChange={(v) =>
                                        form.setData('mechanic_id', v)
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="default">
                                            Ikuti Mekanik SPK
                                        </SelectItem>
                                        {mechanics.map((m) => (
                                            <SelectItem
                                                key={m.id}
                                                value={String(m.id)}
                                            >
                                                {m.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="grid gap-1.5">
                            <Label>Nama Jasa / Sparepart</Label>
                            <Input
                                value={form.data.item_name}
                                onChange={(e) =>
                                    form.setData('item_name', e.target.value)
                                }
                                placeholder="Contoh: Jasa Tune Up / Kampas Rem Depan"
                                required={form.data.item_id === 'custom'}
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                            <div className="grid gap-1.5">
                                <Label>Qty</Label>
                                <Input
                                    type="number"
                                    step="0.001"
                                    min="0.001"
                                    value={form.data.quantity}
                                    onChange={(e) =>
                                        form.setData('quantity', e.target.value)
                                    }
                                    required
                                />
                            </div>
                            <div className="grid gap-1.5">
                                <Label>Harga Satuan (Rp)</Label>
                                <Input
                                    type="number"
                                    min="0"
                                    value={form.data.unit_price}
                                    onChange={(e) =>
                                        form.setData(
                                            'unit_price',
                                            e.target.value,
                                        )
                                    }
                                    required={form.data.item_id === 'custom'}
                                />
                            </div>
                        </div>
                    </div>

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                        >
                            Batal
                        </Button>
                        <Button type="submit" disabled={form.processing}>
                            Tambahkan
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
