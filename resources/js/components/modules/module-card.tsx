import { Power, Shield, Sparkles } from 'lucide-react';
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
import { resolveModuleIcon } from '@/lib/module-icons';
import type { ModuleDefinition } from '@/types';

export function ModuleCard({
    module,
    loading,
    onToggle,
}: {
    module: ModuleDefinition;
    loading: boolean;
    onToggle: (module: ModuleDefinition) => void;
}) {
    const Icon = resolveModuleIcon(module.icon);

    return (
        <Card
            className={module.is_enabled ? 'border-primary/50' : 'opacity-90'}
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

                    <Badge variant={module.is_enabled ? 'default' : 'outline'}>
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
                    disabled={loading}
                    onClick={() => onToggle(module)}
                >
                    <Power className="mr-2 size-4" />
                    {module.is_enabled ? 'Nonaktifkan Modul' : 'Aktifkan Modul'}
                </Button>
            </CardFooter>
        </Card>
    );
}
