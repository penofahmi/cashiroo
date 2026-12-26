import { Head, router } from '@inertiajs/react';
import { Banknote, Plus } from 'lucide-react';
import { useState } from 'react';
import { PageHeader } from '@/components/common/page-header';
import { KasbonCreateDialog } from '@/components/retail/kasbon-create-dialog';
import { KasbonPaymentDialog } from '@/components/retail/kasbon-payment-dialog';
import { KasbonSummaryGrid } from '@/components/retail/kasbon-summary-grid';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatRupiah, PAYMENT_METHOD_LABELS } from '@/lib/format';
import type { ContactRecord, KasbonRecord, KasbonSummary } from '@/types';

export default function RetailKasbonPage({
    credits,
    summary,
    customers,
    filters,
}: {
    credits: KasbonRecord[];
    summary: KasbonSummary;
    customers: ContactRecord[];
    filters: { status: string };
}) {
    const [createOpen, setCreateOpen] = useState(false);
    const [payingCredit, setPayingCredit] = useState<KasbonRecord | null>(null);

    const switchFilter = (status: string) => {
        router.get(
            '/modules/retail/kasbon',
            { status },
            { preserveState: true },
        );
    };

    return (
        <>
            <Head title="Buku Kasbon Pelanggan" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Buku Kasbon / Piutang Pelanggan"
                    description="Kelola piutang dari transaksi kasir maupun kasbon manual beserta catatan cicilan."
                    actions={
                        <Button onClick={() => setCreateOpen(true)}>
                            <Plus className="mr-2 size-4" />
                            Catat Kasbon Manual
                        </Button>
                    }
                />

                <KasbonSummaryGrid summary={summary} />

                <div className="flex gap-2">
                    {[
                        { key: 'open', label: 'Belum Lunas' },
                        { key: 'paid', label: 'Sudah Lunas' },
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
                            onClick={() => switchFilter(tab.key)}
                        >
                            {tab.label}
                        </Button>
                    ))}
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">
                            Daftar Catatan Kasbon ({credits.length})
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        {credits.length === 0 ? (
                            <p className="py-10 text-center text-sm text-muted-foreground">
                                Tidak ada data kasbon pada filter ini.
                            </p>
                        ) : (
                            <div className="space-y-3">
                                {credits.map((credit) => (
                                    <div
                                        key={credit.id}
                                        className="space-y-2 rounded-lg border p-3.5 text-xs"
                                    >
                                        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                                            <div className="space-y-0.5">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span className="text-sm font-semibold">
                                                        {credit.customer_name}
                                                    </span>
                                                    <span className="font-mono text-muted-foreground">
                                                        {credit.reference_no}
                                                    </span>
                                                    <Badge
                                                        variant={
                                                            credit.status ===
                                                            'paid'
                                                                ? 'secondary'
                                                                : 'destructive'
                                                        }
                                                    >
                                                        {credit.status ===
                                                        'paid'
                                                            ? 'Lunas'
                                                            : credit.status ===
                                                                'partial'
                                                              ? 'Dicicil'
                                                              : 'Belum Bayar'}
                                                    </Badge>
                                                </div>
                                                <p className="text-muted-foreground">
                                                    {credit.created_at}
                                                    {credit.due_date
                                                        ? ` · Tempo: ${credit.due_date}`
                                                        : ''}
                                                    {credit.invoice_number
                                                        ? ` · Nota: ${credit.invoice_number}`
                                                        : ''}
                                                </p>
                                            </div>

                                            <div className="flex items-center gap-3">
                                                <div className="text-right">
                                                    <p className="text-muted-foreground">
                                                        Total:{' '}
                                                        {formatRupiah(
                                                            credit.total_amount,
                                                        )}
                                                    </p>
                                                    <p className="text-sm font-bold text-amber-600 dark:text-amber-400">
                                                        Sisa:{' '}
                                                        {formatRupiah(
                                                            credit.remaining_amount,
                                                        )}
                                                    </p>
                                                </div>

                                                {credit.status !== 'paid' && (
                                                    <Button
                                                        size="sm"
                                                        onClick={() =>
                                                            setPayingCredit(
                                                                credit,
                                                            )
                                                        }
                                                    >
                                                        <Banknote className="mr-1.5 size-3.5" />
                                                        Bayar
                                                    </Button>
                                                )}
                                            </div>
                                        </div>

                                        {credit.payments.length > 0 && (
                                            <div className="space-y-1 rounded bg-muted/40 p-2">
                                                {credit.payments.map((p) => (
                                                    <div
                                                        key={p.id}
                                                        className="flex justify-between text-[11px]"
                                                    >
                                                        <span>
                                                            {p.paid_at} ·{' '}
                                                            {PAYMENT_METHOD_LABELS[
                                                                p.method
                                                            ] ?? p.method}{' '}
                                                            ({p.user_name})
                                                        </span>
                                                        <span className="font-medium text-emerald-600 dark:text-emerald-400">
                                                            +
                                                            {formatRupiah(
                                                                p.amount,
                                                            )}
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>

                <KasbonCreateDialog
                    open={createOpen}
                    onOpenChange={setCreateOpen}
                    customers={customers}
                />

                <KasbonPaymentDialog
                    credit={payingCredit}
                    onClose={() => setPayingCredit(null)}
                />
            </div>
        </>
    );
}

RetailKasbonPage.layout = {
    breadcrumbs: [{ title: 'Buku Kasbon', href: '/modules/retail/kasbon' }],
};
