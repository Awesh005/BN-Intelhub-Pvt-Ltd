<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SiteContent;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CmsController extends Controller
{
    /**
     * Public endpoint: returns all saved site contents keyed by content_key.
     */
    public function index(Request $request): JsonResponse
    {
        $query = SiteContent::query();

        if ($page = $request->query('page')) {
            $query->where('page', $page);
        }

        $items = $query->get(['content_key', 'value', 'type', 'page']);

        $map = [];
        foreach ($items as $item) {
            $map[$item->content_key] = $item->value;
        }

        return response()->json([
            'success' => true,
            'data' => $map,
            'items' => $items,
        ]);
    }

    /**
     * Admin endpoint: bulk upsert edited content items from Visual CMS.
     */
    public function upsert(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'items' => ['required', 'array', 'min:1'],
            'items.*.key' => ['required', 'string', 'max:255'],
            'items.*.value' => ['nullable', 'string', 'max:20000'],
            'items.*.page' => ['nullable', 'string', 'max:120'],
            'items.*.type' => ['nullable', 'string', 'in:text,image'],
        ]);

        $userId = $request->user()?->id;
        $saved = [];

        foreach ($validated['items'] as $entry) {
            $record = SiteContent::updateOrCreate(
                ['content_key' => $entry['key']],
                [
                    'value' => $entry['value'] ?? '',
                    'page' => $entry['page'] ?? 'global',
                    'type' => $entry['type'] ?? 'text',
                    'updated_by' => $userId,
                ]
            );
            $saved[] = $record->content_key;
        }

        return response()->json([
            'success' => true,
            'message' => count($saved).' content item(s) saved.',
            'saved_keys' => $saved,
        ]);
    }

    /**
     * Admin endpoint: reset a single key back to its default code value.
     */
    public function destroy(string $key): JsonResponse
    {
        $decodedKey = urldecode($key);
        SiteContent::where('content_key', $decodedKey)->delete();

        return response()->json([
            'success' => true,
            'message' => 'Content reset to default.',
        ]);
    }
}
