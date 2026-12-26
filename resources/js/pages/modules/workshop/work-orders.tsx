import { Head, router } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { PageHeader } from '@/components/common/page-header';
import { ThermalReceiptDialog } from '@/components/pos/thermal-receipt-dialog';
import { Button } from '@/components/ui/button';
import { WorkOrderAddItemDialog } from '@/components/workshop/work-order-add-item-dialog';
import { WorkOrderCard } from '@/components/workshop/work-order-card';
import { WorkOrderCreateDialog } from '@/components/workshop/work-order-create-dialog';
import { WorkOrderSettleDialog } from '@/components/workshop/work-order-settle-dialog';
import type {
    ContactRecord,
    OutletReceiptMeta,
    ReceiptData,
    WorkshopCatalogItemOption,
    WorkshopMechanicOption,
    WorkshopVehicleOption,
    WorkshopWorkOrderRecord,
} from '@/types';

export default function WorkshopWorkOrdersPage({
    workOrders,
    vehicles,
    mechanics,
    customers,
    catalogItems,
    filters,
    outletReceipt,
}: {
    workOrders: WorkshopWorkOrderRecord[];
    vehicles: WorkshopVehicleOption[];
    mechanics: WorkshopMechanicOption[];
    customers: ContactRecord[];
    catalogItems: WorkshopCatalogItemOption[];
    filters: { status: string };
    outletReceipt: OutletReceiptMeta;
}) {
    const [createOpen, setCreateOpen] = useState(false);
    const [addingItemTo, setAddingItemTo] =
        useState<WorkshopWorkOrderRecord | null>(null);
    const [settlingWo, setSettlingWo] =
        useState<WorkshopWorkOrderRecord | null>(null);
    const [receipt, setReceipt] = useState<ReceiptData | null>(null);

    const switchStatus = (status: string) => {
        router.get(
            '/modules/workshop/work-orders',
            { status },
            { preserveState: true },
        );
    };

    return (
        <>
            <Head title="SPK / Work Order (Bengkel)" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="SPK / Work Order Bengkel"
                    description="Kelola antrean servis kendaraan, nota gabungan jasa & sparepart, hingga pelunasan."
                    actions={
                        <Button onClick={() => setCreateOpen(true)}>
                            <Plus className="mr-2 size-4" />
                            Buat SPK Baru
                        </Button>
                    }
                />

                <div className="flex gap-2">
                    {[
                        { key: 'active', label: 'Aktif / Berjalan' },
                        { key: 'completed', label: 'Selesai / Lunas' },
                        { key: 'all', label: 'Semua' },
                    ].map((tab) => (
                        <Button
                            key={tab.key}
                            size="sm"
                            variant={
                                filters.status === tab.key
                                    ? 'default'
                                    : 'outline'
                            }
                            onClick={() => switchStatus(tab.key)}
                        >
                            {tab.label}
                        </Button>
                    ))}
                </div>

                {workOrders.length === 0 ? (
                    <div className="rounded-xl border border-dashed py-12 text-center text-sm text-muted-foreground">
                        Belum ada SPK pada filter ini. Klik Buat SPK Baru saat
                        kendaraan masuk.
                    </div>
                ) : (
                    <div className="grid gap-4 lg:grid-cols-2">
                        {workOrders.map((wo) => (
                            <WorkOrderCard
                                key={wo.id}
                                workOrder={wo}
                                onAddItem={setAddingItemTo}
                                onSettle={setSettlingWo}
                            />
                        ))}
                    </div>
                )}

                <WorkOrderCreateDialog
                    open={createOpen}
                    onOpenChange={setCreateOpen}
                    vehicles={vehicles}
                    mechanics={mechanics}
                    customers={customers}
                />

                <WorkOrderAddItemDialog
                    workOrder={addingItemTo}
                    onClose={() => setAddingItemTo(null)}
                    catalogItems={catalogItems}
                    mechanics={mechanics}
                />

                <WorkOrderSettleDialog
                    workOrder={settlingWo}
                    onClose={() => setSettlingWo(null)}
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

WorkshopWorkOrdersPage.layout = {
    breadcrumbs: [
        { title: 'SPK / Work Order', href: '/modules/workshop/work-orders' },
    ],
};
