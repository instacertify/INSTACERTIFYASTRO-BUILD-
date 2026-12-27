<?php

namespace App\Support;

use App\Models\LandingPage;
use App\Models\Service;
use Livewire\Component as LivewireComponent;

/** Default products and related services shared with the website. */
class LandingShowcase
{
    public static function defaults(): array
    {
        static $defaults = null;
        if ($defaults === null) {
            $file = resource_path('landing-editor/showcase-defaults.json');
            $defaults = is_file($file) ? (json_decode((string) file_get_contents($file), true) ?: []) : [];
        }

        return $defaults;
    }

    public static function isBis(LivewireComponent $livewire): bool
    {
        if (LandingEditor::source($livewire) !== 'bis-cetifications') {
            return false;
        }
        $category = data_get($livewire, 'data.content.experience.duplicate.category');
        if (blank($category) && isset($livewire->record) && $livewire->record instanceof LandingPage) {
            $category = $livewire->record->content['experience']['duplicate']['category'] ?? null;
        }
        $category = trim((string) $category);

        return $category === '' || (bool) preg_match('/\b(?:bis|isi|crs)\b/i', str_replace(['-', '_', '/'], ' ', $category));
    }

    public static function additionalProducts(LivewireComponent $livewire): array
    {
        if (! self::isBis($livewire)) {
            return [];
        }
        $main = LandingLayout::keywordsForForm(data_get($livewire, 'data.content.related.keywords', []));
        if ($main === []) {
            return [];
        }
        $seen = array_map(fn ($item) => mb_strtolower(trim((string) $item['text'])), $main);
        $out = [];
        foreach (self::defaults()['bisProducts'] ?? [] as $product) {
            if (! in_array(mb_strtolower($product), $seen, true)) {
                $out[] = ['text' => $product, 'href' => null];
            }
        }

        return $out;
    }

    private const GROUPS = [
        'battery' => '/\bun ?38 ?3\b/i',
        'msds' => '/\bmsds\b|\bsds\b|safety data/i',
        'lighting' => '/\blm ?79\b|\blight(?:s|ing)?\b|\bled\b/i',
        'testing' => '/\bemi\b|\bemc\b|ingress|\bip ?testing\b|environmental|\bik ?10\b|salt spray/i',
        'electronics' => '/\bimei\b|\bwpc\b|wireless|\bbis\b/i',
        'packaging' => '/\blmpc\b|legal metrology|\bepr\b|packaging|nutrition|food/i',
        'export' => '/\bsaber\b|\bsoncap\b|\bg ?mark\b|export/i',
        'quality' => '/\biso\b/i',
    ];

    private const RELATED = [
        'battery' => ['msds', 'export', 'testing', 'packaging'],
        'msds' => ['msds', 'battery', 'export', 'packaging'],
        'lighting' => ['testing', 'electronics', 'export'],
        'testing' => ['testing', 'lighting', 'electronics'],
        'electronics' => ['electronics', 'testing', 'packaging'],
        'packaging' => ['packaging', 'msds', 'export'],
        'export' => ['export', 'testing', 'msds'],
        'quality' => ['electronics', 'testing', 'export'],
    ];

    public static function group(string $path, array $content): string
    {
        $duplicate = $content['experience']['duplicate'] ?? [];
        $candidates = [$path, $content['hero']['headline'] ?? '', LandingDuplicate::sourcePath($path, $content)];
        if (! empty($duplicate['category'])) {
            array_unshift($candidates, $duplicate['category']);
        }
        foreach ($candidates as $candidate) {
            $text = str_replace(['-', '_', '/'], ' ', (string) $candidate);
            foreach (self::GROUPS as $group => $pattern) {
                if (preg_match($pattern, $text)) {
                    return $group;
                }
            }
        }

        return 'quality';
    }

    public static function url(string $path): string
    {
        return in_array($path, ['emi-emc-testingi', 'lp/emi-emc-testingi'], true) ? '/emi-emc-testing' : '/'.trim($path, '/');
    }

