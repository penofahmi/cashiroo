import { useForm } from '@inertiajs/react';
import { UserPlus } from 'lucide-react';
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

export function MechanicFormCard() {
    const form = useForm({
        name: '',
        phone: '',
        specialty: '',
        commission_percent: '10',
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post('/modules/workshop/mechanics', {
            preserveScroll: true,
            onSuccess: () => form.reset('name', 'phone', 'specialty'),
        });
    };

    return (
        <Card className="h-fit">
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                    <UserPlus className="size-4 text-primary" />
                    Tambah Mekanik
                </CardTitle>
                <CardDescription>
                    Atur persentase komisi otomatis dari setiap ongkos jasa SPK.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleSubmit} className="space-y-3">
                    <div className="grid gap-1">
                        <Label className="text-xs">Nama Mekanik</Label>
                        <Input
                            value={form.data.name}
                            onChange={(e) =>
                                form.setData('name', e.target.value)
                            }
                            placeholder="Mas Agus"
                            required
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        <div className="grid gap-1">
                            <Label className="text-xs">No. HP / WA</Label>
                            <Input
                                value={form.data.phone}
                                onChange={(e) =>
                                    form.setData('phone', e.target.value)
                                }
                                placeholder="0812..."
                            />
                        </div>
                        <div className="grid gap-1">
                            <Label className="text-xs">Komisi Jasa (%)</Label>
                            <Input
                                type="number"
                                step="0.5"
                                min="0"
                                max="100"
                                value={form.data.commission_percent}
                                onChange={(e) =>
                                    form.setData(
                                        'commission_percent',
                                        e.target.value,
                                    )
                                }
                                required
                            />
                        </div>
                    </div>
                    <div className="grid gap-1">
                        <Label className="text-xs">Keahlian (opsional)</Label>
                        <Input
                            value={form.data.specialty}
                            onChange={(e) =>
                                form.setData('specialty', e.target.value)
                            }
                            placeholder="Mesin & CVT / Kelistrikan"
                        />
                    </div>
                    <Button
                        type="submit"
                        size="sm"
                        className="w-full"
                        disabled={form.processing}
                    >
                        Simpan Mekanik
                    </Button>
                </form>
            </CardContent>
        </Card>
    );
}
