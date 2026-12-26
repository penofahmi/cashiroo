import { useForm } from '@inertiajs/react';
import { Tags } from 'lucide-react';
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

export function RetailWholesaleFormCard({
    products,
}: {
    products: RetailProductPricing[];
}) {
    const form = useForm({
        item_id: products[0] ? String(products[0].id) : '',
        min_qty: '5',
        unit_price: '',
        label: '',
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post('/modules/retail/tiers', {
            preserveScroll: true,
            onSuccess: () => form.reset('unit_price', 'label'),
        });
    };

    return (
        <Card className="h-fit">
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                    <Tags className="size-4 text-primary" />
                    Tambah Harga Grosir
                </CardTitle>
                <CardDescription>
                    Otomatis aktif di kasir saat pelanggan membeli sesuai qty
                    minimum.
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
                            <Label>Min. Qty</Label>
                            <Input
                                type="number"
                                step="0.001"
                                min="2"
                                value={form.data.min_qty}
                                onChange={(e) =>
                                    form.setData('min_qty', e.target.value)
                                }
                                required
                            />
                        </div>
                        <div className="grid gap-1.5">
                            <Label>Harga Grosir / Unit</Label>
                            <Input
                                type="number"
                                min="0"
                                value={form.data.unit_price}
                                onChange={(e) =>
                                    form.setData('unit_price', e.target.value)
                                }
                                required
                            />
                        </div>
                    </div>

                    <div className="grid gap-1.5">
                        <Label>Label (opsional)</Label>
                        <Input
                            value={form.data.label}
                            onChange={(e) =>
                                form.setData('label', e.target.value)
                            }
                            placeholder="Contoh: Grosir 6+ botol"
                        />
                    </div>

                    <Button
                        type="submit"
                        size="sm"
                        className="w-full"
                        disabled={form.processing || !form.data.item_id}
                    >
                        Simpan Harga Grosir
                    </Button>
                </form>
            </CardContent>
        </Card>
    );
}