    public static function name(string $path, array $content, ?string $fallback = null): string
    {
        $known = [
            'bis-cetifications' => 'BIS certification',
            'emi-emc-testingi' => 'EMI/EMC testing',
            'emi-emc-testing' => 'EMI/EMC testing',
            'lp/emi-emc-testing' => 'EMI/EMC testing',
            'lp/emi-emc-testingi' => 'EMI/EMC testing',
            'epr-registration' => 'EPR registration',
            'imei-certification' => 'IMEI certification',
            'iso-certification' => 'ISO certification',
            'lmpc-certificate' => 'LMPC certificate',
            'lp/food-packaging-migration-testing' => 'Food packaging migration testing',
            'lp/g-mark-certification' => 'G-Mark certification',
            'lp/imei-certificate-for-import' => 'IMEI registration for imports',
            'lp/imei-registration-for-manufacturers' => 'IMEI registration for manufacturers',
            'lp/ingress-protection-testing' => 'Ingress protection testing',
            'lp/legal-metrology-registration' => 'Legal Metrology registration',
            'lp/msds-authoring' => 'MSDS and SDS authoring',
            'msds-certification' => 'MSDS and SDS authoring',
            'lp/msds-for-amazon' => 'MSDS for online marketplaces',
            'lp/msds-for-export' => 'MSDS for export and shipping',
            'lp/nutritional-value-testing' => 'Nutritional value testing',
            'lp/saber-certification' => 'SABER certification',
            'lp/soncap-certification' => 'SONCAP certification',
            'wpc-certification' => 'WPC certification',
            'lp/lm79-testing' => 'LM-79 lighting testing',
            'lp/un38-3-testing' => 'UN 38.3 battery testing',
        ];
        $source = LandingDuplicate::sourcePath($path, $content);
        $value = ($content['experience']['duplicate']['category'] ?? null)
            ?: (isset($known[$source]) ? $known[$source] : (($content['hero']['headline'] ?? null) ?: ($fallback ?: 'Compliance support')));
        $value = trim(strip_tags((string) $value));

        return mb_strtoupper(mb_substr($value, 0, 1)).mb_substr($value, 1);
    }

    private static ?\WeakReference $request = null;

    private static array $cache = [];

    /** Avoid repeating the same queries while the editor renders its fields. */
    private static function remember(string $key, \Closure $load): array
    {
        $request = request();
        if (self::$request?->get() !== $request) {
            self::$request = \WeakReference::create($request);
            self::$cache = [];
        }
        if (! array_key_exists($key, self::$cache)) {
            self::$cache[$key] = $load();
        }

        return self::$cache[$key];
    }

    /** Published landing pages, including the designs that the website also provides itself. */
    public static function pages(): array
    {
        return self::remember('pages', fn () => self::loadPages());
    }

    private static function loadPages(): array
    {
        $out = [];
        foreach (LandingPage::published()->orderBy('id')->get(['id', 'title', 'path', 'content']) as $page) {
            $content = is_array($page->content) ? $page->content : [];
            $out[$page->path] = ['path' => $page->path, 'content' => $content, 'name' => self::name($page->path, $content, $page->title)];
        }
        foreach (LandingDuplicate::FALLBACKS as $path) {
            if (! isset($out[$path])) {
                $out[$path] = ['path' => $path, 'content' => [], 'name' => self::name($path, [])];
            }
        }

        return $out;
    }

    public static function options(?string $current = null): array
    {
        return self::remember('options:'.$current, fn () => self::loadOptions($current));
    }

    private static function loadOptions(?string $current = null): array
    {
        $landings = [];
        foreach (self::pages() as $page) {
            $href = self::url($page['path']);
            if ($current !== null && $href === self::url($current)) {
                continue;
            }
            if (! preg_match('/\bFMCS\b|foreign manufacturers? certification scheme/i', $page['name'].' '.$href)) {
                $landings[$href] = $page['name'].' — '.$href;
            }
        }
        natcasesort($landings);

        $services = [];
        foreach (Service::published()->orderBy('title')->get(['id', 'path', 'title']) as $service) {
            $href = $service->url();
            if (! isset($landings[$href]) && ! preg_match('/\bFMCS\b|foreign manufacturers? certification scheme/i', $service->title.' '.$href)) {
                $services[$href] = $service->title.' — '.$href;
            }
        }

        return array_filter([
            'Landing pages' => $landings,
            'Website services' => $services,
        ]);
    }

