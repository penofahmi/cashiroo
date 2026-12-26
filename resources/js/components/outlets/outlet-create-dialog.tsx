import { useForm } from '@inertiajs/react';
import InputError from '@/components/input-error';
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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import type { BusinessTypeOption, ModuleDefinition } from '@/types';

export function OutletCreateDialog({
    open,
    onOpenChange,
    modules,
    businessTypes,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    modules: ModuleDefinition[];
    businessTypes: Record<string, BusinessTypeOption>;
}) {
    const form = useForm({
        name: '',
        code: '',
        business_type: 'retail',
        phone: '',
        address: '',
        receipt_header: '',
        receipt_footer: '',
        enabled_modules: ['retail', 'whatsapp', 'audit_log'] as string[],
    });

    const handleBusinessTypeChange = (value: string) => {
        form.setData('business_type', value);
        const recommended = modules
            .filter((module) => module.business_types.includes(value))
            .map((module) => module.key);
        form.setData('enabled_modules', recommended);
    };

    const toggleModule = (moduleKey: string, checked: boolean) => {
        const current = form.data.enabled_modules;

        if (checked) {
            form.setData(
                'enabled_modules',
                Array.from(new Set([...current, moduleKey])),
            );
        } else {
            form.setData(
                'enabled_modules',
                current.filter((key) => key !== moduleKey),
            );
        }
    };

    const handleSubmit = (event: React.FormEvent) => {
        event.preventDefault();
        form.post('/outlets', {
            onSuccess: () => {
                form.reset();
                onOpenChange(false);
            },
        });
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
                <form onSubmit={handleSubmit}>
                    <DialogHeader>
                        <DialogTitle>Tambah Unit Usaha</DialogTitle>
                        <DialogDescription>
                            Pilih bidang usaha dan modul awal yang ingin
                            langsung diaktifkan.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                            <Label htmlFor="outlet-name">Nama Outlet</Label>
                            <Input
                                id="outlet-name"
                                value={form.data.name}
                                onChange={(e) =>
                                    form.setData('name', e.target.value)
                                }
                                placeholder="Contoh: Bengkel Motor Jaya"
                                required
                            />
                            <InputError message={form.errors.name} />
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="grid gap-2">
                                <Label htmlFor="outlet-code">
                                    Kode (opsional)
                                </Label>
                                <Input
                                    id="outlet-code"
                                    value={form.data.code}
                                    onChange={(e) =>
                                        form.setData('code', e.target.value)
                                    }
                                    placeholder="bengkel-jaya"
                                />
                                <InputError message={form.errors.code} />
                            </div>

                            <div className="grid gap-2">
                                <Label>Bidang Usaha</Label>
                                <Select
                                    value={form.data.business_type}
                                    onValueChange={handleBusinessTypeChange}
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
                                <InputError
                                    message={form.errors.business_type}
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
                                    value={form.data.phone}
                                    onChange={(e) =>
                                        form.setData('phone', e.target.value)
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
                                    value={form.data.address}
                                    onChange={(e) =>
                                        form.setData('address', e.target.value)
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
                                            checked={form.data.enabled_modules.includes(
                                                module.key,
                                            )}
                                            onCheckedChange={(checked) =>
                                                toggleModule(
                                                    module.key,
                                                    checked === true,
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
                            onClick={() => onOpenChange(false)}
                        >
                            Batal
                        </Button>
                        <Button type="submit" disabled={form.processing}>
                            Simpan Outlet
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
