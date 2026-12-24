<?php

namespace App\Support;

use Illuminate\Support\Str;

/** Section order, header names and extra blocks for one ad landing page. */
class LandingLayout
{
    /** Built-in sections, in the order a page uses until an editor rearranges them. */
    public const SECTIONS = [
        'trust' => 'Trust strip (numbers and logos)',
        'finder' => 'BIS fee finder',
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
    public static function forForm(?array $content): array
    {
        $content ??= [];
        $rows = filled($content['layout'] ?? null)
            ? array_values($content['layout'])
            : collect(array_keys(self::SECTIONS))
                ->reject(fn (string $type) => self::isRepeatable($type))
                ->map(fn (string $type) => array_filter([
                    'type' => $type,
                    'menu' => self::MENUS[$type] ?? null,
                ]))
                ->values()
                ->all();

        return collect($rows)
            ->map(function ($row) use ($content) {
                if (! is_array($row)) {
                    return null;
                }
                $type = (string) ($row['type'] ?? '');
                $row['enabled'] = ($row['enabled'] ?? true) !== false && ($row['enabled'] ?? true) !== 0 && ($row['enabled'] ?? true) !== '0';
                $heading = trim((string) ($row['heading'] ?? ''));
                if ($heading === '') {
                    $heading = (string) (self::headingFrom($type, $content, $row) ?? '');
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

        if (! isset($content['layout']) || ! is_array($content['layout'])) {
            return $content;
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
