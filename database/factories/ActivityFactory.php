<?php

namespace Database\Factories;

use App\Models\Activity;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Activity> */
class ActivityFactory extends Factory
{
    public function definition(): array
    {
        return ['kategori' => fake()->randomElement(['kunjungan', 'permintaan_layanan', 'koordinasi']), 'nama_kegiatan' => fake()->sentence(4), 'tempat' => 'Ruang Rapat Lt. 2', 'waktu_kegiatan' => now(), 'created_by' => User::factory()];
    }
}
