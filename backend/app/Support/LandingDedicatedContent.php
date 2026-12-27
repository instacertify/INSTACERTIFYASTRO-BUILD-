<?php

namespace App\Support;

use Illuminate\Support\Arr;

/** Preserves saved content that dedicated templates displayed before every field followed edited_fields. */
class LandingDedicatedContent
{
    public static function design(?string $path, ?array $content = null): ?string
    {
        $source = LandingDuplicate::sourcePath($path, $content);
        if (! in_array($source, LandingEditor::DEDICATED, true)) {
            return null;
        }

        return match (true) {
            str_contains($source, 'emi-emc') => 'emc',
            str_contains($source, 'msds') => 'msds',
            str_contains($source, 'lmpc') => 'lmpc',
            str_contains($source, 'wpc') => 'wpc',
            default => null,
        };
    }

    public static function legacyFields(?string $path, array $content): array
    {
        $e = is_array($content['experience'] ?? null) ? $content['experience'] : [];
        if (! empty($e['dedicated_tracking'])) {
            return array_values(array_filter((array) ($e['legacy_fields'] ?? []), 'is_string'));
        }
        $design = self::design($path, $content);
        if (! in_array($design, ['wpc', 'lmpc', 'msds'], true)) {
            return [];
        }

        $fields = [
            'hero.cta', 'hero.form_title', 'hero.form_button', 'hero.form_note', 'hero.form_success',
            'hero.form_fields', 'stats', 'offices.heading', 'offices.directions', 'closing.call',
        ];
        if ($design === 'wpc') {
            array_push($fields, 'hero.headline', 'hero.subheadline', 'hero.form_subtitle', 'faqs.items',
                'reviews.heading', 'closing.heading', 'closing.text');
        } elseif ($design === 'lmpc') {
            array_push($fields, 'hero.reply_note', 'hero.form_subtitle', 'steps.heading', 'steps.items',
                'checklist.groups', 'checklist.note', 'faqs.items', 'reviews.heading', 'closing.heading', 'closing.text');
        } else {
            $fields[] = 'hero.reply_note';
        }

        $edited = (array) ($e['edited_fields'] ?? []);
        $out = [];
        foreach ($fields as $field) {
            if (in_array($field, $edited, true)) {
                continue;
            }
            if ($field === 'hero.form_fields') {
                $present = false;
                foreach (['name_label', 'phone_label', 'email_label', 'product_label', 'product_placeholder',
                    'company_label', 'certification_label', 'optional_label', 'email_required',
                    'show_company', 'company_required', 'show_certification', 'certification'] as $key) {
                    if (filled($content['hero'][$key] ?? null)) {
                        $present = true;
                    }
                }
            } elseif ($field === 'closing.call') {
                $call = $content['closing']['show_call'] ?? true;
                $present = filled($content['closing']['call_label'] ?? null) || in_array($call, [false, 0, '0'], true);
            } elseif ($field === 'faqs.items') {
                $present = false;
                foreach ((array) Arr::get($content, 'faqs.items', []) as $faq) {
                    if (is_array($faq) && filled($faq['question'] ?? null) && filled($faq['answer'] ?? null)) {
                        if ($design === 'wpc' && preg_match('/₹|fmcs/i', $faq['question'].' '.$faq['answer'])) {
                            continue;
                        }
                        $present = true;
                    }
                }
            } elseif ($field === 'checklist.groups') {
                $present = false;
                foreach ((array) Arr::get($content, 'checklist.groups', []) as $group) {
                    if (is_array($group) && preg_match('/importer|manufacturer|packer/i', (string) ($group['title'] ?? ''))
                        && array_filter((array) ($group['items'] ?? []))) {
                        $present = true;
                    }
                }
            } else {
                $value = Arr::get($content, $field);
                $present = filled($value) && $value !== false;
                if ($present && $design === 'wpc' && in_array($field, ['hero.headline', 'hero.subheadline'], true)
                    && is_string($value) && preg_match('/₹|\bRs\.?\s*\d|fmcs/i', $value)) {
                    $present = false;
                }
            }
            if ($present) {
                $out[] = $field;
            }
        }

        return $out;
    }

