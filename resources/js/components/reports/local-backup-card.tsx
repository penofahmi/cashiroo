import { router } from '@inertiajs/react';
import { DatabaseBackup, Download } from 'lucide-react';
import { useState } from 'react';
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
import type { LocalBackupRow } from '@/types';

export function LocalBackupCard({ backups }: { backups: LocalBackupRow[] }) {
    const { hasPermission } = useCashiroo();
    const canBackup = hasPermission('core.backup.run');
    const [creating, setCreating] = useState(false);

    const runBackup = () => {
        setCreating(true);
        router.post(
            '/backups',
            {},
            {
                preserveScroll: true,
                onFinish: () => setCreating(false),
            },
        );
    };

    return (
        <Card>
            <CardHeader>
                <div className="flex items-center justify-between gap-2">
                    <div>
                        <CardTitle className="flex items-center gap-2 text-base">
                            <DatabaseBackup className="size-4 text-primary" />
                            Backup Lokal
                        </CardTitle>
                        <CardDescription>
                            Snapshot JSON aman untuk laptop Laragon.
                        </CardDescription>
                    </div>
                    {canBackup && (
                        <Button
                            size="sm"
                            disabled={creating}
                            onClick={runBackup}
                        >
                            Buat Backup
                        </Button>
                    )}
                </div>
            </CardHeader>
            <CardContent>
                {backups.length === 0 ? (
                    <p className="py-6 text-center text-xs text-muted-foreground">
                        Belum ada file backup. Klik Buat Backup secara rutin
                        agar data aman.
                    </p>
                ) : (
                    <div className="space-y-2">
                        {backups.map((b) => (
                            <div
                                key={b.filename}
                                className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs"
                            >
                                <div className="min-w-0">
                                    <p className="truncate font-mono font-medium">
                                        {b.filename}
                                    </p>
                                    <p className="text-muted-foreground">
                                        {b.created_at} ·{' '}
                                        <Badge
                                            variant="outline"
                                            className="px-1 py-0 text-[10px]"
                                        >
                                            {b.size_kb} KB
                                        </Badge>
                                    </p>
                                </div>
                                {canBackup && (
                                    <Button
                                        asChild
                                        variant="ghost"
                                        size="icon"
                                        className="size-8 shrink-0"
                                    >
                                        <a
                                            href={`/backups/${encodeURIComponent(b.filename)}/download`}
                                        >
                                            <Download className="size-4" />
                                        </a>
                                    </Button>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
