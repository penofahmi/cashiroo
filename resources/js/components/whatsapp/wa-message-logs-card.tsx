import { ArrowDownLeft, ArrowUpRight, History } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { WHATSAPP_MESSAGE_TYPE_LABELS } from '@/lib/format';
import type { WhatsAppMessageLogRecord } from '@/types';

export function WaMessageLogsCard({
    logs,
}: {
    logs: WhatsAppMessageLogRecord[];
}) {
    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                    <History className="size-4 text-primary" />
                    Riwayat Pesan WhatsApp (30 Terakhir)
                </CardTitle>
                <CardDescription>
                    Log pengiriman struk digital, konfirmasi order, tes kirim,
                    dan pesan webhook masuk.
                </CardDescription>
            </CardHeader>
            <CardContent>
                {logs.length === 0 ? (
                    <div className="rounded-lg border border-dashed py-8 text-center text-sm text-muted-foreground">
                        Belum ada riwayat pesan WhatsApp untuk outlet ini.
                    </div>
                ) : (
                    <div className="space-y-3">
                        {logs.map((log) => (
                            <div
                                key={log.id}
                                className="space-y-2 rounded-lg border p-3 text-xs"
                            >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <Badge
                                            variant="outline"
                                            className="gap-1"
                                        >
                                            {log.direction === 'inbound' ? (
                                                <ArrowDownLeft className="size-3 text-emerald-600" />
                                            ) : (
                                                <ArrowUpRight className="size-3 text-blue-600" />
                                            )}
                                            {log.direction === 'inbound'
                                                ? 'Masuk'
                                                : 'Keluar'}
                                        </Badge>
                                        <span className="font-mono font-semibold">
                                            {log.phone}
                                        </span>
                                        <Badge variant="secondary">
                                            {WHATSAPP_MESSAGE_TYPE_LABELS[
                                                log.message_type
                                            ] ?? log.message_type}
                                        </Badge>
                                        <Badge variant="outline">
                                            {log.driver}
                                        </Badge>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Badge
                                            variant={
                                                log.status === 'sent'
                                                    ? 'default'
                                                    : 'destructive'
                                            }
                                        >
                                            {log.status === 'sent'
                                                ? 'Terkirim'
                                                : 'Gagal'}
                                        </Badge>
                                        <span className="text-muted-foreground">
                                            {log.sent_at ?? '-'} •{' '}
                                            {log.user_name}
                                        </span>
                                    </div>
                                </div>

                                <p className="rounded bg-muted/40 p-2 whitespace-pre-wrap text-foreground">
                                    {log.body}
                                </p>

                                {log.error_message && (
                                    <p className="text-destructive">
                                        Error: {log.error_message}
                                    </p>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
