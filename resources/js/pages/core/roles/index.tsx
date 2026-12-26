import { Head, router, useForm } from '@inertiajs/react';
import { Pencil, Plus, ShieldCheck, Trash2, UserPlus } from 'lucide-react';
import { useState } from 'react';
import InputError from '@/components/input-error';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { useCashiroo } from '@/hooks/use-cashiroo';
import type { OutletMember, PermissionGroup, RoleItem } from '@/types';

type RolesIndexProps = {
    roles: RoleItem[];
    members: OutletMember[];
    permissionGroups: PermissionGroup[];
};

export default function RolesIndex({
    roles,
    members,
    permissionGroups,
}: RolesIndexProps) {
    const { currentOutlet } = useCashiroo();
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editingRole, setEditingRole] = useState<RoleItem | null>(null);

    const roleForm = useForm({
        name: '',
        description: '',
        permissions: ['core.dashboard.view', 'core.pos.access'] as string[],
    });

    const memberForm = useForm({
        email: '',
        role_id: roles[0] ? String(roles[0].id) : '',
    });

    const openCreateRole = () => {
        setEditingRole(null);
        roleForm.setData({
            name: '',
            description: '',
            permissions: ['core.dashboard.view', 'core.pos.access'],
        });
        setDialogOpen(true);
    };

    const openEditRole = (role: RoleItem) => {
        setEditingRole(role);
        roleForm.setData({
            name: role.name,
            description: role.description ?? '',
            permissions: role.permissions,
        });
        setDialogOpen(true);
    };

    const togglePermission = (permissionKey: string, checked: boolean) => {
        const current = roleForm.data.permissions;

        if (checked) {
            roleForm.setData(
                'permissions',
                Array.from(new Set([...current, permissionKey])),
            );
        } else {
            roleForm.setData(
                'permissions',
                current.filter((key) => key !== permissionKey),
            );
        }
    };

    const submitRole = (event: React.FormEvent) => {
        event.preventDefault();

        if (editingRole) {
            roleForm.put(`/roles/${editingRole.id}`, {
                onSuccess: () => setDialogOpen(false),
            });
        } else {
            roleForm.post('/roles', {
                onSuccess: () => {
                    roleForm.reset();
                    setDialogOpen(false);
                },
            });
        }
    };

    const deleteRole = (role: RoleItem) => {
        if (!window.confirm(`Hapus role "${role.name}"?`)) {
            return;
        }

        router.delete(`/roles/${role.id}`, { preserveScroll: true });
    };

    const submitMember = (event: React.FormEvent) => {
        event.preventDefault();

        memberForm.post('/roles/assign-member', {
            preserveScroll: true,
            onSuccess: () => memberForm.reset('email'),
        });
    };

    return (
        <>
            <Head title="Role & Hak Akses" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">
                            Role &amp; Hak Akses Modular
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Daftar permission otomatis menyesuaikan modul yang
                            sedang aktif di outlet{' '}
                            <span className="font-medium text-foreground">
                                {currentOutlet?.name ?? '-'}
                            </span>
                            .
                        </p>
                    </div>

                    <Button onClick={openCreateRole}>
                        <Plus className="mr-2 size-4" />
                        Tambah Role Custom
                    </Button>
                </div>

                <div className="grid gap-6 lg:grid-cols-3">
                    <div className="space-y-4 lg:col-span-2">
                        <div className="grid gap-4 sm:grid-cols-2">
                            {roles.map((role) => {
                                const isFullAccess =
                                    role.permissions.includes('*');

                                return (
                                    <Card key={role.id}>
                                        <CardHeader className="pb-3">
                                            <div className="flex items-start justify-between gap-2">
                                                <div>
                                                    <CardTitle className="flex items-center gap-2 text-base">
                                                        <ShieldCheck className="size-4 text-primary" />
                                                        {role.name}
                                                    </CardTitle>
                                                    <CardDescription className="mt-1 text-xs">
                                                        {role.description ??
                                                            'Role khusus outlet ini'}
                                                    </CardDescription>
                                                </div>
                                                <Badge
                                                    variant={
                                                        role.is_system
                                                            ? 'secondary'
                                                            : 'outline'
                                                    }
                                                >
                                                    {role.is_system
                                                        ? 'Preset'
                                                        : 'Custom'}
                                                </Badge>
                                            </div>
                                        </CardHeader>

                                        <CardContent className="space-y-3">
                                            <div className="flex flex-wrap gap-1.5">
                                                {isFullAccess ? (
                                                    <Badge>
                                                        Akses Penuh Semua Modul
                                                    </Badge>
                                                ) : (
                                                    role.permissions.map(
                                                        (permission) => (
                                                            <Badge
                                                                key={permission}
                                                                variant="outline"
                                                                className="font-mono text-[11px] font-normal"
                                                            >
                                                                {permission}
                                                            </Badge>
                                                        ),
                                                    )
                                                )}
                                            </div>

                                            {!(
                                                role.is_system &&
                                                role.slug === 'owner'
                                            ) && (
                                                <div className="flex gap-2 pt-2">
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() =>
                                                            openEditRole(role)
                                                        }
                                                    >
                                                        <Pencil className="mr-1.5 size-3.5" />
                                                        Atur Izin
                                                    </Button>
                                                    {!role.is_system && (
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            className="text-destructive"
                                                            onClick={() =>
                                                                deleteRole(role)
                                                            }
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
                            })}
                        </div>
                    </div>

                    <Card className="h-fit">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <UserPlus className="size-4 text-primary" />
                                Anggota Outlet
                            </CardTitle>
                            <CardDescription>
                                Tugaskan akun pengguna ke role yang sesuai untuk
                                outlet ini.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <form onSubmit={submitMember} className="space-y-3">
                                <div className="grid gap-1.5">
                                    <Label htmlFor="member-email">
                                        Email Pengguna
                                    </Label>
                                    <Input
                                        id="member-email"
                                        type="email"
                                        value={memberForm.data.email}
                                        onChange={(e) =>
                                            memberForm.setData(
                                                'email',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="kasir@cashiroo.local"
                                        required
                                    />
                                    <InputError
                                        message={memberForm.errors.email}
                                    />
                                </div>

                                <div className="grid gap-1.5">
                                    <Label>Role</Label>
                                    <Select
                                        value={memberForm.data.role_id}
                                        onValueChange={(value) =>
                                            memberForm.setData('role_id', value)
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Pilih role" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {roles.map((role) => (
                                                <SelectItem
                                                    key={role.id}
                                                    value={String(role.id)}
                                                >
                                                    {role.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <InputError
                                        message={memberForm.errors.role_id}
                                    />
                                </div>

                                <Button
                                    type="submit"
                                    size="sm"
                                    className="w-full"
                                    disabled={memberForm.processing}
                                >
                                    Simpan Akses Anggota
                                </Button>
                            </form>

                            <Separator />

                            <div className="space-y-2">
                                <p className="text-xs font-medium text-muted-foreground uppercase">
                                    Daftar Pengguna ({members.length})
                                </p>
                                {members.map((member) => {
                                    const assignedRole = roles.find(
                                        (role) => role.id === member.role_id,
                                    );

                                    return (
                                        <div
                                            key={member.id}
                                            className="flex items-center justify-between gap-2 rounded-md border px-3 py-2 text-xs"
                                        >
                                            <div className="min-w-0">
                                                <p className="truncate font-medium">
                                                    {member.name}
                                                </p>
                                                <p className="truncate text-muted-foreground">
                                                    {member.email}
                                                </p>
                                            </div>
                                            <Badge variant="secondary">
                                                {assignedRole?.name ??
                                                    (member.is_super_admin
                                                        ? 'Super Admin'
                                                        : '-')}
                                            </Badge>
                                        </div>
                                    );
                                })}
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                    <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
                        <form onSubmit={submitRole}>
                            <DialogHeader>
                                <DialogTitle>
                                    {editingRole
                                        ? `Edit Role: ${editingRole.name}`
                                        : 'Tambah Role Custom'}
                                </DialogTitle>
                                <DialogDescription>
                                    Hanya permission dari Core dan modul yang
                                    aktif di outlet ini yang ditampilkan.
                                </DialogDescription>
                            </DialogHeader>

                            <div className="grid gap-4 py-4">
                                <div className="grid gap-2">
                                    <Label htmlFor="role-name">Nama Role</Label>
                                    <Input
                                        id="role-name"
                                        value={roleForm.data.name}
                                        onChange={(e) =>
                                            roleForm.setData(
                                                'name',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="Contoh: Kasir Shift Malam"
                                        required
                                    />
                                    <InputError
                                        message={roleForm.errors.name}
                                    />
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="role-description">
                                        Deskripsi
                                    </Label>
                                    <Input
                                        id="role-description"
                                        value={roleForm.data.description}
                                        onChange={(e) =>
                                            roleForm.setData(
                                                'description',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="Tugas singkat role ini"
                                    />
                                </div>

                                <div className="space-y-4">
                                    <Label>Hak Akses (Permission)</Label>
                                    <InputError
                                        message={roleForm.errors.permissions}
                                    />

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
                                                    {group.permissions.length}{' '}
                                                    izin
                                                </Badge>
                                            </div>

                                            <div className="grid gap-2">
                                                {group.permissions.map(
                                                    (permission) => (
                                                        <label
                                                            key={permission.key}
                                                            className="flex cursor-pointer items-start gap-2.5 text-sm"
                                                        >
                                                            <Checkbox
                                                                checked={roleForm.data.permissions.includes(
                                                                    permission.key,
                                                                )}
                                                                onCheckedChange={(
                                                                    checked,
                                                                ) =>
                                                                    togglePermission(
                                                                        permission.key,
                                                                        checked ===
                                                                            true,
                                                                    )
                                                                }
                                                            />
                                                            <div className="leading-tight">
                                                                <span className="font-medium">
                                                                    {
                                                                        permission.label
                                                                    }
                                                                </span>
                                                                <p className="text-xs text-muted-foreground">
                                                                    {
                                                                        permission.description
                                                                    }
                                                                </p>
                                                            </div>
                                                        </label>
                                                    ),
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <DialogFooter>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setDialogOpen(false)}
                                >
                                    Batal
                                </Button>
                                <Button
                                    type="submit"
                                    disabled={roleForm.processing}
                                >
                                    Simpan Role
                                </Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                </Dialog>
            </div>
        </>
    );
}

RolesIndex.layout = {
    breadcrumbs: [
        {
            title: 'Role & Hak Akses',
            href: '/roles',
        },
    ],
};
