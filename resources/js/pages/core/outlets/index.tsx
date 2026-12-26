import { Head, router } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { PageHeader } from '@/components/common/page-header';
import { OutletCard } from '@/components/outlets/outlet-card';
import { OutletCreateDialog } from '@/components/outlets/outlet-create-dialog';
import { OutletEditDialog } from '@/components/outlets/outlet-edit-dialog';
import { Button } from '@/components/ui/button';
import { useCashiroo } from '@/hooks/use-cashiroo';
import type {
    BusinessTypeOption,
    ModuleDefinition,
    OutletDetail,
} from '@/types';

export default function OutletsIndex({
    outlets,
    modules,
    businessTypes,
}: {
    outlets: OutletDetail[];
    modules: ModuleDefinition[];
    businessTypes: Record<string, BusinessTypeOption>;
}) {
    const { currentOutlet } = useCashiroo();
    const [createOpen, setCreateOpen] = useState(false);
    const [editingOutlet, setEditingOutlet] = useState<OutletDetail | null>(
        null,
    );

    const handleSwitch = (outletId: number) => {
        router.post('/outlets/switch', { outlet_id: outletId });
    };

    return (
        <>
            <Head title="Outlet & Unit Usaha" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Outlet & Unit Usaha"
                    description="Kelola beberapa bidang usaha keluarga (Kelontong, F&B, Bengkel, atau bidang baru) dari satu instalasi Cashiroo."
                    actions={
                        <Button onClick={() => setCreateOpen(true)}>
                            <Plus className="mr-2 size-4" />
                            Tambah Outlet
                        </Button>
                    }
                />

                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {outlets.map((outlet) => (
                        <OutletCard
                            key={outlet.id}
                            outlet={outlet}
                            isCurrent={currentOutlet?.id === outlet.id}
                            modules={modules}
                            businessTypes={businessTypes}
                            onEdit={setEditingOutlet}
                            onSwitch={handleSwitch}
                        />
                    ))}
                </div>

                <OutletCreateDialog
                    open={createOpen}
                    onOpenChange={setCreateOpen}
                    modules={modules}
                    businessTypes={businessTypes}
                />

                <OutletEditDialog
                    outlet={editingOutlet}
                    onClose={() => setEditingOutlet(null)}
                    businessTypes={businessTypes}
                />
            </div>
        </>
    );
}

OutletsIndex.layout = {
    breadcrumbs: [{ title: 'Outlet & Unit Usaha', href: '/outlets' }],
};
