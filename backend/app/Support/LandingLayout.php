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
    ];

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

    /** The section list shown in the editor when the page has never been rearranged. */
    public static function forForm(?array $content): array
    {
        $content ??= [];
        if (filled($content['layout'] ?? null)) {
            return array_values($content['layout']);
        }

        return collect(array_keys(self::SECTIONS))
            ->reject(fn (string $type) => $type === 'block')
            ->map(fn (string $type) => array_filter([
                'type' => $type,
                'menu' => self::MENUS[$type] ?? null,
            ]))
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
            if ($type !== 'block') {
                if (isset($seen[$type])) {
                    continue;
                }
                $seen[$type] = true;
            }
            $item = ['type' => $type];
            $menu = trim((string) ($row['menu'] ?? ''));
            if ($menu !== '') {
                $item['menu'] = $menu;
            }
            if ($type === 'block') {
                $item['id'] = filled($row['id'] ?? null) ? (string) $row['id'] : Str::lower(Str::random(8));
                foreach (['heading', 'text', 'image', 'image_alt', 'image_caption', 'image_align', 'image_size', 'image_focus'] as $key) {
                    if (filled($row[$key] ?? null)) {
                        $item[$key] = $row[$key];
                    }
                }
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
            $layout[] = $item;
        }
        $content['layout'] = $layout;

        return $content;
    }
}
