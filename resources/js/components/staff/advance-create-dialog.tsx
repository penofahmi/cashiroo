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
import type { StaffEmployeeOption } from '@/types';

export function AdvanceCreateDialog({
    open,
    onOpenChange,
    employees,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    employees: StaffEmployeeOption[];
}) {
    const firstId = employees[0] ? String(employees[0].id) : '';
    const form = useForm({
        staff_employee_id: firstId,
        amount: '',
        given_at: new Date().toISOString().slice(0, 10),
        notes: '',
    });

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        form.transform((data) => ({
            ...data,
            staff_employee_id: Number(data.staff_employee_id || firstId),
        }));
        form.post('/modules/staff/advances', {
            preserveScroll: true,
            onSuccess: () => {
                form.reset('amount', 'notes');
                onOpenChange(false);
            },
        });
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Catat Kasbon Karyawan</DialogTitle>
                    <DialogDescription>
                        Catat pinjaman gaji sementara untuk dipotong pada
                        penggajian berikutnya.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-1.5">
                        <Label>Pegawai</Label>
                        <Select
                            value={form.data.staff_employee_id || firstId}
                            onValueChange={(v) =>
                                form.setData('staff_employee_id', v)
                            }
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Pilih pegawai" />
                            </SelectTrigger>
                            <SelectContent>
                                {employees.map((emp) => (
                                    <SelectItem
                                        key={emp.id}
                                        value={String(emp.id)}
                                    >
                                        {emp.name} ({emp.role_title})
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                            <Label htmlFor="adv-amount">Nominal (Rp)</Label>
                            <Input
                                id="adv-amount"
                                type="number"
                                min="1"
                                value={form.data.amount}
                                onChange={(e) =>
                                    form.setData('amount', e.target.value)
                                }
                                required
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="adv-date">Tanggal</Label>
                            <Input
                                id="adv-date"
                                type="date"
                                value={form.data.given_at}
                                onChange={(e) =>
                                    form.setData('given_at', e.target.value)
                                }
                                required
                            />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="adv-notes">Keterangan</Label>
                        <Input
                            id="adv-notes"
                            value={form.data.notes}
                            onChange={(e) =>
                                form.setData('notes', e.target.value)
                            }
                            placeholder="Keperluan mendadak"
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
                        <Button
                            type="submit"
                            disabled={form.processing || employees.length === 0}
                        >
                            Simpan Kasbon
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
