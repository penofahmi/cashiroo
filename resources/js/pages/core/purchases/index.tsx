import { Head } from '@inertiajs/react';
import { PageHeader } from '@/components/common/page-header';
import { PurchaseFormCard } from '@/components/purchases/purchase-form-card';
import { PurchaseHistoryCard } from '@/components/purchases/purchase-history-card';
import type { PurchaseProductOption, PurchaseRecord } from '@/types';

export default function PurchasesIndex({
    purchases,
    suppliers,
    products,
}: {
    purchases: PurchaseRecord[];
    suppliers: { id: number; name: string }[];
    products: PurchaseProductOption[];
}) {
    return (
        <>
            <Head title="Pembelian & Kulakan (Stok Masuk)" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Pembelian / Kulakan (Stok Masuk)"
                    description="Catat belanja barang dari supplier untuk otomatis menambah stok dan memperbarui harga modal (HPP)."
                />

                <div className="grid gap-6 lg:grid-cols-5">
                    <PurchaseFormCard
                        suppliers={suppliers}
                        products={products}
                    />
                    <PurchaseHistoryCard purchases={purchases} />
                </div>
            </div>
        </>
    );
}

PurchasesIndex.layout = {
    breadcrumbs: [{ title: 'Pembelian / Kulakan', href: '/purchases' }],
};
