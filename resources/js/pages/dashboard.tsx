import { Head, Link, router } from '@inertiajs/react';
import {
    Activity,
    AlertTriangle,
    ArrowRight,
    Bell,
    Blocks,
    CheckCircle2,
    Database,
    Info,
    Layers,
    MessageCircle,
    Power,
    Server,
    ShieldCheck,
    ShoppingCart,
    Sparkles,
    Users,
} from 'lucide-react';
import { useState } from 'react';
import { useAiCopilot } from '@/components/copilot/ai-copilot-context';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { useCashiroo } from '@/hooks/use-cashiroo';
import { formatRupiah } from '@/lib/format';
import { resolveModuleIcon } from '@/lib/module-icons';
import { dashboard } from '@/routes';
import type { ModuleDefinition, OutletNotificationItem } from '@/types';

type DashboardProps = {
    modules: ModuleDefinition[];
    stats: {
        totalOutlets: number;
        enabledModulesCount: number;
        registeredModulesCount: number;
        activePosSlotsCount: number;
        membersCount: number;
        rolesCount: number;
        unreadNotificationsCount: number;
        todaySales: number;
        todayTransactionsCount: number;
        lowStockCount: number;
        hasOpenShift: boolean;
    };
    systemHealth: {
        databaseDriver: string;
        whatsappDriver: string;
        whatsappStatus: string;
        whatsappConnected: boolean;
        phpVersion: string;
        laravelVersion: string;
        appEnv: string;
    };
    recentNotifications: OutletNotificationItem[];
};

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
        done: false,
    },
    {
        phase: 'Fase 3',
        label: 'Modul F&B (Meja, Open Bill, Dapur)',
        done: false,
    },
    {
        phase: 'Fase 4',
        label: 'Modul Bengkel (Kendaraan, SPK & Komisi)',
        done: false,
    },
    {
        phase: 'Fase 5',
        label: 'WhatsApp Gateway & Order Inbox',
        done: false,
    },
];

function notificationIcon(level: string) {
    switch (level) {
        case 'success':
            return (
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-500" />
            );
        case 'warning':
            return (
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-500" />
            );
        default:
            return <Info className="mt-0.5 size-4 shrink-0 text-sky-500" />;
    }
}

