import { Head, router } from '@inertiajs/react';
import { useState } from 'react';
import { PageHeader } from '@/components/common/page-header';
import { ModuleCard } from '@/components/modules/module-card';
import { useCashiroo } from '@/hooks/use-cashiroo';
import type { ModuleDefinition } from '@/types';

export default function ModulesIndex({
    modules,
}: {
    modules: ModuleDefinition[];
}) {
    const { currentOutlet } = useCashiroo();
    const [pendingKey, setPendingKey] = useState<string | null>(null);

    const sections = [
        {
            title: 'Modul Bidang Usaha',
            items: modules.filter((m) => m.category === 'vertical'),
        },
        {
            title: 'Modul Keuangan, Akuntansi, Operasional & Audit',
            items: modules.filter(
                (m) => m.category === 'operations' || m.category === 'growth',
            ),
        },
        {
            title: 'Modul Integrasi & Kanal Order',
            items: modules.filter((m) => m.category === 'integration'),
        },
    ];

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

    return (
        <>
            <Head title="Modul Bidang" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Modul Bidang & Integrasi"
                    description={`Aktifkan atau matikan modul khusus untuk outlet ${currentOutlet?.name ?? '-'}. Menu sidebar, route, dan opsi permission role langsung menyesuaikan secara otomatis.`}
                />

                {sections.map((section) => (
                    <section key={section.title} className="space-y-3">
                        <h2 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
                            {section.title}
                        </h2>
                        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                            {section.items.map((module) => (
                                <ModuleCard
                                    key={module.key}
                                    module={module}
                                    loading={pendingKey === module.key}
                                    onToggle={toggleModule}
                                />
                            ))}
                        </div>
                    </section>
                ))}
            </div>
        </>
    );
}

ModulesIndex.layout = {
    breadcrumbs: [{ title: 'Modul Bidang', href: '/modules' }],
};
