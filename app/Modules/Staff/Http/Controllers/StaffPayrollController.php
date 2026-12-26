<?php

namespace App\Modules\Staff\Http\Controllers;

use App\Core\Context\OutletContext;
use App\Core\Support\AuditLogger;
use App\Http\Controllers\Controller;
use App\Modules\Staff\Models\StaffAdvance;
use App\Modules\Staff\Models\StaffAttendance;
use App\Modules\Staff\Models\StaffEmployee;
use App\Modules\Staff\Models\StaffPayroll;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class StaffPayrollController extends Controller
{
    public function index(Request $request, OutletContext $outletContext): Response
    {
        $outlet = $outletContext->current();
        $period = $request->string('period')->toString() ?: now()->format('Y-m');

        $employees = $outlet
            ? StaffEmployee::query()
                ->where('outlet_id', $outlet->id)
                ->where('is_active', true)
                ->orderBy('name')
                ->get(['id', 'employee_code', 'name', 'role_title', 'base_salary', 'daily_allowance'])
            : collect();

        $advances = $outlet
            ? StaffAdvance::query()
                ->where('outlet_id', $outlet->id)
                ->with('employee')
                ->orderByRaw("CASE WHEN status = 'open' THEN 0 ELSE 1 END")
                ->latest('given_at')
                ->limit(40)
                ->get()
                ->map(fn (StaffAdvance $adv): array => [
                    'id' => $adv->id,
                    'employee_id' => $adv->staff_employee_id,
                    'employee_name' => $adv->employee?->name ?? '-',
                    'amount' => $adv->amount,
                    'remaining_amount' => $adv->remaining_amount,
                    'status' => $adv->status,
                    'given_at' => $adv->given_at?->format('Y-m-d'),
                    'notes' => $adv->notes,
                ])
                ->values()
            : collect();

        $payrolls = $outlet
            ? StaffPayroll::query()
                ->where('outlet_id', $outlet->id)
                ->where('period_month', $period)
                ->with('employee')
                ->latest()
                ->get()
                ->map(fn (StaffPayroll $pay): array => [
                    'id' => $pay->id,
                    'employee_name' => $pay->employee?->name ?? '-',
                    'role_title' => $pay->employee?->role_title ?? '-',
                    'period_month' => $pay->period_month,
                    'days_present' => $pay->days_present,
                    'base_salary' => $pay->base_salary,
                    'allowance_total' => $pay->allowance_total,
                    'bonus_amount' => $pay->bonus_amount,
                    'advance_deduction' => $pay->advance_deduction,
                    'net_salary' => $pay->net_salary,
                    'status' => $pay->status,
                    'paid_at' => $pay->paid_at?->format('d M Y H:i'),
                    'notes' => $pay->notes,
                ])
                ->values()
            : collect();

        return Inertia::render('modules/staff/payroll', [
            'filters' => ['period' => $period],
            'employees' => $employees,
            'advances' => $advances,
            'payrolls' => $payrolls,
            'summary' => [
                'openAdvances' => round((float) $advances->where('status', 'open')->sum('remaining_amount'), 2),
                'totalPayrollNet' => round((float) $payrolls->sum('net_salary'), 2),
                'paidCount' => $payrolls->where('status', 'paid')->count(),
            ],
        ]);
    }

    public function storeAdvance(Request $request, OutletContext $outletContext): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet) {
            return back()->with('error', 'Pilih outlet terlebih dahulu.');
        }

        $validated = $request->validate([
            'staff_employee_id' => ['required', 'integer', Rule::exists('staff_employees', 'id')->where('outlet_id', $outlet->id)],
            'amount' => ['required', 'numeric', 'gt:0'],
            'given_at' => ['required', 'date'],
            'notes' => ['nullable', 'string', 'max:255'],
        ]);

        $amount = round((float) $validated['amount'], 2);

        $advance = StaffAdvance::query()->create([
            'outlet_id' => $outlet->id,
            'staff_employee_id' => $validated['staff_employee_id'],
            'user_id' => $request->user()?->id,
            'amount' => $amount,
            'remaining_amount' => $amount,
            'status' => 'open',
            'given_at' => $validated['given_at'],
            'notes' => $validated['notes'] ?? null,
        ]);

        AuditLogger::record(
            action: 'staff.advance.create',
            description: 'Mencatat kasbon pegawai Rp '.number_format($amount, 0, ',', '.'),
            outlet: $outlet,
            user: $request->user(),
            moduleKey: 'staff',
            subject: $advance,
        );

        return back()->with('success', 'Kasbon pegawai berhasil dicatat.');
    }

    public function settleAdvance(Request $request, StaffAdvance $advance, OutletContext $outletContext): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet || $advance->outlet_id !== $outlet->id) {
            abort(403);
        }

        $advance->update([
            'remaining_amount' => 0,
            'status' => 'settled',
        ]);

        return back()->with('success', 'Kasbon pegawai ditandai lunas.');
    }

    public function storePayroll(Request $request, OutletContext $outletContext): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet) {
            return back()->with('error', 'Pilih outlet terlebih dahulu.');
        }

        $validated = $request->validate([
            'staff_employee_id' => ['required', 'integer', Rule::exists('staff_employees', 'id')->where('outlet_id', $outlet->id)],
            'period_month' => ['required', 'regex:/^\d{4}-\d{2}$/'],
            'bonus_amount' => ['nullable', 'numeric', 'min:0'],
            'advance_deduction' => ['nullable', 'numeric', 'min:0'],
            'notes' => ['nullable', 'string', 'max:255'],
        ]);

        $employee = StaffEmployee::query()
            ->where('outlet_id', $outlet->id)
            ->findOrFail($validated['staff_employee_id']);

        $periodStart = $validated['period_month'].'-01';
        $periodEnd = date('Y-m-t', strtotime($periodStart));

        $daysPresent = StaffAttendance::query()
            ->where('outlet_id', $outlet->id)
            ->where('staff_employee_id', $employee->id)
            ->whereBetween('attendance_date', [$periodStart, $periodEnd])
            ->whereIn('status', ['present', 'late'])
            ->count();

        $allowanceTotal = round($daysPresent * $employee->daily_allowance, 2);
        $bonus = round((float) ($validated['bonus_amount'] ?? 0), 2);
        $deduction = round((float) ($validated['advance_deduction'] ?? 0), 2);
        $netSalary = max(0, round($employee->base_salary + $allowanceTotal + $bonus - $deduction, 2));

        $payroll = StaffPayroll::query()->create([
            'outlet_id' => $outlet->id,
            'staff_employee_id' => $employee->id,
            'user_id' => $request->user()?->id,
            'period_month' => $validated['period_month'],
            'days_present' => $daysPresent,
            'base_salary' => $employee->base_salary,
            'allowance_total' => $allowanceTotal,
            'bonus_amount' => $bonus,
            'advance_deduction' => $deduction,
            'net_salary' => $netSalary,
            'status' => 'draft',
            'notes' => $validated['notes'] ?? null,
        ]);

        AuditLogger::record(
            action: 'staff.payroll.create',
            description: "Membuat slip gaji {$employee->name} periode {$payroll->period_month} (Rp ".number_format($netSalary, 0, ',', '.').')',
            outlet: $outlet,
            user: $request->user(),
            moduleKey: 'staff',
            subject: $payroll,
        );

        return back()->with('success', "Slip gaji {$employee->name} ({$payroll->period_month}) berhasil dibuat.");
    }

    public function payPayroll(Request $request, StaffPayroll $payroll, OutletContext $outletContext): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet || $payroll->outlet_id !== $outlet->id) {
            abort(403);
        }

        $payroll->update([
            'status' => 'paid',
            'paid_at' => now(),
        ]);

        AuditLogger::record(
            action: 'staff.payroll.pay',
            description: "Membayar slip gaji periode {$payroll->period_month} sebesar Rp ".number_format($payroll->net_salary, 0, ',', '.'),
            outlet: $outlet,
            user: $request->user(),
            moduleKey: 'staff',
            subject: $payroll,
        );

        return back()->with('success', 'Slip gaji ditandai sudah dibayar.');
    }
}
