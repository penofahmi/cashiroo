import { Head, Link, router } from '@inertiajs/react';
import { AlertTriangle, Armchair, History, Receipt } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/common/page-header';
import { PosCartPanel } from '@/components/pos/pos-cart-panel';
import { PosCatalogGrid } from '@/components/pos/pos-catalog-grid';
import { PosCheckoutDialog } from '@/components/pos/pos-checkout-dialog';
import { ThermalReceiptDialog } from '@/components/pos/thermal-receipt-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { useCashiroo } from '@/hooks/use-cashiroo';
import { usePosCart } from '@/hooks/use-pos-cart';
import { getCsrfToken } from '@/lib/csrf';
import type {
    ActiveShiftSummary,
    CategoryOption,
    ContactRecord,
    FnbOrderType,
    FnbTableOption,
    OutletReceiptMeta,
    PosItem,
    ReceiptData,
} from '@/types';

type PosIndexProps = {
    categories: CategoryOption[];
    items: PosItem[];
    customers: ContactRecord[];
    activeShift: ActiveShiftSummary | null;
    fnbTables?: FnbTableOption[];
    openBillsCount?: number;
    outletReceipt: OutletReceiptMeta;
};

export default function PosIndex({
    categories,
    items,
    customers,
    activeShift,
    fnbTables = [],
    openBillsCount = 0,
    outletReceipt,
}: PosIndexProps) {
    const { hasPermission, hasModule } = useCashiroo();
    const canDiscount = hasPermission('core.pos.discount');
    const hasRetail = hasModule('retail');
    const hasFnb = hasModule('fnb');

    const [search, setSearch] = useState('');
    const [selectedCategory, setSelectedCategory] = useState<string>('all');
    const [checkoutOpen, setCheckoutOpen] = useState(false);
    const [receipt, setReceipt] = useState<ReceiptData | null>(null);
    const [fnbOrderType, setFnbOrderType] = useState<FnbOrderType>('dine_in');
    const [fnbTableId, setFnbTableId] = useState<string>('none');
    const [holdingBill, setHoldingBill] = useState(false);
    const searchInputRef = useRef<HTMLInputElement>(null);

    const pos = usePosCart({ canDiscount, hasRetail });

    const handleHoldAsOpenBill = async () => {
        if (pos.cart.length === 0) {
            toast.error('Keranjang masih kosong.');

            return;
        }

        setHoldingBill(true);

        try {
            const response = await fetch('/modules/fnb/orders', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': getCsrfToken(),
                },
                body: JSON.stringify({
                    order_type: fnbOrderType,
                    fnb_table_id:
                        fnbOrderType === 'dine_in' && fnbTableId !== 'none'
                            ? Number(fnbTableId)
                            : null,
                    customer_id:
                        pos.customerId === 'walk-in'
                            ? null
                            : Number(pos.customerId),
                    items: pos.cart.map((line) => ({
                        item_id: line.item.id,
                        quantity: line.quantity,
                    })),
                }),
            });

            const data = (await response.json()) as { message?: string };

            if (!response.ok) {
                toast.error(data.message ?? 'Gagal menyimpan Open Bill.');

                return;
            }

            toast.success(
                data.message ?? 'Disimpan sebagai Open Bill & dikirim ke dapur.',
            );
            pos.clearCart();
            router.reload({ only: ['fnbTables', 'openBillsCount'] });
        } catch {
            toast.error('Gagal menyimpan Open Bill.');
        } finally {
            setHoldingBill(false);
        }
    };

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
                (item.barcode?.toLowerCase().includes(q) ?? false) ||
                (item.units?.some((u) =>
                    u.barcode?.toLowerCase().includes(q),
                ) ?? false)
            );
        });
    }, [items, search, selectedCategory]);

    const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key !== 'Enter') {
            return;
        }

        const q = search.trim().toLowerCase();

        if (!q) {
            return;
        }

        if (hasRetail) {
            for (const item of items) {
                const matchedUnit = item.units?.find(
                    (u) => u.barcode?.toLowerCase() === q,
                );

                if (matchedUnit) {
                    e.preventDefault();
                    pos.addToCart(item, matchedUnit.id);
                    setSearch('');
                    toast.success(
                        `${item.name} (${matchedUnit.unit_name}) ditambahkan ke keranjang.`,
                    );

                    return;
                }
            }
        }

        const exact = items.find(
            (item) =>
                item.barcode?.toLowerCase() === q ||
                item.sku?.toLowerCase() === q,
        );
        const target =
            exact ?? (filteredItems.length === 1 ? filteredItems[0] : null);

        if (target) {
            e.preventDefault();
            pos.addToCart(target);
            setSearch('');
            toast.success(`${target.name} ditambahkan ke keranjang.`);
        }
    };

    const handleOpenCheckout = () => {
        if (pos.cart.length === 0) {
            toast.error('Keranjang masih kosong.');

            return;
        }

        pos.initializePayments();
        setCheckoutOpen(true);
    };

    return (
        <>
            <Head title="Kasir (POS)" />

            <div className="flex flex-1 flex-col gap-4 p-4 md:p-6">
                <PageHeader
                    title="Kasir (POS)"
                    description="Scan barcode atau pilih item untuk transaksi cepat."
                    actions={
                        <>
                            {activeShift ? (
                                <Badge
                                    variant="secondary"
                                    className="gap-1.5 py-1"
                                >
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
                            {hasFnb && (
                                <Button asChild variant="outline" size="sm">
                                    <Link href="/modules/fnb/tables">
                                        <Armchair className="mr-1.5 size-4" />
                                        Open Bill ({openBillsCount})
                                    </Link>
                                </Button>
                            )}
                            <Button asChild variant="outline" size="sm">
                                <Link href="/pos/history">
                                    <History className="mr-1.5 size-4" />
                                    Riwayat Nota
                                </Link>
                            </Button>
                        </>
                    }
                />

                {hasFnb && (
                    <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-muted/30 px-3 py-2">
                        <span className="text-xs font-semibold text-muted-foreground">
                            Mode F&amp;B:
                        </span>
                        <Select
                            value={fnbOrderType}
                            onValueChange={(v) =>
                                setFnbOrderType(v as FnbOrderType)
                            }
                        >
                            <SelectTrigger className="h-8 w-36 bg-background text-xs">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="dine_in">Dine-in</SelectItem>
                                <SelectItem value="takeaway">
                                    Takeaway
                                </SelectItem>
                                <SelectItem value="delivery">
                                    Delivery
                                </SelectItem>
                            </SelectContent>
                        </Select>

                        {fnbOrderType === 'dine_in' && (
                            <Select
                                value={fnbTableId}
                                onValueChange={setFnbTableId}
                            >
                                <SelectTrigger className="h-8 w-44 bg-background text-xs">
                                    <SelectValue placeholder="Pilih Meja" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="none">
                                        Tanpa Meja
                                    </SelectItem>
                                    {fnbTables.map((table) => (
                                        <SelectItem
                                            key={table.id}
                                            value={String(table.id)}
                                        >
                                            {table.name} ({table.code})
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        )}

                        <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            className="ml-auto h-8 text-xs"
                            disabled={holdingBill || pos.cart.length === 0}
                            onClick={() => void handleHoldAsOpenBill()}
                        >
                            <Receipt className="mr-1.5 size-3.5" />
                            Simpan Open Bill &amp; Kirim Dapur
                        </Button>
                    </div>
                )}

                <div className="grid gap-4 lg:grid-cols-12">
                    <PosCatalogGrid
                        categories={categories}
                        items={filteredItems}
                        totalItemsCount={items.length}
                        search={search}
                        onSearchChange={setSearch}
                        onSearchKeyDown={handleSearchKeyDown}
                        searchInputRef={searchInputRef}
                        selectedCategory={selectedCategory}
                        onSelectCategory={setSelectedCategory}
                        onAddItem={pos.addToCart}
                    />

                    <PosCartPanel
                        cart={pos.cart}
                        customers={customers}
                        customerId={pos.customerId}
                        onCustomerChange={pos.setCustomerId}
                        canDiscount={canDiscount}
                        hasRetail={hasRetail}
                        orderDiscount={pos.orderDiscount}
                        onOrderDiscountChange={pos.setOrderDiscount}
                        subtotal={pos.subtotal}
                        parsedDiscount={pos.parsedDiscount}
                        totalAmount={pos.totalAmount}
                        onUpdateQty={pos.updateQty}
                        onChangeLineUnit={pos.changeLineUnit}
                        onRemoveLine={pos.removeLine}
                        onClearCart={pos.clearCart}
                        onCheckoutClick={handleOpenCheckout}
                    />
                </div>

                <PosCheckoutDialog
                    open={checkoutOpen}
                    onOpenChange={setCheckoutOpen}
                    totalAmount={pos.totalAmount}
                    totalPaid={pos.totalPaid}
                    remainingAmount={pos.remainingAmount}
                    changeAmount={pos.changeAmount}
                    payments={pos.payments}
                    onSetPayments={pos.setPayments}
                    onUpdatePayment={pos.updatePayment}
                    onRemovePayment={pos.removePayment}
                    onAddSplitPayment={pos.addSplitPayment}
                    notes={pos.notes}
                    onNotesChange={pos.setNotes}
                    submitting={pos.submitting}
                    hasRetail={hasRetail}
                    hasCustomerSelected={pos.customerId !== 'walk-in'}
                    onConfirm={() =>
                        void pos.submitCheckout((savedReceipt) => {
                            setCheckoutOpen(false);
                            setReceipt(savedReceipt);
                            setTimeout(
                                () => searchInputRef.current?.focus(),
                                100,
                            );
                        })
                    }
                />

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
    breadcrumbs: [{ title: 'Kasir (POS)', href: '/pos' }],
};
