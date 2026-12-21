<?php

use Illuminate\Support\Facades\Route;

Route::get('/', fn () => response()->json([
    'name' => config('app.name', 'BN Intelhub API'),
    'status' => 'running',
    'health' => url('/api/health'),
]));
