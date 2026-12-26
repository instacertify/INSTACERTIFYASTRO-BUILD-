<?php

namespace App\Support;

use App\Models\Setting;
use Illuminate\Support\Arr;

/**
 * Homepage content (Website → Home page). Defaults come from content/home.json, which the
 * website also uses when it is built without the API.
 */
class HomePage
{
    /** @return array<string, mixed> */
    public static function defaults(): array
    {
        return once(function () {
            $file = rtrim((string) config('instacertify.content_path'), '/\\').'/home.json';

            return is_file($file) ? (json_decode((string) file_get_contents($file), true) ?: []) : [];
        });
    }

    /**
     * The site.json the database was first seeded from; its stats, process and whyUs lists must stay
     * unchanged so untouched copies in the database can be told apart from edited ones.
     *
     * @return array<string, mixed>
     */
    private static function originalSite(): array
    {
        return once(function () {
            $file = rtrim((string) config('instacertify.content_path'), '/\\').'/site.json';

            return is_file($file) ? (json_decode((string) file_get_contents($file), true) ?: []) : [];
        });
    }

    /** @return array<string, mixed> */
    public static function settings(): array
    {
        $saved = Setting::get('home') ?? self::legacy();
        if (empty($saved['tickerUpdates']) && isset($saved['copy']) && is_array($saved['copy'])) {
            $saved['copy'] = self::replaceLegacyTicker($saved['copy']);
        }

        $settings = self::merge(self::defaults(), $saved);
        $settings['tickerUpdates'] = true;

        return $settings;
    }

    /** Replace the former ticker defaults while keeping custom admin wording. */
    private static function replaceLegacyTicker(array $copy): array
    {
        if (($copy['tickerLabel'] ?? null) === 'Regulatory and tips') {
            $copy['tickerLabel'] = 'Regulatory updates';
        }
        if (($copy['tickerTipKind'] ?? null) === 'Tip') {
            $copy['tickerTipKind'] = 'Update';
        }

        return $copy;
    }

    /**
     * Settings with uploaded images turned into public URLs.
     *
     * @param  array<string, mixed>|null  $home  unsaved settings to show instead, e.g. for a preview
     */
    public static function forApi(?array $home = null): array
    {
        $home ??= self::settings();
        $heroImage = $home['hero']['image'] ?? null;
        $home['hero']['image'] = Images::url($heroImage);
        $home['hero']['imageAnimated'] = Images::isAnimated(is_string($heroImage) ? $heroImage : null);
        $home['hero']['slides'] = collect($home['hero']['slides'] ?? [])
            ->filter(fn ($slide) => is_array($slide) && filled($slide['image'] ?? null) && empty($slide['hidden']))
            ->map(fn (array $slide) => [
                'image' => Images::url($slide['image']),
                'imageAlt' => filled($slide['imageAlt'] ?? null) ? trim((string) $slide['imageAlt']) : null,
                'animated' => Images::isAnimated($slide['image']),
            ])
            ->values()
            ->all();
        $home['hero']['slideSeconds'] = max(3, min(15, (int) ($home['hero']['slideSeconds'] ?? 5)));
        $home['hero']['pillars'] = collect($home['hero']['pillars'] ?? [])
            ->map(fn (array $slide) => [...$slide, 'image' => Images::url($slide['image'] ?? null), 'iconImage' => Images::url($slide['iconImage'] ?? null)])->values()->all();
        $home['clientLogos'] = collect($home['clientLogos'] ?? [])
            ->map(fn (array $logo) => [...$logo, 'image' => Images::url($logo['image'] ?? null)])->values()->all();
        $home['promos']['items'] = collect($home['promos']['items'] ?? [])
            ->map(fn (array $promo) => [...$promo, 'image' => Images::url($promo['image'] ?? null)])->values()->all();
        foreach (['stats', 'popular', 'explore', 'whatWeDo', 'process', 'testingProcess', 'whyUs', 'promos'] as $section) {
            if (isset($home[$section]['items'])) {
                $home[$section]['items'] = collect($home[$section]['items'])
                    ->map(fn (array $item) => [...$item, 'iconImage' => Images::url($item['iconImage'] ?? null)])->values()->all();
            }
        }
        if (isset($home['popular']['featuredIcons']) && is_array($home['popular']['featuredIcons'])) {
            $featuredIcons = [];
            foreach ($home['popular']['featuredIcons'] as $key => $entry) {
                if (! is_array($entry) || ! is_string($entry['iconImage'] ?? null) || blank($entry['iconImage'])) {
                    continue;
                }
                $path = self::popularIconPath((string) $key);
                if ($path !== null) {
                    $featuredIcons[] = ['path' => $path, 'iconImage' => Images::url($entry['iconImage'])];
                }
            }
            $home['popular']['featuredIcons'] = $featuredIcons;
        }
        $home['seo'] = [...Arr::except($home['seo'] ?? [], ['schema', 'schema_mode']), ...StructuredData::forApi($home['seo'] ?? [])];
        $home['copySaved'] = self::copySaved($home);
        $home['tickerUpdates'] = true;

        return $home;
    }

