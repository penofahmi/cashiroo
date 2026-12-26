import { Head, router } from '@inertiajs/react';
import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { CoaCreateDialog } from '@/components/accounting/coa-create-dialog';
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
import { ACCOUNTING_TYPE_LABELS, formatRupiah } from '@/lib/format';
import type { AccountingCoaRecord } from '@/types';

export default function AccountingCoaPage({
    accounts,
}: {
    accounts: AccountingCoaRecord[];
}) {
    const [createOpen, setCreateOpen] = useState(false);

    const deleteAccount = (acc: AccountingCoaRecord) => {
        if (!window.confirm(`Hapus akun ${acc.code} — ${acc.name}?`)) {
            return;
        }

        router.delete(`/modules/accounting/coa/${acc.id}`, {
            preserveScroll: true,
        });
    };

    return (
        <>
            <Head title="Bagan Akun (COA) — Akuntansi" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Bagan Akun (Chart of Accounts)"
                    description="Daftar akun akuntansi standar UMKM outlet untuk pencatatan jurnal double-entry."
                    actions={
                        <Button onClick={() => setCreateOpen(true)}>
                            <Plus className="mr-2 size-4" />
                            Tambah Akun COA
                        </Button>
                    }
                />

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">
                            Daftar Akun Aktif ({accounts.length})
                        </CardTitle>
                        <CardDescription>
                            Akun sistem otomatis disediakan dan tidak dapat
                            dihapus.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="overflow-x-auto rounded-lg border">
                            <table className="w-full text-sm">
                                <thead className="bg-muted/50 text-xs text-muted-foreground">
                                    <tr>
                                        <th className="px-3 py-2.5 text-left">
                                            Kode
                                        </th>
                                        <th className="px-3 py-2.5 text-left">
                                            Nama Akun
                                        </th>
                                        <th className="px-3 py-2.5 text-left">
                                            Kelompok
                                        </th>
                                        <th className="px-3 py-2.5 text-left">
                                            Normal
                                        </th>
                                        <th className="px-3 py-2.5 text-right">
                                            Saldo Berjalan
                                        </th>
                                        <th className="px-3 py-2.5 text-right">
                                            Aksi
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {accounts.map((acc) => (
                                        <tr key={acc.id}>
                                            <td className="px-3 py-2.5 font-mono font-semibold">
                                                {acc.code}
                                            </td>
                                            <td className="px-3 py-2.5">
                                                {acc.name}
                                                {acc.is_system && (
                                                    <Badge
                                                        variant="outline"
                                                        className="ml-2 text-[10px]"
                                                    >
                                                        Sistem
                                                    </Badge>
                                                )}
                                            </td>
                                            <td className="px-3 py-2.5 text-xs">
                                                <Badge variant="secondary">
                                                    {ACCOUNTING_TYPE_LABELS[
                                                        acc.type
                                                    ] ?? acc.type}
                                                </Badge>
                                            </td>
                                            <td className="px-3 py-2.5 text-xs capitalize">
                                                {acc.normal_balance}
                                            </td>
                                            <td className="px-3 py-2.5 text-right font-mono font-semibold">
                                                {formatRupiah(acc.balance)}
                                            </td>
                                            <td className="px-3 py-2.5 text-right">
                                                {!acc.is_system && (
                                                    <Button
                                                        type="button"
                                                        size="icon"
                                                        variant="ghost"
                                                        className="size-7 text-muted-foreground hover:text-destructive"
                                                        onClick={() =>
                                                            deleteAccount(acc)
                                                        }
                                                    >
                                                        <Trash2 className="size-3.5" />
                                                    </Button>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </CardContent>
                </Card>

                <CoaCreateDialog
                    open={createOpen}
                    onOpenChange={setCreateOpen}
                />
            </div>
        </>
    );
}

AccountingCoaPage.layout = {
    breadcrumbs: [
        { title: 'Bagan Akun (COA)', href: '/modules/accounting/coa' },
    ],
};
