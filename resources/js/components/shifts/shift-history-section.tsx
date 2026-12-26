import { ArrowDownCircle, ArrowUpCircle, Clock } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatRupiah } from '@/lib/format';
import type { CashMovementRecord, ShiftHistoryRecord } from '@/types';

export function ShiftHistorySection({
    movements,
    shiftHistory,
}: {
    movements: CashMovementRecord[];
    shiftHistory: ShiftHistoryRecord[];
}) {
    return (
        <div className="grid gap-6 lg:grid-cols-2">
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">
                        Mutasi Kas Operasional Terakhir
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    {movements.length === 0 ? (
                        <p className="py-6 text-center text-xs text-muted-foreground">
                            Belum ada mutasi kas tercatat.
                        </p>
                    ) : (
                        <div className="space-y-2">
                            {movements.map((m) => (
                                <div
                                    key={m.id}
                                    className="flex items-center justify-between gap-2 rounded-lg border p-3 text-xs"
                                >
                                    <div className="flex items-start gap-2">
                                        {m.type === 'in' ? (
                                            <ArrowDownCircle className="mt-0.5 size-4 text-emerald-500" />
                                        ) : (
                                            <ArrowUpCircle className="mt-0.5 size-4 text-rose-500" />
                                        )}
                                        <div>
                                            <p className="font-medium">
                                                {m.description}
                                            </p>
                                            <p className="text-muted-foreground">
                                                {m.happened_at} · {m.category} ·{' '}
                                                {m.user_name}
                                            </p>
                                        </div>
                                    </div>
                                    <span
                                        className={`font-semibold ${
                                            m.type === 'in'
                                                ? 'text-emerald-600 dark:text-emerald-400'
                                                : 'text-rose-600 dark:text-rose-400'
                                        }`}
                                    >
                                        {m.type === 'in' ? '+' : '-'}
                                        {formatRupiah(m.amount)}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                        <Clock className="size-4 text-primary" />
                        Riwayat Tutup Shift
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    {shiftHistory.length === 0 ? (
                        <p className="py-6 text-center text-xs text-muted-foreground">
                            Belum ada riwayat shift ditutup.
                        </p>
                    ) : (
                        <div className="space-y-2">
                            {shiftHistory.map((shift) => (
                                <div
                                    key={shift.id}
                                    className="rounded-lg border p-3 text-xs"
                                >
                                    <div className="flex items-center justify-between">
                                        <span className="font-mono font-semibold">
                                            {shift.shift_code}
                                        </span>
                                        <Badge
                                            variant={
                                                shift.difference === 0
                                                    ? 'secondary'
                                                    : 'destructive'
                                            }
                                        >
                                            Selisih:{' '}
                                            {formatRupiah(shift.difference)}
                                        </Badge>
                                    </div>
                                    <p className="mt-1 text-muted-foreground">
                                        {shift.opened_at} → {shift.closed_at} ·
                                        Kasir: {shift.user_name}
                                    </p>
                                    <p className="mt-1">
                                        Ekspektasi:{' '}
                                        <strong>
                                            {formatRupiah(shift.expected_cash)}
                                        </strong>{' '}
                                        · Aktual:{' '}
                                        <strong>
                                            {formatRupiah(shift.actual_cash)}
                                        </strong>
                                    </p>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
