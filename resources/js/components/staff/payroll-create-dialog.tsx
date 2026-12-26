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

export function PayrollCreateDialog({
    open,
    onOpenChange,
    employees,
    defaultPeriod,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    employees: StaffEmployeeOption[];
    defaultPeriod: string;
}) {
    const firstId = employees[0] ? String(employees[0].id) : '';
    const form = useForm({
        staff_employee_id: firstId,
        period_month: defaultPeriod,
        bonus_amount: '0',
        advance_deduction: '0',
        notes: '',
    });

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        form.transform((data) => ({
            ...data,
            staff_employee_id: Number(data.staff_employee_id || firstId),
            bonus_amount: Number(data.bonus_amount) || 0,
            advance_deduction: Number(data.advance_deduction) || 0,
        }));
        form.post('/modules/staff/payrolls', {
            preserveScroll: true,
            onSuccess: () => {
                form.reset('bonus_amount', 'advance_deduction', 'notes');
                onOpenChange(false);
            },
        });
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Buat Slip Gaji Pegawai</DialogTitle>
                    <DialogDescription>
                        Hari hadir dan tunjangan harian akan dihitung otomatis
                        dari data absensi periode terpilih.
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

                    <div className="space-y-1.5">
                        <Label htmlFor="pay-period">Periode (YYYY-MM)</Label>
                        <Input
                            id="pay-period"
                            type="month"
                            value={form.data.period_month}
                            onChange={(e) =>
                                form.setData('period_month', e.target.value)
                            }
                            required
                        />
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                            <Label htmlFor="pay-bonus">Bonus / Komisi (Rp)</Label>
                            <Input
                                id="pay-bonus"
                                type="number"
                                min="0"
                                value={form.data.bonus_amount}
                                onChange={(e) =>
                                    form.setData('bonus_amount', e.target.value)
                                }
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="pay-deduct">
                                Potongan Kasbon (Rp)
                            </Label>
                            <Input
                                id="pay-deduct"
                                type="number"
                                min="0"
                                value={form.data.advance_deduction}
                                onChange={(e) =>
                                    form.setData(
                                        'advance_deduction',
                                        e.target.value,
                                    )
                                }
                            />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="pay-notes">Catatan Slip</Label>
                        <Input
                            id="pay-notes"
                            value={form.data.notes}
                            onChange={(e) =>
                                form.setData('notes', e.target.value)
                            }
                            placeholder="Gaji bulan ini"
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
                            Generate Slip Gaji
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
