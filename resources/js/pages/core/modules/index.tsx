import { Head, router } from '@inertiajs/react';
import { Power, Shield, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { useCashiroo } from '@/hooks/use-cashiroo';
import { resolveModuleIcon } from '@/lib/module-icons';
import type { ModuleDefinition } from '@/types';

type ModulesIndexProps = {
    modules: ModuleDefinition[];
};

export default function ModulesIndex({ modules }: ModulesIndexProps) {
    const { currentOutlet } = useCashiroo();
    const [pendingKey, setPendingKey] = useState<string | null>(null);

    const verticalModules = modules.filter(
        (module) => module.category === 'vertical',
    );
    const operationsModules = modules.filter(
        (module) =>
            module.category === 'operations' || module.category === 'growth',
    );
    const integrationModules = modules.filter(
        (module) => module.category === 'integration',
    );

    const toggleModule = (module: ModuleDefinition) => {
        setPendingKey(module.key);

        router.post(
            `/modules/${module.key}/toggle`,
            { is_enabled: !module.is_enabled },
            {
                preserveScroll: true,
                onFinish: () => setPendingKey(null),
            },
        );
    };

    const renderModuleCard = (module: ModuleDefinition) => {
        const Icon = resolveModuleIcon(module.icon);
        const isLoading = pendingKey === module.key;

        return (
            <Card
                key={module.key}
                className={
                    module.is_enabled ? 'border-primary/50' : 'opacity-90'
                }
            >
                <CardHeader>
                    <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                            <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                <Icon className="size-5" />
                            </div>
                            <div>
                                <CardTitle className="text-base">
                                    {module.name}
                                </CardTitle>
                                <CardDescription className="text-xs">
                                    key: <code>{module.key}</code>
                                </CardDescription>
                            </div>
                        </div>

                        <Badge
                            variant={module.is_enabled ? 'default' : 'outline'}
                        >
                            {module.is_enabled ? 'Aktif' : 'Nonaktif'}
                        </Badge>
                    </div>
                </CardHeader>

                <CardContent className="space-y-4">
                    <p className="text-sm text-muted-foreground">
                        {module.description}
                    </p>

                    <div className="space-y-2">
                        <p className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                            <Sparkles className="size-3.5 text-primary" />
                            Slot Layar Kasir (POS)
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                            {module.pos_slots.map((slot) => (
                                <Badge
                                    key={slot.slot}
                                    variant="secondary"
                                    className="text-xs font-normal"
                                >
                                    {slot.label}
                                </Badge>
                            ))}
                        </div>
                    </div>

                    <Separator />

                    <div className="space-y-1.5">
                        <p className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                            <Shield className="size-3.5 text-muted-foreground" />
                            Hak Akses Modular ({module.permissions.length})
                        </p>
                        <ul className="space-y-1 text-xs text-muted-foreground">
                            {module.permissions.map((permission) => (
                                <li key={permission.key}>
                                    • {permission.label} (
                                    <code>{permission.key}</code>)
                                </li>
                            ))}
                        </ul>
                    </div>
                </CardContent>

                <CardFooter>
                    <Button
                        variant={module.is_enabled ? 'outline' : 'default'}
                        className="w-full"
                        disabled={isLoading}
                        onClick={() => toggleModule(module)}
                    >
                        <Power className="mr-2 size-4" />
                        {module.is_enabled
                            ? 'Nonaktifkan Modul'
                            : 'Aktifkan Modul'}
                    </Button>
                </CardFooter>
            </Card>
        );
    };

    return (
        <>
            <Head title="Modul Bidang" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">
                        Modul Bidang &amp; Integrasi
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        Aktifkan atau matikan modul khusus untuk outlet{' '}
                        <span className="font-medium text-foreground">
                            {currentOutlet?.name ?? '-'}
                        </span>
                        . Menu sidebar, route, dan opsi permission role langsung
                        menyesuaikan secara otomatis.
                    </p>
                </div>

                <section className="space-y-3">
                    <div>
                        <h2 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
                            Modul Bidang Usaha
                        </h2>
                    </div>
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                        {verticalModules.map(renderModuleCard)}
                    </div>
                </section>

                <section className="space-y-3">
                    <div>
                        <h2 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
                            Modul Keuangan, Akuntansi, Operasional &amp; Audit
                        </h2>
                    </div>
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                        {operationsModules.map(renderModuleCard)}
                    </div>
                </section>

                <section className="space-y-3">
                    <div>
                        <h2 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
                            Modul Integrasi &amp; Kanal Order
                        </h2>
                    </div>
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                        {integrationModules.map(renderModuleCard)}
                    </div>
                </section>
            </div>
        </>
    );
}

ModulesIndex.layout = {
    breadcrumbs: [
        {
            title: 'Modul Bidang',
            href: '/modules',
        },
    ],
};
