import { Link } from '@inertiajs/react';
import { Activity, Blocks, ShoppingCart, Sparkles } from 'lucide-react';
import { useAiCopilot } from '@/components/copilot/ai-copilot-context';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useCashiroo } from '@/hooks/use-cashiroo';

export function DashboardHeroCard() {
    const { currentOutlet, businessTypes, hasPermission } = useCashiroo();
    const { setOpen: setCopilotOpen } = useAiCopilot();

    return (
        <Card className="border-primary/20 bg-gradient-to-br from-card via-card to-primary/5">
            <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="secondary" className="gap-1">
                            <Activity className="size-3" />
                            Admin Control Center
                        </Badge>
                        {currentOutlet && (
                            <Badge variant="outline">
                                {businessTypes[currentOutlet.business_type]
                                    ?.label ?? currentOutlet.business_type}
                            </Badge>
                        )}
                    </div>
                    <h1 className="text-2xl font-semibold tracking-tight">
                        {currentOutlet?.name ?? 'Selamat Datang di Cashiroo'}
                    </h1>
                    <p className="max-w-2xl text-sm text-muted-foreground">
                        Pantau kesiapan outlet, aktifkan modul bidang usaha
                        secara dinamis, kelola hak akses tim, dan gunakan AI
                        Copilot lokal kapan saja.
                    </p>
                </div>

                <div className="flex flex-wrap gap-2">
                    {hasPermission('core.pos.access') && (
                        <Button asChild size="sm">
                            <Link href="/pos">
                                <ShoppingCart className="mr-2 size-4" />
                                Buka Kasir (POS)
                            </Link>
                        </Button>
                    )}
                    <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setCopilotOpen(true)}
                    >
                        <Sparkles className="mr-2 size-4 text-primary" />
                        Tanya AI Copilot
                    </Button>
                    {hasPermission('core.modules.manage') && (
                        <Button asChild variant="outline" size="sm">
                            <Link href="/modules">
                                <Blocks className="mr-2 size-4" />
                                Atur Modul
                            </Link>
                        </Button>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}
