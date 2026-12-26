import { useForm } from '@inertiajs/react';
import { useEffect } from 'react';
import InputError from '@/components/input-error';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { PermissionGroup, RoleItem } from '@/types';

export function RoleFormDialog({
    open,
    onOpenChange,
    editingRole,
    permissionGroups,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    editingRole: RoleItem | null;
    permissionGroups: PermissionGroup[];
}) {
    const form = useForm({
        name: '',
        description: '',
        permissions: ['core.dashboard.view', 'core.pos.access'] as string[],
    });

    useEffect(() => {
        if (!open) {
            return;
        }

        if (editingRole) {
            form.setData({
                name: editingRole.name,
                description: editingRole.description ?? '',
                permissions: editingRole.permissions,
            });
        } else {
            form.setData({
                name: '',
                description: '',
                permissions: ['core.dashboard.view', 'core.pos.access'],
            });
        }
    }, [open, editingRole]);

    const togglePermission = (permissionKey: string, checked: boolean) => {
        const current = form.data.permissions;

        if (checked) {
            form.setData(
                'permissions',
                Array.from(new Set([...current, permissionKey])),
            );
        } else {
            form.setData(
                'permissions',
                current.filter((key) => key !== permissionKey),
            );
        }
    };

    const handleSubmit = (event: React.FormEvent) => {
        event.preventDefault();

        if (editingRole) {
            form.put(`/roles/${editingRole.id}`, {
                onSuccess: () => onOpenChange(false),
            });
        } else {
            form.post('/roles', {
                onSuccess: () => {
                    form.reset();
                    onOpenChange(false);
                },
            });
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
                <form onSubmit={handleSubmit}>
                    <DialogHeader>
                        <DialogTitle>
                            {editingRole
                                ? `Edit Role: ${editingRole.name}`
                                : 'Tambah Role Custom'}
                        </DialogTitle>
                        <DialogDescription>
                            Hanya permission dari Core dan modul yang aktif di
                            outlet ini yang ditampilkan.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                            <Label htmlFor="role-name">Nama Role</Label>
                            <Input
                                id="role-name"
                                value={form.data.name}
                                onChange={(e) =>
                                    form.setData('name', e.target.value)
                                }
                                placeholder="Contoh: Kasir Shift Malam"
                                required
                            />
                            <InputError message={form.errors.name} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="role-description">Deskripsi</Label>
                            <Input
                                id="role-description"
                                value={form.data.description}
                                onChange={(e) =>
                                    form.setData('description', e.target.value)
                                }
                                placeholder="Tugas singkat role ini"
                            />
                        </div>

                        <div className="space-y-4">
                            <Label>Hak Akses (Permission)</Label>
                            <InputError message={form.errors.permissions} />

                            {permissionGroups.map((group) => (
                                <div
                                    key={group.group}
                                    className="space-y-2.5 rounded-lg border p-3"
                                >
                                    <div className="flex items-center justify-between">
                                        <p className="text-sm font-semibold">
                                            {group.label}
                                        </p>
                                        <Badge variant="outline">
                                            {group.permissions.length} izin
                                        </Badge>
                                    </div>

                                    <div className="grid gap-2">
                                        {group.permissions.map((permission) => (
                                            <label
                                                key={permission.key}
                                                className="flex cursor-pointer items-start gap-2.5 text-sm"
                                            >
                                                <Checkbox
                                                    checked={form.data.permissions.includes(
                                                        permission.key,
                                                    )}
                                                    onCheckedChange={(
                                                        checked,
                                                    ) =>
                                                        togglePermission(
                                                            permission.key,
                                                            checked === true,
                                                        )
                                                    }
                                                />
                                                <div className="leading-tight">
                                                    <span className="font-medium">
                                                        {permission.label}
                                                    </span>
                                                    <p className="text-xs text-muted-foreground">
                                                        {permission.description}
                                                    </p>
                                                </div>
                                            </label>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                        >
                            Batal
                        </Button>
                        <Button type="submit" disabled={form.processing}>
                            Simpan Role
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
