import { router } from '@inertiajs/react';
import { AlertTriangle, Package, Pencil, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { formatQty, formatRupiah } from '@/lib/format';
import type { CatalogItem } from '@/types';

export function CatalogItemsCard({
    items,
    onEdit,
}: {
    items: CatalogItem[];
    onEdit: (item: CatalogItem) => void;
}) {
    return (
        <Card className="lg:col-span-2">
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                    <Package className="size-4 text-primary" />
                    Daftar Item ({items.length})
                </CardTitle>
                <CardDescription>
                    Harga modal (HPP), harga jual, dan pemantauan stok minimum.
                </CardDescription>
            </CardHeader>
            <CardContent>
                {items.length === 0 ? (
                    <div className="rounded-lg border border-dashed py-10 text-center text-sm text-muted-foreground">
                        Belum ada item. Klik Tambah Produk / Jasa untuk memulai.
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
                                                item.item_type === 'service'
                                                    ? 'secondary'
                                                    : 'outline'
                                            }
                                        >
                                            {item.item_type === 'service'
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
                                        · HPP: {formatRupiah(item.cost_price)} ·
                                        Jual:{' '}
                                        <strong className="text-foreground">
                                            {formatRupiah(item.sell_price)}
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
                                        onClick={() => onEdit(item)}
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
                                                    { preserveScroll: true },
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
    );
}
