import { Banknote, Minus, Plus, ShoppingCart, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { formatQty, formatRupiah } from '@/lib/format';
import type { CartLine, ContactRecord } from '@/types';

type PosCartPanelProps = {
    cart: CartLine[];
    customers: ContactRecord[];
    customerId: string;
    onCustomerChange: (value: string) => void;
    canDiscount: boolean;
    orderDiscount: string;
    onOrderDiscountChange: (value: string) => void;
    subtotal: number;
    parsedDiscount: number;
    totalAmount: number;
    onUpdateQty: (itemId: number, delta: number) => void;
    onRemoveLine: (itemId: number) => void;
    onClearCart: () => void;
    onCheckoutClick: () => void;
};

export function PosCartPanel({
    cart,
    customers,
    customerId,
    onCustomerChange,
    canDiscount,
    orderDiscount,
    onOrderDiscountChange,
    subtotal,
    parsedDiscount,
    totalAmount,
    onUpdateQty,
    onRemoveLine,
    onClearCart,
    onCheckoutClick,
}: PosCartPanelProps) {
    return (
        <Card className="flex h-fit flex-col lg:col-span-5 xl:col-span-4">
            <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2 text-base">
                        <ShoppingCart className="size-4 text-primary" />
                        Keranjang ({cart.length})
                    </CardTitle>
                    {cart.length > 0 && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-7 text-xs text-destructive"
                            onClick={onClearCart}
                        >
                            Kosongkan
                        </Button>
                    )}
                </div>
            </CardHeader>

            <CardContent className="space-y-4">
                <div className="grid gap-1.5">
                    <Label className="text-xs">Pelanggan</Label>
                    <Select value={customerId} onValueChange={onCustomerChange}>
                        <SelectTrigger className="h-9">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="walk-in">
                                Pelanggan Umum (Walk-in)
                            </SelectItem>
                            {customers.map((customer) => (
                                <SelectItem
                                    key={customer.id}
                                    value={String(customer.id)}
                                >
                                    {customer.name}
                                    {customer.phone
                                        ? ` (${customer.phone})`
                                        : ''}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                <Separator />

                {cart.length === 0 ? (
                    <div className="rounded-lg border border-dashed py-10 text-center text-xs text-muted-foreground">
                        Belum ada item dipilih. Klik produk/jasa di kiri atau
                        scan barcode.
                    </div>
                ) : (
                    <div className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
                        {cart.map((line) => (
                            <div
                                key={line.item.id}
                                className="flex items-center justify-between gap-2 rounded-lg border p-2.5"
                            >
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-medium">
                                        {line.item.name}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        {formatRupiah(line.item.sell_price)} /{' '}
                                        {line.item.unit}
                                    </p>
                                </div>

                                <div className="flex items-center gap-1">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="icon"
                                        className="size-7"
                                        onClick={() =>
                                            onUpdateQty(line.item.id, -1)
                                        }
                                    >
                                        <Minus className="size-3" />
                                    </Button>
                                    <span className="w-8 text-center text-xs font-semibold">
                                        {formatQty(line.quantity)}
                                    </span>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="icon"
                                        className="size-7"
                                        onClick={() =>
                                            onUpdateQty(line.item.id, 1)
                                        }
                                    >
                                        <Plus className="size-3" />
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        className="size-7 text-destructive"
                                        onClick={() =>
                                            onRemoveLine(line.item.id)
                                        }
                                    >
                                        <Trash2 className="size-3.5" />
                                    </Button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                <Separator />

                {canDiscount && (
                    <div className="grid gap-1.5">
                        <Label htmlFor="order-discount" className="text-xs">
                            Diskon Nota (Rp)
                        </Label>
                        <Input
                            id="order-discount"
                            type="number"
                            min="0"
                            value={orderDiscount}
                            onChange={(e) =>
                                onOrderDiscountChange(e.target.value)
                            }
                            className="h-9"
                        />
                    </div>
                )}

                <div className="space-y-1.5 text-sm">
                    <div className="flex justify-between text-muted-foreground">
                        <span>Subtotal</span>
                        <span>{formatRupiah(subtotal)}</span>
                    </div>
                    {parsedDiscount > 0 && (
                        <div className="flex justify-between text-destructive">
                            <span>Diskon</span>
                            <span>-{formatRupiah(parsedDiscount)}</span>
                        </div>
                    )}
                    <div className="flex justify-between text-lg font-bold">
                        <span>Total Bayar</span>
                        <span>{formatRupiah(totalAmount)}</span>
                    </div>
                </div>

                <Button
                    type="button"
                    size="lg"
                    className="w-full"
                    disabled={cart.length === 0}
                    onClick={onCheckoutClick}
                >
                    <Banknote className="mr-2 size-4" />
                    Bayar {formatRupiah(totalAmount)}
                </Button>
            </CardContent>
        </Card>
    );
}
