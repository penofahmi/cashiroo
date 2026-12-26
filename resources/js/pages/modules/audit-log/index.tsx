import { Head, router } from '@inertiajs/react';
import { History, Search } from 'lucide-react';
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
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';

type AuditLogRow = {
    id: number;
    module_key: string;
    action: string;
    description: string;
    user_name: string;
    ip_address: string | null;
    created_at: string | null;
    created_at_human: string | null;
};

export default function AuditLogIndex({
    logs,
    filters,
}: {
    logs: AuditLogRow[];
    filters: { search: string; action: string };
}) {
    const [search, setSearch] = useState(filters.search);
    const [action, setAction] = useState(filters.action);

    const applyFilter = (e: React.FormEvent) => {
        e.preventDefault();
        router.get(
            '/modules/audit-log',
            { search, action },
            { preserveState: true },
        );
    };

    return (
        <>
            <Head title="Log Aktivitas Sistem" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">
                            Log Aktivitas Sistem (Audit Trail)
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Rekam jejak otomatis transaksi kasir, void nota,
                            buka/tutup shift, kulakan, perubahan katalog, dan
                            pengaturan modul.
                        </p>
                    </div>

                    <form
                        onSubmit={applyFilter}
                        className="flex flex-wrap items-center gap-2"
                    >
                        <div className="relative">
                            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari aktivitas..."
                                className="h-9 w-48 pl-8"
                            />
                        </div>
                        <Select value={action} onValueChange={setAction}>
                            <SelectTrigger className="h-9 w-36">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Semua Aksi</SelectItem>
                                <SelectItem value="pos.">Kasir (POS)</SelectItem>
                                <SelectItem value="shift.">Shift Kasir</SelectItem>
                                <SelectItem value="purchase.">
                                    Kulakan
                                </SelectItem>
                                <SelectItem value="catalog.">Katalog</SelectItem>
                                <SelectItem value="module.">Modul</SelectItem>
                                <SelectItem value="backup.">Backup</SelectItem>
                            </SelectContent>
                        </Select>
                        <Button type="submit" size="sm" className="h-9">
                            Filter
                        </Button>
                    </form>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base">
                            <History className="size-4 text-primary" />
                            100 Aktivitas Terakhir
                        </CardTitle>
                        <CardDescription>
                            Modul ini dapat diaktifkan atau dimatikan kapan saja
                            per outlet melalui menu Modul Bidang.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {logs.length === 0 ? (
                            <div className="rounded-lg border border-dashed py-10 text-center text-sm text-muted-foreground">
                                Belum ada catatan log aktivitas.
                            </div>
                        ) : (
                            <div className="space-y-2">
                                {logs.map((log) => (
                                    <div
                                        key={log.id}
                                        className="flex flex-col justify-between gap-2 rounded-lg border p-3 text-xs sm:flex-row sm:items-center"
                                    >
                                        <div className="space-y-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <Badge
                                                    variant="secondary"
                                                    className="font-mono text-[10px]"
                                                >
                                                    {log.action}
                                                </Badge>
                                                <span className="font-medium text-foreground">
                                                    {log.description}
                                                </span>
                                            </div>
                                            <p className="text-muted-foreground">
                                                Pelaku: {log.user_name}
                                                {log.ip_address
                                                    ? ` · IP: ${log.ip_address}`
                                                    : ''}
                                            </p>
                                        </div>
                                        <div className="shrink-0 text-right text-muted-foreground">
                                            <p>{log.created_at}</p>
                                            {log.created_at_human && (
                                                <p className="text-[11px]">
                                                    {log.created_at_human}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

AuditLogIndex.layout = {
    breadcrumbs: [
        { title: 'Log Aktivitas Sistem', href: '/modules/audit-log' },
    ],
};
