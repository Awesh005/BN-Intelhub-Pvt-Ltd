<?php

namespace Database\Seeders;

use App\Models\Program;
use Illuminate\Database\Seeder;

class ProgramsSeeder extends Seeder
{
    public function run(): void
    {
        $path = database_path('seeders/data/programs.json');

        if (! file_exists($path)) {
            $this->command?->warn('programs.json not found, skipping ProgramsSeeder.');
            return;
        }

        $items = json_decode(file_get_contents($path), true);

        if (! is_array($items)) {
            $this->command?->error('Invalid JSON in programs.json.');
            return;
        }

        foreach ($items as $item) {
            Program::updateOrCreate(
                ['slug' => $item['slug']],
                [
                    'title' => $item['title'],
                    'category' => $item['category'],
                    'level' => $item['level'] ?? null,
                    'duration' => $item['duration'] ?? null,
                    'description' => $item['description'] ?? null,
                    'technologies' => $item['technologies'] ?? [],
                    'is_active' => $item['is_active'] ?? true,
                    'sort_order' => $item['sort_order'] ?? 0,
                ]
            );
        }

        $this->command?->info('Seeded '.count($items).' programs into MySQL.');
    }
}
