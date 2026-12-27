<?php

namespace App\Support;

use App\Filament\Components\LandingExperienceFields;
use App\Models\LandingPage;
use App\Models\Redirect;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class LandingDuplicate
{
    public const FALLBACKS = ['wpc-certification', 'lp/lm79-testing', 'lp/un38-3-testing'];

    public static function sourcePath(?string $path, ?array $content = null): string
    {
        $source = $content['experience']['duplicate']['source_path'] ?? null;

        return is_string($source) && trim($source, '/') !== '' ? trim($source, '/') : trim((string) $path, '/');
    }

    public static function fallback(string $path): ?LandingPage
    {
        if ($existing = LandingPage::where('path', $path)->first()) {
            return $existing;
        }
        if ($path === 'lp/lm79-testing') {
            $content = LandingExperienceFields::lm79Defaults()['content'] ?? [];

            return new LandingPage([
                'title' => 'LM-79 lighting testing',
                'path' => $path,
                'status' => 'draft',
                'indexable' => false,
                'service_path' => \App\Models\Service::where('path', 'services/testing/lm79')->value('path'),
                'content' => $content,
                'seo' => [],
            ]);
        }
        if ($path === 'lp/un38-3-testing') {
            $defaults = LandingExperienceFields::un38Defaults();

            return new LandingPage([
                'title' => 'UN 38.3 battery testing',
                'path' => $path,
                'status' => 'draft',
                'indexable' => false,
                'service_path' => \App\Models\Service::where('path', 'un38-3-testing-and-certification')->value('path'),
                'content' => $defaults['content'] ?? [],
                'seo' => $defaults['seo'] ?? [],
            ]);
        }
        if ($path === 'wpc-certification') {
            return new LandingPage([
                'title' => 'WPC certification',
                'path' => $path,
                'status' => 'draft',
                'indexable' => false,
                'service_path' => \App\Models\Service::where('path', 'certification/india/wpc-eta-approval')->value('path'),
                'content' => self::wpcContent(),
                'seo' => [],
            ]);
        }

        return null;
    }

    public static function wpcContent(): array
    {
        $hero = LandingEditor::catalog('wpc-certification')['current']['hero'] ?? [];

        return [
            'hero' => [
                'headline' => $hero['headline'] ?? 'One WPC Declaration, Based on the Right RF Report',
                'subheadline' => $hero['subheadline'] ?? 'For eligible wireless products, WPC ETA is made once through a self-declaration. We check your RF report from an accredited laboratory, identify the correct GSR number for each frequency and prepare your declaration.',
            ],
        ];
    }

    public static function pathTaken(string $path): bool
    {
        $path = trim($path, '/');
        if (LandingPage::pathTaken($path) || in_array($path, [...self::FALLBACKS, 'emi-emc-testing', 'equipment'], true)
            || str_starts_with($path, 'equipment/')) {
            return true;
        }

        return Redirect::where('from_path', '/'.$path)->where('is_active', true)->exists();
    }

    public static function suggestPath(string $category): string
    {
        $slug = trim(substr(Str::slug($category), 0, 100), '-');
        $base = 'lp/'.($slug !== '' ? $slug : 'new-category');
        $path = $base;
        for ($i = 2; self::pathTaken($path); $i++) {
            $path = $base.'-'.$i;
        }

        return $path;
    }

    public static function replace(string $value, string $original, string $replacement): string
    {
        if ($original === '') {
            return $value;
        }
        $pattern = self::pattern($original);
        $protected = $replacement !== '' && mb_stripos($replacement, $original) !== false;
        $regex = $protected
            ? '/(?<keep>'.preg_quote($replacement, '/').')|(?:'.$pattern.')/iu'
            : '/'.$pattern.'/iu';

        return preg_replace_callback($regex, function (array $m) use ($replacement, $protected): string {
            return $protected && ($m['keep'] ?? '') !== '' ? $m[0] : $replacement;
        }, $value) ?? $value;
    }

    private static function pattern(string $original): string
    {
        $start = preg_match('/^[\p{L}\p{N}_]/u', $original) ? '(?<![\p{L}\p{N}_])' : '';
        $end = preg_match('/[\p{L}\p{N}_]$/u', $original) ? '(?![\p{L}\p{N}_])' : '';

        return $start.preg_quote($original, '/').$end;
    }

    public static function create(LandingPage $source, array $data): LandingPage
    {
        return DB::transaction(function () use ($source, $data): LandingPage {
            if ($source->exists) {
                $source = LandingPage::whereKey($source->getKey())->lockForUpdate()->firstOrFail();
            }
            $category = trim((string) ($data['category'] ?? ''));
            $path = trim((string) ($data['path'] ?? ''), '/');
            if ($path === '') {
                $path = self::suggestPath($category);
            }
            if (! preg_match('/^[a-z0-9]+(?:[-\/][a-z0-9]+)*$/', $path) || strlen($path) > 120) {
                throw ValidationException::withMessages(['path' => 'Use lowercase letters, numbers, hyphens and slashes only.']);
            }
            if (self::pathTaken($path)) {
                throw ValidationException::withMessages(['path' => 'Another page already uses this URL.']);
            }

            $content = $source->content ?? [];
            $originalPath = self::sourcePath($source->path, $content);
            $content = LandingExtraSections::migrate($content, $source->path);
            $content = LandingDedicatedContent::migrate($source->path, $content);
            $sourceCustomOrder = LandingLayout::hasCustomOrder($content, $source->path);
            if (($data['design'] ?? 'same') === 'unified' && LandingEditor::isDedicated($source->path, $content)) {
                $content = LandingDedicatedContent::convert(
                    $content,
                    $source->path,
                    LandingDedicatedContent::effectiveFields($source->path, $content),
                );
            }
            $headline = trim((string) ($data['headline'] ?? '')) ?: $category;
            $intro = trim((string) ($data['subheadline'] ?? ''));
            $find = trim((string) ($data['find'] ?? ''));
            $replacement = trim((string) ($data['replace'] ?? ''));
            if ($find !== '' && $replacement === '') {
                $replacement = $category;
            }

            $previous = $content['experience']['duplicate'] ?? [];
            $replacements = array_values((array) ($previous['replacements'] ?? []));

            $content = self::adapt($content, $source->path, $path, $find, $replacement);
            if ($find !== '') {
                $replacements[] = ['original' => $find, 'replacement' => $replacement];
            }

            $content['hero'] = is_array($content['hero'] ?? null) ? $content['hero'] : [];
            $content['hero']['headline'] = $headline;
            if ($intro !== '') {
                $content['hero']['subheadline'] = $intro;
            }
            if (! empty($content['hero']['certification'])) {
                $content['hero']['certification'] = $category;
            }

            $content['experience'] = is_array($content['experience'] ?? null) ? $content['experience'] : [];
            $e = &$content['experience'];
            $e['template'] = ($data['design'] ?? 'same') === 'unified'
                ? 'unified'
                : ($e['template'] ?? 'auto');
            if (($data['design'] ?? 'same') === 'unified' && ($source->content['experience']['template'] ?? 'auto') === 'previous') {
                // Keep the copied sections and add the interactive sections of the shared design.
                unset($content['interactive_layout']);
            }
            $e['hero_eyebrow'] = $category;
            $e['duplicate'] = [
                'source_path' => $originalPath,
                'copied_from' => $source->path,
                'category' => $category,
                'replacements' => $replacements,
            ];
            if ($intro !== '') {
                $e['duplicate']['subheadline'] = $intro;
            } elseif (isset($previous['subheadline']) && is_string($previous['subheadline'])
                && $previous['subheadline'] === ($source->content['hero']['subheadline'] ?? null)) {
                $e['duplicate']['subheadline'] = $content['hero']['subheadline'] ?? $previous['subheadline'];
            }
            if (! empty($content['layout']) && is_array($content['layout'])) {
                $e['custom_order'] = $sourceCustomOrder;
                if (! $sourceCustomOrder && ($data['design'] ?? 'same') === 'unified') {
                    $target = $content;
                    $target['experience']['duplicate'] = $e['duplicate'];
                    $content['layout'] = array_values(LandingLayout::sortDefault($content['layout'], $source->path, $target));
                }
            }
            $edited = array_values((array) ($e['edited_fields'] ?? []));
            $edited[] = 'hero.headline';
            $edited[] = 'experience.hero_eyebrow';
            if ($intro !== '') {
                $edited[] = 'hero.subheadline';
            }
            $e['edited_fields'] = array_values(array_unique($edited));

            // An earlier correction to the main headline must not hide the new category's headline.
            if (! empty($e['corrections']) && is_array($e['corrections'])) {
                $headlines = array_filter([
                    $source->content['hero']['headline'] ?? null,
                    ...self::dedicatedHeadlines($originalPath),
                ]);
                $e['corrections'] = array_values(array_filter($e['corrections'], function ($rule) use ($headlines, $intro): bool {
                    if (! is_array($rule)) {
                        return false;
                    }
                    $scope = $rule['scope'] ?? '';
                    if (($rule['mode'] ?? 'exact') !== 'partial' && in_array($scope, ['', null, 'landing-hero'], true)) {
                        if (in_array($rule['original'] ?? '', $headlines, true) || in_array($rule['replacement'] ?? '', $headlines, true)) {
                            return false;
                        }
                    }

                    return true;
                }));
            }
            unset($e);

            $seo = $source->seo ?? [];
            foreach (['canonical', 'title', 'description', 'keyword', 'og_title', 'og_description', 'schema', 'schema_mode', 'robots'] as $key) {
                unset($seo[$key]);
            }
            $seo['title'] = mb_strlen($headline.' | Instacertify') <= 70 ? $headline.' | Instacertify' : Str::limit($headline, 70, '');
            $seo['keyword'] = $category;
            $description = trim(strip_tags((string) ($content['hero']['subheadline'] ?? '')));
            if ($description === '' || preg_match('/(?:₹|\bRs\.?|\bINR|\$|€|£)\s*\d|\bFMCS\b/iu', $description)) {
                $description = "Get help with {$category}. Share your product details and our team will explain the requirements, documents and next steps.";
            }
            $seo['description'] = Str::limit($description, 160, '');

            $service = array_key_exists('service_path', $data) ? ($data['service_path'] ?: null) : $source->service_path;

            return LandingPage::create([
                'title' => $category,
                'path' => $path,
                'status' => 'draft',
                'published_at' => null,
                'indexable' => false,
                'service_path' => $service,
                'content' => $content,
                'seo' => $seo,
            ]);
        });
    }

    public static function dedicatedHeadlines(string $path): array
    {
        $p = preg_replace('#^lp/#', '', $path);
        $headlines = match ($p) {
            'emi-emc-testing', 'emi-emc-testingi' => ['EMI/EMC Testing Services in India'],
            'msds-for-amazon' => ['MSDS / SDS for Amazon & Flipkart Sellers'],
            'msds-for-export' => ['MSDS / SDS for Export & Shipping'],
            'msds-certification', 'msds-authoring' => ['MSDS & SDS Authoring Services'],
            'lmpc-certificate' => ['LMPC Certificate for Importers, Manufacturers & Packers'],
            'wpc-certification' => ['One WPC Declaration, Based on the Right RF Report', 'WPC Certification Made Faster and Easier'],
            default => [],
        };
        $current = LandingEditor::catalog($path)['current']['hero']['headline'] ?? null;
        if (filled($current)) {
            $headlines[] = $current;
        }

        return array_values(array_unique($headlines));
    }

    private static function adapt(array $content, string $from, string $to, string $find, string $replacement): array
    {
        $skip = [
            'image', 'iconImage', 'backdrop', 'url', 'id', 'type', 'icon', 'template', 'scope', 'mode',
            'position', 'hidden_sections', 'hidden_elements', 'section_order', 'duplicate', 'edited_fields', 'posts', 'schemes',
            'legacy_fields', 'visibility_changes', 'menu_changes', 'expanded_sections',
            'types', 'category', 'key', 'tool', 'style', 'rating', 'code', 'item_id', 'device', 'radios',
        ];
        $walk = function ($value, string $key = '') use (&$walk, $from, $to, $find, $replacement, $skip) {
            if (in_array($key, $skip, true)) {
                return $value;
            }
            if (is_array($value)) {
                foreach ($value as $k => $child) {
                    $value[$k] = $walk($child, is_string($k) ? $k : $key);
                }

                return $value;
            }
            if (! is_string($value)) {
                return $value;
            }
            foreach (['/'.$from, 'https://instacertify.com/'.$from, 'https://www.instacertify.com/'.$from] as $old) {
                if ($value === $old || str_starts_with($value, $old.'#') || str_starts_with($value, $old.'?')) {
                    $suffix = substr($value, strlen($old));

                    return substr($old, 0, strlen($old) - strlen($from)).$to.$suffix;
                }
            }
            if (in_array($key, ['link', 'href', 'original_alt'], true) && $key !== 'original_alt') {
                return $value;
            }
            if ($find === '' || preg_match('#^(?:https?://|/|mailto:|tel:|\#)#i', $value)) {
                return $value;
            }

            return self::replace($value, $find, $replacement);
        };

        return $walk($content);
    }
}
