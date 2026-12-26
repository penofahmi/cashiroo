import { Head, Link, router } from '@inertiajs/react';
import {
    ArrowDownLeft,
    ArrowLeftRight,
    ArrowUpRight,
    Plus,
    TrendingUp,
    Wallet,
} from 'lucide-react';
import { useState } from 'react';
import { PageHeader } from '@/components/common/page-header';
import { CashflowRecordDialog } from '@/components/finance/cashflow-record-dialog';
import { DebtManagerSection } from '@/components/finance/debt-manager-section';
import { WalletCardsGrid } from '@/components/finance/wallet-cards-grid';
import { WalletCreateDialog } from '@/components/finance/wallet-create-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { useCashiroo } from '@/hooks/use-cashiroo';
import { FINANCE_TX_TYPE_LABELS, formatRupiah } from '@/lib/format';
import type {
    FinanceAccountRecord,
    FinanceDebtRecord,
    FinanceSummary,
    FinanceTransactionRecord,
} from '@/types';

export default function FinanceCashflowPage({
    accounts,
    transactions,
    debts,
    summary,
    filters,
}: {
    accounts: FinanceAccountRecord[];
    transactions: FinanceTransactionRecord[];
    debts: FinanceDebtRecord[];
    summary: FinanceSummary;
    filters: { type: string };
}) {
    const { hasPermission } = useCashiroo();
    const [walletOpen, setWalletOpen] = useState(false);
    const [txOpen, setTxOpen] = useState(false);

    const canManageAccounts = hasPermission('finance.accounts.manage');

    const switchFilter = (type: string) => {
        router.get(
            '/modules/finance/cashflow',
            { type },
            { preserveState: true },
        );
    };

    return (
        <>
            <Head title="Arus Kas & Dompet (Keuangan)" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Arus Kas & Multi-Dompet"
                    description="Pantau saldo kas, rekening bank, QRIS, catat mutasi masuk/keluar/transfer, serta buku hutang supplier & piutang."
                    actions={
                        <div className="flex flex-wrap gap-2">
                            {hasPermission('finance.pnl.view') && (
                                <Button asChild variant="outline">
                                    <Link href="/modules/finance/profit-loss">
                                        <TrendingUp className="mr-2 size-4" />
                                        Laba Rugi
                                    </Link>
                                </Button>
                            )}
                            {canManageAccounts && (
                                <Button
                                    variant="outline"
                                    onClick={() => setWalletOpen(true)}
                                >
                                    <Wallet className="mr-2 size-4" />
                                    Tambah Dompet
                                </Button>
                            )}
                            <Button onClick={() => setTxOpen(true)}>
                                <Plus className="mr-2 size-4" />
                                Catat Mutasi
                            </Button>
                        </div>
                    }
                />

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Card>
                        <CardHeader className="pb-2">
                            <CardDescription>Total Saldo Dompet</CardDescription>
                            <CardTitle className="text-xl">
                                {formatRupiah(summary.totalBalance)}
                            </CardTitle>
                        </CardHeader>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardDescription>
                                Kas Masuk Bulan Ini
                            </CardDescription>
                            <CardTitle className="text-xl text-emerald-600">
                                +{formatRupiah(summary.totalInMonth)}
                            </CardTitle>
                        </CardHeader>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardDescription>
                                Kas Keluar Bulan Ini
                            </CardDescription>
                            <CardTitle className="text-xl text-rose-600">
                                -{formatRupiah(summary.totalOutMonth)}
                            </CardTitle>
                        </CardHeader>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardDescription>
                                Hutang / Piutang Aktif
                            </CardDescription>
                            <CardTitle className="text-sm font-semibold">
                                Hutang: {formatRupiah(summary.openPayable)}
                                <br />
                                Piutang: {formatRupiah(summary.openReceivable)}
                            </CardTitle>
                        </CardHeader>
                    </Card>
                </div>

                <WalletCardsGrid
                    accounts={accounts}
                    canManageAccounts={canManageAccounts}
                />

                <Card>
                    <CardHeader>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                                <CardTitle className="text-base">
                                    Riwayat Mutasi Keuangan
                                </CardTitle>
                                <CardDescription>
                                    50 mutasi terakhir pada seluruh dompet &amp;
                                    rekening outlet.
                                </CardDescription>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                                {[
                                    { key: 'all', label: 'Semua' },
                                    { key: 'in', label: 'Masuk' },
                                    { key: 'out', label: 'Keluar' },
                                    { key: 'transfer', label: 'Transfer' },
                                ].map((tab) => (
                                    <Button
                                        key={tab.key}
                                        size="sm"
                                        variant={
                                            filters.type === tab.key
                                                ? 'default'
                                                : 'outline'
                                        }
                                        onClick={() => switchFilter(tab.key)}
                                    >
                                        {tab.label}
                                    </Button>
                                ))}
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent>
                        {transactions.length === 0 ? (
                            <div className="rounded-lg border border-dashed py-8 text-center text-sm text-muted-foreground">
                                Belum ada mutasi keuangan tercatat.
                            </div>
                        ) : (
                            <div className="space-y-2">
                                {transactions.map((tx) => (
                                    <div
                                        key={tx.id}
                                        className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3 text-sm"
                                    >
                                        <div className="space-y-0.5">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <Badge
                                                    variant="outline"
                                                    className="gap-1"
                                                >
                                                    {tx.type === 'in' ? (
                                                        <ArrowDownLeft className="size-3 text-emerald-600" />
                                                    ) : tx.type === 'out' ? (
                                                        <ArrowUpRight className="size-3 text-rose-600" />
                                                    ) : (
                                                        <ArrowLeftRight className="size-3 text-blue-600" />
                                                    )}
                                                    {FINANCE_TX_TYPE_LABELS[
                                                        tx.type
                                                    ] ?? tx.type}
                                                </Badge>
                                                <span className="font-semibold">
                                                    {tx.category}
                                                </span>
                                                <span className="font-mono text-xs text-muted-foreground">
                                                    {tx.reference_number}
                                                </span>
                                            </div>
                                            <p className="text-xs text-muted-foreground">
                                                {tx.account_name}
                                                {tx.target_account_name
                                                    ? ` → ${tx.target_account_name}`
                                                    : ''}{' '}
                                                • {tx.transacted_at} •{' '}
                                                {tx.user_name}
                                            </p>
                                            {tx.description && (
                                                <p className="text-xs">
                                                    {tx.description}
                                                </p>
                                            )}
                                        </div>

                                        <p
                                            className={`font-bold ${
                                                tx.type === 'in'
                                                    ? 'text-emerald-600'
                                                    : tx.type === 'out'
                                                      ? 'text-rose-600'
                                                      : 'text-blue-600'
                                            }`}
                                        >
                                            {tx.type === 'in'
                                                ? '+'
                                                : tx.type === 'out'
                                                  ? '-'
                                                  : ''}
                                            {formatRupiah(tx.amount)}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>

                <DebtManagerSection debts={debts} accounts={accounts} />

                <WalletCreateDialog
                    open={walletOpen}
                    onOpenChange={setWalletOpen}
                />

                <CashflowRecordDialog
                    open={txOpen}
                    onOpenChange={setTxOpen}
                    accounts={accounts}
                />
            </div>
        </>
    );
}

FinanceCashflowPage.layout = {
    breadcrumbs: [
        { title: 'Arus Kas & Dompet', href: '/modules/finance/cashflow' },
    ],
};
