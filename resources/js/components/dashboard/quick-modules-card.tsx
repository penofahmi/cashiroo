import { Link, router } from '@inertiajs/react';
import { ArrowRight, Layers, Power } from 'lucide-react';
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

    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
                <div>
                    <CardTitle className="flex items-center gap-2 text-base">
                        <Layers className="size-4 text-primary" />
                        Kontrol Cepat Modul Outlet
                    </CardTitle>
                    <CardDescription>
                        Aktifkan atau matikan modul sesuai kebutuhan bidang
                        usaha pada outlet ini.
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
                        const Icon = resolveModuleIcon(module.icon);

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
                                                    {module.name}
                                                </p>
                                                <p className="text-[11px] text-muted-foreground">
                                                    {module.category ===
                                                    'integration'
                                                        ? 'Integrasi'
                                                        : module.category ===
                                                            'vertical'
                                                          ? 'Bidang Usaha'
                                                          : 'Operasional'}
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
                                        {module.pos_slots.map((slot) => (
                                            <Badge
                                                key={slot.slot}
                                                variant="secondary"
                                                className="text-[10px] font-normal"
                                            >
                                                {slot.label}
                                            </Badge>
                                        ))}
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
                                        disabled={togglingKey === module.key}
                                        onClick={() =>
                                            handleQuickToggle(module)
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
    );
}
