import { Link } from '@inertiajs/react';
import { Barcode, Search } from 'lucide-react';
import type { RefObject } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { formatQty, formatRupiah } from '@/lib/format';
import type { CategoryOption, PosItem } from '@/types';

type PosCatalogGridProps = {
    categories: CategoryOption[];
    items: PosItem[];
    totalItemsCount: number;
    search: string;
    onSearchChange: (value: string) => void;
    onSearchKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void;
    searchInputRef: RefObject<HTMLInputElement | null>;
    selectedCategory: string;
    onSelectCategory: (categoryId: string) => void;
    onAddItem: (item: PosItem) => void;
};

export function PosCatalogGrid({
    categories,
    items,
    totalItemsCount,
    search,
    onSearchChange,
    onSearchKeyDown,
    searchInputRef,
    selectedCategory,
    onSelectCategory,
    onAddItem,
}: PosCatalogGridProps) {
    return (
        <div className="space-y-4 lg:col-span-7 xl:col-span-8">
            <div className="flex flex-col gap-2 sm:flex-row">
                <div className="relative flex-1">
                    <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        ref={searchInputRef}
                        value={search}
                        onChange={(e) => onSearchChange(e.target.value)}
                        onKeyDown={onSearchKeyDown}
                        placeholder="Cari nama item, SKU, atau scan barcode lalu Enter..."
                        className="pl-9"
                        autoFocus
                    />
                </div>
                <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => searchInputRef.current?.focus()}
                    title="Fokus ke input barcode"
                >
                    <Barcode className="size-4" />
                </Button>
            </div>

            <div className="flex flex-wrap gap-1.5">
                <Button
                    type="button"
                    size="sm"
                    variant={selectedCategory === 'all' ? 'default' : 'outline'}
                    onClick={() => onSelectCategory('all')}
                >
                    Semua ({totalItemsCount})
                </Button>
                {categories.map((cat) => (
                    <Button
                        key={cat.id}
                        type="button"
                        size="sm"
                        variant={
                            selectedCategory === String(cat.id)
                                ? 'default'
                                : 'outline'
                        }
                        onClick={() => onSelectCategory(String(cat.id))}
                    >
                        {cat.name}
                    </Button>
                ))}
            </div>

            {items.length === 0 ? (
                <Card className="border-dashed">
                    <CardContent className="py-12 text-center text-sm text-muted-foreground">
                        Item tidak ditemukan. Tambah produk atau jasa di menu{' '}
                        <Link
                            href="/catalog"
                            className="font-medium text-primary underline"
                        >
                            Katalog Produk &amp; Jasa
                        </Link>
                        .
                    </CardContent>
                </Card>
            ) : (
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {items.map((item) => (
                        <button
                            key={item.id}
                            type="button"
                            onClick={() => onAddItem(item)}
                            className="flex cursor-pointer flex-col justify-between gap-2 rounded-xl border bg-card p-3.5 text-left transition hover:border-primary/60 hover:bg-accent/40"
                        >
                            <div className="space-y-1">
                                <div className="flex items-start justify-between gap-2">
                                    <p className="line-clamp-2 text-sm font-semibold">
                                        {item.name}
                                    </p>
                                    <Badge
                                        variant={
                                            item.item_type === 'service'
                                                ? 'secondary'
                                                : 'outline'
                                        }
                                        className="shrink-0 text-[10px]"
                                    >
                                        {item.item_type === 'service'
                                            ? 'Jasa'
                                            : item.unit}
                                    </Badge>
                                </div>
                                {item.sku && (
                                    <p className="font-mono text-[11px] text-muted-foreground">
                                        {item.sku}
                                        {item.barcode
                                            ? ` · ${item.barcode}`
                                            : ''}
                                    </p>
                                )}
                            </div>

                            <div className="flex items-end justify-between pt-1">
                                <span className="text-base font-bold text-primary">
                                    {formatRupiah(item.sell_price)}
                                </span>
                                {item.track_stock && (
                                    <span
                                        className={`text-xs ${
                                            item.is_low_stock
                                                ? 'font-semibold text-amber-600 dark:text-amber-400'
                                                : 'text-muted-foreground'
                                        }`}
                                    >
                                        Stok: {formatQty(item.stock_qty)}
                                    </span>
                                )}
                            </div>
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}
