import { Head, Link } from '@inertiajs/react';
import { ChefHat, Plus } from 'lucide-react';
import { useState } from 'react';
import { PageHeader } from '@/components/common/page-header';
import { FnbOpenBillsCard } from '@/components/fnb/fnb-open-bills-card';
import { FnbOrderDialog } from '@/components/fnb/fnb-order-dialog';
import { FnbSettleBillDialog } from '@/components/fnb/fnb-settle-bill-dialog';
import { FnbSetupCards } from '@/components/fnb/fnb-setup-cards';
import { FnbTablesGrid } from '@/components/fnb/fnb-tables-grid';
import { ThermalReceiptDialog } from '@/components/pos/thermal-receipt-dialog';
import { Button } from '@/components/ui/button';
import type {
    FnbMenuItemOption,
    FnbModifierOption,
    FnbOpenBill,
    FnbTableOption,
    OutletReceiptMeta,
    ReceiptData,
} from '@/types';

export default function FnbTablesPage({
    tables,
    openBills,
    modifiers,
    menuItems,
    outletReceipt,
}: {
    tables: FnbTableOption[];
    openBills: FnbOpenBill[];
    modifiers: FnbModifierOption[];
    menuItems: FnbMenuItemOption[];
    outletReceipt: OutletReceiptMeta;
}) {
    const [orderDialogOpen, setOrderDialogOpen] = useState(false);
    const [targetBill, setTargetBill] = useState<FnbOpenBill | null>(null);
    const [initialTableId, setInitialTableId] = useState<number | null>(null);
    const [settlingBill, setSettlingBill] = useState<FnbOpenBill | null>(null);
    const [receipt, setReceipt] = useState<ReceiptData | null>(null);

    const openNewBill = (tableId: number | null = null) => {
        setTargetBill(null);
        setInitialTableId(tableId);
        setOrderDialogOpen(true);
    };

    const openAddMenu = (bill: FnbOpenBill) => {
        setTargetBill(bill);
        setInitialTableId(bill.table_id ?? null);
        setOrderDialogOpen(true);
    };

    return (
        <>
            <Head title="Meja & Open Bill (F&B)" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Meja & Open Bill (F&B)"
                    description="Kelola meja Dine-in, pesanan Takeaway/Delivery, varian topping, dan Open Bill."
                    actions={
                        <>
                            <Button asChild variant="outline" size="sm">
                                <Link href="/modules/fnb/kitchen">
                                    <ChefHat className="mr-2 size-4" />
                                    Layar Dapur
                                </Link>
                            </Button>
                            <Button size="sm" onClick={() => openNewBill(null)}>
                                <Plus className="mr-2 size-4" />
                                Open Bill Baru
                            </Button>
                        </>
                    }
                />

                <div className="grid gap-6 lg:grid-cols-3">
                    <div className="space-y-6 lg:col-span-2">
                        <FnbTablesGrid
                            tables={tables}
                            onCreateOrderForTable={(table) =>
                                openNewBill(table.id)
                            }
                            onSelectActiveBill={(orderId) => {
                                const found = openBills.find(
                                    (b) => b.id === orderId,
                                );

                                if (found) {
                                    setSettlingBill(found);
                                }
                            }}
                        />

                        <FnbOpenBillsCard
                            openBills={openBills}
                            onAddItem={openAddMenu}
                            onSettle={setSettlingBill}
                        />
                    </div>

                    <FnbSetupCards modifiers={modifiers} />
                </div>

                <FnbOrderDialog
                    open={orderDialogOpen}
                    onOpenChange={setOrderDialogOpen}
                    targetBill={targetBill}
                    initialTableId={initialTableId}
                    tables={tables}
                    menuItems={menuItems}
                    modifiers={modifiers}
                />

                <FnbSettleBillDialog
                    bill={settlingBill}
                    onClose={() => setSettlingBill(null)}
                    onSettled={setReceipt}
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

FnbTablesPage.layout = {
    breadcrumbs: [{ title: 'Meja & Open Bill', href: '/modules/fnb/tables' }],
};
