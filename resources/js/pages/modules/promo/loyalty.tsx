import { Head } from '@inertiajs/react';
import { Gift } from 'lucide-react';
import { useState } from 'react';
import { PageHeader } from '@/components/common/page-header';
import { LoyaltyAdjustDialog } from '@/components/promo/loyalty-adjust-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import type { LoyaltyCustomerRecord, LoyaltyLedgerRecord } from '@/types';

export default function PromoLoyaltyPage({
    customers,
    ledgers,
    totalActivePoints,
}: {
    customers: LoyaltyCustomerRecord[];
    ledgers: LoyaltyLedgerRecord[];
    totalActivePoints: number;
}) {
    const [selectedCustomer, setSelectedCustomer] =
        useState<LoyaltyCustomerRecord | null>(null);

    return (
        <>
            <Head title="Poin Loyalitas Pelanggan" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Poin Loyalitas Pelanggan"
                    description="Pantau saldo poin pelanggan setia, berikan poin bonus, dan catat penukaran poin."
                />

                <div className="grid gap-6 lg:grid-cols-2">
                    <Card>
                        <CardHeader>
                            <div className="flex items-center justify-between">
                                <div>
                                    <CardTitle className="flex items-center gap-2 text-base">
                                        <Gift className="size-4 text-primary" />
                                        Saldo Poin Pelanggan
                                    </CardTitle>
                                    <CardDescription>
                                        Total poin aktif beredar:{' '}
                                        <strong>
                                            {totalActivePoints} poin
                                        </strong>
                                    </CardDescription>
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-2.5">
                            {customers.length === 0 ? (
                                <p className="py-6 text-center text-sm text-muted-foreground">
                                    Belum ada pelanggan terdaftar di menu
                                    Pelanggan &amp; Supplier.
                                </p>
                            ) : (
                                customers.map((customer) => (
                                    <div
                                        key={customer.id}
                                        className="flex items-center justify-between gap-3 rounded-lg border p-3 text-sm"
                                    >
                                        <div>
                                            <p className="font-semibold">
                                                {customer.name}
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                {customer.phone ??
                                                    'Tanpa nomor HP'}
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <Badge variant="secondary">
                                                {customer.points_balance} poin
                                            </Badge>
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() =>
                                                    setSelectedCustomer(
                                                        customer,
                                                    )
                                                }
                                            >
                                                Kelola Poin
                                            </Button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">
                                Riwayat Mutasi Poin
                            </CardTitle>
                            <CardDescription>
                                40 aktivitas perolehan dan penukaran poin
                                terbaru.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-2">
                            {ledgers.length === 0 ? (
                                <p className="py-6 text-center text-sm text-muted-foreground">
                                    Belum ada mutasi poin tercatat.
                                </p>
                            ) : (
                                ledgers.map((row) => (
                                    <div
                                        key={row.id}
                                        className="flex items-center justify-between gap-2 rounded-lg border p-2.5 text-xs"
                                    >
                                        <div>
                                            <p className="font-semibold">
                                                {row.customer_name}
                                            </p>
                                            <p className="text-muted-foreground">
                                                {row.notes ?? '-'} •{' '}
                                                {row.recorded_at}
                                            </p>
                                        </div>
                                        <div className="text-right">
                                            <p
                                                className={`font-bold ${
                                                    row.points >= 0
                                                        ? 'text-emerald-600'
                                                        : 'text-rose-600'
                                                }`}
                                            >
                                                {row.points >= 0
                                                    ? `+${row.points}`
                                                    : row.points}{' '}
                                                poin
                                            </p>
                                            <p className="text-muted-foreground">
                                                Saldo: {row.balance_after}
                                            </p>
                                        </div>
                                    </div>
                                ))
                            )}
                        </CardContent>
                    </Card>
                </div>

                <LoyaltyAdjustDialog
                    customer={selectedCustomer}
                    onClose={() => setSelectedCustomer(null)}
                />
            </div>
        </>
    );
}

PromoLoyaltyPage.layout = {
    breadcrumbs: [
        { title: 'Poin Pelanggan', href: '/modules/promo/loyalty' },
    ],
};
