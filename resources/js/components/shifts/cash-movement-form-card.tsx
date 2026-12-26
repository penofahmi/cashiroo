import { useForm } from '@inertiajs/react';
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

export function CashMovementFormCard() {
    const form = useForm({
        type: 'out',
        category: 'operasional',
        amount: '',
        description: '',
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post('/shifts/movements', {
            preserveScroll: true,
            onSuccess: () => form.reset('amount', 'description'),
        });
    };

    return (
        <Card className="h-fit">
            <CardHeader>
                <CardTitle className="text-base">
                    Kas Masuk / Pengeluaran
                </CardTitle>
                <CardDescription>
                    Catat belanja operasional harian (listrik, es batu, plastik,
                    dll).
                </CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleSubmit} className="space-y-3">
                    <div className="grid grid-cols-2 gap-2">
                        <div className="grid gap-1.5">
                            <Label>Jenis</Label>
                            <Select
                                value={form.data.type}
                                onValueChange={(v) => form.setData('type', v)}
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="out">
                                        Kas Keluar / Beban
                                    </SelectItem>
                                    <SelectItem value="in">
                                        Kas Masuk / Tambah Modal
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="grid gap-1.5">
                            <Label>Kategori</Label>
                            <Select
                                value={form.data.category}
                                onValueChange={(v) =>
                                    form.setData('category', v)
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="operasional">
                                        Operasional
                                    </SelectItem>
                                    <SelectItem value="listrik_air">
                                        Listrik / Air / WiFi
                                    </SelectItem>
                                    <SelectItem value="perlengkapan">
                                        Perlengkapan Toko
                                    </SelectItem>
                                    <SelectItem value="modal">
                                        Tambah Modal
                                    </SelectItem>
                                    <SelectItem value="lainnya">
                                        Lainnya
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="grid gap-1.5">
                        <Label htmlFor="mov-amount">Nominal (Rp)</Label>
                        <Input
                            id="mov-amount"
                            type="number"
                            min="1"
                            value={form.data.amount}
                            onChange={(e) =>
                                form.setData('amount', e.target.value)
                            }
                            required
                        />
                    </div>

                    <div className="grid gap-1.5">
                        <Label htmlFor="mov-desc">Keterangan</Label>
                        <Input
                            id="mov-desc"
                            value={form.data.description}
                            onChange={(e) =>
                                form.setData('description', e.target.value)
                            }
                            placeholder="Contoh: Beli kantong plastik & kertas struk"
                            required
                        />
                    </div>

                    <Button
                        type="submit"
                        size="sm"
                        className="w-full"
                        disabled={form.processing}
                    >
                        Simpan Mutasi Kas
                    </Button>
                </form>
            </CardContent>
        </Card>
    );
}
