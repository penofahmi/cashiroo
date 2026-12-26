import { useForm } from '@inertiajs/react';
import { useEffect } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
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
import type { BusinessTypeOption, OutletDetail } from '@/types';

export function OutletEditDialog({
    outlet,
    onClose,
    businessTypes,
}: {
    outlet: OutletDetail | null;
    onClose: () => void;
    businessTypes: Record<string, BusinessTypeOption>;
}) {
    const form = useForm({
        name: '',
        business_type: 'retail',
        phone: '',
        address: '',
        receipt_header: '',
        receipt_footer: '',
    });

    useEffect(() => {
        if (!outlet) {
            return;
        }

        form.setData({
            name: outlet.name,
            business_type: outlet.business_type,
            phone: outlet.phone ?? '',
            address: outlet.address ?? '',
            receipt_header: outlet.receipt_header ?? '',
            receipt_footer: outlet.receipt_footer ?? '',
        });
    }, [outlet]);

    const handleSubmit = (event: React.FormEvent) => {
        event.preventDefault();

        if (!outlet) {
            return;
        }

        form.put(`/outlets/${outlet.id}`, {
            onSuccess: onClose,
        });
    };

    return (
        <Dialog
            open={outlet !== null}
            onOpenChange={(open) => !open && onClose()}
        >
            <DialogContent className="sm:max-w-lg">
                <form onSubmit={handleSubmit}>
                    <DialogHeader>
                        <DialogTitle>Edit Profil Outlet</DialogTitle>
                        <DialogDescription>
                            Perbarui identitas usaha serta header/footer struk
                            thermal.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                            <Label htmlFor="edit-name">Nama Outlet</Label>
                            <Input
                                id="edit-name"
                                value={form.data.name}
                                onChange={(e) =>
                                    form.setData('name', e.target.value)
                                }
                                required
                            />
                            <InputError message={form.errors.name} />
                        </div>

                        <div className="grid gap-2">
                            <Label>Bidang Usaha</Label>
                            <Select
                                value={form.data.business_type}
                                onValueChange={(value) =>
                                    form.setData('business_type', value)
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {Object.entries(businessTypes).map(
                                        ([key, info]) => (
                                            <SelectItem key={key} value={key}>
                                                {info.label}
                                            </SelectItem>
                                        ),
                                    )}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="grid gap-2">
                                <Label htmlFor="edit-phone">Telepon / WA</Label>
                                <Input
                                    id="edit-phone"
                                    value={form.data.phone}
                                    onChange={(e) =>
                                        form.setData('phone', e.target.value)
                                    }
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="edit-address">Alamat</Label>
                                <Input
                                    id="edit-address"
                                    value={form.data.address}
                                    onChange={(e) =>
                                        form.setData('address', e.target.value)
                                    }
                                />
                            </div>
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="edit-header">Header Struk</Label>
                            <Input
                                id="edit-header"
                                value={form.data.receipt_header}
                                onChange={(e) =>
                                    form.setData(
                                        'receipt_header',
                                        e.target.value,
                                    )
                                }
                            />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="edit-footer">Footer Struk</Label>
                            <Input
                                id="edit-footer"
                                value={form.data.receipt_footer}
                                onChange={(e) =>
                                    form.setData(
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
                            onClick={onClose}
                        >
                            Batal
                        </Button>
                        <Button type="submit" disabled={form.processing}>
                            Simpan Perubahan
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