export default function Dashboard({
    modules,
    stats,
    systemHealth,
    recentNotifications,
}: DashboardProps) {
    const { currentOutlet, businessTypes, hasPermission } = useCashiroo();
    const { setOpen: setCopilotOpen } = useAiCopilot();
    const [togglingKey, setTogglingKey] = useState<string | null>(null);

    const canManageModules = hasPermission('core.modules.manage');
    const canManageRoles = hasPermission('core.roles.manage');

    const handleQuickToggle = (module: ModuleDefinition) => {
        if (!canManageModules) {
            return;
        }

        setTogglingKey(module.key);

        router.post(
            `/modules/${module.key}/toggle`,
            { is_enabled: !module.is_enabled },
            {
                preserveScroll: true,
                onFinish: () => setTogglingKey(null),
            },
        );
    };

    const completedCount = roadmapPhases.filter((item) => item.done).length;
    const progressPercent = Math.round(
        (completedCount / roadmapPhases.length) * 100,
    );

    return (
        <>
            <Head title="Dashboard Admin" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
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
                                        {businessTypes[
                                            currentOutlet.business_type
                                        ]?.label ?? currentOutlet.business_type}
                                    </Badge>
                                )}
                            </div>
                            <h1 className="text-2xl font-semibold tracking-tight">
                                {currentOutlet?.name ??
                                    'Selamat Datang di Cashiroo'}
                            </h1>
                            <p className="max-w-2xl text-sm text-muted-foreground">
                                Pantau kesiapan outlet, aktifkan modul bidang
                                usaha secara dinamis, kelola hak akses tim, dan
                                gunakan AI Copilot lokal kapan saja.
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
                            {canManageModules && (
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

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">
                                Omzet Hari Ini
                            </CardTitle>
                            <ShoppingCart className="size-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {formatRupiah(stats.todaySales)}
                            </div>
                            <p className="text-xs text-muted-foreground">
                                {stats.todayTransactionsCount} transaksi ·{' '}
                                {stats.hasOpenShift
                                    ? 'Shift kasir buka'
                                    : 'Shift belum dibuka'}
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">
                                Modul Aktif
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
                                {stats.activePosSlotsCount} slot POS siap pakai
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">
                                Tim &amp; Role RBAC
                            </CardTitle>
                            <Users className="size-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {stats.membersCount}{' '}
                                <span className="text-sm font-normal text-muted-foreground">
                                    anggota
                                </span>
                            </div>
                            <p className="text-xs text-muted-foreground">
                                {stats.rolesCount} role preset &amp; custom
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">
                                Notifikasi Baru
                            </CardTitle>
                            <Bell className="size-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {stats.unreadNotificationsCount}
                            </div>
                            <p className="text-xs text-muted-foreground">
                                Pantau pembaruan sistem &amp; modul
                            </p>
                        </CardContent>
                    </Card>
                </div>

                <div className="grid gap-6 lg:grid-cols-3">
                    <div className="space-y-6 lg:col-span-2">
                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between gap-2">
                                <div>
                                    <CardTitle className="flex items-center gap-2 text-base">
                                        <Layers className="size-4 text-primary" />
                                        Kontrol Cepat Modul Outlet
                                    </CardTitle>
                                    <CardDescription>
                                        Aktifkan atau matikan modul sesuai
                                        kebutuhan bidang usaha pada outlet ini.
                                    </CardDescription>
                                </div>
                                {canManageModules && (
                                    <Button
                                        asChild
                                        variant="ghost"
                                        size="sm"
                                        className="shrink-0"
                                    >
                                        <Link href="/modules">
                                            Semua Modul
                                            <ArrowRight className="ml-1.5 size-3.5" />
                                        </Link>
                                    </Button>
                                )}
                            </CardHeader>
                            <CardContent>
                                <div className="grid gap-3 sm:grid-cols-2">
                                    {modules.map((module) => {
                                        const Icon = resolveModuleIcon(
                                            module.icon,
                                        );

                                        return (
                                            <div
                                                key={module.key}
                                                className={`flex flex-col justify-between gap-3 rounded-lg border p-4 transition ${
                                                    module.is_enabled
                                                        ? 'border-primary/40 bg-primary/[0.02]'
                                                        : 'opacity-80'
                                                }`}
                                            >
                                                <div className="space-y-2.5">
                                                    <div className="flex items-start justify-between gap-2">
                                                        <div className="flex items-center gap-2.5">
                                                            <div className="flex size-9 items-center justify-center rounded-md bg-primary/10 text-primary">
                                                                <Icon className="size-4" />
                                                            </div>
                                                            <div>
                                                                <p className="text-sm font-semibold">
                                                                    {
                                                                        module.name
                                                                    }
                                                                </p>
                                                                <p className="text-[11px] text-muted-foreground">
                                                                    {module.category ===
                                                                    'integration'
                                                                        ? 'Integrasi'
                                                                        : 'Bidang Usaha'}
                                                                </p>
                                                            </div>
                                                        </div>
                                                        <Badge
                                                            variant={
                                                                module.is_enabled
                                                                    ? 'default'
                                                                    : 'outline'
                                                            }
                                                        >
                                                            {module.is_enabled
                                                                ? 'Aktif'
                                                                : 'Nonaktif'}
                                                        </Badge>
                                                    </div>

                                                    <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                                                        {module.description}
                                                    </p>

                                                    <div className="flex flex-wrap gap-1">
                                                        {module.pos_slots.map(
                                                            (slot) => (
                                                                <Badge
                                                                    key={
                                                                        slot.slot
                                                                    }
                                                                    variant="secondary"
                                                                    className="text-[10px] font-normal"
                                                                >
                                                                    {slot.label}
                                                                </Badge>
                                                            ),
                                                        )}
                                                    </div>
                                                </div>

                                                {canManageModules && (
                                                    <Button
                                                        variant={
                                                            module.is_enabled
                                                                ? 'outline'
                                                                : 'default'
                                                        }
                                                        size="sm"
                                                        className="w-full"
                                                        disabled={
                                                            togglingKey ===
                                                            module.key
                                                        }
                                                        onClick={() =>
                                                            handleQuickToggle(
                                                                module,
                                                            )
                                                        }
                                                    >
                                                        <Power className="mr-1.5 size-3.5" />
                                                        {module.is_enabled
                                                            ? 'Nonaktifkan'
                                                            : 'Aktifkan'}
                                                    </Button>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 text-base">
                                    <Bell className="size-4 text-primary" />
                                    Aktivitas &amp; Notifikasi Terbaru
                                </CardTitle>
                                <CardDescription>
                                    Catatan perubahan modul, outlet, dan status
                                    sistem terakhir.
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                {recentNotifications.length === 0 ? (
                                    <div className="rounded-lg border border-dashed p-6 text-center text-xs text-muted-foreground">
                                        Belum ada notifikasi aktivitas terbaru.
                                    </div>
                                ) : (
                                    <div className="space-y-2.5">
                                        {recentNotifications.map((item) => (
                                            <div
                                                key={item.id}
                                                className="flex items-start justify-between gap-3 rounded-lg border p-3"
                                            >
                                                <div className="flex items-start gap-2.5">
                                                    {notificationIcon(
                                                        item.level,
                                                    )}
                                                    <div className="space-y-0.5">
                                                        <div className="flex items-center gap-2">
                                                            <p className="text-sm font-medium">
                                                                {item.title}
                                                            </p>
                                                            {!item.read_at && (
                                                                <Badge
                                                                    variant="secondary"
                                                                    className="px-1.5 py-0 text-[10px]"
                                                                >
                                                                    Baru
                                                                </Badge>
                                                            )}
                                                        </div>
                                                        <p className="text-xs text-muted-foreground">
                                                            {item.body}
                                                        </p>
                                                        {item.created_at_human && (
                                                            <p className="text-[11px] text-muted-foreground/80">
                                                                {
                                                                    item.created_at_human
                                                                }
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>

                                                {item.action_url && (
                                                    <Button
                                                        asChild
                                                        variant="ghost"
                                                        size="sm"
                                                        className="shrink-0"
                                                    >
                                                        <Link
                                                            href={
                                                                item.action_url
                                                            }
                                                        >
                                                            Buka
                                                        </Link>
                                                    </Button>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </div>

                    <div className="space-y-6">
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 text-base">
                                    <Server className="size-4 text-primary" />
                                    Status Server &amp; Integrasi
                                </CardTitle>
                                <CardDescription>
                                    Ringkasan environment lokal Cashiroo.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-3 text-xs">
                                <div className="flex items-center justify-between">
                                    <span className="flex items-center gap-2 text-muted-foreground">
                                        <Database className="size-3.5" />
                                        Database Driver
                                    </span>
                                    <Badge
                                        variant="secondary"
                                        className="font-mono uppercase"
                                    >
                                        {systemHealth.databaseDriver}
                                    </Badge>
                                </div>

                                <div className="flex items-center justify-between">
                                    <span className="flex items-center gap-2 text-muted-foreground">
                                        <MessageCircle className="size-3.5" />
                                        WhatsApp Gateway
                                    </span>
                                    <Badge
                                        variant={
                                            systemHealth.whatsappConnected
                                                ? 'outline'
                                                : 'destructive'
                                        }
                                    >
                                        {systemHealth.whatsappDriver} ·{' '}
                                        {systemHealth.whatsappStatus}
                                    </Badge>
                                </div>

                                <Separator />

                                <div className="flex items-center justify-between">
                                    <span className="text-muted-foreground">
                                        Framework
                                    </span>
                                    <span className="font-mono font-medium">
                                        Laravel {systemHealth.laravelVersion}
                                    </span>
                                </div>

                                <div className="flex items-center justify-between">
                                    <span className="text-muted-foreground">
                                        Runtime PHP
                                    </span>
                                    <span className="font-mono font-medium">
                                        PHP {systemHealth.phpVersion}
                                    </span>
                                </div>

                                <div className="flex items-center justify-between">
                                    <span className="text-muted-foreground">
                                        Mode
                                    </span>
                                    <Badge
                                        variant="outline"
                                        className="uppercase"
                                    >
                                        {systemHealth.appEnv}
                                    </Badge>
                                </div>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <div className="flex items-center justify-between">
                                    <CardTitle className="flex items-center gap-2 text-base">
                                        <ShieldCheck className="size-4 text-primary" />
                                        Roadmap Cashiroo
                                    </CardTitle>
                                    <Badge variant="secondary">
                                        {progressPercent}%
                                    </Badge>
                                </div>
                                <CardDescription>
                                    Pengembangan bertahap menuju POS modular
                                    penuh.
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
                                            <Badge
                                                variant={
                                                    item.done
                                                        ? 'default'
                                                        : 'outline'
                                                }
                                            >
                                                {item.done
                                                    ? 'Selesai'
                                                    : 'Rencana'}
                                            </Badge>
                                        </div>
                                    ))}
                                </div>

                                {canManageRoles && (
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
            </div>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard Admin',
            href: dashboard(),
        },
    ],
};
