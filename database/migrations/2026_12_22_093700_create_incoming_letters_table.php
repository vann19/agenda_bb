<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('incoming_letters', function (Blueprint $table) {
            $table->id();

            // Identitas surat
            $table->string('registration_number', 50)->unique();
            $table->string('tracking_code', 64)->unique();
            $table->string('letter_number', 100)->nullable();

            // Informasi penerimaan
            $table->dateTime('received_at');
            $table->string('sender_name', 150);
            $table->string('sender_agency', 200)->nullable();
            $table->string('sender_phone', 30)->nullable();
            $table->boolean('notification_consent')->default(false);

            // Isi surat
            $table->string('subject', 255);
            $table->text('description')->nullable();

            // Kategori surat
            $table->foreignId('letter_category_id')
                ->constrained('letter_categories')
                ->restrictOnDelete();

            // Sumber penerimaan: portal atau manual
            $table->string('source', 20)->default('manual');

            // Status administrasi
            $table->string('administrative_status', 30)
                ->default('baru_diterima');

            // Status tindak lanjut
            $table->string('follow_up_status', 30)
                ->default('belum_diteruskan');

            // Verifikasi
            $table->foreignId('verified_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->dateTime('verified_at')->nullable();

            // Pengguna yang mencatat surat
            $table->foreignId('created_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            // Catatan internal
            $table->text('notes')->nullable();

            $table->timestamps();

            // Index untuk pencarian dan filter
            $table->index('received_at');
            $table->index('administrative_status');
            $table->index('follow_up_status');
            $table->index('source');
            $table->index(['letter_category_id', 'received_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('incoming_letters');
    }
};
