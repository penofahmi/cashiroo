import { router, useForm } from '@inertiajs/react';
import { Armchair, Sparkles, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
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
import { formatRupiah } from '@/lib/format';
import type { FnbModifierOption } from '@/types';

export function FnbSetupCards({
    modifiers,
}: {
    modifiers: FnbModifierOption[];
}) {
    const tableForm = useForm({
        code: '',
        name: '',
        area: 'Indoor',
        capacity: '4',
    });

    const modifierForm = useForm({
        group_name: 'Topping',
        name: '',
        extra_price: '0',
    });

    const submitTable = (e: React.FormEvent) => {
        e.preventDefault();
        tableForm.post('/modules/fnb/tables', {
            preserveScroll: true,
            onSuccess: () => tableForm.reset('code', 'name'),
        });
    };

    const submitModifier = (e: React.FormEvent) => {
        e.preventDefault();
        modifierForm.post('/modules/fnb/modifiers', {
            preserveScroll: true,
            onSuccess: () => modifierForm.reset('name', 'extra_price'),
        });
    };

    return (
        <div className="space-y-4">
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                        <Armchair className="size-4 text-primary" />
                        Tambah Meja
                    </CardTitle>
                    <CardDescription>
                        Atur nomor meja untuk pesanan Dine-in.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={submitTable} className="space-y-3">
                        <div className="grid grid-cols-2 gap-2">
                            <div className="grid gap-1">
                                <Label className="text-xs">Kode</Label>
                                <Input
                                    value={tableForm.data.code}
                                    onChange={(e) =>
                                        tableForm.setData(
                                            'code',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="M-01"
                                    required
                                />
                            </div>
                            <div className="grid gap-1">
                                <Label className="text-xs">Nama Meja</Label>
                                <Input
                                    value={tableForm.data.name}
                                    onChange={(e) =>
                                        tableForm.setData(
                                            'name',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="Meja 1"
                                    required
                                />
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            <div className="grid gap-1">
                                <Label className="text-xs">Area</Label>
                                <Input
                                    value={tableForm.data.area}
                                    onChange={(e) =>
                                        tableForm.setData(
                                            'area',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="Indoor / Outdoor"
                                />
                            </div>
                            <div className="grid gap-1">
                                <Label className="text-xs">Kapasitas</Label>
                                <Input
                                    type="number"
                                    min="1"
                                    value={tableForm.data.capacity}
                                    onChange={(e) =>
                                        tableForm.setData(
                                            'capacity',
                                            e.target.value,
                                        )
                                    }
                                    required
                                />
                            </div>
                        </div>
                        <Button
                            type="submit"
                            size="sm"
                            className="w-full"
                            disabled={tableForm.processing}
                        >
                            Simpan Meja
                        </Button>
                    </form>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                        <Sparkles className="size-4 text-primary" />
                        Varian &amp; Topping ({modifiers.length})
                    </CardTitle>
                    <CardDescription>
                        Level pedas, es/panas, atau topping berbayar.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <form onSubmit={submitModifier} className="space-y-2.5">
                        <div className="grid grid-cols-2 gap-2">
                            <div className="grid gap-1">
                                <Label className="text-xs">Grup</Label>
                                <Input
                                    value={modifierForm.data.group_name}
                                    onChange={(e) =>
                                        modifierForm.setData(
                                            'group_name',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="Level Pedas / Topping"
                                    required
                                />
                            </div>
                            <div className="grid gap-1">
                                <Label className="text-xs">Nama Varian</Label>
                                <Input
                                    value={modifierForm.data.name}
                                    onChange={(e) =>
                                        modifierForm.setData(
                                            'name',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="Telur Ceplok / Es"
                                    required
                                />
                            </div>
                        </div>
                        <div className="grid gap-1">
                            <Label className="text-xs">
                                Harga Tambahan (Rp)
                            </Label>
                            <Input
                                type="number"
                                min="0"
                                value={modifierForm.data.extra_price}
                                onChange={(e) =>
                                    modifierForm.setData(
                                        'extra_price',
                                        e.target.value,
                                    )
                                }
                                required
                            />
                        </div>
                        <Button
                            type="submit"
                            size="sm"
                            className="w-full"
                            disabled={modifierForm.processing}
                        >
                            Tambah Varian / Topping
                        </Button>
                    </form>

                    {modifiers.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                            {modifiers.map((m) => (
                                <Badge
                                    key={m.id}
                                    variant="secondary"
                                    className="gap-1.5 py-1 text-xs font-normal"
                                >
                                    <span>
                                        <strong>{m.group_name}:</strong>{' '}
                                        {m.name}
                                        {m.extra_price > 0
                                            ? ` (+${formatRupiah(m.extra_price)})`
                                            : ''}
                                    </span>
                                    <button
                                        type="button"
                                        className="text-destructive hover:opacity-75"
                                        onClick={() =>
                                            router.delete(
                                                `/modules/fnb/modifiers/${m.id}`,
                                                { preserveScroll: true },
                                            )
                                        }
                                    >
                                        <Trash2 className="size-3" />
                                    </button>
                                </Badge>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
