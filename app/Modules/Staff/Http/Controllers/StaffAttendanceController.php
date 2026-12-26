<?php

namespace App\Modules\Staff\Http\Controllers;

use App\Core\Context\OutletContext;
use App\Core\Support\AuditLogger;
use App\Http\Controllers\Controller;
use App\Modules\Staff\Models\StaffAttendance;
use App\Modules\Staff\Models\StaffEmployee;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class StaffAttendanceController extends Controller
{
    public function index(Request $request, OutletContext $outletContext): Response
    {
        $outlet = $outletContext->current();
        $date = $request->string('date')->toString() ?: now()->toDateString();

        $employees = $outlet
            ? StaffEmployee::query()
                ->where('outlet_id', $outlet->id)
                ->where('is_active', true)
                ->orderBy('name')
                ->get()
            : collect();

        $attendancesByEmployee = $outlet
            ? StaffAttendance::query()
                ->where('outlet_id', $outlet->id)
                ->whereDate('attendance_date', $date)
                ->get()
                ->keyBy('staff_employee_id')
            : collect();

        $rows = $employees->map(function (StaffEmployee $emp) use ($attendancesByEmployee): array {
            /** @var StaffAttendance|null $att */
            $att = $attendancesByEmployee->get($emp->id);

            return [
                'id' => $emp->id,
                'employee_code' => $emp->employee_code,
                'name' => $emp->name,
                'role_title' => $emp->role_title,
                'phone' => $emp->phone,
                'base_salary' => $emp->base_salary,
                'daily_allowance' => $emp->daily_allowance,
                'attendance' => $att ? [
                    'id' => $att->id,
                    'status' => $att->status,
                    'check_in_at' => $att->check_in_at?->format('H:i'),
                    'check_out_at' => $att->check_out_at?->format('H:i'),
                    'work_minutes' => $att->work_minutes,
                    'notes' => $att->notes,
                ] : null,
            ];
        })->values();

        return Inertia::render('modules/staff/attendance', [
            'filters' => ['date' => $date],
            'employees' => $rows,
            'summary' => [
                'total' => $rows->count(),
                'present' => $rows->filter(fn ($r): bool => in_array($r['attendance']['status'] ?? null, ['present', 'late'], true))->count(),
                'leave' => $rows->filter(fn ($r): bool => ($r['attendance']['status'] ?? null) === 'leave')->count(),
                'unmarked' => $rows->filter(fn ($r): bool => $r['attendance'] === null)->count(),
            ],
        ]);
    }

    public function storeEmployee(Request $request, OutletContext $outletContext): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet) {
            return back()->with('error', 'Pilih outlet terlebih dahulu.');
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'role_title' => ['required', 'string', 'max:80'],
            'phone' => ['nullable', 'string', 'max:30'],
            'base_salary' => ['nullable', 'numeric', 'min:0'],
            'daily_allowance' => ['nullable', 'numeric', 'min:0'],
            'joined_at' => ['nullable', 'date'],
        ]);

        $employee = StaffEmployee::query()->create([
            'outlet_id' => $outlet->id,
            'employee_code' => 'STF-'.strtoupper(Str::random(5)),
            'name' => $validated['name'],
            'role_title' => $validated['role_title'],
            'phone' => $validated['phone'] ?? null,
            'base_salary' => round((float) ($validated['base_salary'] ?? 0), 2),
            'daily_allowance' => round((float) ($validated['daily_allowance'] ?? 0), 2),
            'joined_at' => $validated['joined_at'] ?? now()->toDateString(),
            'is_active' => true,
        ]);

        AuditLogger::record(
            action: 'staff.employee.create',
            description: "Menambah pegawai {$employee->name} ({$employee->role_title})",
            outlet: $outlet,
            user: $request->user(),
            moduleKey: 'staff',
            subject: $employee,
        );

        return back()->with('success', "Pegawai {$employee->name} berhasil ditambahkan.");
    }

    public function destroyEmployee(Request $request, StaffEmployee $employee, OutletContext $outletContext): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet || $employee->outlet_id !== $outlet->id) {
            abort(403);
        }

        $employee->update(['is_active' => false]);

        return back()->with('success', "Pegawai {$employee->name} dinonaktifkan.");
    }

    public function checkIn(Request $request, OutletContext $outletContext): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet) {
            return back()->with('error', 'Pilih outlet terlebih dahulu.');
        }

        $validated = $request->validate([
            'staff_employee_id' => ['required', 'integer', Rule::exists('staff_employees', 'id')->where('outlet_id', $outlet->id)],
            'attendance_date' => ['required', 'date'],
            'status' => ['required', Rule::in(['present', 'late', 'leave', 'absent'])],
            'notes' => ['nullable', 'string', 'max:255'],
        ]);

        $isPresent = in_array($validated['status'], ['present', 'late'], true);

        StaffAttendance::query()->updateOrCreate(
            [
                'staff_employee_id' => $validated['staff_employee_id'],
                'attendance_date' => $validated['attendance_date'],
            ],
            [
                'outlet_id' => $outlet->id,
                'status' => $validated['status'],
                'check_in_at' => $isPresent ? now() : null,
                'notes' => $validated['notes'] ?? null,
            ],
        );

        return back()->with('success', 'Absensi masuk pegawai berhasil dicatat.');
    }

    public function checkOut(Request $request, StaffAttendance $attendance, OutletContext $outletContext): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet || $attendance->outlet_id !== $outlet->id) {
            abort(403);
        }

        $now = now();
        $minutes = $attendance->check_in_at
            ? max(0, (int) $attendance->check_in_at->diffInMinutes($now))
            : 0;

        $attendance->update([
            'check_out_at' => $now,
            'work_minutes' => $minutes,
        ]);

        return back()->with('success', 'Absensi pulang pegawai berhasil dicatat.');
    }
}
