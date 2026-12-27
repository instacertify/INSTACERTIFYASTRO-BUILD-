<?php

namespace App\Support;

use Illuminate\Support\Str;

/** Section order, header names and extra blocks for one ad landing page. */
class LandingLayout
{
    /** Built-in sections, in the order a page uses until an editor rearranges them. */
    public const SECTIONS = [
        'trust' => 'Trust strip (numbers and logos)',
        'planner' => 'Service overview',
        'finder' => 'Understanding BIS costs',
        'explorer' => 'Service details',
        'intro' => 'About the service',
        'scope' => 'Scope of services',
        'options' => 'Options',
        'compare' => 'Us vs others',
        'steps' => 'How it works',
        'work' => 'Photos of our work',
        'video' => 'Video',
        'reviews' => 'Reviews',
        'benefits' => 'Why choose us',
        'checklist' => 'Documents',
        'library' => 'Further reading',
        'related' => 'Keywords',
        'faqs' => 'FAQ',
        'offices' => 'Our offices',
        'closing' => 'Closing band',
        'block' => 'Text and photo',
        'tiles' => 'Image tiles',
        'gallery' => 'Photo gallery',
        'features' => 'Feature cards',
        'cta' => 'Quote band',
    ];

    public const UNIFIED_ORDER = [
        'trust', 'planner', 'finder', 'explorer', 'intro', 'options', 'scope', 'steps', 'checklist',
        'compare', 'benefits', 'work', 'video', 'library', 'related', 'reviews', 'faqs', 'offices', 'closing',
    ];

    public const ANCHORS = [
        'trust' => 'trust', 'planner' => 'compliance-planner', 'explorer' => 'service-explorer', 'library' => 'knowledge-library',
        'finder' => 'bis-fees', 'intro' => 'about', 'options' => 'options', 'compare' => 'compare', 'steps' => 'how-it-works',
        'scope' => 'scope', 'work' => 'work', 'video' => 'video', 'reviews' => 'reviews', 'benefits' => 'why-us', 'checklist' => 'documents',
        'related' => 'products', 'faqs' => 'faq', 'offices' => 'offices', 'closing' => 'closing',
    ];

    /** Extra sections an editor can add more than once. */
    public const REPEATABLE = ['block', 'tiles', 'gallery', 'features', 'cta'];

    /** Header names used today. Other sections stay out of the header until an editor names them. */
    public const MENUS = [
        'finder' => 'Fees',
        'options' => 'Options',
        'steps' => 'Process',
        'reviews' => 'Reviews',
        'checklist' => 'Documents',
        'faqs' => 'FAQs',
        'offices' => 'Offices',
    ];

    /** Headings shown on the website until an editor writes their own. */
    public const HEADINGS = [
        'finder' => 'Check the BIS fee for your product',
        'intro' => 'About the service',
        'scope' => 'What we handle',
        'options' => 'Which option do you need?',
        'compare' => 'What we do differently',
        'steps' => 'How it works',
        'work' => 'Recent work by our team',
        'video' => 'See how it works',
        'reviews' => 'What clients say',
        'benefits' => 'Why choose Instacertify',
        'checklist' => 'What you’ll need to send us',
        'related' => 'Related products',
        'faqs' => 'Common questions',
        'offices' => 'Our offices',
        'closing' => 'Start with a free check',
    ];

    public static function isRepeatable(string $type): bool
    {
        return in_array($type, self::REPEATABLE, true);
    }

