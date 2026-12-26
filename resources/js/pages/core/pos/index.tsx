import { Head, Link } from '@inertiajs/react';
import { AlertTriangle, History } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/common/page-header';
import { PosCartPanel } from '@/components/pos/pos-cart-panel';
import { PosCatalogGrid } from '@/components/pos/pos-catalog-grid';
import { PosCheckoutDialog } from '@/components/pos/pos-checkout-dialog';
import { ThermalReceiptDialog } from '@/components/pos/thermal-receipt-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useCashiroo } from '@/hooks/use-cashiroo';
import { usePosCart } from '@/hooks/use-pos-cart';
import type {
    ActiveShiftSummary,
    CategoryOption,
    ContactRecord,
    OutletReceiptMeta,
    PosItem,
    ReceiptData,
} from '@/types';

type PosIndexProps = {
    categories: CategoryOption[];
    items: PosItem[];
    customers: ContactRecord[];
    activeShift: ActiveShiftSummary | null;
    outletReceipt: OutletReceiptMeta;
};

export default function PosIndex({
    categories,
    items,
    customers,
    activeShift,
    outletReceipt,
}: PosIndexProps) {
    const { hasPermission, hasModule } = useCashiroo();
    const canDiscount = hasPermission('core.pos.discount');
    const hasRetail = hasModule('retail');

    const [search, setSearch] = useState('');
    const [selectedCategory, setSelectedCategory] = useState<string>('all');
    const [checkoutOpen, setCheckoutOpen] = useState(false);
    const [receipt, setReceipt] = useState<ReceiptData | null>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);

    const pos = usePosCart({ canDiscount, hasRetail });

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
                            <Button asChild variant="outline" size="sm">
                                <Link href="/pos/history">
                                    <History className="mr-1.5 size-4" />
                                    Riwayat Nota
                                </Link>
                            </Button>
                        </>
                    }
                />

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
