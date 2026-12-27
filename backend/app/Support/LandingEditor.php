<?php

namespace App\Support;

use Illuminate\Support\Str;
use Livewire\Component as LivewireComponent;

class LandingEditor
{
    public const DEDICATED = [
        'emi-emc-testingi', 'emi-emc-testing', 'lp/emi-emc-testing', 'lp/emi-emc-testingi',
        'msds-certification', 'lp/msds-authoring', 'lp/msds-for-amazon', 'lp/msds-for-export',
        'msds-authoring', 'msds-for-amazon', 'msds-for-export',
        'lmpc-certificate', 'lp/lmpc-certificate',
        'wpc-certification', 'lp/wpc-certification',
    ];

    private static ?array $catalog = null;

    public static function isDedicated(?string $path, ?array $content = null): bool
    {
        $template = $content['experience']['template'] ?? 'auto';

        return in_array(LandingDuplicate::sourcePath($path, $content), self::DEDICATED, true)
            && ! in_array($template, ['unified', 'previous'], true);
    }

    public static function source(LivewireComponent $livewire): string
    {
        $content = (array) data_get($livewire, 'data.content', []);
        if (! isset($content['experience']['duplicate']) && isset($livewire->record) && $livewire->record instanceof \App\Models\LandingPage) {
            $saved = $livewire->record->content['experience']['duplicate'] ?? null;
            if ($saved) {
                $content['experience']['duplicate'] = $saved;
            }
        }

        return LandingDuplicate::sourcePath(self::path($livewire), $content);
    }

    public static function isLm79(?string $path): bool
    {
        $path = strtolower(trim((string) $path, '/'));
        $path = preg_replace('#^lp/#', '', $path);

        return (bool) preg_match('/^(lm-?79)(-lighting)?(-testing)?$/', (string) $path);
    }

    public static function isUn38(?string $path): bool
    {
        $path = strtolower(trim((string) $path, '/'));

        return (bool) preg_match('/^lp\/un-?38-?3(?:-battery)?(?:-testing)?$/', $path) || $path === 'un38-3-testing';
    }

    public static function path(LivewireComponent $livewire): string
    {
        $path = data_get($livewire, 'data.path');
        if (blank($path) && isset($livewire->record)) {
            $path = $livewire->record->path ?? '';
        }

        return trim((string) $path, '/');
    }

    public static function catalog(?string $path): array
    {
        if (self::$catalog === null) {
            $file = resource_path('landing-editor/catalog.json');
            self::$catalog = is_file($file) ? (json_decode((string) file_get_contents($file), true) ?: []) : [];
        }
        $path = trim((string) $path, '/');
        $aliases = [
            'emi-emc-testing' => 'lp/emi-emc-testing',
            'emi-emc-testingi' => 'lp/emi-emc-testing',
            'lp/emi-emc-testingi' => 'lp/emi-emc-testing',
            'msds-authoring' => 'lp/msds-authoring',
            'msds-for-amazon' => 'lp/msds-for-amazon',
            'msds-for-export' => 'lp/msds-for-export',
            'lp/lmpc-certificate' => 'lmpc-certificate',
            'lp/wpc-certification' => 'wpc-certification',
        ];
        if (isset(self::$catalog[$path])) {
            return self::$catalog[$path];
        }
        if (self::isLm79($path) && isset(self::$catalog['lp/lm79-testing'])) {
            return self::$catalog['lp/lm79-testing'];
        }
        if (self::isUn38($path) && isset(self::$catalog['lp/un38-3-testing'])) {
            return self::$catalog['lp/un38-3-testing'];
        }
        if (isset($aliases[$path], self::$catalog[$aliases[$path]])) {
            return self::$catalog[$aliases[$path]];
        }

        // Duplicated campaigns start with the same content as their original page.
        $base = preg_replace('/-(?:copy|[a-z0-9]{8})$/', '', $path);
        if ($base !== $path && isset(self::$catalog[$base])) {
            return self::$catalog[$base];
        }

        return ['sections' => [], 'texts' => [], 'images' => [], 'links' => [], 'topic' => []];
    }

