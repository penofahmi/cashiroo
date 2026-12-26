import { useForm } from '@inertiajs/react';
import { Package } from 'lucide-react';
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
import type { RetailProductPricing } from '@/types';

export function RetailUnitFormCard({
    products,
}: {
    products: RetailProductPricing[];
}) {
    const form = useForm({
        item_id: products[0] ? String(products[0].id) : '',
        unit_name: 'dus',
        conversion_qty: '12',
        sell_price: '',
        barcode: '',
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post('/modules/retail/units', {
            preserveScroll: true,
            onSuccess: () => form.reset('sell_price', 'barcode'),
        });
    };

    return (
        <Card className="h-fit">
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                    <Package className="size-4 text-primary" />
                    Tambah Multi-Satuan
                </CardTitle>
                <CardDescription>
                    Contoh: 1 dus = 24 botol atau 1 renteng = 10 sachet.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleSubmit} className="space-y-3">
                    <div className="grid gap-1.5">
                        <Label>Produk</Label>
                        <Select
                            value={form.data.item_id}
                            onValueChange={(v) => form.setData('item_id', v)}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Pilih produk" />
                            </SelectTrigger>
                            <SelectContent>
                                {products.map((p) => (
                                    <SelectItem key={p.id} value={String(p.id)}>
                                        {p.name} ({p.unit})
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                        <div className="grid gap-1.5">
                            <Label>Nama Satuan</Label>
                            <Input
                                value={form.data.unit_name}
                                onChange={(e) =>
                                    form.setData('unit_name', e.target.value)
                                }
                                placeholder="dus / renteng / pak"
                                required
                            />
                        </div>
                        <div className="grid gap-1.5">
                            <Label>Isi (Satuan Dasar)</Label>
                            <Input
                                type="number"
                                step="0.001"
                                min="0.001"
                                value={form.data.conversion_qty}
                                onChange={(e) =>
                                    form.setData(
                                        'conversion_qty',
                                        e.target.value,
                                    )
                                }
                                required
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                        <div className="grid gap-1.5">
                            <Label>Harga Jual (Rp)</Label>
                            <Input
                                type="number"
                                min="0"
                                value={form.data.sell_price}
                                onChange={(e) =>
                                    form.setData('sell_price', e.target.value)
                                }
                                required
                            />
                        </div>
                        <div className="grid gap-1.5">
                            <Label>Barcode Satuan</Label>
                            <Input
                                value={form.data.barcode}
                                onChange={(e) =>
                                    form.setData('barcode', e.target.value)
                                }
                                placeholder="Opsional"
                            />
                        </div>
                    </div>

                    <Button
                        type="submit"
                        size="sm"
                        className="w-full"
                        disabled={form.processing || !form.data.item_id}
                    >
                        Simpan Satuan
                    </Button>
                </form>
            </CardContent>
        </Card>
    );
}
