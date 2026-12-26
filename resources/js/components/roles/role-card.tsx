import { Pencil, ShieldCheck, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import type { RoleItem } from '@/types';

export function RoleCard({
    role,
    onEdit,
    onDelete,
}: {
    role: RoleItem;
    onEdit: (role: RoleItem) => void;
    onDelete: (role: RoleItem) => void;
}) {
    const isFullAccess = role.permissions.includes('*');

    return (
        <Card>
            <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                    <div>
                        <CardTitle className="flex items-center gap-2 text-base">
                            <ShieldCheck className="size-4 text-primary" />
                            {role.name}
                        </CardTitle>
                        <CardDescription className="mt-1 text-xs">
                            {role.description ?? 'Role khusus outlet ini'}
                        </CardDescription>
                    </div>
                    <Badge variant={role.is_system ? 'secondary' : 'outline'}>
                        {role.is_system ? 'Preset' : 'Custom'}
                    </Badge>
                </div>
            </CardHeader>

            <CardContent className="space-y-3">
                <div className="flex flex-wrap gap-1.5">
                    {isFullAccess ? (
                        <Badge>Akses Penuh Semua Modul</Badge>
                    ) : (
                        role.permissions.map((permission) => (
                            <Badge
                                key={permission}
                                variant="outline"
                                className="font-mono text-[11px] font-normal"
                            >
                                {permission}
                            </Badge>
                        ))
                    )}
                </div>

                {!(role.is_system && role.slug === 'owner') && (
                    <div className="flex gap-2 pt-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => onEdit(role)}
                        >
                            <Pencil className="mr-1.5 size-3.5" />
                            Atur Izin
                        </Button>
                        {!role.is_system && (
                            <Button
                                variant="ghost"
                                size="sm"
                                className="text-destructive"
                                onClick={() => onDelete(role)}
                            >
                                <Trash2 className="mr-1.5 size-3.5" />
                                Hapus
                            </Button>
                        )}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
