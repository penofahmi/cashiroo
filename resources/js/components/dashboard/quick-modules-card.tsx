import { Link, router } from '@inertiajs/react';
import { ArrowRight, ExternalLink, Layers, Power } from 'lucide-react';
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
import { resolveModuleIcon } from '@/lib/module-icons';
import type { ModuleDefinition } from '@/types';

export function QuickModulesCard({
    modules,
}: {
    modules: ModuleDefinition[];
}) {
    const { hasPermission } = useCashiroo();
    const canManageModules = hasPermission('core.modules.manage');
    const [togglingKey, setTogglingKey] = useState<string | null>(null);
    const [filter, setFilter] = useState<'all' | 'enabled' | 'disabled'>('all');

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

    const filteredModules = modules.filter((m) => {
        if (filter === 'enabled') {
            return m.is_enabled;
        }

        if (filter === 'disabled') {
            return !m.is_enabled;
        }

        return true;
    });

    return (
        <Card>
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <CardTitle className="flex items-center gap-2 text-base">
                        <Layers className="size-4 text-primary" />
                        Ekosistem Modul Outlet
                    </CardTitle>
                    <CardDescription>
                        Akses cepat atau hidupkan/matikan 9 modul Cashiroo sesuai
                        bidang usaha.
                    </CardDescription>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                    {(
                        [
                            { key: 'all', label: 'Semua' },
                            { key: 'enabled', label: 'Aktif' },
                            { key: 'disabled', label: 'Nonaktif' },
                        ] as const
                    ).map((tab) => (
                        <Button
                            key={tab.key}
                            type="button"
                            size="sm"
                            variant={filter === tab.key ? 'default' : 'outline'}
                            className="h-7 px-2.5 text-xs"
                            onClick={() => setFilter(tab.key)}
                        >
                            {tab.label}
                        </Button>
                    ))}
                    {canManageModules && (
                        <Button
                            asChild
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2 text-xs"
                        >
                            <Link href="/modules">
                                Pusat Modul
                                <ArrowRight className="ml-1 size-3.5" />
                            </Link>
                        </Button>
                    )}
                </div>
            </CardHeader>
            <CardContent>
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {filteredModules.map((module) => {
                        const Icon = resolveModuleIcon(module.icon);
                        const primaryHref = module.navigation[0]?.href ?? null;

                        return (
                            <div
                                key={module.key}
                                className={`flex flex-col justify-between gap-3 rounded-lg border p-3.5 transition ${
                                    module.is_enabled
                                        ? 'border-primary/35 bg-primary/[0.03]'
                                        : 'bg-muted/20 opacity-85'
                                }`}
                            >
                                <div className="space-y-1.5">
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="flex min-w-0 items-center gap-2.5">
                                            <div
                                                className={`flex size-8 shrink-0 items-center justify-center rounded-md ${
                                                    module.is_enabled
                                                        ? 'bg-primary/15 text-primary'
                                                        : 'bg-muted text-muted-foreground'
                                                }`}
                                            >
                                                <Icon className="size-4" />
                                            </div>
                                            <div className="min-w-0">
                                                <p className="truncate text-sm font-semibold">
                                                    {module.name}
                                                </p>
                                                <Badge
                                                    variant={
                                                        module.is_enabled
                                                            ? 'default'
                                                            : 'outline'
                                                    }
                                                    className="mt-0.5 h-4 px-1.5 text-[10px]"
                                                >
                                                    {module.is_enabled
                                                        ? 'Aktif'
                                                        : 'Nonaktif'}
                                                </Badge>
                                            </div>
                                        </div>
                                    </div>
                                    <p className="line-clamp-2 text-xs text-muted-foreground">
                                        {module.description}
                                    </p>
                                </div>

                                <div className="flex items-center gap-1.5 pt-1">
                                    {module.is_enabled && primaryHref && (
                                        <Button
                                            asChild
                                            size="sm"
                                            variant="secondary"
                                            className="h-7 flex-1 text-xs"
                                        >
                                            <Link href={primaryHref}>
                                                Buka
                                                <ExternalLink className="ml-1 size-3" />
                                            </Link>
                                        </Button>
                                    )}
                                    {canManageModules && (
                                        <Button
                                            type="button"
                                            variant={
                                                module.is_enabled
                                                    ? 'outline'
                                                    : 'default'
                                            }
                                            size="sm"
                                            className={`h-7 text-xs ${
                                                module.is_enabled && primaryHref
                                                    ? 'px-2.5'
                                                    : 'w-full'
                                            }`}
                                            disabled={
                                                togglingKey === module.key
                                            }
                                            onClick={() =>
                                                handleQuickToggle(module)
                                            }
                                            title={
                                                module.is_enabled
                                                    ? 'Nonaktifkan modul'
                                                    : 'Aktifkan modul'
                                            }
                                        >
                                            <Power className="size-3.5" />
                                            {!(
                                                module.is_enabled && primaryHref
                                            ) && (
                                                <span className="ml-1.5">
                                                    {module.is_enabled
                                                        ? 'Nonaktifkan'
                                                        : 'Aktifkan'}
                                                </span>
                                            )}
                                        </Button>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </CardContent>
        </Card>
    );
}
