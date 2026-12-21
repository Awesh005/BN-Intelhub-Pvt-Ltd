<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class BootcampEnquiry extends Model
{
    protected $fillable = [
        'occupation',
        'bootcamp',
        'call_time',
        'graduation_year',
        'full_name',
        'email',
        'contact_number',
        'dob',
        'education',
        'college_name',
        'field_of_study',
        'city',
        'notes',
        'status',
        'admin_notes',
        'ip_address',
    ];

    protected function casts(): array
    {
        return [
            'dob' => 'date',
        ];
    }
}
