export interface StaffAttendanceEntry {
    id: number;
    status: 'present' | 'late' | 'leave' | 'absent' | string;
    check_in_at: string | null;
    check_out_at: string | null;
    work_minutes: number;
    notes: string | null;
}

export interface StaffEmployeeAttendanceRow {
    id: number;
    employee_code: string;
    name: string;
    role_title: string;
    phone: string | null;
    base_salary: number;
    daily_allowance: number;
    attendance: StaffAttendanceEntry | null;
}

export interface StaffEmployeeOption {
    id: number;
    employee_code: string;
    name: string;
    role_title: string;
    base_salary: number;
    daily_allowance: number;
}

export interface StaffAdvanceRecord {
    id: number;
    employee_id: number;
    employee_name: string;
    amount: number;
    remaining_amount: number;
    status: 'open' | 'settled' | string;
    given_at: string | null;
    notes: string | null;
}

export interface StaffPayrollRecord {
    id: number;
    employee_name: string;
    role_title: string;
    period_month: string;
    days_present: number;
    base_salary: number;
    allowance_total: number;
    bonus_amount: number;
    advance_deduction: number;
    net_salary: number;
    status: 'draft' | 'paid' | string;
    paid_at: string | null;
    notes: string | null;
}