    /** Add compatibility information without changing the stored page. */
    public static function migrate(?string $path, array $content): array
    {
        if (! in_array(self::design($path, $content), ['wpc', 'lmpc', 'msds'], true)) {
            return $content;
        }
        $legacy = self::legacyFields($path, $content);
        $content['experience'] = is_array($content['experience'] ?? null) ? $content['experience'] : [];
        $content['experience']['dedicated_tracking'] = true;
        if ($legacy) {
            $content['experience']['legacy_fields'] = $legacy;
        } else {
            unset($content['experience']['legacy_fields']);
        }

        return $content;
    }

    public static function effectiveFields(?string $path, array $content): array
    {
        return array_values(array_unique(array_merge(
            array_values(array_filter((array) ($content['experience']['edited_fields'] ?? []), 'is_string')),
            self::legacyFields($path, $content),
        )));
    }

    /** Copy the content visitors saw on a dedicated page into the standard content fields. */
    public static function convert(array $content, string $path, array $edited): array
    {
        $source = LandingDuplicate::sourcePath($path, $content);
        $current = LandingEditor::catalog($source)['current'] ?? [];
        if (! $current) {
            return $content;
        }

        $walk = function (array $values, string $prefix = '') use (&$walk, &$content, $edited): void {
            foreach ($values as $key => $value) {
                $field = $prefix === '' ? (string) $key : $prefix.'.'.$key;
                if (is_array($value) && ! array_is_list($value) && $value !== []
                    && in_array($field, ['hero', 'experience', 'experience.closing', 'steps', 'checklist', 'faqs',
                        'reviews', 'offices', 'work', 'showcase', 'closing'], true)) {
                    $walk($value, $field);

                    continue;
                }
                if (str_starts_with($field, 'showcase.')) {
                    // The showcase already falls back to the service's own content when empty.
                    if (blank(Arr::get($content, $field))) {
                        Arr::set($content, $field, $value);
                    }

                    continue;
                }
                $tracked = match ($field) {
                    'experience.search_label', 'experience.search_placeholder', 'experience.search_button' => 'experience.hero_search',
                    'experience.popular', 'experience.popular_label' => 'experience.popular',
                    'experience.closing.form_title', 'experience.closing.form_subtitle', 'experience.closing.form_button' => 'experience.closing',
                    default => $field,
                };
                if (! in_array($tracked, $edited, true)) {
                    Arr::set($content, $field, $value);
                }
            }
        };
        $walk($current);

        // Older CMS sections were not displayed by the dedicated design unless the editor applied them.
        foreach (['intro', 'scope', 'options', 'compare', 'benefits', 'related', 'finder'] as $type) {
            if (! in_array($type, $edited, true) && ! empty($content[$type])) {
                unset($content[$type]);
            }
        }

        if (isset($content['layout']) && is_array($content['layout'])) {
            foreach ($content['layout'] as $i => $row) {
                if (! is_array($row)) {
                    continue;
                }
                $type = (string) ($row['type'] ?? '');
                if (! in_array($type, LandingEdits::HEADINGS, true)) {
                    continue;
                }
                $tracked = in_array($type, ['intro', 'scope', 'options', 'compare', 'benefits', 'related', 'finder'], true)
                    ? $type : $type.'.heading';
                if (in_array($tracked, $edited, true)) {
                    continue;
                }
                $heading = Arr::get($current, $type.'.heading');
                if (filled($heading)) {
                    $content['layout'][$i]['heading'] = $heading;
                } elseif (in_array($type, ['intro', 'scope', 'options', 'compare', 'benefits', 'related', 'finder'], true)) {
                    unset($content['layout'][$i]['heading']);
                }
            }
        }

        return $content;
    }
}
