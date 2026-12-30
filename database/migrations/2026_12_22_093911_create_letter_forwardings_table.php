<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('letter_forwardings', function (Blueprint $table) {
            $table->id();

            $table->foreignId('incoming_letter_id')
                ->constrained('incoming_letters')
                ->cascadeOnDelete();

            // Pengguna yang meneruskan surat
            $table->foreignId('forwarded_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            // Informasi penerusan
            $table->dateTime('forwarded_at');
            $table->string('recipient', 150)->default('Kepala Balai');
            $table->text('notes')->nullable();

            // Informasi tindak lanjut
            $table->dateTime('disposition_received_at')->nullable();
            $table->text('disposition_notes')->nullable();

            $table->timestamps();

            $table->index('forwarded_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('letter_forwardings');
    }
};
