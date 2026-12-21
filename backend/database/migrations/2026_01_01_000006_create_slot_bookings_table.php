<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('slot_bookings', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('email');
            $table->string('mobile', 30);
            $table->string('college_or_company')->nullable();
            $table->string('course_name');
            $table->unsignedInteger('amount')->default(299);
            $table->string('screenshot_path');
            $table->string('status', 30)->default('pending')->index(); // pending | confirmed | rejected
            $table->text('admin_notes')->nullable();
            $table->timestamp('confirmed_at')->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('slot_bookings');
    }
};
