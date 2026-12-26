import { Head, router } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { PageHeader } from '@/components/common/page-header';
import { OutletMembersCard } from '@/components/roles/outlet-members-card';
import { RoleCard } from '@/components/roles/role-card';
import { RoleFormDialog } from '@/components/roles/role-form-dialog';
import { Button } from '@/components/ui/button';
import { useCashiroo } from '@/hooks/use-cashiroo';
import type { OutletMember, PermissionGroup, RoleItem } from '@/types';

export default function RolesIndex({
    roles,
    members,
    permissionGroups,
}: {
    roles: RoleItem[];
    members: OutletMember[];
    permissionGroups: PermissionGroup[];
}) {
    const { currentOutlet } = useCashiroo();
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editingRole, setEditingRole] = useState<RoleItem | null>(null);

    const handleDelete = (role: RoleItem) => {
        if (!window.confirm(`Hapus role "${role.name}"?`)) {
            return;
        }

        router.delete(`/roles/${role.id}`, { preserveScroll: true });
    };

    return (
        <>
            <Head title="Role & Hak Akses" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Role & Hak Akses Modular"
                    description={`Daftar permission otomatis menyesuaikan modul yang sedang aktif di outlet ${currentOutlet?.name ?? '-'}.`}
                    actions={
                        <Button
                            onClick={() => {
                                setEditingRole(null);
                                setDialogOpen(true);
                            }}
                        >
                            <Plus className="mr-2 size-4" />
                            Tambah Role Custom
                        </Button>
                    }
                />

                <div className="grid gap-6 lg:grid-cols-3">
                    <div className="grid gap-4 sm:grid-cols-2 lg:col-span-2">
                        {roles.map((role) => (
                            <RoleCard
                                key={role.id}
                                role={role}
                                onEdit={(item) => {
                                    setEditingRole(item);
                                    setDialogOpen(true);
                                }}
                                onDelete={handleDelete}
                            />
                        ))}
                    </div>

                    <OutletMembersCard roles={roles} members={members} />
                </div>

                <RoleFormDialog
                    open={dialogOpen}
                    onOpenChange={setDialogOpen}
                    editingRole={editingRole}
                    permissionGroups={permissionGroups}
                />
            </div>
        </>
    );
}

RolesIndex.layout = {
    breadcrumbs: [{ title: 'Role & Hak Akses', href: '/roles' }],
};
