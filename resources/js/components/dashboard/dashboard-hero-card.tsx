import { Link } from '@inertiajs/react';
import {
    Activity,
    BarChart3,
    Blocks,
    ShoppingCart,
    Sparkles,
} from 'lucide-react';
import { useAiCopilot } from '@/components/copilot/ai-copilot-context';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useCashiroo } from '@/hooks/use-cashiroo';

export function DashboardHeroCard({
    hasOpenShift,
}: {
    hasOpenShift: boolean;
}) {
    const { currentOutlet, businessTypes, hasPermission } = useCashiroo();
    const { setOpen: setCopilotOpen } = useAiCopilot();

    const todayLabel = new Intl.DateTimeFormat('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    }).format(new Date());

    return (
        <Card className="relative overflow-hidden border-primary/25 bg-gradient-to-br from-primary/10 via-card to-card shadow-xs">
            <CardContent className="flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
                <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                        <Badge className="gap-1">
                            <Activity className="size-3" />
                            Cashiroo v1.0
                        </Badge>
                        {currentOutlet && (
                            <Badge variant="outline" className="bg-background/70">
                                {businessTypes[currentOutlet.business_type]
                                    ?.label ?? currentOutlet.business_type}
                            </Badge>
                        )}
                        <Badge
                            variant={hasOpenShift ? 'secondary' : 'outline'}
                            className="gap-1.5"
                        >
                            <span
                                className={`size-1.5 rounded-full ${
                                    hasOpenShift
                                        ? 'bg-emerald-500'
                                        : 'bg-amber-500'
                                }`}
                            />
                            {hasOpenShift
                                ? 'Shift Kasir Terbuka'
                                : 'Shift Belum Dibuka'}
                        </Badge>
                    </div>

                    <div>
                        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                            {currentOutlet?.name ?? 'Selamat Datang di Cashiroo'}
                        </h1>
                        <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
                            {todayLabel} — Kelola transaksi kasir, stok, modul
                            bidang usaha, dan laporan keuangan dari satu layar.
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap gap-2">
                    {hasPermission('core.pos.access') && (
                        <Button asChild size="sm" className="shadow-xs">
                            <Link href="/pos">
                                <ShoppingCart className="mr-2 size-4" />
                                Buka Kasir (POS)
                            </Link>
                        </Button>
                    )}
                    {hasPermission('core.reports.view') && (
                        <Button asChild variant="outline" size="sm">
                            <Link href="/reports">
                                <BarChart3 className="mr-2 size-4" />
                                Laporan
                            </Link>
                        </Button>
                    )}
                    <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setCopilotOpen(true)}
                    >
                        <Sparkles className="mr-2 size-4 text-primary" />
                        AI Copilot
                    </Button>
                    {hasPermission('core.modules.manage') && (
                        <Button asChild variant="outline" size="sm">
                            <Link href="/modules">
                                <Blocks className="mr-2 size-4" />
                                Modul
                            </Link>
                        </Button>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}
