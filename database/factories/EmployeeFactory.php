<?php
namespace Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;

class EmployeeFactory extends Factory
{
    public function definition(): array
    {
        return ['nama' => fake()->name(), 'jabatan' => 'Pranata Komputer', 'nomor_whatsapp' => '62812'.fake()->numerify('########'), 'is_active' => true];
    }
}