    public static function sections(LivewireComponent $livewire): array
    {
        $path = self::source($livewire);
        $content = (array) data_get($livewire, 'data.content', []);
        $catalog = self::catalog($path);
        $out = [];
        if (self::isDedicated($path, $content) || $path === '') {
            foreach ($catalog['sections'] ?? [] as $section) {
                $out[$section['id']] = $section['label'];
            }
        }
        if (self::isDedicated($path, $content)) {
            $edited = (array) ($content['experience']['edited_fields'] ?? []);
            $legacy = LandingDedicatedContent::legacyFields($path, $content);
            $active = array_merge($edited, $legacy);
            // Include content entered in the current form before the page is saved.
            $saved = isset($livewire->record) && $livewire->record instanceof \App\Models\LandingPage
                ? ($livewire->record->content ?? []) : [];
            foreach (['intro', 'scope', 'options', 'compare', 'benefits', 'related', 'finder'] as $type) {
                if (filled($content[$type] ?? null) && ($content[$type] ?? null) != ($saved[$type] ?? null)) {
                    $active[] = $type;
                }
            }
            if (filled($content['work']['photos'] ?? null) && ($content['work']['photos'] ?? null) != ($saved['work']['photos'] ?? null)) {
                $active[] = 'work.photos';
            }
            $added = [
                'intro' => ['intro', filled($content['intro']['text'] ?? null) || filled($content['intro']['why'] ?? null)
                    || filled($content['intro']['products'] ?? null) || filled($content['intro']['authority'] ?? null)],
                'scope' => ['scope', ! empty($content['scope']['items'])],
                'options' => ['options', ! empty($content['options']['items'])],
                'compare' => ['compare', ! empty($content['compare']['good'])],
                'benefits' => ['benefits', ! empty($content['benefits']['items'])],
                'related' => ['related', ! empty($content['related']['keywords'])
                    || (($content['related']['additional_mode'] ?? 'auto') !== 'none' && ! empty($content['related']['additional_products']))],
                'finder' => ['finder', ! empty($content['finder']['enabled'])],
                'video' => [null, filled($content['video']['url'] ?? null)],
                'work' => ['work.photos', ! empty($content['work']['photos'])],
                'trust' => ['stats', ! empty($content['stats'])],
            ];
            foreach ($added as $type => [$field, $hasContent]) {
                $id = LandingLayout::ANCHORS[$type];
                if (array_key_exists($id, $out) || ! $hasContent) {
                    continue;
                }
                if ($field !== null && ! in_array($field, $active, true)) {
                    continue;
                }
                $section = is_array($content[$type] ?? null) ? $content[$type] : [];
                $heading = $section['heading'] ?? null;
                if (blank($heading) && $type === 'video') {
                    $heading = $section['title'] ?? null;
                }
                $out[$id] = filled($heading) ? (string) $heading : (LandingLayout::HEADINGS[$type] ?? LandingLayout::SECTIONS[$type]);
            }
        }
        if (! self::isDedicated($path, $content)) {
            $anchors = LandingLayout::ANCHORS;
            $rows = $content['layout'] ?? [];
            if (! $rows) {
                $rows = array_map(fn ($type) => ['type' => $type], array_keys($anchors));
            }
            $known = collect($catalog['sections'] ?? [])->pluck('label', 'id')->all();
            foreach ($rows as $row) {
                if (! is_array($row)) {
                    continue;
                }
                $type = (string) ($row['type'] ?? '');
                if (LandingLayout::isRepeatable($type)) {
                    if (filled($row['id'] ?? null)) {
                        $out[$type.'-'.$row['id']] = $row['heading'] ?? LandingLayout::SECTIONS[$type];
                    }
                } elseif (isset($anchors[$type])) {
                    $id = $anchors[$type];
                    $out[$id] = filled($row['heading'] ?? null) ? (string) $row['heading'] : ($known[$id] ?? LandingLayout::SECTIONS[$type]);
                }
            }
            if (str_contains(strtolower($path), 'ingress-protection') && ($content['experience']['template'] ?? 'auto') !== 'previous'
                && ($content['experience']['template'] ?? 'auto') !== 'unified') {
                $out['environmental-tests'] = 'Working environments and other tests';
                if (! empty($content['experience']['explorer']['items'])) {
                    $out['ip-custom-explorer'] = $content['experience']['explorer']['heading'] ?? 'Additional topics';
                }
            }
            if (self::isLm79($path) && ! in_array($content['experience']['template'] ?? 'auto', ['previous', 'unified'], true)) {
                $out['environmental-tests'] = 'Lighting products and other tests';
                if (! empty($content['experience']['explorer']['items'])) {
                    $out['ip-custom-explorer'] = $content['experience']['explorer']['heading'] ?? 'Additional topics';
                }
            }
            if (self::isUn38($path) && ! in_array($content['experience']['template'] ?? 'auto', ['previous', 'unified'], true)) {
                $out['un-shipping'] = 'Battery shipping classification';
                $out['un-summary'] = 'UN 38.3 test summary';
                if (! empty($content['experience']['explorer']['items'])) {
                    $out['ip-custom-explorer'] = $content['experience']['explorer']['heading'] ?? 'Additional topics';
                }
            }
            $out['image-showcase'] = 'Image showcase';
            $out['landing-declaration'] = 'Declaration';

            // Place sections that are specific to this design where visitors see them.
            $catalogIds = array_values(array_map(fn ($s) => (string) $s['id'], $catalog['sections'] ?? []));
            foreach ($catalogIds as $index => $id) {
                if (! in_array($id, ['image-showcase', 'environmental-tests', 'un-shipping', 'un-summary'], true) || ! array_key_exists($id, $out)) {
                    continue;
                }
                $label = $out[$id];
                $before = null;
                for ($i = $index - 1; $i >= 0; $i--) {
                    $candidate = $catalogIds[$i];
                    if ($candidate !== $id && array_key_exists($candidate, $out)) {
                        $before = $candidate;
                        break;
                    }
                }
                if ($before === null) {
                    continue;
                }
                unset($out[$id]);
                $ordered = [];
                foreach ($out as $key => $value) {
                    $ordered[$key] = $value;
                    if ((string) $key === $before) {
                        $ordered[$id] = $label;
                    }
                }
                $out = $ordered;
            }
        }
        $out['image-showcase'] = $out['image-showcase'] ?? 'Image showcase';
        $articleId = array_key_exists('wpc-guides', $out) ? 'wpc-guides' : 'landing-articles';
        if ($articleId === 'landing-articles' && ! array_key_exists($articleId, $out)) {
            $closing = array_key_exists('closing', $out) ? 'closing' : (array_key_exists('emc-enquiry', $out) ? 'emc-enquiry' : 'landing-declaration');
            $ordered = [];
            foreach ($out as $key => $value) {
                if ((string) $key === $closing) {
                    $ordered[$articleId] = 'Articles on related topics';
                }
                $ordered[$key] = $value;
            }
            if (! array_key_exists($articleId, $ordered)) {
                $ordered[$articleId] = 'Articles on related topics';
            }
            $out = $ordered;
        } elseif ($articleId === 'wpc-guides') {
            $out[$articleId] = 'Articles on related topics';
        }
        $related = $content['experience']['related_links']['heading'] ?? null;
        $relatedLabel = filled($related) ? (string) $related : 'Related services';
        unset($out['landing-related']);
        if (array_key_exists('landing-declaration', $out)) {
            $declaration = $out['landing-declaration'];
            unset($out['landing-declaration']);
            $out['landing-related'] = $relatedLabel;
            $out['landing-declaration'] = $declaration;
        } else {
            $out['landing-related'] = $relatedLabel;
        }
        foreach ($content['layout'] ?? [] as $row) {
            if (is_array($row) && LandingLayout::isRepeatable((string) ($row['type'] ?? '')) && filled($row['id'] ?? null)) {
                $out[$row['type'].'-'.$row['id']] = $row['heading'] ?? LandingLayout::SECTIONS[$row['type']];
            }
        }
        $extraCounts = ['top' => 0, 'middle' => 0, 'bottom' => 0];
        foreach (array_values((array) ($content['experience']['extra_sections'] ?? [])) as $i => $extra) {
            if (! is_array($extra) || (! filled($extra['heading'] ?? null) && ! filled($extra['text'] ?? null) && ! filled($extra['image'] ?? null))) {
                continue;
            }
            if (self::isDedicated($path, $content) || ($content['experience']['template'] ?? 'auto') === 'previous') {
                $id = 'landing-extra-'.($i + 1);
            } else {
                $position = ($extra['position'] ?? '') === 'top' ? 'top' : (($extra['position'] ?? '') === 'bottom' ? 'bottom' : 'middle');
                $id = 'extra-'.$position.'-'.$extraCounts[$position]++;
            }
            $id = LandingExtraSections::anchor($extra) ?? $id;
            $out[$id] = filled($extra['heading'] ?? null) ? (string) $extra['heading'] : 'Additional section';
        }
        $feeHeading = $content['experience']['testing_fees']['heading'] ?? null;
        $out['testing-fees'] = filled($feeHeading) ? (string) $feeHeading : 'Understanding laboratory testing fees';
        $out = self::arrangeSections($out, $path, $content);

        foreach ($content['experience']['hidden_sections'] ?? [] as $id) {
            if (is_string($id) && ! isset($out[$id])) {
                $out[$id] = $id;
            }
        }
        foreach ($content['experience']['section_order'] ?? [] as $row) {
            $id = is_array($row) ? ($row['section'] ?? null) : null;
            if (is_string($id) && $id !== '' && ! isset($out[$id])) {
                $out[$id] = $id;
            }
        }
        foreach ($content['experience']['corrections'] ?? [] as $row) {
            $id = is_array($row) ? ($row['scope'] ?? null) : null;
            if (is_string($id) && $id !== '' && ! isset($out[$id])) {
                $out[$id] = $id;
            }
        }
        unset($out['landing-hero']);
        foreach ($out as $id => $label) {
            if ($id === 'trust' && $label === 'trust') {
                $out[$id] = 'Trust strip (numbers and logos)';
            }
        }

        return $out;
    }

