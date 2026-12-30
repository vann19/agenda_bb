<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('letter_status_histories', function (Blueprint $table) {
            $table->id();

            $table->foreignId('incoming_letter_id')
                ->constrained('incoming_letters')
                ->cascadeOnDelete();

            $table->foreignId('changed_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            // Jenis status yang berubah
            $table->string('status_type', 30);

            // Status sebelum dan sesudah perubahan
            $table->string('old_status', 30)->nullable();
            $table->string('new_status', 30);

            // Catatan perubahan
            $table->text('notes')->nullable();

            $table->timestamps();

            $table->index(['incoming_letter_id', 'created_at']);
            $table->index('status_type');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('letter_status_histories');
    }
};
