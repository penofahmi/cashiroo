import { Head, router } from '@inertiajs/react';
import { type FormEvent, useState } from 'react';
import { BalanceSheetCard } from '@/components/accounting/balance-sheet-card';
import { PageHeader } from '@/components/common/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { formatRupiah } from '@/lib/format';
import type {
    AccountingAccountOption,
    BalanceSheetData,
    LedgerRowRecord,
    TrialBalanceData,
} from '@/types';

export default function AccountingLedgerPage({
    filters,
    accounts,
    ledgerRows,
    trialBalance,
    balanceSheet,
}: {
    filters: { from: string; to: string; account_id: number | null };
    accounts: AccountingAccountOption[];
    ledgerRows: LedgerRowRecord[];
    trialBalance: TrialBalanceData | null;
    balanceSheet: BalanceSheetData | null;
}) {
    const [tab, setTab] = useState<'ledger' | 'trial' | 'balance'>('ledger');
    const [from, setFrom] = useState(filters.from);
    const [to, setTo] = useState(filters.to);
    const [accountId, setAccountId] = useState(
        filters.account_id ? String(filters.account_id) : '',
    );

    const applyFilter = (e: FormEvent) => {
        e.preventDefault();
        router.get(
            '/modules/accounting/ledger',
            {
                from,
                to,
                account_id: accountId || undefined,
            },
            { preserveState: true },
        );
    };

    return (
        <>
            <Head title="Buku Besar, Neraca Saldo & Neraca — Akuntansi" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Buku Besar, Neraca Saldo & Neraca"
                    description="Laporan akuntansi penuh berbasis jurnal double-entry outlet."
                />

                <form
                    onSubmit={applyFilter}
                    className="flex flex-wrap items-end gap-3 rounded-lg border bg-card p-4"
                >
                    <div className="space-y-1">
                        <Label htmlFor="acc-from">Dari Tanggal</Label>
                        <Input
                            id="acc-from"
                            type="date"
                            value={from}
                            onChange={(e) => setFrom(e.target.value)}
                        />
                    </div>
                    <div className="space-y-1">
                        <Label htmlFor="acc-to">Sampai / Per Tanggal</Label>
                        <Input
                            id="acc-to"
                            type="date"
                            value={to}
                            onChange={(e) => setTo(e.target.value)}
                        />
                    </div>
                    <div className="min-w-[240px] space-y-1">
                        <Label>Akun Buku Besar</Label>
                        <Select
                            value={accountId}
                            onValueChange={setAccountId}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Pilih akun" />
                            </SelectTrigger>
                            <SelectContent>
                                {accounts.map((acc) => (
                                    <SelectItem
                                        key={acc.id}
                                        value={String(acc.id)}
                                    >
                                        {acc.code} — {acc.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <Button type="submit">Terapkan</Button>
                </form>

                <div className="flex flex-wrap gap-2">
                    <Button
                        size="sm"
                        variant={tab === 'ledger' ? 'default' : 'outline'}
                        onClick={() => setTab('ledger')}
                    >
                        Buku Besar (General Ledger)
                    </Button>
                    <Button
                        size="sm"
                        variant={tab === 'trial' ? 'default' : 'outline'}
                        onClick={() => setTab('trial')}
                    >
                        Neraca Saldo (Trial Balance)
                    </Button>
                    <Button
                        size="sm"
                        variant={tab === 'balance' ? 'default' : 'outline'}
                        onClick={() => setTab('balance')}
                    >
                        Neraca (Balance Sheet)
                    </Button>
                </div>

                {tab === 'ledger' && (
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">
                                Mutasi Buku Besar
                            </CardTitle>
                            <CardDescription>
                                Periode {filters.from} s.d. {filters.to}
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {ledgerRows.length === 0 ? (
                                <div className="rounded-lg border border-dashed py-8 text-center text-sm text-muted-foreground">
                                    Belum ada mutasi jurnal untuk akun ini pada
                                    periode yang dipilih.
                                </div>
                            ) : (
                                <div className="overflow-x-auto rounded-lg border">
                                    <table className="w-full text-xs">
                                        <thead className="bg-muted/50 text-muted-foreground">
                                            <tr>
                                                <th className="px-3 py-2 text-left">
                                                    Tanggal
                                                </th>
                                                <th className="px-3 py-2 text-left">
                                                    No. Jurnal
                                                </th>
                                                <th className="px-3 py-2 text-left">
                                                    Uraian
                                                </th>
                                                <th className="px-3 py-2 text-right">
                                                    Debit
                                                </th>
                                                <th className="px-3 py-2 text-right">
                                                    Kredit
                                                </th>
                                                <th className="px-3 py-2 text-right">
                                                    Saldo Berjalan
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y">
                                            {ledgerRows.map((row) => (
                                                <tr key={row.id}>
                                                    <td className="px-3 py-2">
                                                        {row.entry_date}
                                                    </td>
                                                    <td className="px-3 py-2 font-mono">
                                                        {row.entry_number}
                                                    </td>
                                                    <td className="px-3 py-2">
                                                        {row.description}
                                                    </td>
                                                    <td className="px-3 py-2 text-right font-mono">
                                                        {row.debit > 0
                                                            ? formatRupiah(
                                                                  row.debit,
                                                              )
                                                            : '-'}
                                                    </td>
                                                    <td className="px-3 py-2 text-right font-mono">
                                                        {row.credit > 0
                                                            ? formatRupiah(
                                                                  row.credit,
                                                              )
                                                            : '-'}
                                                    </td>
                                                    <td className="px-3 py-2 text-right font-mono font-semibold">
                                                        {formatRupiah(
                                                            row.running_balance,
                                                        )}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                )}

                {tab === 'trial' && trialBalance && (
                    <Card>
                        <CardHeader>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                    <CardTitle className="text-base">
                                        Neraca Saldo (Trial Balance)
                                    </CardTitle>
                                    <CardDescription>
                                        Saldo akumulasi sampai dengan{' '}
                                        {filters.to}
                                    </CardDescription>
                                </div>
                                <Badge
                                    variant={
                                        trialBalance.is_balanced
                                            ? 'default'
                                            : 'destructive'
                                    }
                                >
                                    {trialBalance.is_balanced
                                        ? 'Seimbang (Balanced)'
                                        : 'Tidak Seimbang'}
                                </Badge>
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="overflow-x-auto rounded-lg border">
                                <table className="w-full text-xs">
                                    <thead className="bg-muted/50 text-muted-foreground">
                                        <tr>
                                            <th className="px-3 py-2 text-left">
                                                Kode
                                            </th>
                                            <th className="px-3 py-2 text-left">
                                                Nama Akun
                                            </th>
                                            <th className="px-3 py-2 text-right">
                                                Saldo Debit
                                            </th>
                                            <th className="px-3 py-2 text-right">
                                                Saldo Kredit
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y">
                                        {trialBalance.rows.map((row) => (
                                            <tr key={row.id}>
                                                <td className="px-3 py-2 font-mono">
                                                    {row.code}
                                                </td>
                                                <td className="px-3 py-2 font-medium">
                                                    {row.name}
                                                </td>
                                                <td className="px-3 py-2 text-right font-mono">
                                                    {row.ending_debit > 0
                                                        ? formatRupiah(
                                                              row.ending_debit,
                                                          )
                                                        : '-'}
                                                </td>
                                                <td className="px-3 py-2 text-right font-mono">
                                                    {row.ending_credit > 0
                                                        ? formatRupiah(
                                                              row.ending_credit,
                                                          )
                                                        : '-'}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                    <tfoot className="bg-muted/40 font-bold">
                                        <tr>
                                            <td
                                                colSpan={2}
                                                className="px-3 py-2.5"
                                            >
                                                Total Neraca Saldo
                                            </td>
                                            <td className="px-3 py-2.5 text-right font-mono">
                                                {formatRupiah(
                                                    trialBalance.total_debit,
                                                )}
                                            </td>
                                            <td className="px-3 py-2.5 text-right font-mono">
                                                {formatRupiah(
                                                    trialBalance.total_credit,
                                                )}
                                            </td>
                                        </tr>
                                    </tfoot>
                                </table>
                            </div>
                        </CardContent>
                    </Card>
                )}

                {tab === 'balance' && balanceSheet && (
                    <BalanceSheetCard data={balanceSheet} />
                )}
            </div>
        </>
    );
}

AccountingLedgerPage.layout = {
    breadcrumbs: [
        { title: 'Buku Besar & Neraca', href: '/modules/accounting/ledger' },
    ],
};
