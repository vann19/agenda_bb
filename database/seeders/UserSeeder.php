<?php
namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class UserSeeder extends Seeder
{
    public function run(): void
    {
        $email = env('AGENDA_USER_EMAIL');
        $password = env('AGENDA_USER_PASSWORD');
        if (! $email || ! $password) { return; }
        User::updateOrCreate(['email' => $email], ['name' => 'Sekretaris', 'password' => Hash::make($password), 'email_verified_at' => now()]);
    }
}
