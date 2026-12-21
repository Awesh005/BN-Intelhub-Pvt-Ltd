<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Storage;

class SlotBooking extends Model
{
    protected $fillable = [
        'name',
        'email',
        'mobile',
        'college_or_company',
        'course_name',
        'amount',
        'screenshot_path',
        'status',
        'admin_notes',
        'confirmed_at',
        'ip_address',
    ];

    protected $appends = ['screenshot_url'];

    protected function casts(): array
    {
        return [
            'confirmed_at' => 'datetime',
        ];
    }

    public function getScreenshotUrlAttribute(): ?string
    {
        return $this->screenshot_path ? Storage::disk('public')->url($this->screenshot_path) : null;
    }
}
