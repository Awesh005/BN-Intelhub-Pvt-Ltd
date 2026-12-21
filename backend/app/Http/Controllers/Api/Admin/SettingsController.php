<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\AppSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\ValidationException;

class SettingsController extends Controller
{
    public function changePassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'current_password' => ['required', 'string'],
            'new_password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $user = $request->user();

        if (! Hash::check($validated['current_password'], $user->password)) {
            throw ValidationException::withMessages([
                'current_password' => ['Current password is incorrect.'],
            ]);
        }

        $user->update([
            'password' => Hash::make($validated['new_password']),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Admin password updated successfully.',
        ]);
    }

    public function getSmtp(): JsonResponse
    {
        $hasPassword = filled(AppSetting::getValue('smtp_password'));

        return response()->json([
            'success' => true,
            'data' => [
                'host' => AppSetting::getValue('smtp_host', ''),
                'port' => AppSetting::getValue('smtp_port', '587'),
                'encryption' => AppSetting::getValue('smtp_encryption', 'tls'),
                'username' => AppSetting::getValue('smtp_username', ''),
                'has_password' => $hasPassword,
                'from_address' => AppSetting::getValue('smtp_from_address', ''),
                'from_name' => AppSetting::getValue('smtp_from_name', 'BN Intelhub'),
            ],
        ]);
    }

    public function saveSmtp(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'host' => ['required', 'string', 'max:255'],
            'port' => ['required', 'integer', 'between:1,65535'],
            'encryption' => ['required', 'string', 'in:tls,ssl,none'],
            'username' => ['nullable', 'string', 'max:255'],
            'password' => ['nullable', 'string', 'max:500'],
            'from_address' => ['required', 'email', 'max:255'],
            'from_name' => ['required', 'string', 'max:255'],
        ]);

        AppSetting::setValue('smtp_host', $validated['host']);
        AppSetting::setValue('smtp_port', (string) $validated['port']);
        AppSetting::setValue('smtp_encryption', $validated['encryption']);
        AppSetting::setValue('smtp_username', $validated['username'] ?? '');
        AppSetting::setValue('smtp_from_address', $validated['from_address']);
        AppSetting::setValue('smtp_from_name', $validated['from_name']);

        // Only overwrite password if user entered a new one
        if (array_key_exists('password', $validated) && filled($validated['password'])) {
            AppSetting::setValue('smtp_password', $validated['password'], true);
        }

        return response()->json([
            'success' => true,
            'message' => 'SMTP settings saved securely.',
            'has_password' => filled(AppSetting::getValue('smtp_password')),
        ]);
    }

    public function testSmtp(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'to_email' => ['required', 'email', 'max:255'],
        ]);

        $host = AppSetting::getValue('smtp_host');
        $port = (int) AppSetting::getValue('smtp_port', '587');
        $encryption = AppSetting::getValue('smtp_encryption', 'tls');
        $username = AppSetting::getValue('smtp_username');
        $password = AppSetting::getValue('smtp_password');
        $fromAddress = AppSetting::getValue('smtp_from_address');
        $fromName = AppSetting::getValue('smtp_from_name', 'BN Intelhub');

        if (! $host || ! $fromAddress) {
            return response()->json([
                'success' => false,
                'message' => 'Please save SMTP Host and From Address first.',
            ], 422);
        }

        Config::set('mail.default', 'smtp');
        Config::set('mail.mailers.smtp.host', $host);
        Config::set('mail.mailers.smtp.port', $port);
        Config::set('mail.mailers.smtp.encryption', $encryption === 'none' ? null : $encryption);
        Config::set('mail.mailers.smtp.username', $username ?: null);
        Config::set('mail.mailers.smtp.password', $password ?: null);
        Config::set('mail.from.address', $fromAddress);
        Config::set('mail.from.name', $fromName);

        try {
            Mail::purge('smtp');
            Mail::raw(
                "This is a test email from BN Intelhub Admin Panel.\nYour SMTP configuration is working correctly!",
                function ($message) use ($validated, $fromAddress, $fromName) {
                    $message->from($fromAddress, $fromName)
                        ->to($validated['to_email'])
                        ->subject('BN Intelhub — SMTP Test Email');
                }
            );
        } catch (\Throwable $e) {
            return response()->json([
                'success' => false,
                'message' => 'SMTP error: '.$e->getMessage(),
            ], 500);
        }

        return response()->json([
            'success' => true,
            'message' => "Test email sent to {$validated['to_email']}!",
        ]);
    }
}
