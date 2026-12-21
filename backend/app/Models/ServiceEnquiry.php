<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Storage;

class ServiceEnquiry extends Model
{
    protected $fillable = [
        'company_name',
        'name',
        'mobile',
        'email',
        'address',
        'service',
        'logo_path',
        'status',
        'admin_notes',
        'ip_address',
    ];

    protected $appends = ['logo_url'];

    public function getLogoUrlAttribute(): ?string
    {
        return $this->logo_path ? Storage::disk('public')->url($this->logo_path) : null;
    }
}
