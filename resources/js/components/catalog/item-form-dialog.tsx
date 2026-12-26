import { router, useForm } from '@inertiajs/react';
import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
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
import type { CatalogItem, CategoryDetail } from '@/types';

export function ItemFormDialog({
    open,
    onOpenChange,
    editingItem,
    categories,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    editingItem: CatalogItem | null;
    categories: CategoryDetail[];
}) {
    const form = useForm({
        category_id: 'none',
        name: '',
        sku: '',
        barcode: '',
        item_type: 'product',
        unit: 'pcs',
        cost_price: '0',
        sell_price: '0',
        stock_qty: '0',
        min_stock: '5',
        track_stock: true,
        is_active: true,
    });

    useEffect(() => {
        if (!open) {
            return;
        }

        if (editingItem) {
            form.setData({
                category_id: editingItem.category_id
                    ? String(editingItem.category_id)
                    : 'none',
                name: editingItem.name,
                sku: editingItem.sku ?? '',
                barcode: editingItem.barcode ?? '',
                item_type: editingItem.item_type,
                unit: editingItem.unit,
                cost_price: String(editingItem.cost_price),
                sell_price: String(editingItem.sell_price),
                stock_qty: String(editingItem.stock_qty),
                min_stock: String(editingItem.min_stock),
                track_stock: editingItem.track_stock,
                is_active: editingItem.is_active,
            });
        } else {
            form.setData({
                category_id: categories[0] ? String(categories[0].id) : 'none',
                name: '',
                sku: '',
                barcode: '',
                item_type: 'product',
                unit: 'pcs',
                cost_price: '0',
                sell_price: '0',
                stock_qty: '0',
                min_stock: '5',
                track_stock: true,
                is_active: true,
            });
        }
    }, [open, editingItem]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        const payload = {
            ...form.data,
            category_id:
                form.data.category_id === 'none'
                    ? null
                    : Number(form.data.category_id),
        };

        if (editingItem) {
            router.put(`/catalog/items/${editingItem.id}`, payload, {
                preserveScroll: true,
                onSuccess: () => onOpenChange(false),
            });
        } else {
            router.post('/catalog/items', payload, {
                preserveScroll: true,
                onSuccess: () => onOpenChange(false),
            });
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
                <form onSubmit={handleSubmit}>
                    <DialogHeader>
                        <DialogTitle>
                            {editingItem
                                ? `Edit Item: ${editingItem.name}`
                                : 'Tambah Produk / Jasa'}
                        </DialogTitle>
                        <DialogDescription>
                            Isi detail harga modal (HPP), harga jual, dan stok
                            awal.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                            <Label htmlFor="item-name">Nama Item</Label>
                            <Input
                                id="item-name"
                                value={form.data.name}
                                onChange={(e) =>
                                    form.setData('name', e.target.value)
                                }
                                required
                            />
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="grid gap-2">
                                <Label>Tipe Item</Label>
                                <Select
                                    value={form.data.item_type}
                                    onValueChange={(v) =>
                                        form.setData('item_type', v)
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="product">
                                            Produk (Stok)
                                        </SelectItem>
                                        <SelectItem value="service">
                                            Jasa (Non-Stok)
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="grid gap-2">
                                <Label>Kategori</Label>
                                <Select
                                    value={form.data.category_id}
                                    onValueChange={(v) =>
                                        form.setData('category_id', v)
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="none">
                                            Tanpa Kategori
                                        </SelectItem>
                                        {categories.map((cat) => (
                                            <SelectItem
                                                key={cat.id}
                                                value={String(cat.id)}
                                            >
                                                {cat.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-3">
                            <div className="grid gap-2">
                                <Label htmlFor="item-sku">SKU</Label>
                                <Input
                                    id="item-sku"
                                    value={form.data.sku}
                                    onChange={(e) =>
                                        form.setData('sku', e.target.value)
                                    }
                                    placeholder="Auto"
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="item-barcode">Barcode</Label>
                                <Input
                                    id="item-barcode"
                                    value={form.data.barcode}
                                    onChange={(e) =>
                                        form.setData('barcode', e.target.value)
                                    }
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="item-unit">Satuan</Label>
                                <Input
                                    id="item-unit"
                                    value={form.data.unit}
                                    onChange={(e) =>
                                        form.setData('unit', e.target.value)
                                    }
                                    required
                                />
                            </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="grid gap-2">
                                <Label htmlFor="item-cost">
                                    Harga Modal / HPP (Rp)
                                </Label>
                                <Input
                                    id="item-cost"
                                    type="number"
                                    min="0"
                                    value={form.data.cost_price}
                                    onChange={(e) =>
                                        form.setData(
                                            'cost_price',
                                            e.target.value,
                                        )
                                    }
                                    required
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="item-sell">
                                    Harga Jual (Rp)
                                </Label>
                                <Input
                                    id="item-sell"
                                    type="number"
                                    min="0"
                                    value={form.data.sell_price}
                                    onChange={(e) =>
                                        form.setData(
                                            'sell_price',
                                            e.target.value,
                                        )
                                    }
                                    required
                                />
                            </div>
                        </div>

                        {form.data.item_type === 'product' && (
                            <>
                                <label className="flex cursor-pointer items-center gap-2 text-sm">
                                    <Checkbox
                                        checked={form.data.track_stock}
                                        onCheckedChange={(checked) =>
                                            form.setData(
                                                'track_stock',
                                                checked === true,
                                            )
                                        }
                                    />
                                    <span>
                                        Lacak &amp; potong stok otomatis
                                    </span>
                                </label>

                                {form.data.track_stock && (
                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <div className="grid gap-2">
                                            <Label htmlFor="item-stock">
                                                Stok Saat Ini
                                            </Label>
                                            <Input
                                                id="item-stock"
                                                type="number"
                                                step="0.001"
                                                min="0"
                                                value={form.data.stock_qty}
                                                onChange={(e) =>
                                                    form.setData(
                                                        'stock_qty',
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                        </div>
                                        <div className="grid gap-2">
                                            <Label htmlFor="item-min-stock">
                                                Batas Stok Minimum
                                            </Label>
                                            <Input
                                                id="item-min-stock"
                                                type="number"
                                                step="0.001"
                                                min="0"
                                                value={form.data.min_stock}
                                                onChange={(e) =>
                                                    form.setData(
                                                        'min_stock',
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                        </div>
                                    </div>
                                )}
                            </>
                        )}
                    </div>

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                        >
                            Batal
                        </Button>
                        <Button type="submit">Simpan Item</Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
