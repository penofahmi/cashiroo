import { useForm } from '@inertiajs/react';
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
import type {
    ContactRecord,
    WorkshopMechanicOption,
    WorkshopVehicleOption,
} from '@/types';

export function WorkOrderCreateDialog({
    open,
    onOpenChange,
    vehicles,
    mechanics,
    customers,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    vehicles: WorkshopVehicleOption[];
    mechanics: WorkshopMechanicOption[];
    customers: ContactRecord[];
}) {
    const form = useForm({
        vehicle_id: 'none',
        customer_id: 'none',
        mechanic_id: mechanics[0] ? String(mechanics[0].id) : 'none',
        plate_number: '',
        odometer_km: '',
        complaint: '',
        diagnosis: '',
    });

    const handleVehicleChange = (value: string) => {
        form.setData('vehicle_id', value);

        if (value !== 'none') {
            const found = vehicles.find((v) => String(v.id) === value);

            if (found) {
                form.setData((prev) => ({
                    ...prev,
                    vehicle_id: value,
                    plate_number: found.plate_number,
                    customer_id: found.customer_id
                        ? String(found.customer_id)
                        : prev.customer_id,
                    odometer_km: found.last_km ? String(found.last_km) : '',
                }));
            }
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        form.transform((data) => ({
            vehicle_id:
                data.vehicle_id === 'none' ? null : Number(data.vehicle_id),
            customer_id:
                data.customer_id === 'none' ? null : Number(data.customer_id),
            mechanic_id:
                data.mechanic_id === 'none' ? null : Number(data.mechanic_id),
            plate_number: data.plate_number.trim() || null,
            odometer_km: data.odometer_km ? Number(data.odometer_km) : null,
            complaint: data.complaint,
            diagnosis: data.diagnosis.trim() || null,
        }));

        form.post('/modules/workshop/work-orders', {
            preserveScroll: true,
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
                        <DialogTitle>Buat SPK / Work Order Baru</DialogTitle>
                        <DialogDescription>
                            Catat kendaraan masuk, keluhan, dan mekanik yang
                            bertugas.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="grid gap-3.5 py-4">
                        <div className="grid gap-3 sm:grid-cols-2">
                            <div className="grid gap-1.5">
                                <Label>Kendaraan Terdaftar</Label>
                                <Select
                                    value={form.data.vehicle_id}
                                    onValueChange={handleVehicleChange}
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="none">
                                            Input Plat Manual
                                        </SelectItem>
                                        {vehicles.map((v) => (
                                            <SelectItem
                                                key={v.id}
                                                value={String(v.id)}
                                            >
                                                {v.plate_number} — {v.brand}{' '}
                                                {v.model}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="grid gap-1.5">
                                <Label>Plat Nomor</Label>
                                <Input
                                    value={form.data.plate_number}
                                    onChange={(e) =>
                                        form.setData(
                                            'plate_number',
                                            e.target.value.toUpperCase(),
                                        )
                                    }
                                    placeholder="B 1234 ABC"
                                />
                            </div>
                        </div>

                        <div className="grid gap-3 sm:grid-cols-3">
                            <div className="grid gap-1.5">
                                <Label>Pelanggan</Label>
                                <Select
                                    value={form.data.customer_id}
                                    onValueChange={(v) =>
                                        form.setData('customer_id', v)
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="none">
                                            Walk-in
                                        </SelectItem>
                                        {customers.map((c) => (
                                            <SelectItem
                                                key={c.id}
                                                value={String(c.id)}
                                            >
                                                {c.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="grid gap-1.5">
                                <Label>Mekanik</Label>
                                <Select
                                    value={form.data.mechanic_id}
                                    onValueChange={(v) =>
                                        form.setData('mechanic_id', v)
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="none">
                                            Belum ditugaskan
                                        </SelectItem>
                                        {mechanics.map((m) => (
                                            <SelectItem
                                                key={m.id}
                                                value={String(m.id)}
                                            >
                                                {m.name} ({m.commission_percent}
                                                %)
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="grid gap-1.5">
                                <Label>KM Odometer</Label>
                                <Input
                                    type="number"
                                    min="0"
                                    value={form.data.odometer_km}
                                    onChange={(e) =>
                                        form.setData(
                                            'odometer_km',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="24500"
                                />
                            </div>
                        </div>

                        <div className="grid gap-1.5">
                            <Label>Keluhan / Permintaan Servis</Label>
                            <Input
                                value={form.data.complaint}
                                onChange={(e) =>
                                    form.setData('complaint', e.target.value)
                                }
                                placeholder="Contoh: Ganti oli, servis CVT, rem belakang bunyi"
                                required
                            />
                        </div>

                        <div className="grid gap-1.5">
                            <Label>Diagnosa Awal (opsional)</Label>
                            <Input
                                value={form.data.diagnosis}
                                onChange={(e) =>
                                    form.setData('diagnosis', e.target.value)
                                }
                                placeholder="Catatan pengecekan mekanik"
                            />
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
                            Buat SPK
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
