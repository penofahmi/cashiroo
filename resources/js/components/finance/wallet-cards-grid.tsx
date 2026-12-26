import { router } from '@inertiajs/react';
import { Building2, QrCode, Trash2, Wallet } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { FINANCE_ACCOUNT_TYPE_LABELS, formatRupiah } from '@/lib/format';
import type { FinanceAccountRecord } from '@/types';

export function WalletCardsGrid({
    accounts,
    canManageAccounts,
}: {
    accounts: FinanceAccountRecord[];
    canManageAccounts: boolean;
}) {
    const deleteAccount = (account: FinanceAccountRecord) => {
        if (!window.confirm(`Hapus dompet/rekening ${account.name}?`)) {
            return;
        }

        router.delete(`/modules/finance/accounts/${account.id}`, {
            preserveScroll: true,
        });
    };

    const getIcon = (type: string) => {
        if (type === 'bank') {
            return Building2;
        }

        if (type === 'qris') {
            return QrCode;
        }

        return Wallet;
    };

    return (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {accounts.map((acc) => {
                const Icon = getIcon(acc.account_type);

                return (
                    <Card key={acc.id}>
                        <CardHeader className="pb-2">
                            <div className="flex items-start justify-between gap-2">
                                <div className="space-y-1">
                                    <CardTitle className="flex items-center gap-2 text-sm">
                                        <Icon className="size-4 text-primary" />
                                        {acc.name}
                                    </CardTitle>
                                    <CardDescription className="font-mono text-xs">
                                        {acc.code}
                                        {acc.account_number
                                            ? ` • ${acc.account_number}`
                                            : ''}
                                    </CardDescription>
                                </div>
                                <div className="flex items-center gap-1">
                                    <Badge
                                        variant="secondary"
                                        className="text-[11px]"
                                    >
                                        {FINANCE_ACCOUNT_TYPE_LABELS[
                                            acc.account_type
                                        ] ?? acc.account_type}
                                    </Badge>
                                    {canManageAccounts && !acc.is_default && (
                                        <Button
                                            type="button"
                                            size="icon"
                                            variant="ghost"
                                            className="size-7 text-muted-foreground hover:text-destructive"
                                            onClick={() => deleteAccount(acc)}
                                        >
                                            <Trash2 className="size-3.5" />
                                        </Button>
                                    )}
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent>
                            <p className="text-xl font-bold tracking-tight">
                                {formatRupiah(acc.current_balance)}
                            </p>
                            <p className="mt-1 text-[11px] text-muted-foreground">
                                Saldo awal: {formatRupiah(acc.opening_balance)}
                            </p>
                        </CardContent>
                    </Card>
                );
            })}
        </div>
    );
}
