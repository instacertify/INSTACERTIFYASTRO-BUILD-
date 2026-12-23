<?php

namespace App\Support;

use App\Models\Setting;

/**
 * Headings, introductions and listing titles on the public pages (Website → Page wording),
 * stored as `pageCopy` in the site settings. Defaults come from content/page-copy.json,
 * which the website also uses when it is built without the API.
 */
class PageCopy
{
    /** @return array<string, array<string, mixed>> */
    public static function defaults(): array
    {
        return once(function () {
            $file = rtrim((string) config('instacertify.content_path'), '/\\').'/page-copy.json';

            return is_file($file) ? (json_decode((string) file_get_contents($file), true) ?: []) : [];
        });
    }

    /** @return array<string, array<string, mixed>> */
    public static function saved(): array
    {
        return Setting::get('site', [])['pageCopy'] ?? [];
    }

    /**
     * Saved wording over the defaults: an empty text field falls back to the default wording.
     *
     * @return array<string, array<string, mixed>>
     */
    public static function settings(): array
    {
        return self::merge(self::defaults(), self::saved());
    }

    /**
     * Saved wording for the admin form: text fields stay empty so the default shows in grey.
     *
     * @return array<string, array<string, mixed>>
     */
    public static function forForm(): array
    {
        return self::saved();
    }

    public static function default(string $box, string $key): ?string
    {
        $value = self::defaults()[$box][$key] ?? null;

        return is_string($value) ? $value : null;
    }

    /**
     * @param  array<string, mixed>  $defaults
     * @param  array<string, mixed>  $saved
     * @return array<string, mixed>
     */
    private static function merge(array $defaults, array $saved): array
    {
        foreach ($saved as $key => $value) {
            if ($value === null || (is_string($value) && trim($value) === '')) {
                continue;
            }
            $default = $defaults[$key] ?? null;
            $defaults[$key] = is_array($value) && is_array($default) && ! array_is_list($default)
                ? self::merge($default, $value)
                : (is_string($value) ? trim($value) : $value);
        }

        return $defaults;
    }
}
