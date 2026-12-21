<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AppSetting;
use App\Models\Program;
use App\Models\SlotBooking;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;

class SlotBookingController extends Controller
{
    private function applySmtpConfig(): bool
    {
        $host = AppSetting::getValue('smtp_host');
        $fromAddress = AppSetting::getValue('smtp_from_address');
        if (! $host || ! $fromAddress) {
            return false;
        }

        $port = (int) AppSetting::getValue('smtp_port', '587');
        $encryption = AppSetting::getValue('smtp_encryption', 'tls');
        $username = AppSetting::getValue('smtp_username');
        $password = AppSetting::getValue('smtp_password');
        $fromName = AppSetting::getValue('smtp_from_name', 'BN Intelhub');

        Config::set('mail.default', 'smtp');
        Config::set('mail.mailers.smtp.host', $host);
        Config::set('mail.mailers.smtp.port', $port);
        Config::set('mail.mailers.smtp.encryption', $encryption === 'none' ? null : $encryption);
        Config::set('mail.mailers.smtp.username', $username ?: null);
        Config::set('mail.mailers.smtp.password', $password ?: null);
        Config::set('mail.from.address', $fromAddress);
        Config::set('mail.from.name', $fromName);

        Mail::purge('smtp');
        return true;
    }

    private function buildConfigPayload(): array
    {
        $selectedIdsRaw = AppSetting::getValue('slot_course_ids', '[]');
        $selectedIds = json_decode($selectedIdsRaw ?: '[]', true);
        if (! is_array($selectedIds)) {
            $selectedIds = [];
        }

        $courses = [];
        if (count($selectedIds) > 0) {
            $courses = Program::whereIn('id', $selectedIds)
                ->where('is_active', true)
                ->orderBy('sort_order')
                ->get(['id', 'title', 'category', 'duration']);
        } else {
            $courses = Program::where('category', 'course')
                ->where('is_active', true)
                ->orderBy('sort_order')
                ->limit(12)
                ->get(['id', 'title', 'category', 'duration']);
        }

        $qrPath = AppSetting::getValue('slot_qr_path');

        return [
            'enabled' => AppSetting::getValue('slot_enabled', '1') === '1',
            'button_label' => AppSetting::getValue('slot_button_label', 'Book Your Slot'),
            'amount' => (int) AppSetting::getValue('slot_amount', '299'),
            'countdown_end' => AppSetting::getValue('slot_countdown_end', ''),
            'upi_id' => AppSetting::getValue('slot_upi_id', ''),
            'qr_url' => $qrPath ? Storage::disk('public')->url($qrPath) : null,
            'course_ids' => array_map('intval', $selectedIds),
            'courses' => $courses,
        ];
    }

    // ─── Public ───────────────────────────────────────────────────────────────

    public function publicConfig(): JsonResponse
    {
        return response()->json([
            'success' => true,
            'data' => $this->buildConfigPayload(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        if (filled($request->input('website'))) {
            return response()->json(['success' => false, 'message' => 'Suspicious submission blocked.'], 422);
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'email' => ['required', 'email', 'max:190'],
            'mobile' => ['required', 'string', 'max:30'],
            'college_or_company' => ['nullable', 'string', 'max:200'],
            'course_name' => ['required', 'string', 'max:200'],
            'screenshot' => ['required', 'file', 'mimes:png,jpg,jpeg,webp', 'max:5120'],
        ]);

        $path = $request->file('screenshot')->store('slot-screenshots', 'public');
        $amount = (int) AppSetting::getValue('slot_amount', '299');

        $booking = SlotBooking::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'mobile' => $validated['mobile'],
            'college_or_company' => $validated['college_or_company'] ?? null,
            'course_name' => $validated['course_name'],
            'amount' => $amount,
            'screenshot_path' => $path,
            'status' => 'pending',
            'ip_address' => $request->ip(),
        ]);

        // Send acknowledgement email automatically if SMTP is configured
        $mailSent = false;
        try {
            if ($this->applySmtpConfig()) {
                $fromAddress = AppSetting::getValue('smtp_from_address');
                $fromName = AppSetting::getValue('smtp_from_name', 'BN Intelhub');

                $body = "Hi {$booking->name},\n\n"
                    ."We have received your registration form for \"{$booking->course_name}\" (Registration Fee: Rs. {$booking->amount}).\n"
                    ."Our team is reviewing your payment screenshot. Soon we will share the confirmation mail.\n\n"
                    ."Thank you,\n{$fromName}";

                Mail::raw($body, function ($message) use ($booking, $fromAddress, $fromName) {
                    $message->from($fromAddress, $fromName)
                        ->to($booking->email)
                        ->subject('Registration Received — BN Intelhub');
                });
                $mailSent = true;
            }
        } catch (\Throwable $e) {
            Log::warning('Slot booking acknowledgement email failed: '.$e->getMessage());
        }

        return response()->json([
            'success' => true,
            'message' => 'We have received your registration form. Soon we will share the confirmation mail.',
            'mail_sent' => $mailSent,
            'data' => $booking,
        ], 201);
    }