    /** The section list shown in the editor when the page has never been rearranged. */
    public static function forForm(?array $content, ?string $path = null): array
    {
        $content ??= [];
        $previous = ($content['experience']['template'] ?? 'auto') === 'previous';
        $defaults = $previous
            ? array_values(array_filter(array_keys(self::SECTIONS), fn ($type) => ! self::isRepeatable($type) && ! in_array($type, ['planner', 'explorer', 'library'], true)))
            : self::UNIFIED_ORDER;
        $menus = $previous ? self::MENUS : [
            'planner' => 'Overview', 'explorer' => 'Service details', 'steps' => 'Process', 'checklist' => 'Documents', 'faqs' => 'FAQs',
        ];
        $sourcePath = LandingDuplicate::sourcePath($path, $content);
        if (str_contains(strtolower((string) $sourcePath), 'ingress-protection') && in_array($content['experience']['template'] ?? 'auto', ['auto', ''], true)) {
            $defaults = ['trust', 'explorer', ...array_values(array_diff(self::UNIFIED_ORDER, ['trust', 'explorer']))];
            $menus = ['explorer' => 'IP ratings', 'steps' => 'Process', 'checklist' => 'Documents', 'faqs' => 'FAQs'];
        }
        if (LandingEditor::isLm79($sourcePath) && in_array($content['experience']['template'] ?? 'auto', ['auto', ''], true)) {
            $defaults = ['trust', 'explorer', ...array_values(array_diff(self::UNIFIED_ORDER, ['trust', 'explorer']))];
            $menus = ['explorer' => 'LM-79 tests', 'steps' => 'Process', 'checklist' => 'Documents', 'faqs' => 'FAQs'];
        }
        if (LandingEditor::isUn38($sourcePath) && in_array($content['experience']['template'] ?? 'auto', ['auto', ''], true)) {
            $defaults = ['trust', 'explorer', ...array_values(array_diff(self::UNIFIED_ORDER, ['trust', 'explorer']))];
            $menus = ['explorer' => 'UN 38.3 tests', 'steps' => 'Process', 'checklist' => 'Documents', 'faqs' => 'FAQs'];
        }
        $rows = filled($content['layout'] ?? null)
            ? array_values($content['layout'])
            : array_map(fn (string $type) => array_filter([
                'type' => $type,
                'menu' => $menus[$type] ?? null,
            ]), $defaults);

        if (! $previous && filled($content['layout'] ?? null) && empty($content['interactive_layout'])) {
            $index = function (array $types) use (&$rows) {
                return collect($rows)->search(fn ($r) => is_array($r) && in_array($r['type'] ?? null, $types, true));
            };
            foreach (['planner', 'explorer', 'library'] as $type) {
                if ($index([$type]) !== false) {
                    continue;
                }
                if ($type === 'library') {
                    $at = $index(['faqs', 'closing']);
                    $at = $at === false ? count($rows) : $at;
                } else {
                    $at = $index([$type === 'planner' ? 'trust' : 'planner']);
                    $at = $at === false ? 0 : $at + 1;
                }
                array_splice($rows, $at, 0, [array_filter(['type' => $type, 'menu' => $menus[$type] ?? null])]);
            }
        }

        $dedicated = LandingEditor::isDedicated($path, $content);
        // Show the same default order that visitors see on the website.
        if (! self::hasCustomOrder(array_merge($content, ['layout' => $rows]), $path)) {
            $rows = array_values(self::sortDefault($rows, (string) $path, $content));
        }
        $customMenu = in_array('layout.menu', (array) ($content['experience']['edited_fields'] ?? []), true);

        return collect($rows)
            ->map(function ($row) use ($content, $dedicated, $customMenu) {
                if (! is_array($row)) {
                    return null;
                }
                $type = (string) ($row['type'] ?? '');
                if (! $customMenu) {
                    if ($type === 'planner' && ($row['menu'] ?? '') === 'Your plan') {
                        $row['menu'] = 'Overview';
                    } elseif ($type === 'explorer' && ($row['menu'] ?? '') === 'Explore') {
                        $row['menu'] = 'Service details';
                    }
                }
                $row['enabled'] = ($row['enabled'] ?? true) !== false && ($row['enabled'] ?? true) !== 0 && ($row['enabled'] ?? true) !== '0';
                $heading = trim((string) ($row['heading'] ?? ''));
                if ($heading === '') {
                    if ($dedicated && ! self::isRepeatable($type)) {
                        $section = $content[$type] ?? null;
                        $heading = is_array($section) ? trim((string) ($section['heading'] ?? '')) : '';
                    } else {
                        $heading = (string) (self::headingFrom($type, $content, $row) ?? '');
                    }
                }
                if ($heading !== '') {
                    $row['heading'] = $heading;
                }

                return $row;
            })
            ->filter()
            ->values()
            ->all();
    }

