<?php

namespace Tests\Feature;

use App\Core\Models\Customer;
use App\Models\User;
use App\Modules\Promo\Models\LoyaltyPointLedger;
use App\Modules\Promo\Models\PromoCampaign;
use App\Modules\Staff\Models\StaffAdvance;
use App\Modules\Staff\Models\StaffAttendance;
use App\Modules\Staff\Models\StaffEmployee;
use App\Modules\Staff\Models\StaffPayroll;
use Database\Seeders\CashirooSetupSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PromoAndStaffModuleTest extends TestCase
{
    use RefreshDatabase;

    public function test_promo_campaigns_voucher_validation_and_loyalty_points(): void
    {
        $this->seed(CashirooSetupSeeder::class);
        $owner = User::query()->where('email', 'owner@cashiroo.local')->firstOrFail();
        $customer = Customer::query()->firstOrFail();

        // Guarded before enabling
        $this->actingAs($owner)->get('/modules/promo/campaigns')->assertForbidden();
        $this->actingAs($owner)->get('/modules/promo/loyalty')->assertForbidden();

        // Enable promo module
        $this->actingAs($owner)->post('/modules/promo/toggle', ['is_enabled' => true])->assertRedirect();

        $this->actingAs($owner)->get('/modules/promo/campaigns')->assertOk();
        $this->actingAs($owner)->get('/modules/promo/loyalty')->assertOk();

        // Create 10% voucher with max Rp 15.000 & min purchase Rp 50.000
        $this->actingAs($owner)->post('/modules/promo/campaigns', [
            'code' => 'hemat10',
            'name' => 'Diskon 10% Akhir Pekan',
            'campaign_type' => 'voucher',
            'discount_type' => 'percent',
            'discount_value' => 10,
            'min_purchase' => 50000,
            'max_discount' => 15000,
        ])->assertRedirect();

        $campaign = PromoCampaign::query()->where('code', 'HEMAT10')->firstOrFail();

        // Below min_purchase rejected
        $this->actingAs($owner)->postJson('/modules/promo/validate-voucher', [
            'code' => 'HEMAT10',
            'subtotal' => 30000,
        ])->assertUnprocessable();

        // Subtotal 200.000 -> 10% = 20.000 capped at max_discount 15.000
        $this->actingAs($owner)->postJson('/modules/promo/validate-voucher', [
            'code' => 'hemat10',
            'subtotal' => 200000,
        ])->assertOk()->assertJsonPath('discount_amount', 15000);

        // Toggle inactive -> validate returns 404
        $this->actingAs($owner)->post("/modules/promo/campaigns/{$campaign->id}/toggle")->assertRedirect();
        $this->actingAs($owner)->postJson('/modules/promo/validate-voucher', [
            'code' => 'HEMAT10',
            'subtotal' => 200000,
        ])->assertNotFound();

        // Loyalty points earn & redeem
        $this->actingAs($owner)->post('/modules/promo/loyalty/adjust', [
            'customer_id' => $customer->id,
            'type' => 'earn',
            'points' => 50,
            'notes' => 'Bonus member',
        ])->assertRedirect();

        // Redeeming more than balance fails
        $this->actingAs($owner)->post('/modules/promo/loyalty/adjust', [
            'customer_id' => $customer->id,
            'type' => 'redeem',
            'points' => 100,
        ])->assertSessionHasErrors('points');

        // Redeem 20 points -> remaining 30
        $this->actingAs($owner)->post('/modules/promo/loyalty/adjust', [
            'customer_id' => $customer->id,
            'type' => 'redeem',
            'points' => 20,
            'notes' => 'Tukar potongan',
        ])->assertRedirect();

        $latestLedger = LoyaltyPointLedger::query()->latest('id')->firstOrFail();
        $this->assertSame(30, $latestLedger->balance_after);
    }

    public function test_staff_employees_attendance_advances_and_payroll_lifecycle(): void
    {
        $this->seed(CashirooSetupSeeder::class);
        $owner = User::query()->where('email', 'owner@cashiroo.local')->firstOrFail();

        // Guarded before enabling
        $this->actingAs($owner)->get('/modules/staff/attendance')->assertForbidden();
        $this->actingAs($owner)->get('/modules/staff/payroll')->assertForbidden();

        // Enable staff module
        $this->actingAs($owner)->post('/modules/staff/toggle', ['is_enabled' => true])->assertRedirect();

        $this->actingAs($owner)->get('/modules/staff/attendance')->assertOk();
        $this->actingAs($owner)->get('/modules/staff/payroll')->assertOk();

        // Create employee (base Rp 2.000.000, daily allowance Rp 25.000)
        $this->actingAs($owner)->post('/modules/staff/employees', [
            'name' => 'Rina Kasir',
            'role_title' => 'Kasir',
            'phone' => '081233445566',
            'base_salary' => 2000000,
            'daily_allowance' => 25000,
        ])->assertRedirect();

        $employee = StaffEmployee::query()->where('name', 'Rina Kasir')->firstOrFail();
        $period = now()->format('Y-m');
        $today = now()->toDateString();

        // Record check-in & check-out
        $this->actingAs($owner)->post('/modules/staff/attendance/check-in', [
            'staff_employee_id' => $employee->id,
            'attendance_date' => $today,
            'status' => 'present',
        ])->assertRedirect();

        $attendance = StaffAttendance::query()->where('staff_employee_id', $employee->id)->firstOrFail();
        $this->actingAs($owner)->post("/modules/staff/attendance/{$attendance->id}/check-out")->assertRedirect();
        $this->assertNotNull($attendance->fresh()->check_out_at);

        // Record advance Rp 300.000
        $this->actingAs($owner)->post('/modules/staff/advances', [
            'staff_employee_id' => $employee->id,
            'amount' => 300000,
            'given_at' => $today,
            'notes' => 'Kasbon tengah bulan',
        ])->assertRedirect();

        $advance = StaffAdvance::query()->latest()->firstOrFail();
        $this->assertSame('open', $advance->status);

        // Generate payroll slip: 2.000.000 + (1 day * 25.000) + 100.000 bonus - 300.000 advance = 1.825.000
        $this->actingAs($owner)->post('/modules/staff/payrolls', [
            'staff_employee_id' => $employee->id,
            'period_month' => $period,
            'bonus_amount' => 100000,
            'advance_deduction' => 300000,
            'notes' => 'Gaji bulan berjalan',
        ])->assertRedirect();

        $payroll = StaffPayroll::query()->latest()->firstOrFail();
        $this->assertSame(1, $payroll->days_present);
        $this->assertEquals(25000.0, $payroll->allowance_total);
        $this->assertEquals(1825000.0, $payroll->net_salary);

        // Mark payroll paid & settle advance
        $this->actingAs($owner)->post("/modules/staff/payrolls/{$payroll->id}/pay")->assertRedirect();
        $this->actingAs($owner)->post("/modules/staff/advances/{$advance->id}/settle")->assertRedirect();

        $this->assertSame('paid', $payroll->fresh()->status);
        $this->assertSame('settled', $advance->fresh()->status);
    }
}
