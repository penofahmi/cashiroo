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

export function EmployeeCreateDialog({
    open,
    onOpenChange,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}) {
    const form = useForm({
        name: '',
        role_title: 'Kasir',
        phone: '',
        base_salary: '0',
        daily_allowance: '0',
    });

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        form.post('/modules/staff/employees', {
            preserveScroll: true,
            onSuccess: () => {
                form.reset();
                onOpenChange(false);
            },
        });
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Tambah Pegawai Outlet</DialogTitle>
                    <DialogDescription>
                        Daftarkan karyawan/staf untuk pencatatan absensi,
                        kasbon, dan slip gaji bulanan.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-1.5">
                        <Label htmlFor="stf-name">Nama Pegawai</Label>
                        <Input
                            id="stf-name"
                            value={form.data.name}
                            onChange={(e) =>
                                form.setData('name', e.target.value)
                            }
                            placeholder="Siti Rahma"
                            required
                        />
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                            <Label htmlFor="stf-role">Jabatan / Posisi</Label>
                            <Input
                                id="stf-role"
                                value={form.data.role_title}
                                onChange={(e) =>
                                    form.setData('role_title', e.target.value)
                                }
                                placeholder="Kasir / Barista / Mekanik"
                                required
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="stf-phone">No. HP / WA</Label>
                            <Input
                                id="stf-phone"
                                value={form.data.phone}
                                onChange={(e) =>
                                    form.setData('phone', e.target.value)
                                }
                                placeholder="0812..."
                            />
                        </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                            <Label htmlFor="stf-base">Gaji Pokok (Rp)</Label>
                            <Input
                                id="stf-base"
                                type="number"
                                min="0"
                                value={form.data.base_salary}
                                onChange={(e) =>
                                    form.setData('base_salary', e.target.value)
                                }
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="stf-allow">
                                Uang Makan / Harian (Rp)
                            </Label>
                            <Input
                                id="stf-allow"
                                type="number"
                                min="0"
                                value={form.data.daily_allowance}
                                onChange={(e) =>
                                    form.setData(
                                        'daily_allowance',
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
                            onClick={() => onOpenChange(false)}
                        >
                            Batal
                        </Button>
                        <Button type="submit" disabled={form.processing}>
                            {form.processing
                                ? 'Menyimpan...'
                                : 'Simpan Pegawai'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
