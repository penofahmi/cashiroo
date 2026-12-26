<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('promo_campaigns', function (Blueprint $table) {
            $table->id();
            $table->foreignId('outlet_id')->constrained('outlets')->cascadeOnDelete();
            $table->string('code', 40);
            $table->string('name', 120);
            $table->string('campaign_type', 20)->default('voucher'); // voucher, bundle
            $table->string('discount_type', 20)->default('percent'); // percent, fixed
            $table->decimal('discount_value', 15, 2)->default(0);
            $table->decimal('min_purchase', 15, 2)->default(0);
            $table->decimal('max_discount', 15, 2)->nullable();
            $table->unsignedInteger('usage_limit')->nullable();
            $table->unsignedInteger('usage_count')->default(0);
            $table->date('starts_at')->nullable();
            $table->date('ends_at')->nullable();
            $table->json('bundle_items')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->unique(['outlet_id', 'code']);
        });

        Schema::create('loyalty_point_ledgers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('outlet_id')->constrained('outlets')->cascadeOnDelete();
            $table->foreignId('customer_id')->constrained('customers')->cascadeOnDelete();
            $table->foreignId('transaction_id')->nullable()->constrained('transactions')->nullOnDelete();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('type', 20); // earn, redeem, adjust
            $table->integer('points');
            $table->integer('balance_after')->default(0);
            $table->string('notes', 255)->nullable();
            $table->timestamp('recorded_at');
            $table->timestamps();

            $table->index(['outlet_id', 'customer_id', 'recorded_at']);
        });

        Schema::create('staff_employees', function (Blueprint $table) {
            $table->id();
            $table->foreignId('outlet_id')->constrained('outlets')->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('employee_code', 30);
            $table->string('name', 120);
            $table->string('role_title', 80)->default('Kasir');
            $table->string('phone', 30)->nullable();
            $table->decimal('base_salary', 15, 2)->default(0);
            $table->decimal('daily_allowance', 15, 2)->default(0);
            $table->date('joined_at')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->unique(['outlet_id', 'employee_code']);
        });

        Schema::create('staff_attendances', function (Blueprint $table) {
            $table->id();
            $table->foreignId('outlet_id')->constrained('outlets')->cascadeOnDelete();
            $table->foreignId('staff_employee_id')->constrained('staff_employees')->cascadeOnDelete();
            $table->date('attendance_date');
            $table->string('status', 20)->default('present'); // present, late, leave, absent
            $table->timestamp('check_in_at')->nullable();
            $table->timestamp('check_out_at')->nullable();
            $table->unsignedInteger('work_minutes')->default(0);
            $table->string('notes', 255)->nullable();
            $table->timestamps();

            $table->unique(['staff_employee_id', 'attendance_date']);
            $table->index(['outlet_id', 'attendance_date']);
        });

        Schema::create('staff_advances', function (Blueprint $table) {
            $table->id();
            $table->foreignId('outlet_id')->constrained('outlets')->cascadeOnDelete();
            $table->foreignId('staff_employee_id')->constrained('staff_employees')->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->decimal('amount', 15, 2);
            $table->decimal('remaining_amount', 15, 2);
            $table->string('status', 20)->default('open'); // open, settled
            $table->date('given_at');
            $table->string('notes', 255)->nullable();
            $table->timestamps();

            $table->index(['outlet_id', 'status']);
        });

        Schema::create('staff_payrolls', function (Blueprint $table) {
            $table->id();
            $table->foreignId('outlet_id')->constrained('outlets')->cascadeOnDelete();
            $table->foreignId('staff_employee_id')->constrained('staff_employees')->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('period_month', 7); // YYYY-MM
            $table->unsignedInteger('days_present')->default(0);
            $table->decimal('base_salary', 15, 2)->default(0);
            $table->decimal('allowance_total', 15, 2)->default(0);
            $table->decimal('bonus_amount', 15, 2)->default(0);
            $table->decimal('advance_deduction', 15, 2)->default(0);
            $table->decimal('net_salary', 15, 2)->default(0);
            $table->string('status', 20)->default('draft'); // draft, paid
            $table->timestamp('paid_at')->nullable();
            $table->string('notes', 255)->nullable();
            $table->timestamps();

            $table->index(['outlet_id', 'period_month']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('staff_payrolls');
        Schema::dropIfExists('staff_advances');
        Schema::dropIfExists('staff_attendances');
        Schema::dropIfExists('staff_employees');
        Schema::dropIfExists('loyalty_point_ledgers');
        Schema::dropIfExists('promo_campaigns');
    }
};
