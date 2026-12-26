import { useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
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

export function CampaignCreateDialog({
    open,
    onOpenChange,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}) {
    const form = useForm({
        code: '',
        name: '',
        campaign_type: 'voucher',
        discount_type: 'percent',
        discount_value: '10',
        min_purchase: '0',
        max_discount: '',
        usage_limit: '',
        starts_at: '',
        ends_at: '',
        bundle_items_text: '',
    });

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        form.transform((data) => ({
            code: data.code,
            name: data.name,
            campaign_type: data.campaign_type,
            discount_type: data.discount_type,
            discount_value: Number(data.discount_value) || 0,
            min_purchase: Number(data.min_purchase) || 0,
            max_discount: data.max_discount ? Number(data.max_discount) : null,
            usage_limit: data.usage_limit ? Number(data.usage_limit) : null,
            starts_at: data.starts_at || null,
            ends_at: data.ends_at || null,
            bundle_items:
                data.campaign_type === 'bundle' && data.bundle_items_text.trim()
                    ? data.bundle_items_text
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean)
                    : [],
        }));
        form.post('/modules/promo/campaigns', {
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
                <DialogHeader>
                    <DialogTitle>Buat Promo / Bundling Baru</DialogTitle>
                    <DialogDescription>
                        Atur kode voucher potongan harga atau paket kombo/servis
                        spesial.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                            <Label htmlFor="promo-code">Kode Promo</Label>
                            <Input
                                id="promo-code"
                                value={form.data.code}
                                onChange={(e) =>
                                    form.setData(
                                        'code',
                                        e.target.value.toUpperCase(),
                                    )
                                }
                                placeholder="HEMAT10"
                                required
                            />
                            {form.errors.code && (
                                <p className="text-xs text-destructive">
                                    {form.errors.code}
                                </p>
                            )}
                        </div>
                        <div className="space-y-1.5">
                            <Label>Jenis Promo</Label>
                            <Select
                                value={form.data.campaign_type}
                                onValueChange={(v) =>
                                    form.setData('campaign_type', v)
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="voucher">
                                        Voucher Diskon
                                    </SelectItem>
                                    <SelectItem value="bundle">
                                        Paket Bundling
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="promo-name">Nama Promo</Label>
                        <Input
                            id="promo-name"
                            value={form.data.name}
                            onChange={(e) =>
                                form.setData('name', e.target.value)
                            }
                            placeholder="Diskon Akhir Pekan 10% / Paket Servis + Oli"
                            required
                        />
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                            <Label>Tipe Potongan</Label>
                            <Select
                                value={form.data.discount_type}
                                onValueChange={(v) =>
                                    form.setData('discount_type', v)
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="percent">
                                        Persentase (%)
                                    </SelectItem>
                                    <SelectItem value="fixed">
                                        Nominal Tetap (Rp)
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="promo-val">
                                Nilai Potongan (
                                {form.data.discount_type === 'percent'
                                    ? '%'
                                    : 'Rp'}
                                )
                            </Label>
                            <Input
                                id="promo-val"
                                type="number"
                                min="1"
                                value={form.data.discount_value}
                                onChange={(e) =>
                                    form.setData(
                                        'discount_value',
                                        e.target.value,
                                    )
                                }
                                required
                            />
                        </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-3">
                        <div className="space-y-1.5">
                            <Label htmlFor="promo-min">Min. Belanja</Label>
                            <Input
                                id="promo-min"
                                type="number"
                                min="0"
                                value={form.data.min_purchase}
                                onChange={(e) =>
                                    form.setData('min_purchase', e.target.value)
                                }
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="promo-max">Maks. Diskon</Label>
                            <Input
                                id="promo-max"
                                type="number"
                                min="0"
                                value={form.data.max_discount}
                                onChange={(e) =>
                                    form.setData('max_discount', e.target.value)
                                }
                                placeholder="Opsional"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="promo-limit">Kuota Pakai</Label>
                            <Input
                                id="promo-limit"
                                type="number"
                                min="1"
                                value={form.data.usage_limit}
                                onChange={(e) =>
                                    form.setData('usage_limit', e.target.value)
                                }
                                placeholder="Tak terbatas"
                            />
                        </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                            <Label htmlFor="promo-start">Mulai Berlaku</Label>
                            <Input
                                id="promo-start"
                                type="date"
                                value={form.data.starts_at}
                                onChange={(e) =>
                                    form.setData('starts_at', e.target.value)
                                }
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="promo-end">Berakhir</Label>
                            <Input
                                id="promo-end"
                                type="date"
                                value={form.data.ends_at}
                                onChange={(e) =>
                                    form.setData('ends_at', e.target.value)
                                }
                            />
                        </div>
                    </div>

                    {form.data.campaign_type === 'bundle' && (
                        <div className="space-y-1.5">
                            <Label htmlFor="promo-bundle">
                                Isi Paket Bundling (pisahkan dengan koma)
                            </Label>
                            <Input
                                id="promo-bundle"
                                value={form.data.bundle_items_text}
                                onChange={(e) =>
                                    form.setData(
                                        'bundle_items_text',
                                        e.target.value,
                                    )
                                }
                                placeholder="Nasi Goreng, Es Teh Manis, Kerupuk"
                            />
                        </div>
                    )}

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                        >
                            Batal
                        </Button>
                        <Button type="submit" disabled={form.processing}>
                            {form.processing ? 'Menyimpan...' : 'Simpan Promo'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
