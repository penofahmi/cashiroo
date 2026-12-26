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
import { Textarea } from '@/components/ui/textarea';

export function WaOrderCreateDialog({
    open,
    onOpenChange,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}) {
    const form = useForm({
        sender_name: '',
        sender_phone: '',
        raw_message: '',
        notes: '',
    });

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        form.post('/modules/whatsapp/orders', {
            preserveScroll: true,
            onSuccess: () => {
                form.reset();
                onOpenChange(false);
            },
        });
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>Catat Order Masuk WhatsApp</DialogTitle>
                    <DialogDescription>
                        Input manual pesanan pelanggan dari chat WhatsApp ke
                        antrean POS.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-1.5">
                            <Label htmlFor="wa-sender-name">
                                Nama Pelanggan
                            </Label>
                            <Input
                                id="wa-sender-name"
                                value={form.data.sender_name}
                                onChange={(e) =>
                                    form.setData('sender_name', e.target.value)
                                }
                                placeholder="Ibu Sari / Pak Budi"
                                required
                            />
                            {form.errors.sender_name && (
                                <p className="text-xs text-destructive">
                                    {form.errors.sender_name}
                                </p>
                            )}
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="wa-sender-phone">
                                Nomor WhatsApp
                            </Label>
                            <Input
                                id="wa-sender-phone"
                                value={form.data.sender_phone}
                                onChange={(e) =>
                                    form.setData('sender_phone', e.target.value)
                                }
                                placeholder="08123456789"
                                required
                            />
                            {form.errors.sender_phone && (
                                <p className="text-xs text-destructive">
                                    {form.errors.sender_phone}
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="wa-raw-message">
                            Isi Pesan / Daftar Pesanan
                        </Label>
                        <Textarea
                            id="wa-raw-message"
                            rows={4}
                            value={form.data.raw_message}
                            onChange={(e) =>
                                form.setData('raw_message', e.target.value)
                            }
                            placeholder="Contoh: Pesan Beras 5kg 2 sak + Minyak Goreng 2L 1 pcs, ambil jam 4 sore"
                            required
                        />
                        {form.errors.raw_message && (
                            <p className="text-xs text-destructive">
                                {form.errors.raw_message}
                            </p>
                        )}
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="wa-notes">
                            Catatan Tambahan (Opsional)
                        </Label>
                        <Input
                            id="wa-notes"
                            value={form.data.notes}
                            onChange={(e) =>
                                form.setData('notes', e.target.value)
                            }
                            placeholder="Antar ke Jl. Merpati No. 12 / Bayar COD"
                        />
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
                            {form.processing
                                ? 'Menyimpan...'
                                : 'Simpan ke Antrean'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