    public static function rowKey(array $row): string
    {
        $type = (string) ($row['type'] ?? '');

        return self::isRepeatable($type) ? $type.'-'.($row['id'] ?? '') : $type;
    }

    public static function enabled(array $row): bool
    {
        $enabled = $row['enabled'] ?? true;

        return $enabled !== false && $enabled !== 0 && $enabled !== '0';
    }

    /** Whether the relative order of sections present in both lists changed. */
    public static function reordered(array $before, array $after, bool $includeBlocks = true): bool
    {
        $keys = function (array $rows) use ($includeBlocks): array {
            $out = [];
            foreach ($rows as $row) {
                if (! is_array($row)) {
                    continue;
                }
                if (! $includeBlocks && self::isRepeatable((string) ($row['type'] ?? ''))) {
                    continue;
                }
                $out[] = self::rowKey($row);
            }

            return array_values(array_unique($out));
        };
        $a = $keys($before);
        $b = $keys($after);

        return array_values(array_intersect($a, $b)) !== array_values(array_intersect($b, $a));
    }

    /** Whether visitors see an order chosen by the editor. */
    public static function hasCustomOrder(array $content, ?string $path): bool
    {
        $e = (array) ($content['experience'] ?? []);
        $layout = array_values(array_filter((array) ($content['layout'] ?? []), 'is_array'));
        if (! $layout) {
            return false;
        }
        if (array_key_exists('custom_order', $e) && $e['custom_order'] !== null && $e['custom_order'] !== '') {
            return filter_var($e['custom_order'], FILTER_VALIDATE_BOOLEAN);
        }
        if (in_array('layout.order', (array) ($e['edited_fields'] ?? []), true)) {
            return true;
        }
        if (LandingEditor::isDedicated($path, $content)) {
            return false;
        }

        $source = LandingDuplicate::sourcePath($path, $content);
        $template = $e['template'] ?? 'auto';
        $actual = array_values(array_filter(array_map(fn ($r) => (string) ($r['type'] ?? ''), $layout),
            fn ($type) => ! self::isRepeatable($type)));
        $expected = self::defaultOrder($source, $template);
        $subsequence = function (array $expected) use ($actual): bool {
            $i = 0;
            foreach ($expected as $type) {
                if (($actual[$i] ?? null) === $type) {
                    $i++;
                }
            }

            return $i === count($actual);
        };
        if ($subsequence($expected)) {
            return false;
        }
        // The editor shows the service introduction first in the default layout.
        $informative = ['intro', ...array_values(array_diff($expected, ['intro']))];
        if ($subsequence($informative)) {
            return false;
        }
        $testing = in_array($template, ['auto', '', null], true) && str_contains(strtolower($source), 'ingress-protection');
        if ($testing && $subsequence(self::UNIFIED_ORDER)) {
            return false;
        }

        return true;
    }

    public static function defaultOrder(?string $path, ?string $template): array
    {
        if ($template === 'previous') {
            return array_values(array_filter(array_keys(self::SECTIONS),
                fn ($type) => ! self::isRepeatable($type) && ! in_array($type, ['planner', 'explorer', 'library'], true)));
        }
        $source = strtolower((string) $path);
        if (in_array($template, ['auto', '', null], true)
            && (str_contains($source, 'ingress-protection') || LandingEditor::isLm79($path) || LandingEditor::isUn38($path))) {
            return ['trust', 'explorer', ...array_values(array_diff(self::UNIFIED_ORDER, ['trust', 'explorer']))];
        }

        return self::UNIFIED_ORDER;
    }

