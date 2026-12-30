<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('letter_notifications', function (Blueprint $table) {
            $table->id();

            $table->foreignId('incoming_letter_id')
                ->constrained('incoming_letters')
                ->cascadeOnDelete();

            $table->foreignId('letter_status_history_id')
                ->nullable()
                ->constrained('letter_status_histories')
                ->nullOnDelete();

            $table->foreignId('parent_notification_id')
                ->nullable()
                ->constrained('letter_notifications')
                ->cascadeOnDelete();

            $table->string('phone_number', 30);
            $table->text('message');

            $table->string('type', 30);
            $table->string('provider', 30)->nullable();
            $table->string('status', 30)->default('menunggu');

            $table->text('response')->nullable();
            $table->timestamp('sent_at')->nullable();

            $table->timestamps();

            $table->unique(
                'letter_status_history_id',
                'letter_notifications_history_unique'
            );

            $table->index(['incoming_letter_id', 'created_at']);
            $table->index(['parent_notification_id', 'created_at']);
            $table->index('status');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('letter_notifications');
    }
};