    /** Automatic related services for the page currently open in the editor. */
    public static function automatic(LivewireComponent $livewire): array
    {
        $path = LandingEditor::path($livewire);
        $content = (array) data_get($livewire, 'data.content', []);
        if (empty($content['experience']['duplicate']) && isset($livewire->record) && $livewire->record instanceof LandingPage) {
            $duplicate = $livewire->record->content['experience']['duplicate'] ?? null;
            if ($duplicate) {
                $content['experience']['duplicate'] = $duplicate;
            }
        }
        $source = LandingDuplicate::sourcePath($path, $content);
        $defaults = self::defaults();
        $pages = self::pages();
        $group = self::group($path, $content);
        $category = trim((string) ($content['experience']['duplicate']['category'] ?? ''));
        $changed = $category !== '' && LandingShowcase::categoryChanged($source, $category);
        $preferred = (! $changed ? ($defaults['related'][$path] ?? $defaults['related'][$source] ?? null) : null)
            ?? ($defaults['groups'][$group] ?? []);

        $candidates = [];
        foreach ($preferred as $candidate) {
            foreach ($pages as $page) {
                if ($page['path'] === $candidate || self::url($page['path']) === '/'.$candidate) {
                    $candidates[] = $page;
                    break;
                }
            }
        }
        foreach (self::RELATED[$group] ?? [] as $relatedGroup) {
            foreach ($pages as $page) {
                if (self::group($page['path'], $page['content']) === $relatedGroup) {
                    $candidates[] = $page;
                }
            }
        }

        $directory = (array) ($content['experience']['directory'] ?? []);
        $limit = (int) ($directory['limit'] ?? 6);
        if ($limit < 1 || $limit > 24) {
            $limit = 6;
        }
        $hidden = array_map(fn ($v) => mb_strtolower(trim((string) $v)), array_filter((array) ($directory['hidden_pages'] ?? []), 'is_string'));
        $urls = [self::url($path), '/'.$path];
        $names = [mb_strtolower(self::name($path, $content))];
        $out = [];
        foreach ($candidates as $page) {
            if (count($out) >= $limit) {
                break;
            }
            $href = self::url($page['path']);
            $name = $page['name'];
            if (in_array($href, $urls, true) || in_array(mb_strtolower($name), $names, true)) {
                continue;
            }
            if (preg_match('/\bFMCS\b|foreign manufacturers? certification scheme/i', $href.' '.$name)) {
                continue;
            }
            if (array_intersect(array_map('mb_strtolower', [$href, '/'.$page['path'], $name]), $hidden)) {
                continue;
            }
            $urls[] = $href;
            $names[] = mb_strtolower($name);
            $out[] = ['href' => $href, 'title' => null, 'text' => null, 'name' => $name];
        }

        return $out;
    }

    public static function categoryChanged(string $source, string $category): bool
    {
        $topics = [
            'epr' => '/\bepr\b|extended producer/i',
            'bis' => '/\bbis\b|\bisi\b|\bcrs\b/i',
            'imei' => '/\bimei\b|\bicdr\b/i',
            'iso' => '/\biso\b/i',
            'food' => '/food packaging|migration test/i',
            'gmark' => '/\bg ?mark\b|\bgcc\b|\bgulf\b/i',
            'ip' => '/\bingress\b|\bip ?(?:testing|rating|code|x?\d{1,2}k?)\b|\bwaterproof\b|\bdustproof\b/i',
            'lm79' => '/\blm ?79\b|\blight(?:s|ing)?\b|\blamps?\b|\bluminaires?\b|\bleds?\b|photometric/i',
            'un38' => '/\bun ?38 ?3\b|\blithium\b|\bbatter(?:y|ies)\b/i',
            'legal' => '/legal metrology|\blmpc\b|packaged commodities/i',
            'nutrition' => '/nutrition/i',
            'saber' => '/\bsaber\b|\bsaso\b|\bsaudi\b/i',
            'soncap' => '/\bsoncap\b|\bnigeria\b/i',
            'emc' => '/\bemi\b|\bemc\b|electromagnetic/i',
            'msds' => '/\bmsds\b|\bsds\b|safety data/i',
            'wpc' => '/\bwpc\b|\bwireless\b/i',
        ];
        $sourceValue = mb_strtolower(str_replace(['-', '_', '/'], ' ', $source));
        $value = mb_strtolower(str_replace(['-', '_', '/'], ' ', $category));
        $p = preg_replace('#^lp/#', '', mb_strtolower($source));
        $original = 'generic';
        if (str_starts_with($p, 'bis-')) {
            $original = 'bis';
        } elseif (LandingEditor::isLm79($source)) {
            $original = 'lm79';
        } elseif (LandingEditor::isUn38($source)) {
            $original = 'un38';
        } else {
            foreach ([
                'epr' => ['epr'], 'imei' => ['imei'], 'iso' => ['iso-certification'],
                'food' => ['food-packaging'], 'gmark' => ['g-mark'], 'ip' => ['ingress-protection'],
                'legal' => ['legal-metrology', 'lmpc'], 'nutrition' => ['nutrition'],
                'saber' => ['saber'], 'soncap' => ['soncap'],
            ] as $key => $parts) {
                foreach ($parts as $part) {
                    if (str_contains($p, $part)) {
                        $original = $key;
                        break 2;
                    }
                }
            }
        }
        if ($original === 'generic') {
            foreach (['emc', 'msds', 'wpc'] as $key) {
                if (preg_match($topics[$key], $sourceValue)) {
                    $original = $key;
                    break;
                }
            }
        }

        return ! isset($topics[$original]) || ! preg_match($topics[$original], $value);
    }
}
