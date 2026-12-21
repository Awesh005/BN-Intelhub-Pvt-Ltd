<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Crypt;

class AppSetting extends Model
{
    protected $fillable = [
        'key',
        'value',
        'is_encrypted',
    ];

    protected function casts(): array
    {
        return [
            'is_encrypted' => 'boolean',
        ];
    }

    public static function getValue(string $key, ?string $default = null): ?string
    {
        $record = self::where('key', $key)->first();
        if (! $record || $record->value === null) {
            return $default;
        }
        if ($record->is_encrypted) {
            try {
                return Crypt::decryptString($record->value);
            } catch (\Throwable) {
                return $default;
            }
        }
        return $record->value;
    }

    public static function setValue(string $key, ?string $value, bool $encrypt = false): void
    {
        $stored = ($encrypt && $value !== null && $value !== '')
            ? Crypt::encryptString($value)
            : $value;

        self::updateOrCreate(
            ['key' => $key],
            [
                'value' => $stored,
                'is_encrypted' => $encrypt,
            ]
        );
    }
}
