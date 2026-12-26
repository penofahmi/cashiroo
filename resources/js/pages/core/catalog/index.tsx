import { Head, router, useForm } from '@inertiajs/react';
import {
    AlertTriangle,
    FolderPlus,
    Package,
    Pencil,
    Plus,
    Trash2,
} from 'lucide-react';
import { useState } from 'react';
import InputError from '@/components/input-error';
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
import { formatQty, formatRupiah } from '@/lib/format';

type CategoryRow = {
    id: number;
    name: string;
    slug: string;
    type: string;
    items_count: number;
};

type ItemRow = {
    id: number;
    category_id: number | null;
    category_name: string | null;
    sku: string | null;
    barcode: string | null;
    name: string;
    item_type: 'product' | 'service' | string;
    unit: string;
    cost_price: number;
    sell_price: number;
    stock_qty: number;
    min_stock: number;
    track_stock: boolean;
    is_active: boolean;
    is_low_stock: boolean;
};

export default function CatalogIndex({
    categories,
    items,
}: {
    categories: CategoryRow[];
    items: ItemRow[];
}) {
    const [itemModalOpen, setItemModalOpen] = useState(false);
    const [editingItem, setEditingItem] = useState<ItemRow | null>(null);

    const catForm = useForm({
        name: '',
        type: 'all',
    });

    const itemForm = useForm({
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

    const openCreateItem = () => {
        setEditingItem(null);
        itemForm.reset();
        itemForm.setData({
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
        setItemModalOpen(true);
    };

    const openEditItem = (item: ItemRow) => {
        setEditingItem(item);
        itemForm.setData({
            category_id: item.category_id ? String(item.category_id) : 'none',
            name: item.name,
            sku: item.sku ?? '',
            barcode: item.barcode ?? '',
            item_type: item.item_type,
            unit: item.unit,
            cost_price: String(item.cost_price),
            sell_price: String(item.sell_price),
            stock_qty: String(item.stock_qty),
            min_stock: String(item.min_stock),
            track_stock: item.track_stock,
            is_active: item.is_active,
        });
        setItemModalOpen(true);
    };

    const submitCategory = (e: React.FormEvent) => {
        e.preventDefault();
        catForm.post('/catalog/categories', {
            preserveScroll: true,
            onSuccess: () => catForm.reset('name'),
        });
    };

    const submitItem = (e: React.FormEvent) => {
        e.preventDefault();

        const payload = {
            ...itemForm.data,
            category_id:
                itemForm.data.category_id === 'none'
                    ? null
                    : Number(itemForm.data.category_id),
        };

        if (editingItem) {
            router.put(`/catalog/items/${editingItem.id}`, payload, {
                preserveScroll: true,
                onSuccess: () => setItemModalOpen(false),
            });
        } else {
            router.post('/catalog/items', payload, {
                preserveScroll: true,
                onSuccess: () => setItemModalOpen(false),
            });
        }
    };

    return (
        <>
            <Head title="Katalog Produk & Jasa" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">
                            Katalog Produk &amp; Jasa
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Kelola barang dagangan (potong stok) maupun layanan
                            jasa (tanpa stok) per outlet.
                        </p>
                    </div>
                    <Button onClick={openCreateItem}>
                        <Plus className="mr-2 size-4" />
                        Tambah Produk / Jasa
                    </Button>
                </div>

                <div className="grid gap-6 lg:grid-cols-3">
                    <Card className="lg:col-span-2">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <Package className="size-4 text-primary" />
                                Daftar Item ({items.length})
                            </CardTitle>
                            <CardDescription>
                                Harga modal (HPP), harga jual, dan pemantauan
                                stok minimum.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {items.length === 0 ? (
                                <div className="rounded-lg border border-dashed py-10 text-center text-sm text-muted-foreground">
                                    Belum ada item. Klik Tambah Produk / Jasa
                                    untuk memulai.
                                </div>
                            ) : (
                                <div className="space-y-2.5">
                                    {items.map((item) => (
                                        <div
                                            key={item.id}
                                            className="flex flex-col justify-between gap-3 rounded-lg border p-3 sm:flex-row sm:items-center"
                                        >
                                            <div className="space-y-1">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span className="text-sm font-semibold">
                                                        {item.name}
                                                    </span>
                                                    <Badge
                                                        variant={
                                                            item.item_type ===
                                                            'service'
                                                                ? 'secondary'
                                                                : 'outline'
                                                        }
                                                    >
                                                        {item.item_type ===
                                                        'service'
                                                            ? 'Jasa'
                                                            : 'Produk'}
                                                    </Badge>
                                                    {item.category_name && (
                                                        <Badge variant="outline">
                                                            {item.category_name}
                                                        </Badge>
                                                    )}
                                                    {item.is_low_stock && (
                                                        <Badge
                                                            variant="destructive"
                                                            className="gap-1"
                                                        >
                                                            <AlertTriangle className="size-3" />
                                                            Stok Menipis
                                                        </Badge>
                                                    )}
                                                </div>
                                                <p className="text-xs text-muted-foreground">
                                                    SKU: {item.sku ?? '-'}
                                                    {item.barcode
                                                        ? ` · Barcode: ${item.barcode}`
                                                        : ''}{' '}
                                                    · HPP:{' '}
                                                    {formatRupiah(
                                                        item.cost_price,
                                                    )}{' '}
                                                    · Jual:{' '}
                                                    <strong className="text-foreground">
                                                        {formatRupiah(
                                                            item.sell_price,
                                                        )}
                                                    </strong>
                                                    /{item.unit}
                                                    {item.track_stock &&
                                                        ` · Stok: ${formatQty(item.stock_qty)} ${item.unit}`}
                                                </p>
                                            </div>

                                            <div className="flex gap-1.5">
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() =>
                                                        openEditItem(item)
                                                    }
                                                >
                                                    <Pencil className="mr-1.5 size-3.5" />
                                                    Edit
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="size-8 text-destructive"
                                                    onClick={() => {
                                                        if (
                                                            window.confirm(
                                                                `Hapus item "${item.name}"?`,
                                                            )
                                                        ) {
                                                            router.delete(
                                                                `/catalog/items/${item.id}`,
                                                                {
                                                                    preserveScroll: true,
                                                                },
                                                            );
                                                        }
                                                    }}
                                                >
                                                    <Trash2 className="size-4" />
                                                </Button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    <Card className="h-fit">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <FolderPlus className="size-4 text-primary" />
                                Kategori ({categories.length})
                            </CardTitle>
                            <CardDescription>
                                Kelompokkan item agar cepat dicari di kasir.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <form onSubmit={submitCategory} className="space-y-3">
                                <div className="grid gap-1.5">
                                    <Label htmlFor="cat-name">
                                        Nama Kategori
                                    </Label>
                                    <Input
                                        id="cat-name"
                                        value={catForm.data.name}
                                        onChange={(e) =>
                                            catForm.setData(
                                                'name',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="Contoh: Minuman Dingin / Oli Mesin"
                                        required
                                    />
                                    <InputError message={catForm.errors.name} />
                                </div>
                                <div className="grid gap-1.5">
                                    <Label>Tipe</Label>
                                    <Select
                                        value={catForm.data.type}
                                        onValueChange={(v) =>
                                            catForm.setData('type', v)
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">
                                                Semua
                                            </SelectItem>
                                            <SelectItem value="product">
                                                Produk Fisik
                                            </SelectItem>
                                            <SelectItem value="service">
                                                Layanan / Jasa
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <Button
                                    type="submit"
                                    size="sm"
                                    className="w-full"
                                    disabled={catForm.processing}
                                >
                                    Tambah Kategori
                                </Button>
                            </form>

                            <div className="space-y-2">
                                {categories.map((cat) => (
                                    <div
                                        key={cat.id}
                                        className="flex items-center justify-between rounded-md border px-3 py-2 text-xs"
                                    >
                                        <div>
                                            <p className="font-medium">
                                                {cat.name}
                                            </p>
                                            <p className="text-muted-foreground">
                                                {cat.items_count} item
                                            </p>
                                        </div>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            className="size-7 text-destructive"
                                            onClick={() =>
                                                router.delete(
                                                    `/catalog/categories/${cat.id}`,
                                                    { preserveScroll: true },
                                                )
                                            }
                                        >
                                            <Trash2 className="size-3.5" />
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <Dialog open={itemModalOpen} onOpenChange={setItemModalOpen}>
                    <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
                        <form onSubmit={submitItem}>
                            <DialogHeader>
                                <DialogTitle>
                                    {editingItem
                                        ? `Edit Item: ${editingItem.name}`
                                        : 'Tambah Produk / Jasa'}
                                </DialogTitle>
                                <DialogDescription>
                                    Isi detail harga modal (HPP), harga jual,
                                    dan stok awal.
                                </DialogDescription>
                            </DialogHeader>

                            <div className="grid gap-4 py-4">
                                <div className="grid gap-2">
                                    <Label htmlFor="item-name">Nama Item</Label>
                                    <Input
                                        id="item-name"
                                        value={itemForm.data.name}
                                        onChange={(e) =>
                                            itemForm.setData(
                                                'name',
                                                e.target.value,
                                            )
                                        }
                                        required
                                    />
                                </div>

                                <div className="grid gap-4 sm:grid-cols-2">
                                    <div className="grid gap-2">
                                        <Label>Tipe Item</Label>
                                        <Select
                                            value={itemForm.data.item_type}
                                            onValueChange={(v) =>
                                                itemForm.setData('item_type', v)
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
                                            value={itemForm.data.category_id}
                                            onValueChange={(v) =>
                                                itemForm.setData(
                                                    'category_id',
                                                    v,
                                                )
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
                                            value={itemForm.data.sku}
                                            onChange={(e) =>
                                                itemForm.setData(
                                                    'sku',
                                                    e.target.value,
                                                )
                                            }
                                            placeholder="Auto"
                                        />
                                    </div>
                                    <div className="grid gap-2">
                                        <Label htmlFor="item-barcode">
                                            Barcode
                                        </Label>
                                        <Input
                                            id="item-barcode"
                                            value={itemForm.data.barcode}
                                            onChange={(e) =>
                                                itemForm.setData(
                                                    'barcode',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                    </div>
                                    <div className="grid gap-2">
                                        <Label htmlFor="item-unit">Satuan</Label>
                                        <Input
                                            id="item-unit"
                                            value={itemForm.data.unit}
                                            onChange={(e) =>
                                                itemForm.setData(
                                                    'unit',
                                                    e.target.value,
                                                )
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
                                            value={itemForm.data.cost_price}
                                            onChange={(e) =>
                                                itemForm.setData(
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
                                            value={itemForm.data.sell_price}
                                            onChange={(e) =>
                                                itemForm.setData(
                                                    'sell_price',
                                                    e.target.value,
                                                )
                                            }
                                            required
                                        />
                                    </div>
                                </div>

                                {itemForm.data.item_type === 'product' && (
                                    <>
                                        <label className="flex cursor-pointer items-center gap-2 text-sm">
                                            <Checkbox
                                                checked={
                                                    itemForm.data.track_stock
                                                }
                                                onCheckedChange={(checked) =>
                                                    itemForm.setData(
                                                        'track_stock',
                                                        checked === true,
                                                    )
                                                }
                                            />
                                            <span>
                                                Lacak &amp; potong stok otomatis
                                            </span>
                                        </label>

                                        {itemForm.data.track_stock && (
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
                                                        value={
                                                            itemForm.data
                                                                .stock_qty
                                                        }
                                                        onChange={(e) =>
                                                            itemForm.setData(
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
                                                        value={
                                                            itemForm.data
                                                                .min_stock
                                                        }
                                                        onChange={(e) =>
                                                            itemForm.setData(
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
                                    onClick={() => setItemModalOpen(false)}
                                >
                                    Batal
                                </Button>
                                <Button type="submit">Simpan Item</Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                </Dialog>
            </div>
        </>
    );
}

CatalogIndex.layout = {
    breadcrumbs: [
        { title: 'Katalog Produk & Jasa', href: '/catalog' },
    ],
};
