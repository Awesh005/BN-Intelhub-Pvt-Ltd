<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\BootcampEnquiry;
use App\Models\ChatbotLead;
use App\Models\ContactEnquiry;
use App\Models\HeroEnquiry;
use App\Models\InternshipEnquiry;
use App\Models\ServiceEnquiry;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class EnquiryController extends Controller
{
    private function isSpam(Request $request): bool
    {
        return filled($request->input('website'));
    }

    private function spamResponse(): JsonResponse
    {
        return response()->json([
            'success' => false,
            'message' => 'Suspicious submission blocked.',
        ], 422);
    }

    public function storeHero(Request $request): JsonResponse
    {
        if ($this->isSpam($request)) {
            return $this->spamResponse();
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'email' => ['required', 'email', 'max:190'],
            'graduation_year' => ['nullable', 'string', 'max:20'],
            'job_title' => ['nullable', 'string', 'max:150'],
            'mobile' => ['required', 'string', 'max:30'],
        ]);

        $enquiry = HeroEnquiry::create([
            ...$validated,
            'ip_address' => $request->ip(),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Form submitted successfully!',
            'data' => $enquiry,
        ], 201);
    }

    public function storeContact(Request $request): JsonResponse
    {
        if ($this->isSpam($request)) {
            return $this->spamResponse();
        }

        $validated = $request->validate([
            'full_name' => ['required', 'string', 'max:150'],
            'email' => ['required', 'email', 'max:190'],
            'phone' => ['required', 'string', 'max:30'],
            'interest' => ['nullable', 'string', 'max:150'],
            'message' => ['required', 'string', 'max:5000'],
        ]);

        $enquiry = ContactEnquiry::create([
            ...$validated,
            'ip_address' => $request->ip(),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Application submitted successfully!',
            'data' => $enquiry,
        ], 201);
    }

    public function storeBootcamp(Request $request): JsonResponse
    {
        if ($this->isSpam($request)) {
            return $this->spamResponse();
        }

        $validated = $request->validate([
            'occupation' => ['nullable', 'string', 'max:150'],
            'bootcamp' => ['required', 'string', 'max:200'],
            'call_time' => ['nullable', 'string', 'max:100'],
            'graduation_year' => ['nullable', 'string', 'max:20'],
            'full_name' => ['required', 'string', 'max:150'],
            'email' => ['required', 'email', 'max:190'],
            'contact_number' => ['required', 'string', 'max:30'],
            'dob' => ['nullable', 'date'],
            'education' => ['nullable', 'string', 'max:150'],
            'college_name' => ['nullable', 'string', 'max:200'],
            'field_of_study' => ['nullable', 'string', 'max:150'],
            'city' => ['nullable', 'string', 'max:100'],
            'notes' => ['nullable', 'string', 'max:3000'],
        ]);

        $enquiry = BootcampEnquiry::create([
            ...$validated,
            'ip_address' => $request->ip(),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Bootcamp application submitted successfully!',
            'data' => $enquiry,
        ], 201);
    }

    public function storeInternship(Request $request): JsonResponse
    {
        if ($this->isSpam($request)) {
            return $this->spamResponse();
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'mobile' => ['required', 'string', 'max:30'],
            'email' => ['required', 'email', 'max:190'],
            'college_name' => ['nullable', 'string', 'max:200'],
            'course_pursuing' => ['nullable', 'string', 'max:150'],
            'semester_year' => ['nullable', 'string', 'max:50'],
            'internship_program' => ['required', 'string', 'max:200'],
            'skills' => ['nullable', 'array'],
            'skills.*' => ['string', 'max:100'],
            'skill_level' => ['nullable', 'string', 'in:Beginner,Intermediate,Advanced'],
        ]);

        $enquiry = InternshipEnquiry::create([
            ...$validated,
            'skill_level' => $validated['skill_level'] ?? 'Beginner',
            'ip_address' => $request->ip(),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Internship application submitted successfully!',
            'data' => $enquiry,
        ], 201);
    }

    public function storeService(Request $request): JsonResponse
    {
        if ($this->isSpam($request)) {
            return $this->spamResponse();
        }

        $validated = $request->validate([
            'company_name' => ['required', 'string', 'max:200'],
            'name' => ['required', 'string', 'max:150'],
            'mobile' => ['required', 'string', 'max:30'],
            'email' => ['required', 'email', 'max:190'],
            'address' => ['nullable', 'string', 'max:1000'],
            'service' => ['required', 'string', 'max:200'],
            'logo' => ['nullable', 'file', 'mimes:png,jpg,jpeg,webp,svg', 'max:5120'],
        ]);

        $logoPath = null;
        if ($request->hasFile('logo')) {
            $logoPath = $request->file('logo')->store('service-logos', 'public');
        }

        $enquiry = ServiceEnquiry::create([
            'company_name' => $validated['company_name'],
            'name' => $validated['name'],
            'mobile' => $validated['mobile'],
            'email' => $validated['email'],
            'address' => $validated['address'] ?? null,
            'service' => $validated['service'],
            'logo_path' => $logoPath,
            'ip_address' => $request->ip(),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Service enquiry submitted successfully!',
            'data' => $enquiry,
        ], 201);
    }

    public function storeChatbotLead(Request $request): JsonResponse
    {
        if ($this->isSpam($request)) {
            return $this->spamResponse();
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'email' => ['required', 'email', 'max:190'],
            'interest' => ['nullable', 'string', 'max:150'],
        ]);

        $lead = ChatbotLead::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'interest' => $validated['interest'] ?? 'Internship',
            'ip_address' => $request->ip(),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Lead saved successfully!',
            'data' => $lead,
        ], 201);
    }
}
