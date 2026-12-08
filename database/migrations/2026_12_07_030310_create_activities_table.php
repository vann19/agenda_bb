<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('activities', function (Blueprint $table) {
            $table->id();
            $table->enum('kategori', ['kunjungan', 'permintaan_layanan', 'koordinasi']);
            $table->string('nama_kegiatan');
            $table->string('tempat');
            $table->dateTime('waktu_kegiatan');
            $table->text('catatan')->nullable();
            $table->foreignId('created_by')->constrained('users')->cascadeOnUpdate();
            $table->timestamps();
            $table->softDeletes();

            $table->index('kategori');
            $table->index('waktu_kegiatan');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('activities');
    }
};