    /** Sort saved rows into a design's default order, keeping added blocks beside the preceding section. */
    public static function sortDefault(array $rows, string $path, array $content): array
    {
        $order = self::defaultOrder(LandingDuplicate::sourcePath($path, $content), $content['experience']['template'] ?? 'auto');
        $order = ['intro', ...array_values(array_diff($order, ['intro']))];
        $groups = [];
        foreach ($rows as $key => $row) {
            if (! is_array($row)) {
                continue;
            }
            $type = (string) ($row['type'] ?? '');
            $rank = array_search($type, $order, true);
            if ($rank !== false || $groups === []) {
                $groups[] = ['rank' => $rank === false ? -1 : $rank, 'rows' => [$key => $row]];
            } else {
                $groups[count($groups) - 1]['rows'][$key] = $row;
            }
        }
        usort($groups, fn ($a, $b) => $a['rank'] <=> $b['rank']);
        $out = [];
        foreach ($groups as $group) {
            foreach ($group['rows'] as $key => $row) {
                // Preserve Filament's repeater keys.
                if (is_string($key)) {
                    $out[$key] = $row;
                } else {
                    $out[] = $row;
                }
            }
        }

        return $out;
    }

    /** Add interactive sections to a layout saved before those sections were introduced. */
    public static function addInteractive(array $rows, string $path, array $content): array
    {
        $rows = array_values($rows);
        $source = LandingDuplicate::sourcePath($path, $content);
        $template = $content['experience']['template'] ?? 'auto';
        $menus = ['planner' => 'Overview', 'explorer' => 'Service details'];
        if (in_array($template, ['auto', ''], true)) {
            if (str_contains(strtolower($source), 'ingress-protection')) {
                $menus = ['explorer' => 'IP ratings'];
            } elseif (LandingEditor::isLm79($source)) {
                $menus = ['explorer' => 'LM-79 tests'];
            } elseif (LandingEditor::isUn38($source)) {
                $menus = ['explorer' => 'UN 38.3 tests'];
            }
        }
        $index = function (array $types) use (&$rows) {
            foreach ($rows as $i => $r) {
                if (is_array($r) && in_array($r['type'] ?? null, $types, true)) {
                    return $i;
                }
            }

            return false;
        };
        foreach (['planner', 'explorer', 'library'] as $type) {
            if ($index([$type]) !== false) {
                continue;
            }
            if ($type === 'library') {
                $at = $index(['faqs', 'closing']);
                $at = $at === false ? count($rows) : $at;
            } else {
                $at = $index([$type === 'planner' ? 'trust' : 'planner']);
                $at = $at === false ? 0 : $at + 1;
            }
            array_splice($rows, $at, 0, [array_filter(['type' => $type, 'menu' => $menus[$type] ?? null, 'enabled' => true])]);
        }

        return $rows;
    }

    /** The specialized settings that control the main explorer on testing pages. */
    public static function specializedHeading(?string $path, array $content): ?string
    {
        $template = $content['experience']['template'] ?? 'auto';
        if (! in_array($template, ['auto', '', null], true)) {
            return null;
        }
        $source = LandingDuplicate::sourcePath($path, $content);
        if (str_contains(strtolower($source), 'ingress-protection')) {
            return 'experience.ip.ratings_heading';
        }
        if (LandingEditor::isLm79($source)) {
            return 'experience.lm79.ratings_heading';
        }
        if (LandingEditor::isUn38($source)) {
            return 'experience.un38.heading';
        }

        return null;
    }

    /** A page on this site, a jump on the same page, or a full https:// address. */
    public static function safeHref(mixed $href): ?string
    {
        $href = trim((string) $href);
        if ($href === '') {
            return null;
        }
        if (preg_match('/["\'<>\\\\]/', $href)) {
            return null;
        }
        if ((str_starts_with($href, '/') && ! str_starts_with($href, '//')) || (str_starts_with($href, '#') && strlen($href) > 1) || str_starts_with($href, 'https://')) {
            return $href;
        }

        return null;
    }

    /** Old pages store keywords as plain text. The editor needs a label and an optional link. */
    public static function keywordsForForm(mixed $keywords): array
    {
        return collect(is_array($keywords) ? $keywords : [])
            ->map(function ($item) {
                if (is_string($item)) {
                    return ['text' => $item, 'href' => null];
                }
                if (! is_array($item)) {
                    return null;
                }

                return ['text' => trim((string) ($item['text'] ?? $item['label'] ?? '')), 'href' => $item['href'] ?? null];
            })
            ->filter(fn ($row) => filled($row['text'] ?? null))
            ->values()
            ->all();
    }