    /** Mirror the shared frontend order, while preserving an order chosen by the editor. */
    private static function arrangeSections(array $out, string $path, array $content): array
    {
        $groups = [
            5 => ['about'],
            8 => ['image-showcase'],
            10 => ['trust'],
            20 => ['compliance-planner', 'bis-fees', 'service-explorer', 'environmental-tests', 'ip-custom-explorer',
                'un-shipping', 'un-summary', 'emc-test-finder', 'lmpc-guide', 'lmpc-label',
                'msds-regulations', 'msds-guide', 'wpc-rf', 'wpc-explorer'],
            40 => ['options', 'lmpc-services', 'emc-cost'],
            50 => ['scope'],
            65 => ['testing-fees'],
            70 => ['how-it-works'],
            80 => ['documents'],
            90 => ['compare', 'emc-standards', 'sds-sections', 'lmpc-channels', 'wpc-approvals', 'wpc-consulting', 'wpc-help'],
            100 => ['why-us'],
            110 => ['work'],
            120 => ['video'],
            130 => ['knowledge-library'],
            140 => ['products'],
            150 => ['reviews'],
            160 => ['faq'],
            170 => ['offices'],
            180 => ['landing-articles', 'wpc-guides'],
            190 => ['closing', 'emc-enquiry'],
            200 => ['landing-related'],
            210 => ['landing-declaration'],
        ];
        $ranks = [];
        foreach ($groups as $rank => $ids) {
            foreach ($ids as $id) {
                $ranks[$id] = $rank;
            }
        }
        $e = (array) ($content['experience'] ?? []);
        $dedicated = self::isDedicated($path, $content);
        $template = $e['template'] ?? 'auto';
        $layout = array_values(array_filter((array) ($content['layout'] ?? []), 'is_array'));
        $custom = false;
        if ($layout) {
            $custom = LandingLayout::hasCustomOrder($content, $path);
        }

        $position = $content['showcase']['position'] ?? 'middle';
        if ($position === 'top') {
            $ranks['image-showcase'] = 4;
        } elseif ($position === 'bottom') {
            $ranks['image-showcase'] = 145;
        } elseif (array_key_exists('about', $out) && ! in_array('about', (array) ($e['hidden_sections'] ?? []), true)) {
            $introDisabled = false;
            foreach ($layout as $row) {
                if (($row['type'] ?? '') === 'intro' && ! LandingLayout::enabled($row)) {
                    $introDisabled = true;
                }
            }
            if (! $introDisabled) {
                $ranks['image-showcase'] = 60;
            }
        }

        $moveBefore = function (array $list, string $id, array $targets): array {
            if (! array_key_exists($id, $list)) {
                return $list;
            }
            $label = $list[$id];
            unset($list[$id]);
            $target = null;
            foreach ($targets as $candidate) {
                if ($candidate !== $id && array_key_exists($candidate, $list)) {
                    $target = $candidate;
                    break;
                }
            }
            $result = [];
            $inserted = false;
            foreach ($list as $key => $value) {
                if (! $inserted && (string) $key === $target) {
                    $result[$id] = $label;
                    $inserted = true;
                }
                $result[$key] = $value;
            }
            if (! $inserted) {
                $result[$id] = $label;
            }

            return $result;
        };

        if (! $custom) {
            $sorted = [];
            $last = -1;
            foreach ($out as $id => $label) {
                $last = $ranks[$id] ?? $last;
                $sorted[] = ['id' => (string) $id, 'label' => $label, 'rank' => $last];
            }
            usort($sorted, fn ($a, $b) => $a['rank'] <=> $b['rank']);
            $out = [];
            foreach ($sorted as $entry) {
                $out[$entry['id']] = $entry['label'];
            }

            $counts = ['top' => 0, 'middle' => 0, 'bottom' => 0];
            $top = [];
            foreach (array_values((array) ($e['extra_sections'] ?? [])) as $i => $extra) {
                if (! is_array($extra) || (! filled($extra['heading'] ?? null) && ! filled($extra['text'] ?? null) && ! filled($extra['image'] ?? null))) {
                    continue;
                }
                $where = ($extra['position'] ?? '') === 'top' ? 'top' : (($extra['position'] ?? '') === 'bottom' ? 'bottom' : 'middle');
                $id = $dedicated || $template === 'previous' ? 'landing-extra-'.($i + 1) : 'extra-'.$where.'-'.$counts[$where]++;
                $id = LandingExtraSections::anchor($extra) ?? $id;
                if (! array_key_exists($id, $out)) {
                    continue;
                }
                if ($where === 'top') {
                    $top[] = $id;
                } elseif ($where === 'middle') {
                    $out = $moveBefore($out, $id, ['faq', 'offices', 'landing-articles', 'wpc-guides', 'closing', 'emc-enquiry', 'landing-related', 'landing-declaration']);
                } else {
                    $out = $moveBefore($out, $id, ['landing-related', 'landing-declaration']);
                }
            }
            if ($top) {
                $first = [];
                foreach ($top as $id) {
                    $first[$id] = $out[$id];
                    unset($out[$id]);
                }
                $out = $first + $out;
            }
        } else {
            if ($position === 'top') {
                if (array_key_exists('image-showcase', $out)) {
                    $label = $out['image-showcase'];
                    unset($out['image-showcase']);
                    if (array_key_exists('trust', $out)) {
                        $result = [];
                        foreach ($out as $id => $value) {
                            $result[$id] = $value;
                            if ($id === 'trust') {
                                $result['image-showcase'] = $label;
                            }
                        }
                        $out = $result;
                    } else {
                        $out = ['image-showcase' => $label] + $out;
                    }
                }
            } elseif ($position === 'bottom') {
                $out = $moveBefore($out, 'image-showcase', ['reviews', 'faq', 'offices', 'landing-articles', 'wpc-guides', 'closing', 'emc-enquiry', 'landing-declaration']);
            } else {
                $out = $moveBefore($out, 'image-showcase', ['how-it-works', 'documents', 'reviews', 'faq', 'closing', 'emc-enquiry', 'landing-declaration']);
            }
            $article = array_key_exists('wpc-guides', $out) ? 'wpc-guides' : 'landing-articles';
            $out = $moveBefore($out, $article, ['closing', 'emc-enquiry', 'landing-related', 'landing-declaration']);
            $out = $moveBefore($out, 'testing-fees', ['how-it-works', 'documents', 'faq', 'closing', 'emc-enquiry', 'landing-related', 'landing-declaration']);
        }

        // Show the order currently saved by the editor, using the same slots as the website.
        $alias = fn ($id) => $id === 'wpc-guides' ? 'landing-articles' : $id;
        $order = [];
        foreach ((array) ($e['section_order'] ?? []) as $row) {
            $id = is_array($row) ? ($row['section'] ?? null) : null;
            if (is_string($id) && $id !== '' && ! in_array($id, ['landing-hero', 'landing-declaration'], true)) {
                $order[] = $alias($id);
            }
        }
        $order = array_values(array_unique($order));
        if ($order) {
            $selected = [];
            foreach ($out as $id => $label) {
                if (in_array($alias((string) $id), $order, true)) {
                    $selected[$alias((string) $id)] = [(string) $id, $label];
                }
            }
            $ordered = [];
            foreach ($order as $id) {
                if (isset($selected[$id])) {
                    $ordered[] = $selected[$id];
                }
            }
            $result = [];
            $i = 0;
            foreach ($out as $id => $label) {
                if (in_array($alias((string) $id), $order, true)) {
                    [$newId, $newLabel] = $ordered[$i++];
                    $result[$newId] = $newLabel;
                } else {
                    $result[$id] = $label;
                }
            }
            $out = $result;
        }

        if (filled($content['showcase']['heading'] ?? null) && isset($out['image-showcase'])) {
            $out['image-showcase'] = (string) $content['showcase']['heading'];
        }
        if (filled($e['articles']['heading'] ?? null)) {
            foreach (['landing-articles', 'wpc-guides'] as $id) {
                if (isset($out[$id])) {
                    $out[$id] = (string) $e['articles']['heading'];
                }
            }
        }

        return $out;
    }

