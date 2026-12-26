<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('fnb_tables', function (Blueprint $table) {
            $table->id();
            $table->foreignId('outlet_id')->constrained('outlets')->cascadeOnDelete();
            $table->string('code');
            $table->string('name');
            $table->string('area')->default('Utama');
            $table->unsignedInteger('capacity')->default(4);
            $table->string('status')->default('available')->index(); // available, occupied, reserved
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->unique(['outlet_id', 'code']);
        });

        Schema::create('fnb_modifiers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('outlet_id')->constrained('outlets')->cascadeOnDelete();
            $table->string('group_name');
            $table->string('name');
            $table->decimal('extra_price', 14, 2)->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('fnb_orders', function (Blueprint $table) {
            $table->id();
            $table->foreignId('outlet_id')->constrained('outlets')->cascadeOnDelete();
            $table->foreignId('fnb_table_id')->nullable()->constrained('fnb_tables')->nullOnDelete();
            $table->foreignId('customer_id')->nullable()->constrained('customers')->nullOnDelete();
            $table->foreignId('transaction_id')->nullable()->constrained('transactions')->nullOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('order_number')->unique();
            $table->string('order_type')->default('dine_in')->index(); // dine_in, takeaway, delivery
            $table->string('guest_name')->nullable();
            $table->string('kitchen_status')->default('queued')->index(); // queued, cooking, ready, served
            $table->string('bill_status')->default('open')->index(); // open, paid, cancelled
            $table->decimal('subtotal', 14, 2)->default(0);
            $table->text('notes')->nullable();
            $table->timestamp('opened_at')->index();
            $table->timestamp('closed_at')->nullable();
            $table->timestamps();
        });

        Schema::create('fnb_order_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('fnb_order_id')->constrained('fnb_orders')->cascadeOnDelete();
            $table->foreignId('item_id')->nullable()->constrained('items')->nullOnDelete();
            $table->string('item_name');
            $table->string('unit')->default('porsi');
            $table->decimal('quantity', 12, 3);
            $table->decimal('unit_price', 14, 2)->default(0);
            $table->decimal('modifiers_total', 14, 2)->default(0);
            $table->json('modifiers')->nullable();
            $table->string('kitchen_note')->nullable();
            $table->decimal('subtotal', 14, 2)->default(0);
            $table->string('kitchen_status')->default('queued'); // queued, cooking, ready, served
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('fnb_order_items');
        Schema::dropIfExists('fnb_orders');
        Schema::dropIfExists('fnb_modifiers');
        Schema::dropIfExists('fnb_tables');
    }
};
