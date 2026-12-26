import { useForm } from '@inertiajs/react';
import { useEffect } from 'react';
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
import { useCashiroo } from '@/hooks/use-cashiroo';
import { formatRupiah } from '@/lib/format';
import type { ActiveShiftSummary } from '@/types';

export function CloseShiftDialog({
    open,
    onOpenChange,
    activeShift,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    activeShift: ActiveShiftSummary | null;
}) {
    const { hasModule } = useCashiroo();
    const hasWhatsApp = hasModule('whatsapp');

    const form = useForm({
        actual_cash: '0',
        notes: '',
        send_whatsapp_summary: hasWhatsApp,
    });

    useEffect(() => {
        if (open && activeShift) {
            form.setData({
                actual_cash: String(activeShift.expected_cash ?? 0),
                notes: '',
                send_whatsapp_summary: hasWhatsApp,
            });
        }
    }, [open, activeShift]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (!activeShift) {
            return;
        }

        form.post(`/shifts/${activeShift.id}/close`, {
            preserveScroll: true,
            onSuccess: () => onOpenChange(false),
        });
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                <form onSubmit={handleSubmit}>
                    <DialogHeader>
                        <DialogTitle>Tutup Shift Kasir</DialogTitle>
                        <DialogDescription>
                            Ekspektasi uang fisik di laci:{' '}
                            <strong>
                                {formatRupiah(activeShift?.expected_cash)}
                            </strong>
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid gap-1.5">
                            <Label htmlFor="actual-cash">
                                Uang Fisik Aktual di Laci (Rp)
                            </Label>
                            <Input
                                id="actual-cash"
                                type="number"
                                min="0"
                                value={form.data.actual_cash}
                                onChange={(e) =>
                                    form.setData('actual_cash', e.target.value)
                                }
                                required
                            />
                        </div>
                        <div className="grid gap-1.5">
                            <Label htmlFor="close-notes">
                                Catatan Tutup Shift
                            </Label>
                            <Input
                                id="close-notes"
                                value={form.data.notes}
                                onChange={(e) =>
                                    form.setData('notes', e.target.value)
                                }
                                placeholder="Opsional"
                            />
                        </div>
                        {hasWhatsApp && (
                            <label className="flex cursor-pointer items-center gap-2 text-xs">
                                <Checkbox
                                    checked={form.data.send_whatsapp_summary}
                                    onCheckedChange={(checked) =>
                                        form.setData(
                                            'send_whatsapp_summary',
                                            checked === true,
                                        )
                                    }
                                />
                                <span>
                                    Kirim ringkasan tutup shift ke WhatsApp
                                    outlet/owner
                                </span>
                            </label>
                        )}
                    </div>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                        >
                            Batal
                        </Button>
                        <Button
                            type="submit"
                            variant="destructive"
                            disabled={form.processing}
                        >
                            Konfirmasi Tutup Shift
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
