<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('activity_recipients', function (Blueprint $table) {
            $table->id();
            $table->foreignId('activity_id')->constrained()->cascadeOnDelete();
            $table->foreignId('employee_id')->constrained()->cascadeOnDelete();
            $table->enum('status_wa', ['menunggu', 'terkirim', 'gagal'])->default('menunggu');
            $table->timestamp('sent_at')->nullable();
            $table->text('response_log')->nullable();
            $table->timestamps();

            $table->unique(['activity_id', 'employee_id']);
            $table->index('status_wa');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('activity_recipients');
    }
};
