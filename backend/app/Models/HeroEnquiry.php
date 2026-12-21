<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class HeroEnquiry extends Model
{
    protected $fillable = [
        'name',
        'email',
        'graduation_year',
        'job_title',
        'mobile',
        'status',
        'admin_notes',
        'ip_address',
    ];
}
