<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class UserSeeder extends Seeder
{
    public function run(): void
    {
        $email = config('services.agenda_user_email');
        $password = config('services.agenda_user_password');

        if (
            ! is_string($email)
            || ! is_string($password)
            || $email === ''
            || $password === ''
        ) {
            return;
        }

        User::updateOrCreate(
            ['email' => $email],
            [
                'name' => 'Sekretaris',
                'password' => Hash::make($password),
                'email_verified_at' => now(),
            ],
        );
    }
}
