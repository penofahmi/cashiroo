import { Link } from '@inertiajs/react';
import { ArrowRight, ShieldCheck } from 'lucide-react';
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

const roadmapPhases = [
    {
        phase: 'Fase 0',
        label: 'Fondasi Modular, Outlet, RBAC & Copilot',
        done: true,
    },
    {
        phase: 'Fase 1',
        label: 'Core POS, Shift Kasir, Struk & Backup DB',
        done: true,
    },
    {
        phase: 'Fase 2',
        label: 'Modul Kelontong (Multi-Satuan, Grosir, Kasbon)',
        done: true,
    },
    {
        phase: 'Fase 3',
        label: 'Modul F&B (Meja, Open Bill, Dapur)',
        done: true,
    },
    {
        phase: 'Fase 4',
        label: 'Modul Bengkel (Kendaraan, SPK & Komisi)',
        done: true,
    },
    {
        phase: 'Fase 5',
        label: 'Modul WhatsApp Gateway (Order Masuk & Struk WA)',
        done: true,
    },
    {
        phase: 'Fase 6',
        label: 'Keuangan Multi-Dompet & Akuntansi Jurnal Penuh',
        done: true,
    },
    {
        phase: 'Fase 7',
        label: 'Modul Promo/Loyalty & Pegawai/Absensi/Gaji',
        done: true,
    },
];

export function RoadmapCard() {
    const { hasPermission } = useCashiroo();
    const completedCount = roadmapPhases.filter((item) => item.done).length;
    const progressPercent = Math.round(
        (completedCount / roadmapPhases.length) * 100,
    );

    return (
        <Card>
            <CardHeader>
                <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2 text-base">
                        <ShieldCheck className="size-4 text-primary" />
                        Roadmap Cashiroo
                    </CardTitle>
                    <Badge variant="secondary">{progressPercent}%</Badge>
                </div>
                <CardDescription>
                    Pengembangan bertahap menuju POS modular penuh.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
                <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div
                        className="h-full rounded-full bg-primary transition-all"
                        style={{ width: `${progressPercent}%` }}
                    />
                </div>

                <div className="space-y-2">
                    {roadmapPhases.map((item) => (
                        <div
                            key={item.phase}
                            className="flex items-center justify-between gap-2 rounded-md border px-3 py-2"
                        >
                            <div>
                                <p className="text-xs font-semibold">
                                    {item.phase}
                                </p>
                                <p className="text-[11px] text-muted-foreground">
                                    {item.label}
                                </p>
                            </div>
                            <Badge variant={item.done ? 'default' : 'outline'}>
                                {item.done ? 'Selesai' : 'Rencana'}
                            </Badge>
                        </div>
                    ))}
                </div>

                {hasPermission('core.roles.manage') && (
                    <Button
                        asChild
                        variant="ghost"
                        className="w-full justify-between"
                        size="sm"
                    >
                        <Link href="/roles">
                            Kelola Role &amp; Permission Modular
                            <ArrowRight className="size-4" />
                        </Link>
                    </Button>
                )}
            </CardContent>
        </Card>
    );
}
