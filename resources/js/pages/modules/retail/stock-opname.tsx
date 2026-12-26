import { Head } from '@inertiajs/react';
import { PageHeader } from '@/components/common/page-header';
import { OpnameFormCard } from '@/components/retail/opname-form-card';
import { OpnameHistoryCard } from '@/components/retail/opname-history-card';
import type { OpnameProductOption, StockOpnameRecord } from '@/types';

export default function RetailStockOpnamePage({
    products,
    history,
}: {
    products: OpnameProductOption[];
    history: StockOpnameRecord[];
}) {
    return (
        <>
            <Head title="Stok Opname" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Stok Opname"
                    description="Cocokkan jumlah stok fisik toko dengan stok sistem dan pantau nilai selisih secara transparan."
                />

                <div className="grid gap-6 lg:grid-cols-5">
                    <OpnameFormCard products={products} />
                    <OpnameHistoryCard history={history} />
                </div>
            </div>
        </>
    );
}

RetailStockOpnamePage.layout = {
    breadcrumbs: [
        { title: 'Stok Opname', href: '/modules/retail/stock-opname' },
    ],
};
