import { Head, router } from '@inertiajs/react';
import { Clock, LogIn, LogOut, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { PageHeader } from '@/components/common/page-header';
import { EmployeeCreateDialog } from '@/components/staff/employee-create-dialog';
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
import { formatRupiah, STAFF_ATTENDANCE_LABELS } from '@/lib/format';
import type { StaffEmployeeAttendanceRow } from '@/types';

export default function StaffAttendancePage({
    filters,
    employees,
    summary,
}: {
    filters: { date: string };
    employees: StaffEmployeeAttendanceRow[];
    summary: { total: number; present: number; leave: number; unmarked: number };
}) {
    const [createOpen, setCreateOpen] = useState(false);

    const changeDate = (date: string) => {
        router.get(
            '/modules/staff/attendance',
            { date },
            { preserveState: true },
        );
    };

    const markAttendance = (
        employeeId: number,
        status: 'present' | 'late' | 'leave',
    ) => {
        router.post(
            '/modules/staff/attendance/check-in',
            {
                staff_employee_id: employeeId,
                attendance_date: filters.date,
                status,
            },
            { preserveScroll: true },
        );
    };

    const markCheckOut = (attendanceId: number) => {
        router.post(
            `/modules/staff/attendance/${attendanceId}/check-out`,
            {},
            { preserveScroll: true },
        );
    };

    const deactivateEmployee = (emp: StaffEmployeeAttendanceRow) => {
        if (!window.confirm(`Nonaktifkan pegawai ${emp.name}?`)) {
            return;
        }

        router.delete(`/modules/staff/employees/${emp.id}`, {
            preserveScroll: true,
        });
    };

    return (
        <>
            <Head title="Absensi Pegawai" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Pegawai & Absensi Harian"
                    description="Catat jam masuk, pulang, izin, dan daftar pegawai aktif outlet."
                    actions={
                        <div className="flex flex-wrap items-center gap-2">
                            <Input
                                type="date"
                                value={filters.date}
                                onChange={(e) => changeDate(e.target.value)}
                                className="w-auto"
                            />
                            <Button onClick={() => setCreateOpen(true)}>
                                <Plus className="mr-2 size-4" />
                                Tambah Pegawai
                            </Button>
                        </div>
                    }
                />

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Card>
                        <CardHeader className="pb-2">
                            <CardDescription>Total Pegawai</CardDescription>
                            <CardTitle className="text-xl">
                                {summary.total}
                            </CardTitle>
                        </CardHeader>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardDescription>Hadir / Terlambat</CardDescription>
                            <CardTitle className="text-xl text-emerald-600">
                                {summary.present}
                            </CardTitle>
                        </CardHeader>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardDescription>Izin / Cuti</CardDescription>
                            <CardTitle className="text-xl text-amber-600">
                                {summary.leave}
                            </CardTitle>
                        </CardHeader>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardDescription>Belum Absen</CardDescription>
                            <CardTitle className="text-xl text-muted-foreground">
                                {summary.unmarked}
                            </CardTitle>
                        </CardHeader>
                    </Card>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">
                            Daftar Kehadiran — {filters.date}
                        </CardTitle>
                        <CardDescription>
                            Klik Masuk / Izin untuk mencatat kehadiran dan
                            Pulang saat selesai shift.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {employees.length === 0 ? (
                            <div className="rounded-lg border border-dashed py-10 text-center text-sm text-muted-foreground">
                                Belum ada pegawai terdaftar. Klik Tambah Pegawai
                                untuk mulai mencatat absensi.
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {employees.map((emp) => (
                                    <div
                                        key={emp.id}
                                        className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3 text-sm"
                                    >
                                        <div className="space-y-0.5">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="font-semibold">
                                                    {emp.name}
                                                </span>
                                                <Badge variant="outline">
                                                    {emp.role_title}
                                                </Badge>
                                                <span className="font-mono text-xs text-muted-foreground">
                                                    {emp.employee_code}
                                                </span>
                                            </div>
                                            <p className="text-xs text-muted-foreground">
                                                Gaji pokok{' '}
                                                {formatRupiah(emp.base_salary)}{' '}
                                                • Tunjangan harian{' '}
                                                {formatRupiah(
                                                    emp.daily_allowance,
                                                )}
                                            </p>
                                            {emp.attendance && (
                                                <p className="flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-400">
                                                    <Clock className="size-3" />
                                                    Status:{' '}
                                                    <strong>
                                                        {STAFF_ATTENDANCE_LABELS[
                                                            emp.attendance
                                                                .status
                                                        ] ??
                                                            emp.attendance
                                                                .status}
                                                    </strong>
                                                    {emp.attendance
                                                        .check_in_at &&
                                                        ` • Masuk ${emp.attendance.check_in_at}`}
                                                    {emp.attendance
                                                        .check_out_at &&
                                                        ` • Pulang ${emp.attendance.check_out_at}`}
                                                </p>
                                            )}
                                        </div>

                                        <div className="flex flex-wrap items-center gap-1.5">
                                            {!emp.attendance ? (
                                                <>
                                                    <Button
                                                        size="sm"
                                                        onClick={() =>
                                                            markAttendance(
                                                                emp.id,
                                                                'present',
                                                            )
                                                        }
                                                    >
                                                        <LogIn className="mr-1 size-3.5" />
                                                        Masuk
                                                    </Button>
                                                    <Button
                                                        size="sm"
                                                        variant="secondary"
                                                        onClick={() =>
                                                            markAttendance(
                                                                emp.id,
                                                                'late',
                                                            )
                                                        }
                                                    >
                                                        Telat
                                                    </Button>
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        onClick={() =>
                                                            markAttendance(
                                                                emp.id,
                                                                'leave',
                                                            )
                                                        }
                                                    >
                                                        Izin
                                                    </Button>
                                                </>
                                            ) : !emp.attendance.check_out_at &&
                                              (emp.attendance.status ===
                                                  'present' ||
                                                  emp.attendance.status ===
                                                      'late') ? (
                                                <Button
                                                    size="sm"
                                                    variant="secondary"
                                                    onClick={() =>
                                                        markCheckOut(
                                                            emp.attendance!.id,
                                                        )
                                                    }
                                                >
                                                    <LogOut className="mr-1 size-3.5" />
                                                    Check-out Pulang
                                                </Button>
                                            ) : (
                                                <Badge variant="secondary">
                                                    Tercatat
                                                </Badge>
                                            )}
                                            <Button
                                                size="icon"
                                                variant="ghost"
                                                className="size-8 text-muted-foreground hover:text-destructive"
                                                onClick={() =>
                                                    deactivateEmployee(emp)
                                                }
                                            >
                                                <Trash2 className="size-3.5" />
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>

                <EmployeeCreateDialog
                    open={createOpen}
                    onOpenChange={setCreateOpen}
                />
            </div>
        </>
    );
}

StaffAttendancePage.layout = {
    breadcrumbs: [
        { title: 'Absensi Pegawai', href: '/modules/staff/attendance' },
    ],
};
