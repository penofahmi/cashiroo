import { router } from '@inertiajs/react';
import { RotateCcw } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { formatRupiah, JOURNAL_SOURCE_LABELS } from '@/lib/format';
import type { JournalEntryRecord } from '@/types';

export function JournalEntryCard({ entry }: { entry: JournalEntryRecord }) {
    const handleReverse = () => {
        if (
            !window.confirm(
                `Buat jurnal pembalik untuk ${entry.entry_number}? Jurnal asli tetap tersimpan demi jejak audit.`,
            )
        ) {
            return;
        }

        router.post(
            `/modules/accounting/journals/${entry.id}/reverse`,
            {},
            { preserveScroll: true },
        );
    };

    return (
        <Card>
            <CardHeader className="pb-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                        <CardTitle className="flex flex-wrap items-center gap-2 text-sm">
                            <span className="font-mono">
                                {entry.entry_number}
                            </span>
                            <Badge variant="outline">
                                {JOURNAL_SOURCE_LABELS[entry.source_type] ??
                                    entry.source_type}
                            </Badge>
                            {entry.status === 'reversed' && (
                                <Badge variant="secondary">Dibalik</Badge>
                            )}
                        </CardTitle>
                        <CardDescription className="text-xs">
                            {entry.entry_date} • {entry.description} • oleh{' '}
                            {entry.user_name}
                        </CardDescription>
                    </div>
                    {entry.status === 'posted' &&
                        entry.source_type !== 'reversal' && (
                            <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                onClick={handleReverse}
                            >
                                <RotateCcw className="mr-1.5 size-3.5" />
                                Balik Jurnal
                            </Button>
                        )}
                </div>
            </CardHeader>
            <CardContent>
                <div className="overflow-x-auto rounded-md border">
                    <table className="w-full text-xs">
                        <thead className="bg-muted/50 text-muted-foreground">
                            <tr>
                                <th className="px-3 py-2 text-left">Akun</th>
                                <th className="px-3 py-2 text-left">
                                    Keterangan
                                </th>
                                <th className="px-3 py-2 text-right">Debit</th>
                                <th className="px-3 py-2 text-right">Kredit</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {entry.lines.map((line) => (
                                <tr key={line.id}>
                                    <td
                                        className={`px-3 py-2 font-medium ${line.credit > 0 ? 'pl-7' : ''}`}
                                    >
                                        <span className="mr-2 font-mono text-muted-foreground">
                                            {line.account_code}
                                        </span>
                                        {line.account_name}
                                    </td>
                                    <td className="px-3 py-2 text-muted-foreground">
                                        {line.description ?? '-'}
                                    </td>
                                    <td className="px-3 py-2 text-right font-mono">
                                        {line.debit > 0
                                            ? formatRupiah(line.debit)
                                            : '-'}
                                    </td>
                                    <td className="px-3 py-2 text-right font-mono">
                                        {line.credit > 0
                                            ? formatRupiah(line.credit)
                                            : '-'}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                        <tfoot className="bg-muted/30 font-semibold">
                            <tr>
                                <td colSpan={2} className="px-3 py-2">
                                    Total
                                </td>
                                <td className="px-3 py-2 text-right font-mono">
                                    {formatRupiah(entry.total_debit)}
                                </td>
                                <td className="px-3 py-2 text-right font-mono">
                                    {formatRupiah(entry.total_credit)}
                                </td>
                            </tr>
                        </tfoot>
                    </table>
                </div>
            </CardContent>
        </Card>
    );
}