    /** Drops unknown rows, keeps one of each built-in section, and gives every extra block an id. */
    public static function normalize(array $content): array
    {
        if (isset($content['related']['keywords'])) {
            $content['related']['keywords'] = collect(self::keywordsForForm($content['related']['keywords']))
                ->map(function (array $row) {
                    $item = ['text' => $row['text']];
                    if ($href = self::safeHref($row['href'] ?? null)) {
                        $item['href'] = $href;
                    }

                    return $item;
                })
                ->all();
        }

        if (isset($content['related']['additional_products'])) {
            $content['related']['additional_products'] = collect(self::keywordsForForm($content['related']['additional_products']))
                ->map(function (array $row) {
                    $item = ['text' => $row['text']];
                    if ($href = self::safeHref($row['href'] ?? null)) {
                        $item['href'] = $href;
                    }

                    return $item;
                })
                ->values()
                ->all();
        }
        if (isset($content['experience']['directory']['items']) && is_array($content['experience']['directory']['items'])) {
            $items = [];
            foreach ($content['experience']['directory']['items'] as $row) {
                if (! is_array($row)) {
                    continue;
                }
                $href = LandingEditor::safeLink($row['href'] ?? null);
                if (! $href || ! str_starts_with($href, '/') || str_starts_with($href, '//')) {
                    continue;
                }
                $item = ['href' => $href];
                foreach (['title', 'text'] as $field) {
                    if (isset($row[$field]) && is_string($row[$field]) && trim($row[$field]) !== '') {
                        $item[$field] = trim($row[$field]);
                    }
                }
                $items[] = $item;
            }
            $content['experience']['directory']['items'] = $items;
        }

        if (isset($content['options']['items']) && is_array($content['options']['items'])) {
            $content['options']['items'] = collect($content['options']['items'])
                ->map(function ($row) {
                    if (! is_array($row)) {
                        return $row;
                    }
                    if ($link = self::safeHref($row['link'] ?? null)) {
                        $row['link'] = $link;
                    } else {
                        unset($row['link']);
                    }

                    return $row;
                })
                ->all();
        }

        $content = LandingEditor::normalize($content);

        if (! isset($content['layout']) || ! is_array($content['layout'])) {
            return $content;
        }
        if (($content['experience']['template'] ?? 'auto') !== 'previous') {
            // The editor has shown the interactive sections, so a deleted section stays deleted.
            $content['interactive_layout'] = true;
        }

        $seen = [];
        $layout = [];
        foreach ($content['layout'] as $row) {
            if (! is_array($row)) {
                continue;
            }
            $type = (string) ($row['type'] ?? '');
            if (! isset(self::SECTIONS[$type])) {
                continue;
            }
            if (! self::isRepeatable($type)) {
                if (isset($seen[$type])) {
                    continue;
                }
                $seen[$type] = true;
            }
            $item = ['type' => $type];
            if (($row['enabled'] ?? true) === false || ($row['enabled'] ?? true) === 0 || ($row['enabled'] ?? true) === '0') {
                $item['enabled'] = false;
            }
            $menu = trim((string) ($row['menu'] ?? ''));
            if ($menu !== '') {
                $item['menu'] = $menu;
            }
            $heading = trim((string) ($row['heading'] ?? ''));
            if ($heading !== '') {
                $item['heading'] = $heading;
                $content = self::writeHeading($content, $type, $heading);
            }
            if (self::isRepeatable($type)) {
                $item['id'] = filled($row['id'] ?? null) ? (string) $row['id'] : Str::lower(Str::random(8));
            }
            if ($type === 'block' || $type === 'cta') {
                foreach (['text', 'image', 'image_alt', 'image_caption', 'image_align', 'image_size', 'image_focus', 'button'] as $key) {
                    if (filled($row[$key] ?? null)) {
                        $item[$key] = $row[$key];
                    }
                }
                if ($type === 'block') {
                    $side = (string) ($row['image_align'] ?? $row['image_side'] ?? '');
                    $item['image_side'] = in_array($side, ['left', 'center', 'right'], true) ? $side : 'right';
                    $points = array_values(array_filter(array_map(
                        fn ($point) => is_array($point) ? trim((string) ($point['text'] ?? '')) : trim((string) $point),
                        (array) ($row['points'] ?? []),
                    )));
                    if ($points) {
                        $item['points'] = $points;
                    }
                }
            }
            if (in_array($type, ['tiles', 'gallery', 'features'], true)) {
                foreach (['intro', 'image_align', 'image_size', 'image_focus'] as $key) {
                    if (filled($row[$key] ?? null)) {
                        $item[$key] = $row[$key];
                    }
                }
                $items = self::normalizeItems($type, $row['items'] ?? []);
                if ($items) {
                    $item['items'] = $items;
                }
            }
            $layout[] = $item;
        }
        $content['layout'] = $layout;

        return $content;
    }