    public static function texts(LivewireComponent $livewire, ?string $scope = null): array
    {
        $catalog = self::catalog(self::source($livewire));
        $labels = collect($catalog['sections'] ?? [])->pluck('label', 'id')->all();
        $out = [];
        foreach ($catalog['texts'] ?? [] as $entry) {
            $section = $entry['section'] ?? '';
            if ($scope && $section !== $scope) {
                continue;
            }
            $text = (string) $entry['text'];
            if (! array_key_exists($text, $out)) {
                $where = $labels[$section] ?? '';
                if ($where === 'trust') {
                    $where = 'Trust strip';
                }
                $out[$text] = Str::limit($text, 160).($where !== '' ? ' — '.Str::limit($where, 60) : '');
            }
        }

        // Include content the editor has added or changed since the catalog was built.
        $content = (array) data_get($livewire, 'data.content', []);
        $skip = ['duplicate', 'edited_fields', 'image', 'iconImage', 'backdrop', 'link', 'href', 'url', 'id', 'type', 'icon', 'corrections', 'image_replacements', 'link_replacements', 'hidden_sections', 'section_order', 'hidden_elements', 'visibility_section', 'visibility_kind', 'template', 'scope', 'mode', 'position', 'original_alt', 'item_id', 'device', 'radios'];
        $walk = function ($value, $key = '') use (&$walk, &$out, $skip): void {
            if (in_array((string) $key, $skip, true)) {
                return;
            }
            if (is_array($value)) {
                foreach ($value as $k => $v) {
                    $walk($v, $k);
                }
            } elseif (is_string($value)) {
                $text = trim(preg_replace('/\s+/u', ' ', html_entity_decode(strip_tags($value), ENT_QUOTES | ENT_HTML5, 'UTF-8')) ?? '');
                if (mb_strlen($text) >= 2 && mb_strlen($text) <= 2000 && preg_match('/\p{L}/u', $text)
                    && ! preg_match('/fmcs|foreign manufacturers certification/i', $text)
                    && ! str_starts_with($text, 'http') && ! array_key_exists($text, $out)) {
                    $out[$text] = Str::limit($text, 160).' — Saved content';
                }
            }
        };
        if (! $scope) {
            $walk($content);
        }

        return $out;
    }

