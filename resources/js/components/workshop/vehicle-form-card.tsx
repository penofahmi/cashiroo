import { useForm } from '@inertiajs/react';
import { Car } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import type { ContactRecord } from '@/types';

export function VehicleFormCard({ customers }: { customers: ContactRecord[] }) {
    const form = useForm({
        customer_id: 'none',
        plate_number: '',
        vehicle_type: 'motor',
        brand: '',
        model: '',
        year: '',
        color: '',
        last_km: '0',
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        form.transform((data) => ({
            ...data,
            customer_id:
                data.customer_id === 'none' ? null : Number(data.customer_id),
            last_km: Number(data.last_km) || 0,
        }));

        form.post('/modules/workshop/vehicles', {
            preserveScroll: true,
            onSuccess: () => form.reset(),
        });
    };

    return (
        <Card className="h-fit">
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                    <Car className="size-4 text-primary" />
                    Daftarkan Kendaraan
                </CardTitle>
                <CardDescription>
                    Simpan plat nomor dan pemilik agar riwayat servis tercatat
                    otomatis.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleSubmit} className="space-y-3">
                    <div className="grid grid-cols-2 gap-2">
                        <div className="grid gap-1">
                            <Label className="text-xs">Plat Nomor</Label>
                            <Input
                                value={form.data.plate_number}
                                onChange={(e) =>
                                    form.setData(
                                        'plate_number',
                                        e.target.value.toUpperCase(),
                                    )
                                }
                                placeholder="B 4567 XYZ"
                                required
                            />
                        </div>
                        <div className="grid gap-1">
                            <Label className="text-xs">Jenis</Label>
                            <Select
                                value={form.data.vehicle_type}
                                onValueChange={(v) =>
                                    form.setData('vehicle_type', v)
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="motor">Motor</SelectItem>
                                    <SelectItem value="mobil">Mobil</SelectItem>
                                    <SelectItem value="lainnya">
                                        Lainnya
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="grid gap-1">
                        <Label className="text-xs">Pemilik (Pelanggan)</Label>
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
                                    Tanpa Pemilik Terdaftar
                                </SelectItem>
                                {customers.map((c) => (
                                    <SelectItem key={c.id} value={String(c.id)}>
                                        {c.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                        <div className="grid gap-1">
                            <Label className="text-xs">Merk</Label>
                            <Input
                                value={form.data.brand}
                                onChange={(e) =>
                                    form.setData('brand', e.target.value)
                                }
                                placeholder="Honda / Yamaha"
                            />
                        </div>
                        <div className="grid gap-1">
                            <Label className="text-xs">Tipe / Model</Label>
                            <Input
                                value={form.data.model}
                                onChange={(e) =>
                                    form.setData('model', e.target.value)
                                }
                                placeholder="Vario 160 / Avanza"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                        <div className="grid gap-1">
                            <Label className="text-xs">Tahun</Label>
                            <Input
                                value={form.data.year}
                                onChange={(e) =>
                                    form.setData('year', e.target.value)
                                }
                                placeholder="2023"
                            />
                        </div>
                        <div className="grid gap-1">
                            <Label className="text-xs">KM Terakhir</Label>
                            <Input
                                type="number"
                                min="0"
                                value={form.data.last_km}
                                onChange={(e) =>
                                    form.setData('last_km', e.target.value)
                                }
                            />
                        </div>
                    </div>

                    <Button
                        type="submit"
                        size="sm"
                        className="w-full"
                        disabled={form.processing}
                    >
                        Simpan Kendaraan
                    </Button>
                </form>
            </CardContent>
        </Card>
    );
}
