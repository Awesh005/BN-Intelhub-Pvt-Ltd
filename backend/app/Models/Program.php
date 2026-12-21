<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Program extends Model
{
    protected $fillable = [
        'title',
        'slug',
        'category',
        'level',
        'duration',
        'description',
        'technologies',
        'is_active',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'technologies' => 'array',
            'is_active' => 'boolean',
        ];
    }
}
