import { Head, router } from '@inertiajs/react';
import { Trash2 } from 'lucide-react';
import { PageHeader } from '@/components/common/page-header';
import { RetailUnitFormCard } from '@/components/retail/retail-unit-form-card';
import { RetailWholesaleFormCard } from '@/components/retail/retail-wholesale-form-card';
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
import type { RetailProductPricing } from '@/types';

export default function RetailPricingPage({
    products,
}: {
    products: RetailProductPricing[];
}) {
    return (
        <>
            <Head title="Multi-Satuan & Harga Grosir" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Multi-Satuan & Harga Grosir"
                    description="Atur konversi satuan (dus/renteng/pak) dan harga bertingkat grosir untuk kasir kelontong."
                />

                <div className="grid gap-6 lg:grid-cols-3">
                    <div className="space-y-4">
                        <RetailUnitFormCard products={products} />
                        <RetailWholesaleFormCard products={products} />
                    </div>

                    <Card className="lg:col-span-2">
                        <CardHeader>
                            <CardTitle className="text-base">
                                Konfigurasi Satuan &amp; Grosir Produk (
                                {products.length})
                            </CardTitle>
                            <CardDescription>
                                Perubahan otomatis aktif di layar Kasir (POS).
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            {products.map((product) => (
                                <div
                                    key={product.id}
                                    className="space-y-2.5 rounded-lg border p-3.5 text-xs"
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <div>
                                            <p className="text-sm font-semibold">
                                                {product.name}
                                            </p>
                                            <p className="text-muted-foreground">
                                                Satuan dasar: {product.unit} ·
                                                Harga ecer:{' '}
                                                {formatRupiah(
                                                    product.sell_price,
                                                )}{' '}
                                                · Stok:{' '}
                                                {formatQty(product.stock_qty)}{' '}
                                                {product.unit}
                                            </p>
                                        </div>
                                        {product.sku && (
                                            <Badge variant="outline">
                                                {product.sku}
                                            </Badge>
                                        )}
                                    </div>

                                    {product.units.length > 0 && (
                                        <div className="space-y-1">
                                            <p className="font-medium text-muted-foreground">
                                                Satuan Konversi:
                                            </p>
                                            <div className="flex flex-wrap gap-1.5">
                                                {product.units.map((u) => (
                                                    <div
                                                        key={u.id}
                                                        className="inline-flex items-center gap-1.5 rounded-md border bg-muted/40 px-2 py-1"
                                                    >
                                                        <span>
                                                            <strong>
                                                                {u.unit_name}
                                                            </strong>{' '}
                                                            (=
                                                            {formatQty(
                                                                u.conversion_qty,
                                                            )}{' '}
                                                            {product.unit}) ·{' '}
                                                            {formatRupiah(
                                                                u.sell_price,
                                                            )}
                                                            {u.barcode
                                                                ? ` · ${u.barcode}`
                                                                : ''}
                                                        </span>
                                                        <Button
                                                            type="button"
                                                            variant="ghost"
                                                            size="icon"
                                                            className="size-5 text-destructive"
                                                            onClick={() =>
                                                                router.delete(
                                                                    `/modules/retail/units/${u.id}`,
                                                                    {
                                                                        preserveScroll: true,
                                                                    },
                                                                )
                                                            }
                                                        >
                                                            <Trash2 className="size-3" />
                                                        </Button>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {product.wholesale_tiers.length > 0 && (
                                        <div className="space-y-1">
                                            <p className="font-medium text-muted-foreground">
                                                Harga Grosir:
                                            </p>
                                            <div className="flex flex-wrap gap-1.5">
                                                {product.wholesale_tiers.map(
                                                    (tier) => (
                                                        <div
                                                            key={tier.id}
                                                            className="inline-flex items-center gap-1.5 rounded-md border border-primary/30 bg-primary/5 px-2 py-1"
                                                        >
                                                            <span>
                                                                Min{' '}
                                                                <strong>
                                                                    {formatQty(
                                                                        tier.min_qty,
                                                                    )}
                                                                </strong>{' '}
                                                                {product.unit} →{' '}
                                                                {formatRupiah(
                                                                    tier.unit_price,
                                                                )}
                                                            </span>
                                                            <Button
                                                                type="button"
                                                                variant="ghost"
                                                                size="icon"
                                                                className="size-5 text-destructive"
                                                                onClick={() =>
                                                                    router.delete(
                                                                        `/modules/retail/tiers/${tier.id}`,
                                                                        {
                                                                            preserveScroll: true,
                                                                        },
                                                                    )
                                                                }
                                                            >
                                                                <Trash2 className="size-3" />
                                                            </Button>
                                                        </div>
                                                    ),
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </>
    );
}

RetailPricingPage.layout = {
    breadcrumbs: [
        { title: 'Multi-Satuan & Grosir', href: '/modules/retail/pricing' },
    ],
};
