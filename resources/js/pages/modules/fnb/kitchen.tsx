import { Head, Link, router } from '@inertiajs/react';
import { Armchair, RefreshCw } from 'lucide-react';
import { PageHeader } from '@/components/common/page-header';
import { KitchenTicketCard } from '@/components/fnb/kitchen-ticket-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { FnbOpenBill } from '@/types';

export default function FnbKitchenPage({
    orders,
    servedTodayCount,
}: {
    orders: FnbOpenBill[];
    servedTodayCount: number;
}) {
    const columns = [
        {
            key: 'queued',
            title: 'Antri Masak',
            items: orders.filter((o) => o.kitchen_status === 'queued'),
        },
        {
            key: 'cooking',
            title: 'Sedang Dimasak',
            items: orders.filter((o) => o.kitchen_status === 'cooking'),
        },
        {
            key: 'ready',
            title: 'Siap Saji',
            items: orders.filter((o) => o.kitchen_status === 'ready'),
        },
    ];

    return (
        <>
            <Head title="Antrean Dapur (KDS)" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Layar Antrean Dapur (KDS)"
                    description="Pantau pesanan masuk, cetak tiket dapur, dan perbarui status masakan secara real-time."
                    actions={
                        <>
                            <Badge variant="secondary" className="py-1">
                                Selesai Hari Ini: {servedTodayCount}
                            </Badge>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => router.reload()}
                            >
                                <RefreshCw className="mr-1.5 size-3.5" />
                                Segarkan
                            </Button>
                            <Button asChild variant="outline" size="sm">
                                <Link href="/modules/fnb/tables">
                                    <Armchair className="mr-1.5 size-3.5" />
                                    Meja &amp; Open Bill
                                </Link>
                            </Button>
                        </>
                    }
                />

                <div className="grid gap-4 lg:grid-cols-3">
                    {columns.map((col) => (
                        <div
                            key={col.key}
                            className="space-y-3 rounded-xl border bg-muted/20 p-3"
                        >
                            <div className="flex items-center justify-between px-1">
                                <h2 className="text-sm font-semibold">
                                    {col.title}
                                </h2>
                                <Badge variant="outline">
                                    {col.items.length}
                                </Badge>
                            </div>

                            {col.items.length === 0 ? (
                                <div className="rounded-lg border border-dashed py-10 text-center text-xs text-muted-foreground">
                                    Tidak ada pesanan di tahap ini.
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {col.items.map((order) => (
                                        <KitchenTicketCard
                                            key={order.id}
                                            order={order}
                                        />
                                    ))}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            </div>
        </>
    );
}

FnbKitchenPage.layout = {
    breadcrumbs: [{ title: 'Antrean Dapur', href: '/modules/fnb/kitchen' }],
};
