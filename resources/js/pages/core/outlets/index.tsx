import { Head, router, useForm } from '@inertiajs/react';
import { CheckCircle2, Pencil, Plus, Store, Users } from 'lucide-react';
import { useState } from 'react';
import InputError from '@/components/input-error';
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
import { Checkbox } from '@/components/ui/checkbox';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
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
import { useCashiroo } from '@/hooks/use-cashiroo';
import type {
    BusinessTypeOption,
    ModuleDefinition,
    OutletDetail,
} from '@/types';

type OutletsIndexProps = {
    outlets: OutletDetail[];
    modules: ModuleDefinition[];
    businessTypes: Record<string, BusinessTypeOption>;
};

export default function OutletsIndex({
    outlets,
    modules,
    businessTypes,
}: OutletsIndexProps) {
    const { currentOutlet } = useCashiroo();
    const [createOpen, setCreateOpen] = useState(false);
    const [editingOutlet, setEditingOutlet] = useState<OutletDetail | null>(
        null,
    );

    const createForm = useForm({
        name: '',
        code: '',
        business_type: 'retail',
        phone: '',
        address: '',
        receipt_header: '',
        receipt_footer: '',
        enabled_modules: ['retail', 'whatsapp'] as string[],
    });

    const editForm = useForm({
        name: '',
        business_type: 'retail',
        phone: '',
        address: '',
        receipt_header: '',
        receipt_footer: '',
    });

    const handleBusinessTypeChange = (value: string) => {
        createForm.setData('business_type', value);

        const recommended = modules
            .filter((module) => module.business_types.includes(value))
            .map((module) => module.key);

        createForm.setData('enabled_modules', recommended);
    };

    const toggleCreateModule = (moduleKey: string, checked: boolean) => {
        const current = createForm.data.enabled_modules;

        if (checked) {
            createForm.setData(
                'enabled_modules',
                Array.from(new Set([...current, moduleKey])),
            );
        } else {
            createForm.setData(
                'enabled_modules',
                current.filter((key) => key !== moduleKey),
            );
        }
    };

    const submitCreate = (event: React.FormEvent) => {
        event.preventDefault();

        createForm.post('/outlets', {
            onSuccess: () => {
                createForm.reset();
                setCreateOpen(false);
            },
        });
    };

    const openEditDialog = (outlet: OutletDetail) => {
        setEditingOutlet(outlet);
        editForm.setData({
            name: outlet.name,
            business_type: outlet.business_type,
            phone: outlet.phone ?? '',
            address: outlet.address ?? '',
            receipt_header: outlet.receipt_header ?? '',
            receipt_footer: outlet.receipt_footer ?? '',
        });
    };

    const submitEdit = (event: React.FormEvent) => {
        event.preventDefault();

        if (!editingOutlet) {
            return;
        }

        editForm.put(`/outlets/${editingOutlet.id}`, {
            onSuccess: () => {
                setEditingOutlet(null);
            },
        });
    };

    const handleSwitch = (outletId: number) => {
        router.post('/outlets/switch', { outlet_id: outletId });
    };

    return (
        <>
            <Head title="Outlet & Unit Usaha" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">
                            Outlet &amp; Unit Usaha
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Kelola beberapa bidang usaha keluarga (Kelontong,
                            F&amp;B, Bengkel, atau bidang baru) dari satu
                            instalasi Cashiroo.
                        </p>
                    </div>

                    <Dialog open={createOpen} onOpenChange={setCreateOpen}>
                        <DialogTrigger asChild>
                            <Button>
                                <Plus className="mr-2 size-4" />
                                Tambah Outlet
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
                            <form onSubmit={submitCreate}>
                                <DialogHeader>
                                    <DialogTitle>Tambah Unit Usaha</DialogTitle>
                                    <DialogDescription>
                                        Pilih bidang usaha dan modul awal yang
                                        ingin langsung diaktifkan.
                                    </DialogDescription>
                                </DialogHeader>

                                <div className="grid gap-4 py-4">
                                    <div className="grid gap-2">
                                        <Label htmlFor="outlet-name">
                                            Nama Outlet
                                        </Label>
                                        <Input
                                            id="outlet-name"
                                            value={createForm.data.name}
                                            onChange={(e) =>
                                                createForm.setData(
                                                    'name',
                                                    e.target.value,
                                                )
                                            }
                                            placeholder="Contoh: Bengkel Motor Jaya"
                                            required
                                        />
                                        <InputError
                                            message={createForm.errors.name}
                                        />
                                    </div>

                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <div className="grid gap-2">
                                            <Label htmlFor="outlet-code">
                                                Kode (opsional)
                                            </Label>
                                            <Input
                                                id="outlet-code"
                                                value={createForm.data.code}
                                                onChange={(e) =>
                                                    createForm.setData(
                                                        'code',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="bengkel-jaya"
                                            />
                                            <InputError
                                                message={createForm.errors.code}
                                            />
                                        </div>

                                        <div className="grid gap-2">
                                            <Label>Bidang Usaha</Label>
                                            <Select
                                                value={
                                                    createForm.data
                                                        .business_type
                                                }
                                                onValueChange={
                                                    handleBusinessTypeChange
                                                }
                                            >
                                                <SelectTrigger>
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {Object.entries(
                                                        businessTypes,
                                                    ).map(([key, info]) => (
                                                        <SelectItem
                                                            key={key}
                                                            value={key}
                                                        >
                                                            {info.label}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                            <InputError
                                                message={
                                                    createForm.errors
                                                        .business_type
                                                }
                                            />
                                        </div>
                                    </div>

                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <div className="grid gap-2">
                                            <Label htmlFor="outlet-phone">
                                                No. Telepon / WA
                                            </Label>
                                            <Input
                                                id="outlet-phone"
                                                value={createForm.data.phone}
                                                onChange={(e) =>
                                                    createForm.setData(
                                                        'phone',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="0812xxxxxxxx"
                                            />
                                        </div>
                                        <div className="grid gap-2">
                                            <Label htmlFor="outlet-address">
                                                Alamat Singkat
                                            </Label>
                                            <Input
                                                id="outlet-address"
                                                value={createForm.data.address}
                                                onChange={(e) =>
                                                    createForm.setData(
                                                        'address',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="Jl. Merdeka No. 10"
                                            />
                                        </div>
                                    </div>

                                    <div className="grid gap-2">
                                        <Label>Modul Awal</Label>
                                        <div className="grid gap-2 rounded-md border p-3">
                                            {modules.map((module) => (
                                                <label
                                                    key={module.key}
                                                    className="flex cursor-pointer items-start gap-2.5 text-sm"
                                                >
                                                    <Checkbox
                                                        checked={createForm.data.enabled_modules.includes(
                                                            module.key,
                                                        )}
                                                        onCheckedChange={(
                                                            checked,
                                                        ) =>
                                                            toggleCreateModule(
                                                                module.key,
                                                                checked ===
                                                                    true,
                                                            )
                                                        }
                                                    />
                                                    <div className="leading-tight">
                                                        <span className="font-medium">
                                                            {module.name}
                                                        </span>
                                                        <p className="text-xs text-muted-foreground">
                                                            {module.description}
                                                        </p>
                                                    </div>
                                                </label>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                <DialogFooter>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => setCreateOpen(false)}
                                    >
                                        Batal
                                    </Button>
                                    <Button
                                        type="submit"
                                        disabled={createForm.processing}
                                    >
                                        Simpan Outlet
                                    </Button>
                                </DialogFooter>
                            </form>
                        </DialogContent>
                    </Dialog>
                </div>

                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {outlets.map((outlet) => {
                        const isCurrent = currentOutlet?.id === outlet.id;

                        return (
                            <Card
                                key={outlet.id}
                                className={
                                    isCurrent ? 'border-primary/60' : undefined
                                }
                            >
                                <CardHeader>
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="flex items-center gap-2.5">
                                            <div className="flex size-9 items-center justify-center rounded-md bg-primary/10 text-primary">
                                                <Store className="size-4" />
                                            </div>
                                            <div>
                                                <CardTitle className="text-base">
                                                    {outlet.name}
                                                </CardTitle>
                                                <CardDescription>
                                                    {businessTypes[
                                                        outlet.business_type
                                                    ]?.label ??
                                                        outlet.business_type}
                                                </CardDescription>
                                            </div>
                                        </div>
                                        {isCurrent && (
                                            <Badge>
                                                <CheckCircle2 className="mr-1 size-3" />
                                                Aktif
                                            </Badge>
                                        )}
                                    </div>
                                </CardHeader>

                                <CardContent className="space-y-3 text-sm">
                                    <div className="space-y-1 text-xs text-muted-foreground">
                                        <p>Kode: {outlet.code}</p>
                                        {outlet.phone && (
                                            <p>WA/Telp: {outlet.phone}</p>
                                        )}
                                        {outlet.address && (
                                            <p>{outlet.address}</p>
                                        )}
                                    </div>

                                    <div className="flex flex-wrap gap-1.5">
                                        {outlet.enabled_modules.length === 0 ? (
                                            <Badge variant="outline">
                                                Core POS saja
                                            </Badge>
                                        ) : (
                                            outlet.enabled_modules.map(
                                                (key) => {
                                                    const moduleInfo =
                                                        modules.find(
                                                            (m) =>
                                                                m.key === key,
                                                        );

                                                    return (
                                                        <Badge
                                                            key={key}
                                                            variant="secondary"
                                                        >
                                                            {moduleInfo?.name ??
                                                                key}
                                                        </Badge>
                                                    );
                                                },
                                            )
                                        )}
                                    </div>

                                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                        <Users className="size-3.5" />
                                        <span>
                                            {outlet.users_count} pengguna
                                            terdaftar
                                        </span>
                                    </div>
                                </CardContent>

                                <CardFooter className="flex justify-between gap-2">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => openEditDialog(outlet)}
                                    >
                                        <Pencil className="mr-1.5 size-3.5" />
                                        Edit
                                    </Button>

                                    {!isCurrent && (
                                        <Button
                                            size="sm"
                                            onClick={() =>
                                                handleSwitch(outlet.id)
                                            }
                                        >
                                            Gunakan Outlet Ini
                                        </Button>
                                    )}
                                </CardFooter>
                            </Card>
                        );
                    })}
                </div>

                <Dialog
                    open={editingOutlet !== null}
                    onOpenChange={(open) => !open && setEditingOutlet(null)}
                >
                    <DialogContent className="sm:max-w-lg">
                        <form onSubmit={submitEdit}>
                            <DialogHeader>
                                <DialogTitle>Edit Profil Outlet</DialogTitle>
                                <DialogDescription>
                                    Perbarui identitas usaha serta header/footer
                                    struk thermal.
                                </DialogDescription>
                            </DialogHeader>

                            <div className="grid gap-4 py-4">
                                <div className="grid gap-2">
                                    <Label htmlFor="edit-name">
                                        Nama Outlet
                                    </Label>
                                    <Input
                                        id="edit-name"
                                        value={editForm.data.name}
                                        onChange={(e) =>
                                            editForm.setData(
                                                'name',
                                                e.target.value,
                                            )
                                        }
                                        required
                                    />
                                    <InputError
                                        message={editForm.errors.name}
                                    />
                                </div>

                                <div className="grid gap-2">
                                    <Label>Bidang Usaha</Label>
                                    <Select
                                        value={editForm.data.business_type}
                                        onValueChange={(value) =>
                                            editForm.setData(
                                                'business_type',
                                                value,
                                            )
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {Object.entries(businessTypes).map(
                                                ([key, info]) => (
                                                    <SelectItem
                                                        key={key}
                                                        value={key}
                                                    >
                                                        {info.label}
                                                    </SelectItem>
                                                ),
                                            )}
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="grid gap-4 sm:grid-cols-2">
                                    <div className="grid gap-2">
                                        <Label htmlFor="edit-phone">
                                            Telepon / WA
                                        </Label>
                                        <Input
                                            id="edit-phone"
                                            value={editForm.data.phone}
                                            onChange={(e) =>
                                                editForm.setData(
                                                    'phone',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                    </div>
                                    <div className="grid gap-2">
                                        <Label htmlFor="edit-address">
                                            Alamat
                                        </Label>
                                        <Input
                                            id="edit-address"
                                            value={editForm.data.address}
                                            onChange={(e) =>
                                                editForm.setData(
                                                    'address',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                    </div>
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="edit-header">
                                        Header Struk
                                    </Label>
                                    <Input
                                        id="edit-header"
                                        value={editForm.data.receipt_header}
                                        onChange={(e) =>
                                            editForm.setData(
                                                'receipt_header',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="edit-footer">
                                        Footer Struk
                                    </Label>
                                    <Input
                                        id="edit-footer"
                                        value={editForm.data.receipt_footer}
                                        onChange={(e) =>
                                            editForm.setData(
                                                'receipt_footer',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </div>
                            </div>

                            <DialogFooter>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setEditingOutlet(null)}
                                >
                                    Batal
                                </Button>
                                <Button
                                    type="submit"
                                    disabled={editForm.processing}
                                >
                                    Simpan Perubahan
                                </Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                </Dialog>
            </div>
        </>
    );
}

OutletsIndex.layout = {
    breadcrumbs: [
        {
            title: 'Outlet & Unit Usaha',
            href: '/outlets',
        },
    ],
};
