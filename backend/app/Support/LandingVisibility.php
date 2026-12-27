<?php

namespace App\Support;

use Illuminate\Support\Str;
use Livewire\Component as LivewireComponent;

class LandingVisibility
{
    private static ?array $data = null;

    private static array $decoded = [];

    public const CHROME = [
        'header' => 'Whole header',
        'header-logo' => 'Header logo',
        'header-menu' => 'Header section menu',
        'header-phone' => 'Header phone number',
        'header-quote' => 'Header enquiry button',
        'footer' => 'Whole footer',
        'footer-company' => 'Footer company name and address',
        'footer-phone' => 'Footer phone number',
        'footer-email' => 'Footer email address',
        'footer-hours' => 'Footer opening hours',
        'footer-disclaimer' => 'Footer disclaimer',
        'footer-links' => 'All footer links and copyright',
        'footer-copyright' => 'Footer copyright',
        'footer-link-about' => 'Footer link: About',
        'footer-link-contact' => 'Footer link: Contact',
        'footer-link-privacy-policy' => 'Footer link: Privacy policy',
        'footer-link-terms-of-service' => 'Footer link: Terms of service',
        'footer-link-refund-policy' => 'Footer link: Refund policy',
        'footer-link-cookie-policy' => 'Footer link: Cookie policy',
        'footer-link-data-protection' => 'Footer link: Data protection',
        'mobile' => 'Whole mobile contact bar',
        'mobile-call' => 'Mobile call button',
        'mobile-whatsapp' => 'Mobile WhatsApp button',
        'mobile-quote' => 'Mobile enquiry button',
        'floating-whatsapp' => 'Floating WhatsApp button',
    ];

    private static function catalogPath(string $path): ?string
    {
        if (self::$data === null) {
            $file = resource_path('landing-editor/elements.json');
            self::$data = is_file($file) ? (json_decode((string) file_get_contents($file), true) ?: []) : [];
        }
        $pages = self::$data['pages'] ?? [];
        $path = trim($path, '/');
        if (isset($pages[$path])) {
            return $pages[$path];
        }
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
        if (LandingEditor::isLm79($path)) {
            $path = 'lp/lm79-testing';
        } elseif (LandingEditor::isUn38($path)) {
            $path = 'lp/un38-3-testing';
        } elseif (isset($aliases[$path])) {
            $path = $aliases[$path];
        }
        if (isset($pages[$path])) {
            return $pages[$path];
        }
        $base = preg_replace('/-(?:copy|[a-z0-9]{8})$/', '', $path);

        return $pages[$base] ?? null;
    }

    public static function saved(LivewireComponent $livewire): array
    {
        $out = [];
        foreach ((array) data_get($livewire, 'data.content.experience.hidden_elements', []) as $rule) {
            if (is_array($rule) && isset($rule['key']) && is_string($rule['key'])) {
                $out[$rule['key']] = $rule;
            }
        }

        return $out;
    }

