<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('item_units', function (Blueprint $table) {
            $table->id();
            $table->foreignId('outlet_id')->constrained('outlets')->cascadeOnDelete();
            $table->foreignId('item_id')->constrained('items')->cascadeOnDelete();
            $table->string('unit_name');
            $table->decimal('conversion_qty', 12, 3);
            $table->decimal('sell_price', 14, 2);
            $table->string('barcode')->nullable()->index();
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->unique(['item_id', 'unit_name']);
        });

        Schema::create('item_wholesale_tiers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('outlet_id')->constrained('outlets')->cascadeOnDelete();
            $table->foreignId('item_id')->constrained('items')->cascadeOnDelete();
            $table->decimal('min_qty', 12, 3);
            $table->decimal('unit_price', 14, 2);
            $table->string('label')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->unique(['item_id', 'min_qty']);
        });

        Schema::create('customer_credits', function (Blueprint $table) {
            $table->id();
            $table->foreignId('outlet_id')->constrained('outlets')->cascadeOnDelete();
            $table->foreignId('customer_id')->constrained('customers')->cascadeOnDelete();
            $table->foreignId('transaction_id')->nullable()->constrained('transactions')->nullOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('reference_no')->unique();
            $table->decimal('total_amount', 14, 2);
            $table->decimal('paid_amount', 14, 2)->default(0);
            $table->decimal('remaining_amount', 14, 2);
            $table->date('due_date')->nullable()->index();
            $table->string('status')->default('unpaid')->index(); // unpaid, partial, paid
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('customer_credit_payments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('customer_credit_id')->constrained('customer_credits')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->decimal('amount', 14, 2);
            $table->string('method')->default('cash');
            $table->string('reference')->nullable();
            $table->timestamp('paid_at');
            $table->string('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('stock_opnames', function (Blueprint $table) {
            $table->id();
            $table->foreignId('outlet_id')->constrained('outlets')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('opname_code')->unique();
            $table->timestamp('opname_date')->index();
            $table->unsignedInteger('total_items_checked')->default(0);
            $table->decimal('total_variance_value', 14, 2)->default(0);
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('stock_opname_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('stock_opname_id')->constrained('stock_opnames')->cascadeOnDelete();
            $table->foreignId('item_id')->constrained('items')->cascadeOnDelete();
            $table->decimal('system_qty', 12, 3);
            $table->decimal('physical_qty', 12, 3);
            $table->decimal('variance_qty', 12, 3);
            $table->decimal('unit_cost', 14, 2)->default(0);
            $table->decimal('variance_value', 14, 2)->default(0);
            $table->string('notes')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('stock_opname_items');
        Schema::dropIfExists('stock_opnames');
        Schema::dropIfExists('customer_credit_payments');
        Schema::dropIfExists('customer_credits');
        Schema::dropIfExists('item_wholesale_tiers');
        Schema::dropIfExists('item_units');
    }
};
