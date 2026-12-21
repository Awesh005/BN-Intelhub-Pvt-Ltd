<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ChatbotLead extends Model
{
    protected $fillable = [
        'name',
        'email',
        'interest',
        'status',
        'admin_notes',
        'ip_address',
    ];
}
