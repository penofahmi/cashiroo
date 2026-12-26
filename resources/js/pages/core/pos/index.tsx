import { Head, Link, router } from '@inertiajs/react';
import {
    AlertTriangle,
    Banknote,
    Barcode,
    History,
    Minus,
    Plus,
    QrCode,
    Search,
    ShoppingCart,
    Split,
    Trash2,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import {
    type OutletReceiptMeta,
    type ReceiptData,
    ThermalReceiptDialog,
} from '@/components/pos/thermal-receipt-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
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
import { Separator } from '@/components/ui/separator';
import { useCashiroo } from '@/hooks/use-cashiroo';
import { formatQty, formatRupiah } from '@/lib/format';

type PosItem = {
    id: number;
    category_id: number | null;
    category_name: string | null;
    sku: string | null;
    barcode: string | null;
    name: string;
    item_type: 'product' | 'service' | string;
    unit: string;
    sell_price: number;
    stock_qty: number;
    track_stock: boolean;
    is_low_stock: boolean;
};

type CartLine = {
    item: PosItem;
    quantity: number;
    discount_amount: number;
};

type PaymentRow = {
    method: 'cash' | 'qris' | 'transfer' | 'other';
    amount: string;
    reference: string;
};

type PosIndexProps = {
    categories: { id: number; name: string; type: string }[];
    items: PosItem[];
    customers: { id: number; name: string; phone: string | null }[];
    activeShift: {
        id: number;
        shift_code: string;
        opened_at: string | null;
        opening_cash: number;
    } | null;
    outletReceipt: OutletReceiptMeta;
};

function getCsrfToken(): string {
    return (
        document
            .querySelector('meta[name="csrf-token"]')
            ?.getAttribute('content') ?? ''
    );
}

export default function PosIndex({
    categories,
    items,
    customers,
    activeShift,
    outletReceipt,
}: PosIndexProps) {
    const { hasPermission } = useCashiroo();
    const canDiscount = hasPermission('core.pos.discount');

    const [search, setSearch] = useState('');
    const [selectedCategory, setSelectedCategory] = useState<string>('all');
    const [cart, setCart] = useState<CartLine[]>([]);
    const [customerId, setCustomerId] = useState<string>('walk-in');
    const [orderDiscount, setOrderDiscount] = useState<string>('0');
    const [notes, setNotes] = useState('');

    const [checkoutOpen, setCheckoutOpen] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [payments, setPayments] = useState<PaymentRow[]>([
        { method: 'cash', amount: '', reference: '' },
    ]);
    const [receipt, setReceipt] = useState<ReceiptData | null>(null);

    const searchInputRef = useRef<HTMLInputElement>(null);

    const filteredItems = useMemo(() => {
        const q = search.trim().toLowerCase();

        return items.filter((item) => {
            if (
                selectedCategory !== 'all' &&
                String(item.category_id) !== selectedCategory
            ) {
                return false;
            }

            if (!q) {
                return true;
            }

            return (
                item.name.toLowerCase().includes(q) ||
                (item.sku?.toLowerCase().includes(q) ?? false) ||
                (item.barcode?.toLowerCase().includes(q) ?? false)
            );
        });
    }, [items, search, selectedCategory]);

    const addToCart = (item: PosItem) => {
        setCart((prev) => {
            const existing = prev.find((line) => line.item.id === item.id);

            if (existing) {
                return prev.map((line) =>
                    line.item.id === item.id
                        ? { ...line, quantity: line.quantity + 1 }
                        : line,
                );
            }

            return [...prev, { item, quantity: 1, discount_amount: 0 }];
        });
    };

    const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key !== 'Enter') {
            return;
        }

        const q = search.trim().toLowerCase();

        if (!q) {
            return;
        }

        const exact = items.find(
            (item) =>
                item.barcode?.toLowerCase() === q ||
                item.sku?.toLowerCase() === q,
        );

        const target = exact ?? (filteredItems.length === 1 ? filteredItems[0] : null);

        if (target) {
            e.preventDefault();
            addToCart(target);
            setSearch('');
            toast.success(`${target.name} ditambahkan ke keranjang.`);
        }
    };

    const updateQty = (itemId: number, delta: number) => {
        setCart((prev) =>
            prev
                .map((line) =>
                    line.item.id === itemId
                        ? {
                              ...line,
                              quantity: Math.max(0, line.quantity + delta),
                          }
                        : line,
                )
                .filter((line) => line.quantity > 0),
        );
    };

    const removeLine = (itemId: number) => {
        setCart((prev) => prev.filter((line) => line.item.id !== itemId));
    };

    const subtotal = useMemo(
        () =>
            cart.reduce(
                (sum, line) =>
                    sum +
                    Math.max(
                        0,
                        line.item.sell_price * line.quantity -
                            line.discount_amount,
                    ),
                0,
            ),
        [cart],
    );

    const parsedDiscount = canDiscount ? Math.max(0, Number(orderDiscount) || 0) : 0;
    const totalAmount = Math.max(0, subtotal - parsedDiscount);

    const totalPaid = useMemo(
        () =>
            payments.reduce(
                (sum, p) => sum + (Number(p.amount) || 0),
                0,
            ),
        [payments],
    );

    const changeAmount = Math.max(0, totalPaid - totalAmount);
    const remainingAmount = Math.max(0, totalAmount - totalPaid);

    const openCheckout = () => {
        if (cart.length === 0) {
            toast.error('Keranjang masih kosong.');

            return;
        }

        setPayments([
            { method: 'cash', amount: String(totalAmount), reference: '' },
        ]);
        setCheckoutOpen(true);
    };

    const addSplitPayment = () => {
        setPayments((prev) => [
            ...prev,
            {
                method: 'qris',
                amount: remainingAmount > 0 ? String(remainingAmount) : '',
                reference: '',
            },
        ]);
    };

    const submitCheckout = async () => {
        if (remainingAmount > 0) {
            toast.error('Jumlah pembayaran masih kurang dari total belanja.');

            return;
        }

        setSubmitting(true);

        try {
            const response = await fetch('/pos/checkout', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': getCsrfToken(),
                },
                body: JSON.stringify({
                    customer_id:
                        customerId === 'walk-in' ? null : Number(customerId),
                    discount_amount: parsedDiscount,
                    notes: notes.trim() || null,
                    items: cart.map((line) => ({
                        item_id: line.item.id,
                        quantity: line.quantity,
                        discount_amount: line.discount_amount,
                    })),
                    payments: payments
                        .filter((p) => (Number(p.amount) || 0) > 0)
                        .map((p) => ({
                            method: p.method,
                            amount: Number(p.amount),
                            reference: p.reference.trim() || null,
                        })),
                }),
            });

            const data = (await response.json()) as {
                message?: string;
                receipt?: ReceiptData;
            };

            if (!response.ok) {
                toast.error(data.message ?? 'Checkout gagal diproses.');

                return;
            }

            toast.success('Transaksi berhasil disimpan!');
            setCheckoutOpen(false);
            setCart([]);
            setOrderDiscount('0');
            setNotes('');
            setCustomerId('walk-in');

            if (data.receipt) {
                setReceipt(data.receipt);
            }

            router.reload({ only: ['items'] });
            setTimeout(() => searchInputRef.current?.focus(), 100);
        } catch {
            toast.error('Terjadi kendala saat menyimpan transaksi.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <>
            <Head title="Kasir (POS)" />

            <div className="flex flex-1 flex-col gap-4 p-4 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">
                            Kasir (POS)
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Scan barcode atau pilih item untuk transaksi cepat.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {activeShift ? (
                            <Badge variant="secondary" className="gap-1.5 py-1">
                                <span className="size-2 rounded-full bg-emerald-500" />
                                Shift Aktif: {activeShift.shift_code}
                            </Badge>
                        ) : (
                            <Button asChild variant="outline" size="sm">
                                <Link href="/shifts">
                                    <AlertTriangle className="mr-1.5 size-4 text-amber-500" />
                                    Buka Shift Kasir
                                </Link>
                            </Button>
                        )}
                        <Button asChild variant="outline" size="sm">
                            <Link href="/pos/history">
                                <History className="mr-1.5 size-4" />
                                Riwayat Nota
                            </Link>
                        </Button>
                    </div>
                </div>

                <div className="grid gap-4 lg:grid-cols-12">
                    {/* Katalog Produk / Jasa */}
                    <div className="space-y-4 lg:col-span-7 xl:col-span-8">
                        <div className="flex flex-col gap-2 sm:flex-row">
                            <div className="relative flex-1">
                                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    ref={searchInputRef}
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    onKeyDown={handleSearchKeyDown}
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
                                variant={
                                    selectedCategory === 'all'
                                        ? 'default'
                                        : 'outline'
                                }
                                onClick={() => setSelectedCategory('all')}
                            >
                                Semua ({items.length})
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
                                    onClick={() =>
                                        setSelectedCategory(String(cat.id))
                                    }
                                >
                                    {cat.name}
                                </Button>
                            ))}
                        </div>

                        {filteredItems.length === 0 ? (
                            <Card className="border-dashed">
                                <CardContent className="py-12 text-center text-sm text-muted-foreground">
                                    Item tidak ditemukan. Tambah produk atau
                                    jasa di menu{' '}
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
                                {filteredItems.map((item) => (
                                    <button
                                        key={item.id}
                                        type="button"
                                        onClick={() => addToCart(item)}
                                        className="flex cursor-pointer flex-col justify-between gap-2 rounded-xl border bg-card p-3.5 text-left transition hover:border-primary/60 hover:bg-accent/40"
                                    >
                                        <div className="space-y-1">
                                            <div className="flex items-start justify-between gap-2">
                                                <p className="line-clamp-2 text-sm font-semibold">
                                                    {item.name}
                                                </p>
                                                <Badge
                                                    variant={
                                                        item.item_type ===
                                                        'service'
                                                            ? 'secondary'
                                                            : 'outline'
                                                    }
                                                    className="shrink-0 text-[10px]"
                                                >
                                                    {item.item_type ===
                                                    'service'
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
                                                    Stok:{' '}
                                                    {formatQty(item.stock_qty)}
                                                </span>
                                            )}
                                        </div>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Keranjang Belanja */}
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
                                        onClick={() => setCart([])}
                                    >
                                        Kosongkan
                                    </Button>
                                )}
                            </div>
                        </CardHeader>

                        <CardContent className="space-y-4">
                            <div className="grid gap-1.5">
                                <Label className="text-xs">Pelanggan</Label>
                                <Select
                                    value={customerId}
                                    onValueChange={setCustomerId}
                                >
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
                                    Belum ada item dipilih. Klik produk/jasa di
                                    kiri atau scan barcode.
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
                                                    {formatRupiah(
                                                        line.item.sell_price,
                                                    )}{' '}
                                                    / {line.item.unit}
                                                </p>
                                            </div>

                                            <div className="flex items-center gap-1">
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="icon"
                                                    className="size-7"
                                                    onClick={() =>
                                                        updateQty(
                                                            line.item.id,
                                                            -1,
                                                        )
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
                                                        updateQty(
                                                            line.item.id,
                                                            1,
                                                        )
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
                                                        removeLine(line.item.id)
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
                                    <Label
                                        htmlFor="order-discount"
                                        className="text-xs"
                                    >
                                        Diskon Nota (Rp)
                                    </Label>
                                    <Input
                                        id="order-discount"
                                        type="number"
                                        min="0"
                                        value={orderDiscount}
                                        onChange={(e) =>
                                            setOrderDiscount(e.target.value)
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
                                        <span>
                                            -{formatRupiah(parsedDiscount)}
                                        </span>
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
                                onClick={openCheckout}
                            >
                                <Banknote className="mr-2 size-4" />
                                Bayar {formatRupiah(totalAmount)}
                            </Button>
                        </CardContent>
                    </Card>
                </div>

                {/* Modal Pembayaran (Single & Split Payment) */}
                <Dialog open={checkoutOpen} onOpenChange={setCheckoutOpen}>
                    <DialogContent className="sm:max-w-lg">
                        <DialogHeader>
                            <DialogTitle>Pembayaran Kasir</DialogTitle>
                            <DialogDescription>
                                Total tagihan:{' '}
                                <span className="font-semibold text-foreground">
                                    {formatRupiah(totalAmount)}
                                </span>
                            </DialogDescription>
                        </DialogHeader>

                        <div className="space-y-4 py-2">
                            <div className="flex flex-wrap gap-1.5">
                                {[
                                    totalAmount,
                                    Math.ceil(totalAmount / 10000) * 10000,
                                    50000,
                                    100000,
                                ]
                                    .filter((v, i, arr) => v > 0 && arr.indexOf(v) === i)
                                    .map((amount) => (
                                        <Button
                                            key={amount}
                                            type="button"
                                            size="sm"
                                            variant="outline"
                                            onClick={() =>
                                                setPayments([
                                                    {
                                                        method: 'cash',
                                                        amount: String(amount),
                                                        reference: '',
                                                    },
                                                ])
                                            }
                                        >
                                            {amount === totalAmount
                                                ? 'Uang Pas'
                                                : formatRupiah(amount)}
                                        </Button>
                                    ))}
                            </div>

                            <div className="space-y-3">
                                {payments.map((payment, index) => (
                                    <div
                                        key={index}
                                        className="grid gap-2 rounded-lg border p-3 sm:grid-cols-12"
                                    >
                                        <div className="sm:col-span-4">
                                            <Label className="text-xs">
                                                Metode
                                            </Label>
                                            <Select
                                                value={payment.method}
                                                onValueChange={(value) =>
                                                    setPayments((prev) =>
                                                        prev.map((row, idx) =>
                                                            idx === index
                                                                ? {
                                                                      ...row,
                                                                      method: value as PaymentRow['method'],
                                                                  }
                                                                : row,
                                                        ),
                                                    )
                                                }
                                            >
                                                <SelectTrigger className="mt-1 h-9">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="cash">
                                                        Tunai
                                                    </SelectItem>
                                                    <SelectItem value="qris">
                                                        QRIS
                                                    </SelectItem>
                                                    <SelectItem value="transfer">
                                                        Transfer Bank
                                                    </SelectItem>
                                                    <SelectItem value="other">
                                                        Lainnya
                                                    </SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>

                                        <div className="sm:col-span-4">
                                            <Label className="text-xs">
                                                Nominal (Rp)
                                            </Label>
                                            <Input
                                                type="number"
                                                min="0"
                                                className="mt-1 h-9"
                                                value={payment.amount}
                                                onChange={(e) =>
                                                    setPayments((prev) =>
                                                        prev.map((row, idx) =>
                                                            idx === index
                                                                ? {
                                                                      ...row,
                                                                      amount: e
                                                                          .target
                                                                          .value,
                                                                  }
                                                                : row,
                                                        ),
                                                    )
                                                }
                                            />
                                        </div>

                                        <div className="sm:col-span-4">
                                            <Label className="text-xs">
                                                Ref / Catatan
                                            </Label>
                                            <div className="mt-1 flex gap-1">
                                                <Input
                                                    className="h-9"
                                                    placeholder="Opsional"
                                                    value={payment.reference}
                                                    onChange={(e) =>
                                                        setPayments((prev) =>
                                                            prev.map(
                                                                (row, idx) =>
                                                                    idx ===
                                                                    index
                                                                        ? {
                                                                              ...row,
                                                                              reference:
                                                                                  e
                                                                                      .target
                                                                                      .value,
                                                                          }
                                                                        : row,
                                                            ),
                                                        )
                                                    }
                                                />
                                                {payments.length > 1 && (
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="icon"
                                                        className="size-9 text-destructive"
                                                        onClick={() =>
                                                            setPayments(
                                                                (prev) =>
                                                                    prev.filter(
                                                                        (
                                                                            _,
                                                                            idx,
                                                                        ) =>
                                                                            idx !==
                                                                            index,
                                                                    ),
                                                            )
                                                        }
                                                    >
                                                        <Trash2 className="size-4" />
                                                    </Button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={addSplitPayment}
                            >
                                <Split className="mr-1.5 size-3.5" />
                                Tambah Split Payment (QRIS / Transfer)
                            </Button>

                            <div className="grid gap-1.5">
                                <Label className="text-xs">
                                    Catatan Transaksi (opsional)
                                </Label>
                                <Input
                                    value={notes}
                                    onChange={(e) => setNotes(e.target.value)}
                                    placeholder="Catatan singkat nota..."
                                />
                            </div>

                            <div className="space-y-1 rounded-lg bg-muted/50 p-3 text-sm">
                                <div className="flex justify-between">
                                    <span>Total Dibayar</span>
                                    <span className="font-semibold">
                                        {formatRupiah(totalPaid)}
                                    </span>
                                </div>
                                {remainingAmount > 0 ? (
                                    <div className="flex justify-between text-destructive">
                                        <span>Kurang Bayar</span>
                                        <span className="font-bold">
                                            {formatRupiah(remainingAmount)}
                                        </span>
                                    </div>
                                ) : (
                                    <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                                        <span>Kembalian</span>
                                        <span className="font-bold">
                                            {formatRupiah(changeAmount)}
                                        </span>
                                    </div>
                                )}
                            </div>
                        </div>

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setCheckoutOpen(false)}
                            >
                                Batal
                            </Button>
                            <Button
                                type="button"
                                disabled={submitting || remainingAmount > 0}
                                onClick={() => void submitCheckout()}
                            >
                                <QrCode className="mr-2 size-4" />
                                Selesaikan Transaksi
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>

                <ThermalReceiptDialog
                    receipt={receipt}
                    outlet={outletReceipt}
                    onClose={() => setReceipt(null)}
                />
            </div>
        </>
    );
}

PosIndex.layout = {
    breadcrumbs: [
        {
            title: 'Kasir (POS)',
            href: '/pos',
        },
    ],
};
