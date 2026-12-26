import { Head, Link, router } from '@inertiajs/react';
import { Plus, Settings2 } from 'lucide-react';
import { useState } from 'react';
import { PageHeader } from '@/components/common/page-header';
import { ThermalReceiptDialog } from '@/components/pos/thermal-receipt-dialog';
import { Button } from '@/components/ui/button';
import { WaConvertOrderDialog } from '@/components/whatsapp/wa-convert-order-dialog';
import { WaOrderCard } from '@/components/whatsapp/wa-order-card';
import { WaOrderCreateDialog } from '@/components/whatsapp/wa-order-create-dialog';
import { useCashiroo } from '@/hooks/use-cashiroo';
import type {
    OutletReceiptMeta,
    ReceiptData,
    WhatsAppCatalogItemOption,
    WhatsAppOrderRecord,
} from '@/types';

export default function WhatsAppInboxPage({
    orders,
    catalogItems,
    filters,
    outletReceipt,
}: {
    orders: WhatsAppOrderRecord[];
    catalogItems: WhatsAppCatalogItemOption[];
    filters: { status: string };
    outletReceipt: OutletReceiptMeta;
}) {
    const { hasPermission } = useCashiroo();
    const [createOpen, setCreateOpen] = useState(false);
    const [convertingOrder, setConvertingOrder] =
        useState<WhatsAppOrderRecord | null>(null);
    const [receipt, setReceipt] = useState<ReceiptData | null>(null);

    const switchStatus = (status: string) => {
        router.get(
            '/modules/whatsapp/inbox',
            { status },
            { preserveState: true },
        );
    };

    return (
        <>
            <Head title="Order Masuk WhatsApp" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Order Masuk WhatsApp"
                    description="Kelola pesanan pelanggan dari WhatsApp (webhook otomatis atau input manual) lalu konversi langsung menjadi nota POS."
                    actions={
                        <div className="flex flex-wrap gap-2">
                            {hasPermission('whatsapp.settings.manage') && (
                                <Button asChild variant="outline">
                                    <Link href="/modules/whatsapp/settings">
                                        <Settings2 className="mr-2 size-4" />
                                        Pengaturan WA
                                    </Link>
                                </Button>
                            )}
                            <Button onClick={() => setCreateOpen(true)}>
                                <Plus className="mr-2 size-4" />
                                Catat Order WA
                            </Button>
                        </div>
                    }
                />

                <div className="flex gap-2">
                    {[
                        { key: 'open', label: 'Antrean Aktif' },
                        { key: 'converted', label: 'Sudah Jadi Nota' },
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

                {orders.length === 0 ? (
                    <div className="rounded-xl border border-dashed py-12 text-center text-sm text-muted-foreground">
                        Belum ada pesanan WhatsApp pada filter ini. Klik Catat
                        Order WA atau arahkan bot WhatsApp ke endpoint webhook
                        outlet.
                    </div>
                ) : (
                    <div className="grid gap-4 lg:grid-cols-2">
                        {orders.map((order) => (
                            <WaOrderCard
                                key={order.id}
                                order={order}
                                onConvert={setConvertingOrder}
                            />
                        ))}
                    </div>
                )}

                <WaOrderCreateDialog
                    open={createOpen}
                    onOpenChange={setCreateOpen}
                />

                <WaConvertOrderDialog
                    order={convertingOrder}
                    catalogItems={catalogItems}
                    onClose={() => setConvertingOrder(null)}
                    onConverted={setReceipt}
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

WhatsAppInboxPage.layout = {
    breadcrumbs: [
        { title: 'Order Masuk WA', href: '/modules/whatsapp/inbox' },
    ],
};
