<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $email = env('ADMIN_EMAIL', 'admin@bnintelhub.com');
        $password = env('ADMIN_PASSWORD', 'ChangeMe@123');

        User::updateOrCreate(
            ['email' => $email],
            [
                'name' => env('ADMIN_NAME', 'BN Intelhub Admin'),
                'password' => Hash::make($password),
                'role' => 'admin',
            ]
        );

        $this->call(ProgramsSeeder::class);
    }
}