    /** Service paths contain slashes and may contain dots, so encode them for use as form keys. */
    public static function popularIconKey(string $path): string
    {
        return 'service_'.rtrim(strtr(base64_encode($path), '+/', '-_'), '=');
    }

    public static function popularIconPath(string $key): ?string
    {
        if (! str_starts_with($key, 'service_')) {
            return null;
        }
        $path = base64_decode(strtr(substr($key, 8), '-_', '+/'), true);

        return is_string($path) && $path !== '' ? $path : null;
    }

    /**
     * The steps shared by the home page and the service pages' "How it works".
     *
     * @param  array<string, mixed>  $home  as returned by forApi()
     * @return list<array<string, mixed>>
     */
    public static function process(array $home): array
    {
        return collect($home['process']['items'] ?? [])->map(fn (array $step) => Arr::only($step, ['title', 'text', 'icon', 'iconImage']))->values()->all();
    }

    /**
     * Current page text is used only after it has been saved, or while an editor is previewing a change to it.
     * Until then the website keeps the live hero and contact wording.
     *
     * @param  array<string, mixed>  $home
     */
    public static function copySaved(array $home = []): bool
    {
        $saved = Setting::get('home');
        if (is_array($saved) && array_key_exists('copy', $saved) && is_array($saved['copy'])) {
            return ! self::copyMatchesDefaults($saved['copy'], empty($saved['tickerUpdates']));
        }

        return ! self::copyMatchesDefaults(is_array($home['copy'] ?? null) ? $home['copy'] : [], empty($home['tickerUpdates']));
    }

    /** @return list<string> */
    public static function copyVisibilityKeys(): array
    {
        return ['stripVisible', 'expertiseVisible', 'tickerVisible', 'tickerTipsVisible', 'reachVisible', 'ctaVisible', 'heroSecondaryVisible', 'heroImageVisible'];
    }

    /**
     * Filament repeaters drop hidden ids, so Current page text is compared without those keys.
     *
     * @param  array<string, mixed>  $copy
     */
    public static function copyMatchesDefaults(array $copy, bool $legacyTicker = true): bool
    {
        return self::copyLooksDefault($legacyTicker ? self::replaceLegacyTicker($copy) : $copy, self::defaults()['copy'] ?? []);
    }

    /**
     * Hidden repeater keys such as id and path are ignored when they come back empty.
     */
    private static function copyLooksDefault(mixed $copy, mixed $defaults): bool
    {
        if (! is_array($copy) || ! is_array($defaults)) {
            return $copy == $defaults;
        }
        if (array_is_list($copy) || array_is_list($defaults)) {
            if (count($copy) !== count($defaults)) {
                return false;
            }
            foreach ($copy as $index => $item) {
                if (! self::copyLooksDefault($item, $defaults[$index] ?? null)) {
                    return false;
                }
            }

            return true;
        }
        foreach ($copy as $key => $value) {
            if (in_array($key, ['id', 'path', ...self::copyVisibilityKeys()], true)) {
                continue;
            }
            if (! array_key_exists($key, $defaults)) {
                if ($value !== null && $value !== '' && $value !== []) {
                    return false;
                }

                continue;
            }
            if (! self::copyLooksDefault($value, $defaults[$key])) {
                return false;
            }
        }

        return true;
    }

    /**
     * Saved values win, including ones cleared on purpose; nested sections merge key by key,
     * while lists (tiles, FAQs, logos) are replaced as a whole.
     *
     * @param  array<string, mixed>  $defaults
     * @param  array<string, mixed>  $saved
     * @return array<string, mixed>
     */
    public static function merge(array $defaults, array $saved): array
    {
        foreach ($saved as $key => $value) {
            $default = $defaults[$key] ?? null;
            $defaults[$key] = is_array($value) && is_array($default) && ! array_is_list($default) && ! array_is_list($value)
                ? self::merge($default, $value)
                : $value;
        }

        return $defaults;
    }

    /**
     * Content saved before the home page had its own editor lived in the site settings.
     *
     * @return array<string, mixed>
     */
    private static function legacy(): array
    {
        $site = Setting::get('site', []);
        $defaults = self::defaults();
        $original = self::originalSite();
        $withIcons = fn (string $section, array $items) => collect($items)
            ->map(fn (array $item, int $i) => [...$item, 'icon' => $item['icon'] ?? $defaults[$section]['items'][$i]['icon'] ?? null])
            ->values()->all();
        // Lists still identical to the shipped site.json were never edited, so the current defaults replace them.
        $edited = fn (string $key) => isset($site[$key]) && $site[$key] != ($original[$key] ?? null);

        $legacy = array_filter([
            'hero' => array_filter($site['hero'] ?? [], fn ($v) => $v !== null),
            'stats' => $edited('stats') ? ['items' => $withIcons('stats', $site['stats'])] : null,
            'process' => $edited('process') ? ['items' => $withIcons('process', $site['process'])] : null,
            'whyUs' => $edited('whyUs') ? ['items' => $withIcons('whyUs', $site['whyUs'])] : null,
        ]);
        foreach (['clientLogosEnabled', 'clientLogosTitle', 'clientLogos'] as $key) {
            if (array_key_exists($key, $site)) {
                $legacy[$key] = $site[$key];
            }
        }

        return $legacy;
    }
}
