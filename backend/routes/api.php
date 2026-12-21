<?php

use App\Http\Controllers\Api\Admin\AuthController;
use App\Http\Controllers\Api\Admin\EnquiryAdminController;
use App\Http\Controllers\Api\Admin\SettingsController;
use App\Http\Controllers\Api\CmsController;
use App\Http\Controllers\Api\EnquiryController;
use App\Http\Controllers\Api\ProgramController;
use App\Http\Controllers\Api\SlotBookingController;
use Illuminate\Support\Facades\Route;

// Health check
Route::get('/health', fn () => response()->json([
    'success' => true,
    'service' => 'BN Intelhub API',
    'status' => 'ok',
    'timestamp' => now()->toIso8601String(),
]));

// Public programs catalog
Route::get('/programs', [ProgramController::class, 'publicIndex']);

// Public CMS content map (for live site rendering)
Route::get('/cms/content', [CmsController::class, 'index']);

// Public Book Your Slot config & registration submission
Route::get('/slot-booking/config', [SlotBookingController::class, 'publicConfig']);
Route::post('/slot-bookings', [SlotBookingController::class, 'store'])->middleware('throttle:enquiries');

// Public enquiry submission endpoints (rate limited)
Route::prefix('enquiries')->middleware('throttle:enquiries')->group(function () {
    Route::post('/hero', [EnquiryController::class, 'storeHero']);
    Route::post('/contact', [EnquiryController::class, 'storeContact']);
    Route::post('/bootcamp', [EnquiryController::class, 'storeBootcamp']);
    Route::post('/internship', [EnquiryController::class, 'storeInternship']);
    Route::post('/service', [EnquiryController::class, 'storeService']);
    Route::post('/chatbot-lead', [EnquiryController::class, 'storeChatbotLead']);
});

// Admin Auth
Route::prefix('admin')->group(function () {
    Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:10,1');

    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/me', [AuthController::class, 'me']);
        Route::post('/logout', [AuthController::class, 'logout']);

        // Dashboard stats & notifications
        Route::get('/enquiries/stats', [EnquiryAdminController::class, 'stats']);
        Route::get('/notifications', [EnquiryAdminController::class, 'notifications']);

        // Programs management (Courses / Bootcamps / Internships / Services)
        Route::get('/programs', [ProgramController::class, 'index']);
        Route::post('/programs', [ProgramController::class, 'store']);
        Route::patch('/programs/{program}', [ProgramController::class, 'update']);
        Route::delete('/programs/{program}', [ProgramController::class, 'destroy']);

        // Visual Inline CMS save & reset
        Route::post('/cms/content', [CmsController::class, 'upsert']);
        Route::delete('/cms/content/{key}', [CmsController::class, 'destroy'])->where('key', '.*');

        // Admin Settings: Password reset & SMTP config
        Route::post('/settings/password', [SettingsController::class, 'changePassword']);
        Route::get('/settings/smtp', [SettingsController::class, 'getSmtp']);
        Route::post('/settings/smtp', [SettingsController::class, 'saveSmtp']);
        Route::post('/settings/smtp/test', [SettingsController::class, 'testSmtp']);

        // Book Your Slot settings & bookings review
        Route::get('/slot-booking/config', [SlotBookingController::class, 'adminConfig']);
        Route::post('/slot-booking/config', [SlotBookingController::class, 'saveConfig']);
        Route::get('/slot-bookings', [SlotBookingController::class, 'adminIndex']);
        Route::patch('/slot-bookings/{slotBooking}', [SlotBookingController::class, 'confirm']);
        Route::delete('/slot-bookings/{slotBooking}', [SlotBookingController::class, 'destroy']);

        // Manage all 6 enquiry types: hero | contacts | bootcamps | internships | services | chatbot-leads
        Route::get('/enquiries/{type}/export', [EnquiryAdminController::class, 'export']);
        Route::get('/enquiries/{type}', [EnquiryAdminController::class, 'index']);
        Route::get('/enquiries/{type}/{id}', [EnquiryAdminController::class, 'show'])->whereNumber('id');
        Route::patch('/enquiries/{type}/{id}', [EnquiryAdminController::class, 'update'])->whereNumber('id');
        Route::delete('/enquiries/{type}/{id}', [EnquiryAdminController::class, 'destroy'])->whereNumber('id');
    });
});