    public static function elements(LivewireComponent $livewire): array
    {
        $source = LandingEditor::source($livewire);
        $content = (array) data_get($livewire, 'data.content', []);
        $catalogPath = self::catalogPath($source);
        $out = [];
        if ($catalogPath !== null) {
            if (! isset(self::$decoded[$catalogPath])) {
                $decoded = [];
                foreach (self::$data['data'][$catalogPath] ?? [] as $section => $rows) {
                    foreach ($rows as $row) {
                        [$tag, $label, $kind, $sig, $path, $cls, $title, $occurrence, $required] = $row;
                        $key = 'e'.substr(sha1($section.'|'.$tag.'|'.$sig.'|'.$occurrence), 0, 16);
                        $rule = [
                            'key' => $key, 'section' => (string) $section, 'tag' => $tag,
                            'label' => $label, 'kind' => $kind, 'sig' => $sig, 'path' => $path,
                        ];
                        if ($cls !== '') {
                            $rule['cls'] = $cls;
                        }
                        if ($title !== '') {
                            $rule['title'] = $title;
                        }
                        if ($occurrence) {
                            $rule['occurrence'] = (int) $occurrence;
                        }
                        if ($required) {
                            $rule['required'] = true;
                        }
                        $decoded[$key] = $rule;
                    }
                }
                self::$decoded[$catalogPath] = $decoded;
            }
            $out = self::$decoded[$catalogPath];
        }

        $replacements = (array) ($content['experience']['duplicate']['replacements'] ?? []);
        if ($replacements) {
            foreach ($out as $key => $rule) {
                $label = $rule['label'];
                foreach ($replacements as $replacement) {
                    if (is_array($replacement) && filled($replacement['original'] ?? null) && filled($replacement['replacement'] ?? null)) {
                        $label = LandingDuplicate::replace($label, (string) $replacement['original'], (string) $replacement['replacement']);
                    }
                }
                $out[$key]['label'] = $label;
            }
        }

        // Include sections and content added in the editor since the catalog was generated.
        $knownSections = array_fill_keys(array_map(fn ($r) => (string) $r['section'], array_values($out)), true);
        $addSection = function (string $id, string $label) use (&$out, &$knownSections): void {
            if ($id === '' || isset($knownSections[$id])) {
                return;
            }
            $knownSections[$id] = true;
            $key = 's'.substr(sha1($id), 0, 16);
            $out[$key] = ['key' => $key, 'section' => $id, 'mode' => 'section', 'kind' => 'Whole section', 'label' => $label];
        };
        foreach (array_values((array) ($content['experience']['extra_sections'] ?? [])) as $i => $extra) {
            if (! is_array($extra) || ! LandingExtraSections::hasContent($extra)) {
                continue;
            }
            $id = LandingExtraSections::anchor($extra);
            if (! $id) {
                if (LandingEditor::isDedicated($source, $content) || ($content['experience']['template'] ?? 'auto') === 'previous') {
                    $id = 'landing-extra-'.($i + 1);
                } else {
                    $position = LandingExtraSections::position($extra);
                    $count = 0;
                    foreach (array_slice(array_values((array) $content['experience']['extra_sections']), 0, $i) as $previous) {
                        if (is_array($previous) && LandingExtraSections::hasContent($previous) && LandingExtraSections::position($previous) === $position) {
                            $count++;
                        }
                    }
                    $id = 'extra-'.$position.'-'.$count;
                }
            }
            $addSection($id, (string) (($extra['heading'] ?? '') ?: 'Additional section'));
        }
        foreach ((array) ($content['layout'] ?? []) as $row) {
            if (is_array($row) && LandingLayout::isRepeatable((string) ($row['type'] ?? '')) && filled($row['id'] ?? null)) {
                $addSection($row['type'].'-'.$row['id'], (string) (($row['heading'] ?? '') ?: LandingLayout::SECTIONS[$row['type']]));
            }
        }

        $knownText = [];
        $knownImages = [];
        foreach ($out as $rule) {
            $knownText[$rule['label']] = true;
            if (($rule['tag'] ?? '') === 'img') {
                $knownImages[$rule['label']] = true;
            }
        }
        $map = [
            'hero' => 'landing-hero', 'intro' => 'about', 'trust' => 'trust', 'stats' => 'trust',
            'finder' => 'bis-fees', 'scope' => 'scope', 'options' => 'options', 'compare' => 'compare',
            'steps' => 'how-it-works', 'work' => 'work', 'video' => 'video', 'reviews' => 'reviews',
            'benefits' => 'why-us', 'checklist' => 'documents', 'related' => 'products',
            'faqs' => 'faq', 'offices' => 'offices', 'closing' => 'closing', 'showcase' => 'image-showcase',
            'testing_fees' => 'testing-fees', 'articles' => isset($knownSections['wpc-guides']) ? 'wpc-guides' : 'landing-articles',
            'related_links' => 'landing-related', 'directory' => 'landing-related',
        ];
        $display = array_fill_keys([
            'headline', 'subheadline', 'heading', 'title', 'subtitle', 'text', 'intro', 'description', 'note',
            'label', 'caption', 'question', 'answer', 'button', 'cta', 'points', 'why', 'authority',
            'hero_eyebrow', 'form_title', 'form_subtitle', 'form_note', 'reply_note', 'lab_title', 'lab_text',
            'quote_title', 'quote_text', 'call_button', 'enquire_button', 'help_title', 'help_text', 'image_caption',
        ], true);
        $skip = array_fill_keys([
            'hidden_elements', 'duplicate', 'edited_fields', 'corrections', 'image_replacements', 'link_replacements',
            'hidden_sections', 'section_order', 'header', 'legacy_fields', 'visibility_changes', 'menu_changes',
        ], true);
        $walk = function ($value, string $key, string $section) use (&$walk, &$out, &$knownText, &$knownImages, $display, $skip): void {
            if (isset($skip[$key])) {
                return;
            }
            if (is_array($value)) {
                foreach ($value as $k => $child) {
                    $walk($child, is_int($k) ? $key : (string) $k, $section);
                }

                return;
            }
            if (! is_string($value)) {
                return;
            }
            $text = trim(preg_replace('/\s+/u', ' ', html_entity_decode(strip_tags($value), ENT_QUOTES | ENT_HTML5, 'UTF-8')) ?? '');
            if ($text === '' || mb_strlen($text) > 3000 || preg_match('/\bFMCS\b|foreign manufacturers? certification scheme/i', $text)) {
                return;
            }
            if (in_array($key, ['alt', 'image_alt'], true)) {
                if (isset($knownImages[$text])) {
                    return;
                }
                $knownImages[$text] = true;
                $id = 'i'.substr(sha1($section.'|'.$text), 0, 16);
                $out[$id] = ['key' => $id, 'section' => $section, 'mode' => 'image', 'kind' => 'Image', 'label' => $text, 'text' => $text];

                return;
            }
            if (! isset($display[$key]) || isset($knownText[$text]) || preg_match('#^(https?://|/)#', $text)) {
                return;
            }
            $knownText[$text] = true;
            $id = 't'.substr(sha1($section.'|'.$text), 0, 16);
            $out[$id] = ['key' => $id, 'section' => $section, 'mode' => 'text', 'kind' => 'Edited or added content', 'label' => $text, 'text' => $text];
        };
        foreach ($content as $group => $value) {
            $group = (string) $group;
            if ($group === 'experience' && is_array($value)) {
                foreach ($value as $sub => $child) {
                    $sub = (string) $sub;
                    if ($sub === 'extra_sections' && is_array($child)) {
                        foreach ($child as $extra) {
                            if (! is_array($extra)) {
                                continue;
                            }
                            $id = LandingExtraSections::anchor($extra);
                            foreach ($extra as $k => $v) {
                                if (in_array($k, ['heading', 'text', 'button', 'image_alt'], true)) {
                                    $walk($v, (string) $k, $id ?? '');
                                }
                            }
                        }
                    } else {
                        $walk($child, $sub, $map[$sub] ?? '');
                    }
                }
            } elseif ($group === 'layout' && is_array($value)) {
                foreach ($value as $row) {
                    if (! is_array($row)) {
                        continue;
                    }
                    $type = (string) ($row['type'] ?? '');
                    $id = LandingLayout::isRepeatable($type) ? $type.'-'.($row['id'] ?? '') : (LandingLayout::ANCHORS[$type] ?? '');
                    foreach ($row as $k => $v) {
                        if (in_array($k, ['heading', 'intro', 'text', 'button', 'points', 'items', 'image_alt', 'image_caption'], true)) {
                            $walk($v, (string) $k, $id);
                        }
                    }
                }
            } else {
                $walk($value, $group, $map[$group] ?? '');
            }
        }
        // Corrections can introduce new wording; allow that wording to be hidden too.
        foreach ((array) ($content['experience']['corrections'] ?? []) as $correction) {
            if (is_array($correction) && empty($correction['remove']) && filled($correction['replacement'] ?? null)) {
                $walk($correction['replacement'], 'text', (string) ($correction['scope'] ?? ''));
            }
        }

        foreach (self::CHROME as $name => $label) {
            $key = 'chrome-'.$name;
            $out[$key] = ['key' => $key, 'section' => 'page-chrome', 'mode' => 'chrome', 'kind' => 'Header, footer & contact bar', 'label' => $label];
        }
        $menu = [];
        foreach ($out as $rule) {
            if (($rule['kind'] ?? '') === 'Whole section' && ! empty($rule['section']) && $rule['section'] !== 'landing-hero') {
                $menu[$rule['section']] = $rule['label'];
            }
        }
        foreach ($menu as $section => $label) {
            $key = 'chrome-menu-'.$section;
            $out[$key] = ['key' => $key, 'section' => 'page-chrome', 'mode' => 'chrome', 'kind' => 'Header menu link', 'label' => 'Menu link: '.$label];
        }

        // Saved choices remain available even if the page content or design has changed.
        foreach (self::saved($livewire) as $key => $rule) {
            if (! isset($out[$key])) {
                $out[$key] = $rule;
            }
        }

        return $out;
    }