    public static function topic(LivewireComponent $livewire): array
    {
        $catalog = self::catalog(self::source($livewire));
        $topic = $catalog['topic'] ?? [];
        $content = (array) data_get($livewire, 'data.content', []);
        if (self::isDedicated(self::source($livewire), $content) && ! empty($catalog['current']['experience']['popular'])) {
            $topic['popular'] = $catalog['current']['experience']['popular'];
        }
        $options = array_values(array_filter((array) ($content['options']['items'] ?? []), fn ($o) => is_array($o) && filled($o['title'] ?? null)));
        if ($options) {
            $topic['routes'] = array_map(fn ($o) => array_filter([
                'title' => $o['title'],
                'description' => $o['audience'] ?? null,
                'timeline' => $o['timeline'] ?? null,
                'points' => array_values(array_map(fn ($p) => is_array($p) ? (string) ($p['text'] ?? '') : (string) $p, (array) ($o['points'] ?? []))),
                'link' => $o['link'] ?? null,
            ], fn ($v) => $v !== null && $v !== '' && $v !== []), $options);
        }
        if (! $topic) {
            $topic = [
                'eyebrow' => 'Testing, certification and regulatory support',
                'search' => 'Search products, requirements or documents…',
                'product' => 'For example, product name or model',
                'plannerHeading' => 'Find the requirements for your product',
                'plannerIntro' => 'Choose the service that matches your needs. We’ll prepare an initial plan that you can send to our team.',
                'question' => 'Choose your requirement',
                'routes' => [[
                    'title' => Str::limit((string) ($content['hero']['headline'] ?? 'Compliance services'), 120, ''),
                    'description' => (string) ($content['hero']['subheadline'] ?? ''),
                ]],
                'roles' => [
                    ['label' => 'Manufacturer in India', 'text' => 'Share your factory details and product specifications so we can confirm the requirements for your products.'],
                    ['label' => 'Importer', 'text' => 'Share the manufacturer’s details and your import plans. We’ll help you complete the required steps before your goods arrive.'],
                    ['label' => 'Foreign manufacturer', 'text' => 'Tell us where your factory is located. We’ll explain which documents and Indian representation your application needs.'],
                    ['label' => 'Brand owner or online seller', 'text' => 'Share your brand and product details. We’ll check which approvals you need from your manufacturer and which are your responsibility.'],
                ],
                'stages' => [
                    ['label' => 'I’m just starting', 'text' => 'Send us a product description or datasheet. We’ll identify the applicable requirements and give you a checklist.'],
                    ['label' => 'I have some documents or reports', 'text' => 'We’ll review what you already have, reuse suitable documents and tell you what is still missing.'],
                    ['label' => 'My application is delayed', 'text' => 'Share the current status and any questions you received. We’ll review the file and help you prepare the next response.'],
                    ['label' => 'I need a renewal or an update', 'text' => 'Share your existing certificate and any changes to your product. We’ll check the renewal or amendment requirements.'],
                ],
                'explorerHeading' => 'Prepare for a smoother application',
                'explorerIntro' => 'Select the areas where you need help. We’ll include them in your enquiry.',
                'explorer' => [
                    ['badge' => '01', 'title' => 'Identify the requirements', 'text' => 'We’ll review your product and target market to identify the applicable requirements.', 'points' => ['Product specifications', 'Target market', 'Applicable standards']],
                    ['badge' => '02', 'title' => 'Review existing documents', 'text' => 'We’ll check the documents and reports you already have.', 'points' => ['Existing certificates', 'Test reports', 'Company documents']],
                    ['badge' => '03', 'title' => 'Coordinate testing', 'text' => 'Where testing is needed, we’ll arrange it with an independent partner laboratory.', 'points' => ['Confirm the test scope', 'Prepare samples', 'Review the test report']],
                    ['badge' => '04', 'title' => 'Prepare and submit', 'text' => 'We’ll help prepare your application and follow up on questions.', 'points' => ['Check application details', 'Submit through the applicable process', 'Track follow-up questions']],
                ],
            ];
        }

        return $topic;
    }

