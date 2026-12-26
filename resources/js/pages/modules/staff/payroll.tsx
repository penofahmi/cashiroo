import { Head, router } from '@inertiajs/react';
import { Banknote, CheckCircle2, Plus } from 'lucide-react';
import { useState } from 'react';
import { PageHeader } from '@/components/common/page-header';
import { AdvanceCreateDialog } from '@/components/staff/advance-create-dialog';
import { PayrollCreateDialog } from '@/components/staff/payroll-create-dialog';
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
import { formatRupiah } from '@/lib/format';
import type {
    StaffAdvanceRecord,
    StaffEmployeeOption,
    StaffPayrollRecord,
} from '@/types';

export default function StaffPayrollPage({
    filters,
    employees,
    advances,
    payrolls,
    summary,
}: {
    filters: { period: string };
    employees: StaffEmployeeOption[];
    advances: StaffAdvanceRecord[];
    payrolls: StaffPayrollRecord[];
    summary: { openAdvances: number; totalPayrollNet: number; paidCount: number };
}) {
    const [advanceOpen, setAdvanceOpen] = useState(false);
    const [payrollOpen, setPayrollOpen] = useState(false);

    const changePeriod = (period: string) => {
        router.get(
            '/modules/staff/payroll',
            { period },
            { preserveState: true },
        );
    };

    const paySlip = (id: number) => {
        router.post(
            `/modules/staff/payrolls/${id}/pay`,
            {},
            { preserveScroll: true },
        );
    };

    const settleAdvance = (id: number) => {
        router.post(
            `/modules/staff/advances/${id}/settle`,
            {},
            { preserveScroll: true },
        );
    };

    return (
        <>
            <Head title="Gaji & Kasbon Pegawai" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Gaji & Kasbon Pegawai"
                    description="Hitung slip gaji bulanan berdasarkan hari hadir, tunjangan, bonus, serta potongan kasbon karyawan."
                    actions={
                        <div className="flex flex-wrap items-center gap-2">
                            <Input
                                type="month"
                                value={filters.period}
                                onChange={(e) => changePeriod(e.target.value)}
                                className="w-auto"
                            />
                            <Button
                                variant="outline"
                                onClick={() => setAdvanceOpen(true)}
                            >
                                <Plus className="mr-2 size-4" />
                                Catat Kasbon
                            </Button>
                            <Button onClick={() => setPayrollOpen(true)}>
                                <Banknote className="mr-2 size-4" />
                                Buat Slip Gaji
                            </Button>
                        </div>
                    }
                />

                <div className="grid gap-4 sm:grid-cols-3">
                    <Card>
                        <CardHeader className="pb-2">
                            <CardDescription>
                                Total Gaji Periode {filters.period}
                            </CardDescription>
                            <CardTitle className="text-xl">
                                {formatRupiah(summary.totalPayrollNet)}
                            </CardTitle>
                        </CardHeader>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardDescription>
                                Slip Gaji Terbayar
                            </CardDescription>
                            <CardTitle className="text-xl text-emerald-600">
                                {summary.paidCount} / {payrolls.length}
                            </CardTitle>
                        </CardHeader>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardDescription>
                                Kasbon Karyawan Aktif
                            </CardDescription>
                            <CardTitle className="text-xl text-amber-600">
                                {formatRupiah(summary.openAdvances)}
                            </CardTitle>
                        </CardHeader>
                    </Card>
                </div>

                <div className="grid gap-6 lg:grid-cols-2">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">
                                Slip Gaji Periode {filters.period}
                            </CardTitle>
                            <CardDescription>
                                Rincian gaji pokok, tunjangan kehadiran, bonus,
                                dan potongan kasbon.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            {payrolls.length === 0 ? (
                                <p className="py-6 text-center text-sm text-muted-foreground">
                                    Belum ada slip gaji untuk periode{' '}
                                    {filters.period}.
                                </p>
                            ) : (
                                payrolls.map((slip) => (
                                    <div
                                        key={slip.id}
                                        className="space-y-2 rounded-lg border p-3 text-xs"
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <div>
                                                <p className="text-sm font-semibold">
                                                    {slip.employee_name}
                                                </p>
                                                <p className="text-muted-foreground">
                                                    {slip.role_title} • Hadir{' '}
                                                    {slip.days_present} hari
                                                </p>
                                            </div>
                                            <Badge
                                                variant={
                                                    slip.status === 'paid'
                                                        ? 'default'
                                                        : 'secondary'
                                                }
                                            >
                                                {slip.status === 'paid'
                                                    ? 'Dibayar'
                                                    : 'Draft'}
                                            </Badge>
                                        </div>
                                        <div className="grid grid-cols-2 gap-1 rounded bg-muted/40 p-2">
                                            <span>
                                                Pokok:{' '}
                                                {formatRupiah(slip.base_salary)}
                                            </span>
                                            <span>
                                                Tunjangan:{' '}
                                                {formatRupiah(
                                                    slip.allowance_total,
                                                )}
                                            </span>
                                            <span>
                                                Bonus:{' '}
                                                {formatRupiah(
                                                    slip.bonus_amount,
                                                )}
                                            </span>
                                            <span className="text-rose-600">
                                                Pot. Kasbon: -
                                                {formatRupiah(
                                                    slip.advance_deduction,
                                                )}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between pt-1">
                                            <span className="text-sm font-bold">
                                                Take Home:{' '}
                                                {formatRupiah(slip.net_salary)}
                                            </span>
                                            {slip.status !== 'paid' && (
                                                <Button
                                                    size="sm"
                                                    onClick={() =>
                                                        paySlip(slip.id)
                                                    }
                                                >
                                                    <CheckCircle2 className="mr-1.5 size-3.5" />
                                                    Tandai Dibayar
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                ))
                            )}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">
                                Daftar Kasbon Karyawan
                            </CardTitle>
                            <CardDescription>
                                Pinjaman gaji karyawan yang masih berjalan atau
                                sudah lunas.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-2.5">
                            {advances.length === 0 ? (
                                <p className="py-6 text-center text-sm text-muted-foreground">
                                    Belum ada catatan kasbon karyawan.
                                </p>
                            ) : (
                                advances.map((adv) => (
                                    <div
                                        key={adv.id}
                                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm"
                                    >
                                        <div>
                                            <p className="font-semibold">
                                                {adv.employee_name}
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                {adv.given_at}
                                                {adv.notes
                                                    ? ` • ${adv.notes}`
                                                    : ''}
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <span className="font-bold">
                                                {formatRupiah(adv.amount)}
                                            </span>
                                            {adv.status === 'open' ? (
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() =>
                                                        settleAdvance(adv.id)
                                                    }
                                                >
                                                    Lunasi
                                                </Button>
                                            ) : (
                                                <Badge variant="secondary">
                                                    Lunas
                                                </Badge>
                                            )}
                                        </div>
                                    </div>
                                ))
                            )}
                        </CardContent>
                    </Card>
                </div>

                <AdvanceCreateDialog
                    open={advanceOpen}
                    onOpenChange={setAdvanceOpen}
                    employees={employees}
                />

                <PayrollCreateDialog
                    open={payrollOpen}
                    onOpenChange={setPayrollOpen}
                    employees={employees}
                    defaultPeriod={filters.period}
                />
            </div>
        </>
    );
}

StaffPayrollPage.layout = {
    breadcrumbs: [
        { title: 'Gaji & Kasbon Staf', href: '/modules/staff/payroll' },
    ],
};
