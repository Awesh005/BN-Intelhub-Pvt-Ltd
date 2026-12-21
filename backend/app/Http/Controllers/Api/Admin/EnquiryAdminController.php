<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\BootcampEnquiry;
use App\Models\ChatbotLead;
use App\Models\ContactEnquiry;
use App\Models\HeroEnquiry;
use App\Models\InternshipEnquiry;
use App\Models\ServiceEnquiry;
use App\Models\SlotBooking;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class EnquiryAdminController extends Controller
{
    /**
     * @var array<string, class-string<Model>>
     */
    private const TYPES = [
        'hero' => HeroEnquiry::class,
        'contacts' => ContactEnquiry::class,
        'bootcamps' => BootcampEnquiry::class,
        'internships' => InternshipEnquiry::class,
        'services' => ServiceEnquiry::class,
        'chatbot-leads' => ChatbotLead::class,
    ];

    /**
     * @return class-string<Model>
     */
    private function resolveModel(string $type): string
    {
        abort_unless(isset(self::TYPES[$type]), 404, 'Unknown enquiry type.');

        return self::TYPES[$type];
    }

    public function stats(): JsonResponse
    {
        $summary = [];
        $totalAll = 0;
        $totalNew = 0;

        foreach (self::TYPES as $key => $model) {
            $total = $model::count();
            $new = $model::where('status', 'new')->count();
            $summary[$key] = [
                'total' => $total,
                'new' => $new,
            ];
            $totalAll += $total;
            $totalNew += $new;
        }

        return response()->json([
            'success' => true,
            'data' => [
                'total' => $totalAll,
                'new' => $totalNew,
                'by_type' => $summary,
            ],
        ]);
    }

    public function notifications(): JsonResponse
    {
        $items = collect();

        foreach (SlotBooking::where('status', 'pending')->latest()->limit(8)->get() as $b) {
            $items->push([
                'id' => $b->id,
                'type' => 'book-slot',
                'label' => 'Slot Booking',
                'name' => $b->name,
                'detail' => "{$b->course_name} • ₹{$b->amount}",
                'created_at' => $b->created_at?->toIso8601String(),
            ]);
        }

        $typeLabels = [
            'contacts' => 'Contact Form',
            'hero' => 'Hero Callback',
            'bootcamps' => 'Bootcamp Form',
            'internships' => 'Internship Form',
            'services' => 'Service Enquiry',
            'chatbot-leads' => 'Chatbot Lead',
        ];

        foreach (self::TYPES as $key => $model) {
            foreach ($model::where('status', 'new')->latest()->limit(5)->get() as $row) {
                $detail = match ($key) {
                    'contacts' => $row->interest ?: 'Contact message',
                    'hero' => $row->job_title ?: 'Callback request',
                    'bootcamps' => $row->bootcamp ?: 'Bootcamp',
                    'internships' => $row->internship_program ?: 'Internship',
                    'services' => $row->service ?: $row->company_name,
                    'chatbot-leads' => $row->interest ?: 'Chatbot lead',
                };
                $items->push([
                    'id' => $row->id,
                    'type' => $key,
                    'label' => $typeLabels[$key] ?? $key,
                    'name' => $row->full_name ?? $row->name ?? $row->email,
                    'detail' => $detail,
                    'created_at' => $row->created_at?->toIso8601String(),
                ]);
            }
        }

        $sorted = $items->sortByDesc('created_at')->values()->take(15);

        $unreadCount = SlotBooking::where('status', 'pending')->count();
        foreach (self::TYPES as $model) {
            $unreadCount += $model::where('status', 'new')->count();
        }

        return response()->json([
            'success' => true,
            'unread_count' => $unreadCount,
            'data' => $sorted,
        ]);
    }

    public function index(Request $request, string $type): JsonResponse
    {
        $model = $this->resolveModel($type);
        $query = $model::query()->latest();

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        if ($search = trim((string) $request->query('search', ''))) {
            $query->where(function ($q) use ($search, $type) {
                $q->where('email', 'like', "%{$search}%");
                if (in_array($type, ['contacts', 'bootcamps'], true)) {
                    $q->orWhere('full_name', 'like', "%{$search}%");
                } else {
                    $q->orWhere('name', 'like', "%{$search}%");
                }
                if ($type === 'services') {
                    $q->orWhere('company_name', 'like', "%{$search}%");
                }
            });
        }

        $perPage = min(max((int) $request->query('per_page', 20), 1), 100);

        return response()->json([
            'success' => true,
            'data' => $query->paginate($perPage),
        ]);
    }

    public function show(string $type, int $id): JsonResponse
    {
        $model = $this->resolveModel($type);
        $record = $model::findOrFail($id);

        return response()->json([
            'success' => true,
            'data' => $record,
        ]);
    }

    public function update(Request $request, string $type, int $id): JsonResponse
    {
        $model = $this->resolveModel($type);
        $record = $model::findOrFail($id);

        $validated = $request->validate([
            'status' => ['sometimes', 'string', 'in:new,contacted,in_progress,converted,closed'],
            'admin_notes' => ['nullable', 'string', 'max:5000'],
        ]);

        $record->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Enquiry updated.',
            'data' => $record->fresh(),
        ]);
    }

    public function destroy(string $type, int $id): JsonResponse
    {
        $model = $this->resolveModel($type);
        $record = $model::findOrFail($id);

        if ($record instanceof ServiceEnquiry && $record->logo_path) {
            Storage::disk('public')->delete($record->logo_path);
        }

        $record->delete();

        return response()->json([
            'success' => true,
            'message' => 'Enquiry deleted.',
        ]);
    }

    public function export(string $type): StreamedResponse
    {
        $model = $this->resolveModel($type);
        $records = $model::query()->latest()->get();
        $filename = "bn-intelhub-{$type}-".now()->format('Y-m-d').'.csv';

        return response()->streamDownload(function () use ($records) {
            $handle = fopen('php://output', 'w');
            if ($records->isEmpty()) {
                fclose($handle);
                return;
            }

            $headers = array_keys($records->first()->toArray());
            fputcsv($handle, $headers);

            foreach ($records as $record) {
                $row = array_map(function ($value) {
                    if (is_array($value)) {
                        return implode(' | ', $value);
                    }
                    return $value;
                }, $record->toArray());
                fputcsv($handle, $row);
            }

            fclose($handle);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }
}
