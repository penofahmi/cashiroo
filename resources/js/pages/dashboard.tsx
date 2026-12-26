import { Head, Link } from '@inertiajs/react';
import {
    ArrowRight,
    Blocks,
    Layers,
    ShieldCheck,
    Sparkles,
    Store,
} from 'lucide-react';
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
import { resolveModuleIcon } from '@/lib/module-icons';
import { dashboard } from '@/routes';
import type { ModuleDefinition } from '@/types';

type DashboardProps = {
    modules: ModuleDefinition[];
    stats: {
        totalOutlets: number;
        enabledModulesCount: number;
        registeredModulesCount: number;
        activePosSlotsCount: number;
    };
};

export default function Dashboard({ modules, stats }: DashboardProps) {
    const { currentOutlet, businessTypes, hasPermission } = useCashiroo();
    const activeModules = modules.filter((module) => module.is_enabled);

    return (
        <>
            <Head title="Dashboard" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <div className="flex items-center gap-2">
                            <h1 className="text-2xl font-semibold tracking-tight">
                                {currentOutlet?.name ?? 'Selamat Datang di Cashiroo'}
                            </h1>
                            {currentOutlet && (
                                <Badge variant="secondary">
                                    {businessTypes[currentOutlet.business_type]
                                        ?.label ?? currentOutlet.business_type}
                                </Badge>
                            )}
                        </div>
                        <p className="text-sm text-muted-foreground">
                            Fondasi POS modular siap digunakan untuk Kelontong,
                            F&amp;B, Bengkel, WhatsApp Gateway, dan bidang usaha
                            baru lainnya.
                        </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                        {hasPermission('core.modules.manage') && (
                            <Button asChild variant="outline" size="sm">
                                <Link href="/modules">
                                    <Blocks className="mr-2 size-4" />
                                    Atur Modul
                                </Link>
                            </Button>
                        )}
                        {(!currentOutlet ||
                            hasPermission('core.outlets.manage')) && (
                            <Button asChild size="sm">
                                <Link href="/outlets">
                                    <Store className="mr-2 size-4" />
                                    Kelola Outlet
                                </Link>
                            </Button>
                        )}
                    </div>
                </div>

                <div className="grid gap-4 md:grid-cols-3">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">
                                Total Outlet / Unit Usaha
                            </CardTitle>
                            <Store className="size-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {stats.totalOutlets}
                            </div>
                            <p className="text-xs text-muted-foreground">
                                Pindah antar usaha keluarga langsung dari
                                sidebar.
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">
                                Modul Aktif di Outlet Ini
                            </CardTitle>
                            <Blocks className="size-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {stats.enabledModulesCount}{' '}
                                <span className="text-sm font-normal text-muted-foreground">
                                    / {stats.registeredModulesCount}
                                </span>
                            </div>
                            <p className="text-xs text-muted-foreground">
                                Menu sidebar &amp; permission otomatis mengikuti
                                modul aktif.
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">
                                Slot POS Siap Aktif
                            </CardTitle>
                            <Layers className="size-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {stats.activePosSlotsCount}
                            </div>
                            <p className="text-xs text-muted-foreground">
                                Kemampuan khusus yang akan tampil di layar kasir
                                Fase 1–5.
                            </p>
                        </CardContent>
                    </Card>
                </div>

                <div className="grid gap-6 lg:grid-cols-3">
                    <Card className="lg:col-span-2">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <Sparkles className="size-4 text-primary" />
                                Modul Aktif pada Outlet Ini
                            </CardTitle>
                            <CardDescription>
                                Setiap modul menyuntikkan navigasi, permission
                                RBAC, dan slot layar kasir secara independen.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {activeModules.length === 0 ? (
                                <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                                    Belum ada modul aktif untuk outlet ini.
                                    Aktifkan modul melalui menu{' '}
                                    <Link
                                        href="/modules"
                                        className="font-medium text-primary underline"
                                    >
                                        Modul Bidang
                                    </Link>
                                    .
                                </div>
                            ) : (
                                <div className="grid gap-4 sm:grid-cols-2">
                                    {activeModules.map((module) => {
                                        const Icon = resolveModuleIcon(
                                            module.icon,
                                        );

                                        return (
                                            <div
                                                key={module.key}
                                                className="flex flex-col gap-3 rounded-lg border p-4"
                                            >
                                                <div className="flex items-start justify-between gap-2">
                                                    <div className="flex items-center gap-2.5">
                                                        <div className="flex size-9 items-center justify-center rounded-md bg-primary/10 text-primary">
                                                            <Icon className="size-4" />
                                                        </div>
                                                        <div>
                                                            <p className="text-sm font-semibold">
                                                                {module.name}
                                                            </p>
                                                            <p className="text-xs text-muted-foreground">
                                                                {module.category ===
                                                                'integration'
                                                                    ? 'Integrasi'
                                                                    : 'Bidang Usaha'}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <Badge variant="outline">
                                                        Aktif
                                                    </Badge>
                                                </div>

                                                <p className="text-xs leading-relaxed text-muted-foreground">
                                                    {module.description}
                                                </p>

                                                <div className="flex flex-wrap gap-1.5">
                                                    {module.pos_slots.map(
                                                        (slot) => (
                                                            <Badge
                                                                key={slot.slot}
                                                                variant="secondary"
                                                                className="text-[11px] font-normal"
                                                            >
                                                                {slot.label}
                                                            </Badge>
                                                        ),
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <ShieldCheck className="size-4 text-primary" />
                                Tahap Pembangunan Cashiroo
                            </CardTitle>
                            <CardDescription>
                                Roadmap modular bertahap dari fondasi hingga
                                semua bidang usaha.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-3 text-sm">
                            {[
                                {
                                    phase: 'Fase 0',
                                    label: 'Fondasi Modular, Outlet & RBAC',
                                    done: true,
                                },
                                {
                                    phase: 'Fase 1',
                                    label: 'Core POS, Shift, Struk & Backup',
                                    done: false,
                                },
                                {
                                    phase: 'Fase 2',
                                    label: 'Modul Kelontong & Kasbon',
                                    done: false,
                                },
                                {
                                    phase: 'Fase 3',
                                    label: 'Modul F&B (Meja, Open Bill, Dapur)',
                                    done: false,
                                },
                                {
                                    phase: 'Fase 4',
                                    label: 'Modul Bengkel (SPK & Komisi)',
                                    done: false,
                                },
                                {
                                    phase: 'Fase 5',
                                    label: 'WhatsApp Gateway & Order Inbox',
                                    done: false,
                                },
                            ].map((item) => (
                                <div
                                    key={item.phase}
                                    className="flex items-center justify-between gap-2 rounded-md border px-3 py-2"
                                >
                                    <div>
                                        <p className="text-xs font-semibold">
                                            {item.phase}
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                            {item.label}
                                        </p>
                                    </div>
                                    <Badge
                                        variant={
                                            item.done ? 'default' : 'outline'
                                        }
                                    >
                                        {item.done ? 'Aktif' : 'Berikutnya'}
                                    </Badge>
                                </div>
                            ))}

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
                </div>
            </div>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard',
            href: dashboard(),
        },
    ],
};
