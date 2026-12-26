<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('workshop_vehicles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('outlet_id')->constrained('outlets')->cascadeOnDelete();
            $table->foreignId('customer_id')->nullable()->constrained('customers')->nullOnDelete();
            $table->string('plate_number')->index();
            $table->string('vehicle_type')->default('motor'); // motor, mobil, lainnya
            $table->string('brand')->nullable();
            $table->string('model')->nullable();
            $table->string('year', 10)->nullable();
            $table->string('color', 40)->nullable();
            $table->unsignedInteger('last_km')->default(0);
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->unique(['outlet_id', 'plate_number']);
        });

        Schema::create('workshop_mechanics', function (Blueprint $table) {
            $table->id();
            $table->foreignId('outlet_id')->constrained('outlets')->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('name');
            $table->string('phone')->nullable();
            $table->string('specialty')->nullable();
            $table->decimal('commission_percent', 5, 2)->default(10);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('workshop_work_orders', function (Blueprint $table) {
            $table->id();
            $table->foreignId('outlet_id')->constrained('outlets')->cascadeOnDelete();
            $table->foreignId('vehicle_id')->nullable()->constrained('workshop_vehicles')->nullOnDelete();
            $table->foreignId('customer_id')->nullable()->constrained('customers')->nullOnDelete();
            $table->foreignId('mechanic_id')->nullable()->constrained('workshop_mechanics')->nullOnDelete();
            $table->foreignId('transaction_id')->nullable()->constrained('transactions')->nullOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('wo_number')->unique();
            $table->string('plate_number')->nullable()->index();
            $table->unsignedInteger('odometer_km')->nullable();
            $table->text('complaint');
            $table->text('diagnosis')->nullable();
            $table->string('status')->default('queued')->index(); // queued, in_progress, done, picked_up, cancelled
            $table->decimal('service_total', 14, 2)->default(0);
            $table->decimal('parts_total', 14, 2)->default(0);
            $table->decimal('subtotal', 14, 2)->default(0);
            $table->decimal('commission_amount', 14, 2)->default(0);
            $table->timestamp('started_at')->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->timestamp('paid_at')->nullable();
            $table->timestamps();
        });

        Schema::create('workshop_work_order_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('work_order_id')->constrained('workshop_work_orders')->cascadeOnDelete();
            $table->foreignId('item_id')->nullable()->constrained('items')->nullOnDelete();
            $table->foreignId('mechanic_id')->nullable()->constrained('workshop_mechanics')->nullOnDelete();
            $table->string('item_name');
            $table->string('line_type')->default('part'); // service, part
            $table->string('unit')->default('pcs');
            $table->decimal('quantity', 12, 3)->default(1);
            $table->decimal('unit_cost', 14, 2)->default(0);
            $table->decimal('unit_price', 14, 2)->default(0);
            $table->decimal('subtotal', 14, 2)->default(0);
            $table->decimal('commission_percent', 5, 2)->default(0);
            $table->decimal('commission_amount', 14, 2)->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('workshop_work_order_items');
        Schema::dropIfExists('workshop_work_orders');
        Schema::dropIfExists('workshop_mechanics');
        Schema::dropIfExists('workshop_vehicles');
    }
};
