<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('whatsapp_orders', function (Blueprint $table) {
            $table->id();
            $table->foreignId('outlet_id')->constrained('outlets')->cascadeOnDelete();
            $table->foreignId('customer_id')->nullable()->constrained('customers')->nullOnDelete();
            $table->foreignId('transaction_id')->nullable()->constrained('transactions')->nullOnDelete();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('order_code')->unique();
            $table->string('sender_name');
            $table->string('sender_phone')->index();
            $table->text('raw_message');
            $table->string('channel')->default('manual'); // manual, webhook
            $table->string('status')->default('new')->index(); // new, processing, converted, cancelled
            $table->decimal('estimated_total', 14, 2)->default(0);
            $table->text('notes')->nullable();
            $table->timestamp('received_at')->index();
            $table->timestamp('converted_at')->nullable();
            $table->timestamps();
        });

        Schema::create('whatsapp_message_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('outlet_id')->constrained('outlets')->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('direction')->default('outbound'); // outbound, inbound
            $table->string('phone')->index();
            $table->string('message_type')->default('general'); // receipt, order_confirm, workshop_done, shift_summary, test, general
            $table->text('body');
            $table->string('driver')->default('log');
            $table->string('status')->default('sent')->index(); // sent, failed
            $table->string('external_id')->nullable();
            $table->string('error_message')->nullable();
            $table->timestamp('sent_at')->index();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('whatsapp_message_logs');
        Schema::dropIfExists('whatsapp_orders');
    }
};