    public static function repeaterState(array $items, ?string $simple = null): array
    {
        $out = [];
        foreach ($items as $item) {
            if ($simple !== null) {
                $item = [$simple => (string) $item];
            } elseif (is_array($item)) {
                foreach (['points'] as $key) {
                    if (isset($item[$key]) && is_array($item[$key])) {
                        $item[$key] = self::repeaterState($item[$key], 'text');
                    }
                }
            }
            $out[(string) Str::uuid()] = $item;
        }

        return $out;
    }

    public static function safeLink(mixed $href): ?string
    {
        $href = trim((string) $href);
        if ($href === '' || preg_match('/["\'<>\\\\\x00-\x1F\x7F]/', $href)) {
            return null;
        }
        if (LandingLayout::safeHref($href)) {
            return $href;
        }
        if (preg_match('/^(mailto:|tel:).+/i', $href)) {
            return $href;
        }

        return null;
    }

    public static function normalize(array $content): array
    {
        if (! isset($content['experience']) || ! is_array($content['experience'])) {
            return $content;
        }
        $e = $content['experience'];
        foreach ([['planner', 'routes', 'link'], ['link_replacements', null, 'href'], ['extra_sections', null, 'href'], ['library', 'items', 'href'], ['related_links', 'items', 'href']] as [$group, $list, $field]) {
            if ($list === null) {
                if (isset($e[$group]) && is_array($e[$group])) {
                    foreach ($e[$group] as $i => $row) {
                        if (is_array($row) && isset($row[$field]) && ! self::safeLink($row[$field])) {
                            unset($e[$group][$i][$field]);
                        }
                    }
                }
            } elseif (isset($e[$group][$list]) && is_array($e[$group][$list])) {
                foreach ($e[$group][$list] as $i => $row) {
                    if (is_array($row) && isset($row[$field]) && ! self::safeLink($row[$field])) {
                        unset($e[$group][$list][$i][$field]);
                    }
                }
            }
        }
        if (isset($e['interactive']['wpc']['approvals']) && is_array($e['interactive']['wpc']['approvals'])) {
            foreach ($e['interactive']['wpc']['approvals'] as $i => $row) {
                if (is_array($row) && isset($row['href']) && ! self::safeLink($row['href'])) {
                    unset($e['interactive']['wpc']['approvals'][$i]['href']);
                }
            }
        }
        if (isset($e['hidden_sections']) && is_array($e['hidden_sections'])) {
            $e['hidden_sections'] = array_values(array_unique(array_filter($e['hidden_sections'], fn ($id) => is_string($id) && $id !== '' && $id !== 'landing-hero')));
        }
        $content['experience'] = $e;

        return $content;
    }
}
