import { Head, router } from '@inertiajs/react';
import { Plus, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { JournalCreateDialog } from '@/components/accounting/journal-create-dialog';
import { JournalEntryCard } from '@/components/accounting/journal-entry-card';
import { PageHeader } from '@/components/common/page-header';
import { Button } from '@/components/ui/button';
import type { AccountingAccountOption, JournalEntryRecord } from '@/types';

export default function AccountingJournalsPage({
    accounts,
    journals,
    filters,
    unpostedCounts,
}: {
    accounts: AccountingAccountOption[];
    journals: JournalEntryRecord[];
    filters: { source: string };
    unpostedCounts: { sales: number; purchases: number };
}) {
    const [createOpen, setCreateOpen] = useState(false);
    const [syncing, setSyncing] = useState(false);

    const totalUnposted = unpostedCounts.sales + unpostedCounts.purchases;

    const switchSource = (source: string) => {
        router.get(
            '/modules/accounting/journals',
            { source },
            { preserveState: true },
        );
    };

    const handleSyncPos = () => {
        setSyncing(true);
        router.post(
            '/modules/accounting/journals/sync-pos',
            {},
            {
                preserveScroll: true,
                onFinish: () => setSyncing(false),
            },
        );
    };

    return (
        <>
            <Head title="Jurnal Umum — Akuntansi" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Jurnal Umum (Double-Entry)"
                    description="Catat jurnal penyesuaian manual, balik jurnal, atau sinkronkan penjualan & kulakan POS secara otomatis."
                    actions={
                        <div className="flex flex-wrap gap-2">
                            <Button
                                variant="outline"
                                disabled={syncing}
                                onClick={handleSyncPos}
                            >
                                <RefreshCw
                                    className={`mr-2 size-4 ${syncing ? 'animate-spin' : ''}`}
                                />
                                Sinkronkan POS ({totalUnposted})
                            </Button>
                            <Button onClick={() => setCreateOpen(true)}>
                                <Plus className="mr-2 size-4" />
                                Buat Jurnal Manual
                            </Button>
                        </div>
                    }
                />

                {totalUnposted > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-amber-500/10 px-4 py-3 text-sm">
                        <span>
                            Terdapat{' '}
                            <strong>{unpostedCounts.sales} penjualan POS</strong>{' '}
                            dan{' '}
                            <strong>
                                {unpostedCounts.purchases} kulakan stok
                            </strong>{' '}
                            yang belum diposting ke Jurnal Umum.
                        </span>
                        <Button
                            size="sm"
                            disabled={syncing}
                            onClick={handleSyncPos}
                        >
                            Posting Sekarang
                        </Button>
                    </div>
                )}

                <div className="flex flex-wrap gap-2">
                    {[
                        { key: 'all', label: 'Semua' },
                        { key: 'manual', label: 'Manual' },
                        { key: 'pos_sale', label: 'Penjualan POS' },
                        { key: 'stock_purchase', label: 'Kulakan' },
                        { key: 'finance_cashflow', label: 'Arus Kas' },
                    ].map((tab) => (
                        <Button
                            key={tab.key}
                            size="sm"
                            variant={
                                filters.source === tab.key
                                    ? 'default'
                                    : 'outline'
                            }
                            onClick={() => switchSource(tab.key)}
                        >
                            {tab.label}
                        </Button>
                    ))}
                </div>

                {journals.length === 0 ? (
                    <div className="rounded-xl border border-dashed py-12 text-center text-sm text-muted-foreground">
                        Belum ada jurnal pada filter ini. Klik Buat Jurnal
                        Manual atau Sinkronkan POS.
                    </div>
                ) : (
                    <div className="space-y-4">
                        {journals.map((entry) => (
                            <JournalEntryCard key={entry.id} entry={entry} />
                        ))}
                    </div>
                )}

                <JournalCreateDialog
                    open={createOpen}
                    onOpenChange={setCreateOpen}
                    accounts={accounts}
                />
            </div>
        </>
    );
}

AccountingJournalsPage.layout = {
    breadcrumbs: [
        { title: 'Jurnal Umum', href: '/modules/accounting/journals' },
    ],
};