    private static function headingFrom(string $type, array $content, array $row): ?string
    {
        $fromSection = match ($type) {
            'trust' => $content['trust']['heading'] ?? null,
            'finder' => $content['finder']['heading'] ?? null,
            'intro' => $content['intro']['heading'] ?? null,
            'scope' => $content['scope']['heading'] ?? null,
            'options' => $content['options']['heading'] ?? null,
            'compare' => $content['compare']['heading'] ?? null,
            'steps' => $content['steps']['heading'] ?? null,
            'work' => $content['work']['heading'] ?? null,
            'video' => $content['video']['heading'] ?? null,
            'reviews' => $content['reviews']['heading'] ?? null,
            'benefits' => $content['benefits']['heading'] ?? null,
            'checklist' => $content['checklist']['heading'] ?? null,
            'related' => $content['related']['heading'] ?? null,
            'faqs' => $content['faqs']['heading'] ?? null,
            'offices' => $content['offices']['heading'] ?? null,
            'closing' => $content['closing']['heading'] ?? null,
            default => $row['heading'] ?? null,
        };
        $heading = trim((string) ($fromSection ?? ''));

        return $heading !== '' ? $heading : (self::HEADINGS[$type] ?? null);
    }

    private static function writeHeading(array $content, string $type, string $heading): array
    {
        $key = match ($type) {
            'trust', 'finder', 'intro', 'scope', 'options', 'compare', 'steps', 'work', 'video', 'reviews', 'benefits', 'checklist', 'related', 'faqs', 'offices', 'closing' => $type,
            default => null,
        };
        if ($key === null) {
            return $content;
        }
        $content[$key] = is_array($content[$key] ?? null) ? $content[$key] : [];
        $content[$key]['heading'] = $heading;

        return $content;
    }

    /** @return list<array<string, mixed>> */
    private static function normalizeItems(string $type, mixed $items): array
    {
        return collect(is_array($items) ? $items : [])
            ->map(function ($row) use ($type) {
                if (! is_array($row)) {
                    return null;
                }
                $item = [];
                if ($type === 'gallery') {
                    foreach (['image', 'alt', 'image_alt', 'caption', 'title', 'image_align', 'image_size', 'image_focus'] as $key) {
                        if (filled($row[$key] ?? null)) {
                            $item[$key] = $row[$key];
                        }
                    }
                    if (! filled($item['alt'] ?? null) && filled($item['image_alt'] ?? null)) {
                        $item['alt'] = $item['image_alt'];
                    }
                    if (! filled($item['caption'] ?? null) && filled($item['title'] ?? null)) {
                        $item['caption'] = $item['title'];
                    }

                    return filled($item['image'] ?? null) ? $item : null;
                }
                foreach (['title', 'text', 'image', 'image_alt', 'icon', 'iconImage'] as $key) {
                    if (filled($row[$key] ?? null)) {
                        $item[$key] = is_string($row[$key]) ? trim($row[$key]) : $row[$key];
                    }
                }
                if ($type === 'tiles' && ($href = self::safeHref($row['href'] ?? null))) {
                    $item['href'] = $href;
                }

                return filled($item['title'] ?? null) || filled($item['image'] ?? null) ? $item : null;
            })
            ->filter()
            ->values()
            ->all();
    }
}