    public static function sections(LivewireComponent $livewire, ?array $elements = null): array
    {
        $elements ??= self::elements($livewire);
        $labels = LandingEditor::sections($livewire);
        $out = [];
        foreach ($elements as $rule) {
            $section = (string) ($rule['section'] ?? '');
            if ($section === 'page-chrome' || array_key_exists($section, $out)) {
                continue;
            }
            if ($section === '') {
                $out[$section] = 'Other added content';
            } elseif ($section === 'landing-hero') {
                $out[$section] = 'Top of page';
            } else {
                $label = $labels[$section] ?? (($rule['kind'] ?? '') === 'Whole section' ? $rule['label'] : Str::headline($section));
                $out[$section] = (string) $label;
            }
        }
        $out['page-chrome'] = 'Header, footer & mobile contact bar';

        return $out;
    }

    /** Keep hidden elements hidden when their wording is edited in the same save. */
    public static function syncEdits(array $content, array $original): array
    {
        $rules = $content['experience']['hidden_elements'] ?? null;
        if (! is_array($rules) || ! $rules) {
            return $content;
        }
        $changes = [];
        $compare = function ($before, $after, string $key = '') use (&$compare, &$changes): void {
            if (in_array($key, ['hidden_elements', 'duplicate', 'edited_fields', 'corrections'], true)) {
                return;
            }
            if (is_array($before) && is_array($after)) {
                if (array_is_list($before) && array_is_list($after) && count($before) !== count($after)) {
                    return;
                }
                foreach ($before as $k => $v) {
                    if (array_key_exists($k, $after)) {
                        $compare($v, $after[$k], (string) $k);
                    }
                }
            } elseif (is_string($before) && is_string($after) && $before !== $after && trim($before) !== '' && trim($after) !== '') {
                $changes[trim($before)][] = trim($after);
            }
        };
        $compare($original, $content);
        foreach ((array) ($content['experience']['corrections'] ?? []) as $correction) {
            if (is_array($correction) && empty($correction['remove']) && ($correction['mode'] ?? 'exact') !== 'partial'
                && filled($correction['original'] ?? null) && filled($correction['replacement'] ?? null)) {
                $changes[trim((string) $correction['original'])][] = trim((string) $correction['replacement']);
            }
        }
        foreach ($rules as $i => $rule) {
            if (! is_array($rule)) {
                continue;
            }
            $label = (string) ($rule['label'] ?? '');
            $next = array_values(array_unique($changes[$label] ?? []));
            if (count($next) === 1) {
                if (($rule['mode'] ?? '') === 'text' || ($rule['mode'] ?? '') === 'image') {
                    $rule['text'] = $next[0];
                } else {
                    $rule['edited'] = $next[0];
                }
                $rule['label'] = $next[0];
                $rules[$i] = $rule;
            }
        }
        $content['experience']['hidden_elements'] = array_values($rules);

        return $content;
    }
}