    // ─── Admin ────────────────────────────────────────────────────────────────

    public function adminConfig(): JsonResponse
    {
        return response()->json([
            'success' => true,
            'data' => $this->buildConfigPayload(),
        ]);
    }

    public function saveConfig(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'enabled' => ['nullable', 'boolean'],
            'button_label' => ['nullable', 'string', 'max:60'],
            'amount' => ['nullable', 'integer', 'min:1'],
            'countdown_end' => ['nullable', 'string', 'max:50'],
            'upi_id' => ['nullable', 'string', 'max:150'],
            'course_ids' => ['nullable', 'string'], // JSON array string from FormData
            'qr_image' => ['nullable', 'file', 'mimes:png,jpg,jpeg,webp', 'max:5120'],
        ]);

        if ($request->has('enabled')) {
            AppSetting::setValue('slot_enabled', $request->boolean('enabled') ? '1' : '0');
        }
        if (array_key_exists('button_label', $validated) && filled($validated['button_label'])) {
            AppSetting::setValue('slot_button_label', $validated['button_label']);
        }
        if (array_key_exists('amount', $validated) && $validated['amount'] !== null) {
            AppSetting::setValue('slot_amount', (string) $validated['amount']);
        }
        if (array_key_exists('countdown_end', $validated)) {
            AppSetting::setValue('slot_countdown_end', $validated['countdown_end'] ?? '');
        }
        if (array_key_exists('upi_id', $validated)) {
            AppSetting::setValue('slot_upi_id', $validated['upi_id'] ?? '');
        }
        if (array_key_exists('course_ids', $validated)) {
            $decoded = json_decode($validated['course_ids'] ?? '[]', true);
            if (is_array($decoded)) {
                AppSetting::setValue('slot_course_ids', json_encode(array_values(array_map('intval', $decoded))));
            }
        }
        if ($request->hasFile('qr_image')) {
            $oldPath = AppSetting::getValue('slot_qr_path');
            if ($oldPath) {
                Storage::disk('public')->delete($oldPath);
            }
            $newPath = $request->file('qr_image')->store('slot-qr', 'public');
            AppSetting::setValue('slot_qr_path', $newPath);
        }

        return response()->json([
            'success' => true,
            'message' => 'Book Slot settings saved.',
            'data' => $this->buildConfigPayload(),
        ]);
    }

    public function adminIndex(): JsonResponse
    {
        return response()->json([
            'success' => true,
            'data' => SlotBooking::query()->latest()->get(),
        ]);
    }

    public function confirm(Request $request, SlotBooking $slotBooking): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', 'string', 'in:pending,confirmed,rejected'],
            'admin_notes' => ['nullable', 'string', 'max:2000'],
            'send_mail' => ['nullable', 'boolean'],
        ]);

        $slotBooking->update([
            'status' => $validated['status'],
            'admin_notes' => $validated['admin_notes'] ?? $slotBooking->admin_notes,
            'confirmed_at' => $validated['status'] === 'confirmed' ? now() : $slotBooking->confirmed_at,
        ]);

        $mailSent = false;
        $mailError = null;

        if ($request->boolean('send_mail', false) && $validated['status'] === 'confirmed') {
            try {
                if ($this->applySmtpConfig()) {
                    $fromAddress = AppSetting::getValue('smtp_from_address');
                    $fromName = AppSetting::getValue('smtp_from_name', 'BN Intelhub');
                    $extraNote = filled($validated['admin_notes'] ?? null)
                        ? "\n\nNote from our team:\n{$validated['admin_notes']}"
                        : '';

                    $body = "Hi {$slotBooking->name},\n\n"
                        ."Your slot for \"{$slotBooking->course_name}\" has been CONFIRMED! (Registration payment of Rs. {$slotBooking->amount} verified.)\n\n"
                        ."Our team will call you shortly regarding the course schedule and remaining payment plan.{$extraNote}\n\n"
                        ."Welcome aboard!\n{$fromName}";

                    Mail::raw($body, function ($message) use ($slotBooking, $fromAddress, $fromName) {
                        $message->from($fromAddress, $fromName)
                            ->to($slotBooking->email)
                            ->subject("Slot Confirmed — {$slotBooking->course_name} | BN Intelhub");
                    });
                    $mailSent = true;
                } else {
                    $mailError = 'SMTP is not configured yet in Settings.';
                }
            } catch (\Throwable $e) {
                $mailError = $e->getMessage();
            }
        }

        return response()->json([
            'success' => true,
            'message' => $mailSent
                ? 'Slot confirmed & confirmation email sent!'
                : ($mailError ? "Status updated, but email failed: {$mailError}" : 'Booking status updated.'),
            'mail_sent' => $mailSent,
            'data' => $slotBooking->fresh(),
        ]);
    }

    public function destroy(SlotBooking $slotBooking): JsonResponse
    {
        if ($slotBooking->screenshot_path) {
            Storage::disk('public')->delete($slotBooking->screenshot_path);
        }
        $slotBooking->delete();

        return response()->json([
            'success' => true,
            'message' => 'Booking deleted.',
        ]);
    }
}
