<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('hero_enquiries', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('email');
            $table->string('graduation_year', 20)->nullable();
            $table->string('job_title')->nullable();
            $table->string('mobile', 30);
            $table->string('status', 30)->default('new')->index();
            $table->text('admin_notes')->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->timestamps();
        });

        Schema::create('contact_enquiries', function (Blueprint $table) {
            $table->id();
            $table->string('full_name');
            $table->string('email');
            $table->string('phone', 30);
            $table->string('interest')->nullable();
            $table->text('message');
            $table->string('status', 30)->default('new')->index();
            $table->text('admin_notes')->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->timestamps();
        });

        Schema::create('bootcamp_enquiries', function (Blueprint $table) {
            $table->id();
            $table->string('occupation')->nullable();
            $table->string('bootcamp');
            $table->string('call_time')->nullable();
            $table->string('graduation_year', 20)->nullable();
            $table->string('full_name');
            $table->string('email');
            $table->string('contact_number', 30);
            $table->date('dob')->nullable();
            $table->string('education')->nullable();
            $table->string('college_name')->nullable();
            $table->string('field_of_study')->nullable();
            $table->string('city')->nullable();
            $table->text('notes')->nullable();
            $table->string('status', 30)->default('new')->index();
            $table->text('admin_notes')->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->timestamps();
        });

        Schema::create('internship_enquiries', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('mobile', 30);
            $table->string('email');
            $table->string('college_name')->nullable();
            $table->string('course_pursuing')->nullable();
            $table->string('semester_year', 50)->nullable();
            $table->string('internship_program');
            $table->json('skills')->nullable();
            $table->string('skill_level', 30)->default('Beginner');
            $table->string('status', 30)->default('new')->index();
            $table->text('admin_notes')->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->timestamps();
        });

        Schema::create('service_enquiries', function (Blueprint $table) {
            $table->id();
            $table->string('company_name');
            $table->string('name');
            $table->string('mobile', 30);
            $table->string('email');
            $table->text('address')->nullable();
            $table->string('service');
            $table->string('logo_path')->nullable();
            $table->string('status', 30)->default('new')->index();
            $table->text('admin_notes')->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->timestamps();
        });

        Schema::create('chatbot_leads', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('email');
            $table->string('interest')->default('Internship');
            $table->string('status', 30)->default('new')->index();
            $table->text('admin_notes')->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('chatbot_leads');
        Schema::dropIfExists('service_enquiries');
        Schema::dropIfExists('internship_enquiries');
        Schema::dropIfExists('bootcamp_enquiries');
        Schema::dropIfExists('contact_enquiries');
        Schema::dropIfExists('hero_enquiries');
    }
};
