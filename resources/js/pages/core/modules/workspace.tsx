import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, Sparkles } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { resolveModuleIcon } from '@/lib/module-icons';
import type { ModuleDefinition } from '@/types';

type ModuleWorkspaceProps = {
    module: ModuleDefinition;
    section: string;
};

export default function ModuleWorkspace({
    module,
    section,
}: ModuleWorkspaceProps) {
    const Icon = resolveModuleIcon(module.icon);
    const activeNav = module.navigation.find((item) =>
        item.href.endsWith(`/${section}`),
    );

    return (
        <>
            <Head title={`${activeNav?.title ?? section} — ${module.name}`} />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <Icon className="size-5" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h1 className="text-2xl font-semibold tracking-tight">
                                    {activeNav?.title ?? section}
                                </h1>
                                {activeNav?.badge && (
                                    <Badge variant="secondary">
                                        {activeNav.badge}
                                    </Badge>
                                )}
                            </div>
                            <p className="text-sm text-muted-foreground">
                                Bagian dari modul {module.name} (aktif di outlet
                                ini).
                            </p>
                        </div>
                    </div>

                    <Button asChild variant="outline" size="sm">
                        <Link href="/modules">
                            <ArrowLeft className="mr-2 size-4" />
                            Kembali ke Modul
                        </Link>
                    </Button>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base">
                            <Sparkles className="size-4 text-primary" />
                            Ruang Kerja Modul Siap Dikembangkan
                        </CardTitle>
                        <CardDescription>
                            Route dan middleware proteksi modul (
                            <code>module:{module.key}</code>) sudah aktif. Fitur
                            operasional penuh akan dibangun bertahap sesuai
                            roadmap.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <p className="text-sm text-muted-foreground">
                            {module.description}
                        </p>

                        <div className="grid gap-3 sm:grid-cols-2">
                            {module.pos_slots.map((slot) => (
                                <div
                                    key={slot.slot}
                                    className="rounded-lg border p-3"
                                >
                                    <p className="text-sm font-medium">
                                        {slot.label}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        {slot.description}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            </div>
        </>
    );
}
