<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class InternshipEnquiry extends Model
{
    protected $fillable = [
        'name',
        'mobile',
        'email',
        'college_name',
        'course_pursuing',
        'semester_year',
        'internship_program',
        'skills',
        'skill_level',
        'status',
        'admin_notes',
        'ip_address',
    ];

    protected function casts(): array
    {
        return [
            'skills' => 'array',
        ];
    }
}
