<?php

namespace App\Support;

use App\Models\LandingPage;
use Illuminate\Support\Arr;

/** Keeps the two heading controls in sync and records edits to pages with their own design. */
class LandingEdits
{
    public const HEADINGS = [
        'trust', 'finder', 'intro', 'scope', 'options', 'compare', 'steps', 'work', 'video',
        'reviews', 'benefits', 'checklist', 'related', 'faqs', 'offices', 'closing',
    ];

    public const FIELDS = [
        'hero.headline' => 'Main headline',
        'hero.subheadline' => 'Introduction under the main headline',
        'hero.points' => 'Key points at the top',
        'hero.image' => 'Top photo',
        'hero.reply_note' => 'Response promise',
        'hero.cta' => 'Main button',
        'hero.price_note' => 'Government fee line',
        'hero.form_title' => 'Top form heading',
        'hero.form_subtitle' => 'Top form introduction',
        'hero.form_button' => 'Top form button',
        'hero.form_note' => 'Note under the top form',
        'hero.form_success' => 'Message after sending',
        'hero.form_fields' => 'Enquiry form fields',
        'experience.hero_eyebrow' => 'Small heading above the main headline',
        'experience.hero_search' => 'Search at the top',
        'experience.popular' => 'Popular searches',
        'experience.whatsapp' => 'WhatsApp links',
        'experience.closing' => 'Closing enquiry form',
        'header' => 'Header and phone bar',
        'trust.heading' => 'Trust strip heading',
        'stats' => 'Trust strip numbers',
        'finder' => 'BIS certification costs',
        'intro' => 'About the service',
        'scope' => 'Scope of services',
        'options' => 'Options',
        'compare' => 'Us vs others',
        'steps.heading' => 'Process heading',
        'steps.items' => 'Process steps',
        'checklist.heading' => 'Documents heading',
        'checklist.intro' => 'Documents introduction',
        'checklist.groups' => 'Document lists',
        'checklist.note' => 'Documents note',
        'checklist.photo' => 'Documents photo',
        'work.heading' => 'Work photos heading',
        'work.intro' => 'Work photos introduction',
        'work.photos' => 'Work photos',
        'work.hidden' => 'Hide work photos',
        'video.text' => 'Video text',
        'benefits' => 'Why choose us',
        'related' => 'Related products',
        'reviews.heading' => 'Reviews heading',
        'reviews.hidden' => 'Hide reviews',
        'faqs.heading' => 'FAQ heading',
        'faqs.intro' => 'FAQ introduction',
        'faqs.help' => 'FAQ help box',
        'faqs.items' => 'FAQ questions',
        'offices.heading' => 'Offices heading',
        'offices.intro' => 'Offices introduction',
        'offices.directions' => 'Office directions link',
        'offices.hidden' => 'Hide offices',
        'closing.heading' => 'Closing heading',
        'closing.text' => 'Closing text',
        'closing.call' => 'Closing call button',
        'layout.order' => 'Section order',
        'layout.visibility' => 'Section visibility',
        'layout.menu' => 'Section menu names',
    ];

    public static function fillDefaults(array $content): array
    {
        foreach (['header.show_phone', 'options.show_price', 'closing.show_call'] as $key) {
            if (Arr::get($content, $key) === null) {
                Arr::set($content, $key, true);
            }
        }

        return $content;
    }

    public static function prepare(array $content, LandingPage $record): array
    {
        $original = $record->content ?? [];
        $content = LandingVisibility::syncEdits($content, $original);
        $content = LandingExtraSections::prepare($content, $original, $record->path);
        $baselineRows = LandingLayout::forForm($original, $record->path);
        $baselineByType = [];
        foreach ($baselineRows as $row) {
            if (! LandingLayout::isRepeatable((string) ($row['type'] ?? ''))) {
                $baselineByType[$row['type']] = trim((string) ($row['heading'] ?? ''));
            }
        }

        if (isset($content['layout']) && is_array($content['layout'])) {
            foreach ($content['layout'] as $i => $row) {
                if (! is_array($row)) {
                    continue;
                }
                $type = (string) ($row['type'] ?? '');
                if (! in_array($type, self::HEADINGS, true)) {
                    continue;
                }
                $section = trim((string) data_get($content, $type.'.heading', ''));
                $layout = trim((string) ($row['heading'] ?? ''));
                $oldSection = trim((string) data_get($original, $type.'.heading', ''));
                $oldLayout = $baselineByType[$type] ?? $oldSection;

                if ($section !== $oldSection && $layout === $oldLayout) {
                    // The editor changed the heading on the section's own tab.
                    $content['layout'][$i]['heading'] = $section;
                } elseif ($layout === '' && $oldLayout !== '' && $section === $oldSection) {
                    // Clearing the layout heading restores the default heading.
                    Arr::set($content, $type.'.heading', null);
                }
            }
        }

        // Interactive design headings and the Sections & header list describe the same sections.
        foreach (['planner' => 'planner', 'explorer' => 'explorer', 'library' => 'library'] as $type => $group) {
            if (! isset($content['layout']) || ! is_array($content['layout'])) {
                break;
            }
            foreach ($content['layout'] as $i => $row) {
                if (! is_array($row) || ($row['type'] ?? '') !== $type) {
                    continue;
                }
                if ($type === 'explorer') {
                    $oldSpecial = LandingLayout::specializedHeading($record->path, $original);
                    $target = $content;
                    $target['experience']['duplicate'] = $original['experience']['duplicate'] ?? null;
                    $newSpecial = LandingLayout::specializedHeading($record->path, $target);
                    if ($oldSpecial || $newSpecial) {
                        $content = self::syncSpecializedHeading($content, $i, $original, $oldSpecial, $newSpecial, $baselineByType[$type] ?? '');

                        continue;
                    }
                }
                $key = 'experience.'.$group.'.heading';
                $section = trim((string) Arr::get($content, $key, ''));
                $oldSection = trim((string) Arr::get($original, $key, ''));
                $layout = trim((string) ($row['heading'] ?? ''));
                $oldLayout = $baselineByType[$type] ?? '';
                if ($section !== $oldSection && $layout === $oldLayout) {
                    $content['layout'][$i]['heading'] = $section;
                } elseif ($layout !== $oldLayout) {
                    Arr::set($content, $key, $layout !== '' ? $layout : null);
                }
            }
        }

        $saved = $original['experience'] ?? [];
        $content['experience'] = is_array($content['experience'] ?? null) ? $content['experience'] : [];
        if (isset($saved['duplicate'])) {
            $duplicate = $saved['duplicate'];
            $edited = $content['experience']['duplicate'] ?? [];
            foreach (['category', 'replacements'] as $key) {
                if (is_array($edited) && array_key_exists($key, $edited)) {
                    $duplicate[$key] = is_array($edited[$key]) ? array_values($edited[$key]) : $edited[$key];
                }
            }
            $content['experience']['duplicate'] = $duplicate;
        } else {
            unset($content['experience']['duplicate']);
        }

        // Keep dedicated content when the editor switches to another design and hides its tab.
        $source = LandingDuplicate::sourcePath($record->path, $original);
        $dedicated = LandingEditor::isDedicated($source, $content);
        $active = match (true) {
            ! $dedicated => null,
            str_contains($source, 'emi-emc') => 'emc',
            str_contains($source, 'msds') => 'msds',
            str_contains($source, 'lmpc') => 'lmpc',
            str_contains($source, 'wpc') => 'wpc',
            default => null,
        };
        foreach ((array) ($saved['interactive'] ?? []) as $design => $interactive) {
            if ($design !== $active && ! array_key_exists($design, (array) ($content['experience']['interactive'] ?? []))) {
                $content['experience']['interactive'][$design] = $interactive;
            }
        }
        if ($active !== 'msds' && isset($original['msds_regulations']) && ! array_key_exists('msds_regulations', $content)) {
            $content['msds_regulations'] = $original['msds_regulations'];
        }

        // The separate background photo is editable only on the previous design.
        if (($content['experience']['template'] ?? 'auto') !== 'previous') {
            foreach (['backdrop', 'backdrop_alt', 'hue'] as $key) {
                if (isset($original['hero'][$key]) && blank($content['hero'][$key] ?? null)) {
                    $content['hero'][$key] = $original['hero'][$key];
                }
            }
        }

        $oldTemplate = $original['experience']['template'] ?? 'auto';
        $newTemplate = $content['experience']['template'] ?? 'auto';
        if ($oldTemplate === 'previous' && $newTemplate !== 'previous'
            && empty($original['interactive_layout'])
            && empty($content['interactive_layout'])
            && ! empty($content['layout']) && is_array($content['layout'])) {
            $target = $original;
            $target['experience']['template'] = $newTemplate;
            $content['layout'] = LandingLayout::addInteractive($content['layout'], $record->path, $target);
        }

        $normalized = LandingLayout::normalize($content);

        $baseline = $original;
        $baseline['layout'] = $baselineRows;
        $baseline = LandingLayout::normalize(self::fillDefaults($baseline));

        $edited = array_values(array_filter((array) ($saved['edited_fields'] ?? []), 'is_string'));
        $selected = $content['experience']['edited_fields'] ?? null;
        if (is_array($selected)) {
            $edited = array_values(array_filter($selected, fn ($v) => is_string($v) && isset(self::FIELDS[$v])));
        }

        $beforeRows = array_values(array_filter((array) ($baseline['layout'] ?? []), 'is_array'));
        $afterRows = array_values(array_filter((array) ($normalized['layout'] ?? []), 'is_array'));
        $wasCustom = LandingLayout::hasCustomOrder($original, $record->path);
        $reordered = LandingLayout::reordered($beforeRows, $afterRows);
        $designChanged = ($oldTemplate ?: 'auto') !== ($newTemplate ?: 'auto');

        // The editor may already have rearranged the form to show the newly selected design's default order.
        if ($reordered && $designChanged && ! $wasCustom) {
            $targetRows = LandingLayout::sortDefault($afterRows, $record->path, self::withTemplate($original, $newTemplate));
            if (! LandingLayout::reordered($afterRows, $targetRows)) {
                $reordered = false;
            }
        }

        $visibility = self::visibilityChanges($beforeRows, $afterRows);
        $changedMenus = self::changedMenus($beforeRows, $afterRows, $record->path, $normalized);

        foreach (array_keys(self::FIELDS) as $field) {
            $changed = match ($field) {
                'layout.order' => $reordered,
                'layout.visibility' => $visibility !== [],
                'layout.menu' => $changedMenus !== [],
                default => self::value($baseline, $field) !== self::value($normalized, $field),
            };
            if ($changed) {
                $edited[] = $field;
            }
        }
        $edited = array_values(array_unique($edited));

        // Preserve content that older WPC, LMPC and MSDS pages displayed without tracking it.
        $legacy = LandingDedicatedContent::legacyFields($record->path, $original);
        if (is_array($selected)) {
            $savedEdited = array_values(array_filter((array) ($saved['edited_fields'] ?? []), 'is_string'));
            $remainingLegacy = [];
            foreach ($legacy as $field) {
                $changed = self::value($baseline, $field) !== self::value($normalized, $field);
                if ($changed) {
                    continue;
                }
                if (in_array($field, $selected, true)) {
                    $remainingLegacy[] = $field;
                    if (! in_array($field, $savedEdited, true)) {
                        $edited = array_values(array_diff($edited, [$field]));
                    }
                }
            }
            $legacy = $remainingLegacy;
        } else {
            foreach ($legacy as $field) {
                if (self::value($baseline, $field) !== self::value($normalized, $field)) {
                    $legacy = array_values(array_diff($legacy, [$field]));
                }
            }
        }
        if (in_array(LandingDedicatedContent::design($record->path, $original), ['wpc', 'lmpc', 'msds'], true)) {
            $normalized['experience']['dedicated_tracking'] = true;
            if ($legacy) {
                $normalized['experience']['legacy_fields'] = array_values($legacy);
            } else {
                unset($normalized['experience']['legacy_fields']);
            }
        }

        // Visibility is tracked separately for each section. Older pages keep their previous behaviour.
        $hadVisibility = in_array('layout.visibility', (array) ($saved['edited_fields'] ?? []), true);
        $trackedVisibility = isset($saved['visibility_changes']) && is_array($saved['visibility_changes'])
            ? array_values(array_filter($saved['visibility_changes'], 'is_string')) : null;
        if (! in_array('layout.visibility', $edited, true)) {
            unset($normalized['experience']['visibility_changes']);
        } elseif ($trackedVisibility !== null || ! $hadVisibility || (is_array($selected) && ! $hadVisibility)) {
            if ($trackedVisibility === null && $visibility === [] && ! $hadVisibility) {
                // The editor selected the whole visibility setting manually.
                unset($normalized['experience']['visibility_changes']);
            } else {
                $normalized['experience']['visibility_changes'] = array_values(array_unique(array_merge($trackedVisibility ?? [], $visibility)));
            }
        } else {
            unset($normalized['experience']['visibility_changes']);
        }

        $removedOrder = is_array($selected) && ! in_array('layout.order', $selected, true)
            && (in_array('layout.order', (array) ($saved['edited_fields'] ?? []), true));
        $custom = $wasCustom;
        if ($removedOrder) {
            $custom = false;
        }
        if ($reordered || in_array('layout.order', $edited, true)) {
            $custom = true;
        }
        if ($afterRows !== []) {
            $normalized['experience']['custom_order'] = $custom;
            if (! $custom && ($designChanged || $removedOrder)) {
                $normalized['layout'] = array_values(LandingLayout::sortDefault(
                    $normalized['layout'], $record->path, self::withTemplate($original, $newTemplate)
                ));
            }
        } elseif (array_key_exists('custom_order', $saved)) {
            $normalized['experience']['custom_order'] = $custom;
        }

        // Dedicated designs have their own menu. Remember which menu entries the editor changed.
        $menuChanges = array_merge(
            array_values(array_filter((array) ($saved['menu_changes'] ?? []), 'is_string')),
            $changedMenus,
        );
        if (! in_array('layout.menu', $edited, true)) {
            $menuChanges = [];
        }
        if ($menuChanges || isset($saved['menu_changes'])) {
            $normalized['experience']['menu_changes'] = array_values(array_unique($menuChanges));
        }
        if ($edited || isset($saved['edited_fields']) || is_array($selected)) {
            $normalized['experience']['edited_fields'] = $edited;
        }
        if (! empty($saved['stable_extra_sections'])) {
            $normalized['experience']['stable_extra_sections'] = true;
        }

        if (LandingEditor::isDedicated($record->path, $original) && ! LandingEditor::isDedicated($record->path, $normalized)) {
            $conversion = $normalized;
            $conversion['experience']['duplicate'] = $original['experience']['duplicate'] ?? null;
            if ($conversion['experience']['duplicate'] === null) {
                unset($conversion['experience']['duplicate']);
            }
            $effective = array_values(array_unique(array_merge($edited, $legacy)));
            $normalized = LandingDedicatedContent::convert($conversion, $record->path, $effective);
        }

        if (LandingLayout::specializedHeading($record->path, $normalized)) {
            $normalized['experience']['specialized_headings'] = true;
        }

        return $normalized;
    }

    private static function withTemplate(array $content, mixed $template): array
    {
        $content['experience']['template'] = $template;

        return $content;
    }

    private static function syncSpecializedHeading(array $content, int|string $i, array $original, ?string $oldSpecial, ?string $newSpecial, string $oldLayout): array
    {
        $text = fn ($value): string => trim((string) ($value ?? ''));
        $layout = $text($content['layout'][$i]['heading'] ?? '');

        if ($newSpecial) {
            $special = $text(Arr::get($content, $newSpecial, ''));
            $previous = $text(Arr::get($original, $newSpecial, ''));
            if ($special !== $previous && ($layout === $oldLayout || ! $oldSpecial)) {
                $content['layout'][$i]['heading'] = $special;
            } elseif ($layout !== $oldLayout && $oldSpecial) {
                Arr::set($content, $newSpecial, $layout !== '' ? $layout : null);
            } elseif ($oldSpecial) {
                // Keep the heading visitors currently see, and show that heading in the specialized tab.
                if ($layout !== '' && $layout !== $special) {
                    Arr::set($content, $newSpecial, $layout);
                }
            } else {
                // Entering a specialized design: its own heading controls the main tests.
                $content['layout'][$i]['heading'] = $special;
            }

            return $content;
        }

        // Leaving a specialized design: the shared explorer uses the explorer heading.
        $key = 'experience.explorer.heading';
        if ($layout !== $oldLayout) {
            Arr::set($content, $key, $layout !== '' ? $layout : null);
        } else {
            $content['layout'][$i]['heading'] = $text(Arr::get($content, $key, ''));
        }

        return $content;
    }

    /** Built-in sections whose visibility the editor changed, including deleted sections. */
    private static function visibilityChanges(array $before, array $after): array
    {
        $old = [];
        $new = [];
        foreach ($before as $row) {
            if (! LandingLayout::isRepeatable((string) ($row['type'] ?? ''))) {
                $old[self::rowKey($row)] = LandingLayout::enabled($row);
            }
        }
        foreach ($after as $row) {
            if (! LandingLayout::isRepeatable((string) ($row['type'] ?? ''))) {
                $new[self::rowKey($row)] = LandingLayout::enabled($row);
            }
        }
        $changes = [];
        foreach ($old as $key => $enabled) {
            if (! array_key_exists($key, $new) || $new[$key] !== $enabled) {
                $changes[] = (string) $key;
            }
        }
        foreach ($new as $key => $enabled) {
            if (! array_key_exists($key, $old) && ! $enabled) {
                $changes[] = (string) $key;
            }
        }

        return $changes;
    }

    private static function changedMenus(array $before, array $after, string $path, array $content): array
    {
        $old = [];
        foreach ($before as $row) {
            $old[self::rowKey($row)] = trim((string) ($row['menu'] ?? ''));
        }
        $defaults = null;
        $changes = [];
        foreach ($after as $row) {
            $key = self::rowKey($row);
            $menu = trim((string) ($row['menu'] ?? ''));
            if (array_key_exists($key, $old)) {
                if ($old[$key] !== $menu) {
                    $changes[] = $key;
                }

                continue;
            }
            if ($menu === '') {
                continue;
            }
            if ($defaults === null) {
                $defaults = [];
                $initial = ['experience' => [
                    'template' => $content['experience']['template'] ?? 'auto',
                    'duplicate' => $content['experience']['duplicate'] ?? [],
                ]];
                foreach (LandingLayout::forForm($initial, $path) as $default) {
                    $defaults[self::rowKey($default)] = trim((string) ($default['menu'] ?? ''));
                }
            }
            if (($defaults[$key] ?? '') !== $menu) {
                $changes[] = $key;
            }
        }

        return $changes;
    }

    /** Apply content entered while creating a page with its own design. */
    public static function prepareNew(array $content, string $path): array
    {
        $content = LandingExtraSections::ensure($content);
        $special = LandingLayout::specializedHeading($path, $content);
        if ($special && isset($content['layout']) && is_array($content['layout'])) {
            foreach ($content['layout'] as $i => $row) {
                if (! is_array($row) || ($row['type'] ?? '') !== 'explorer') {
                    continue;
                }
                $heading = trim((string) Arr::get($content, $special, ''));
                $layoutHeading = trim((string) ($row['heading'] ?? ''));
                if ($heading !== '') {
                    $content['layout'][$i]['heading'] = $heading;
                } elseif ($layoutHeading !== '') {
                    Arr::set($content, $special, $layoutHeading);
                }
            }
        }
        $normalized = LandingLayout::normalize($content);
        $template = $normalized['experience']['template'] ?? 'auto';
        $initialContent = ['experience' => [
            'template' => $template,
            'duplicate' => $normalized['experience']['duplicate'] ?? [],
        ]];
        $initial = LandingLayout::normalize(self::fillDefaults([
            'layout' => LandingLayout::forForm($initialContent, $path),
        ]));
        $beforeRows = array_values(array_filter((array) ($initial['layout'] ?? []), 'is_array'));
        $afterRows = array_values(array_filter((array) ($normalized['layout'] ?? []), 'is_array'));
        $reordered = LandingLayout::reordered($beforeRows, $afterRows);
        $visibility = $afterRows === [] ? [] : self::visibilityChanges($beforeRows, $afterRows);
        $changedMenus = self::changedMenus($beforeRows, $afterRows, $path, $normalized);

        if ($special) {
            $normalized['experience']['specialized_headings'] = true;
        }
        if (! LandingEditor::isDedicated($path, $normalized)) {
            if ($afterRows !== []) {
                $normalized['experience'] = is_array($normalized['experience'] ?? null) ? $normalized['experience'] : [];
                $normalized['experience']['custom_order'] = $reordered
                    || in_array('layout.order', (array) ($normalized['experience']['edited_fields'] ?? []), true);
            }

            return $normalized;
        }
        $source = LandingDuplicate::sourcePath($path, $normalized);
        $current = LandingEditor::catalog($source)['current'] ?? [];
        $edited = array_values(array_filter((array) ($normalized['experience']['edited_fields'] ?? []), fn ($v) => is_string($v) && isset(self::FIELDS[$v])));

        foreach (array_keys(self::FIELDS) as $field) {
            if (in_array($field, ['layout.order', 'layout.visibility', 'layout.menu'], true)) {
                $changed = match ($field) {
                    'layout.order' => $reordered,
                    'layout.visibility' => $visibility !== [],
                    'layout.menu' => $changedMenus !== [],
                };
                if ($changed) {
                    $edited[] = $field;
                }

                continue;
            }
            $value = self::value($normalized, $field);
            if ($value === null || $value === self::value($initial, $field)) {
                continue;
            }
            if ($value === self::value($current, $field)) {
                continue;
            }
            // The default layout headings are generated by the editor.
            if (str_ends_with($field, '.heading')) {
                $type = strstr($field, '.', true);
                if ($value === (LandingLayout::HEADINGS[$type] ?? null)) {
                    continue;
                }
            }
            $edited[] = $field;
        }
        if ($edited) {
            $normalized['experience']['edited_fields'] = array_values(array_unique($edited));
        }
        if ($afterRows !== []) {
            $normalized['experience']['custom_order'] = in_array('layout.order', $edited, true);
        }
        if (in_array('layout.visibility', $edited, true) && $visibility !== []) {
            $normalized['experience']['visibility_changes'] = $visibility;
        }
        if (in_array('layout.menu', $edited, true)) {
            $normalized['experience']['menu_changes'] = array_values(array_unique($changedMenus));
        }
        if (in_array(LandingDedicatedContent::design($path, $normalized), ['wpc', 'lmpc', 'msds'], true)) {
            $normalized['experience']['dedicated_tracking'] = true;
            unset($normalized['experience']['legacy_fields']);
        }

        return $normalized;
    }

    private static function value(array $content, string $field): mixed
    {
        $layout = array_values(array_filter((array) ($content['layout'] ?? []), 'is_array'));
        $value = match ($field) {
            'hero.form_fields' => array_intersect_key((array) ($content['hero'] ?? []), array_flip([
                'name_label', 'phone_label', 'email_label', 'product_label', 'product_placeholder',
                'company_label', 'certification_label', 'optional_label', 'email_required',
                'show_company', 'company_required', 'show_certification', 'certification',
            ])),
            'hero.image' => array_intersect_key((array) ($content['hero'] ?? []), array_flip(['image', 'image_alt', 'photo_display'])),
            'experience.hero_search' => array_intersect_key((array) ($content['experience'] ?? []), array_flip([
                'hide_hero_search', 'search_label', 'search_placeholder', 'search_button',
            ])),
            'experience.popular' => array_intersect_key((array) ($content['experience'] ?? []), array_flip(['popular', 'popular_label'])),
            'checklist.photo' => array_intersect_key((array) ($content['checklist'] ?? []), array_flip(['image', 'image_alt', 'image_caption'])),
            'faqs.help' => array_intersect_key((array) ($content['faqs'] ?? []), array_flip(['help_title', 'help_text'])),
            'experience.whatsapp' => array_intersect_key((array) ($content['experience'] ?? []), array_flip(['hide_whatsapp', 'whatsapp'])),
            'closing.call' => array_intersect_key((array) ($content['closing'] ?? []), array_flip(['call_label', 'show_call'])),
            'layout.order' => array_map(fn ($r) => self::rowKey($r), $layout),
            'layout.visibility' => collect($layout)
                ->filter(fn ($r) => ($r['enabled'] ?? true) !== false)
                ->map(fn ($r) => self::rowKey($r))->sort()->values()->all(),
            'layout.menu' => collect($layout)->mapWithKeys(fn ($r) => [self::rowKey($r) => $r['menu'] ?? ''])->all(),
            default => Arr::get($content, $field),
        };

        return self::clean($value);
    }

    private static function rowKey(array $row): string
    {
        $type = (string) ($row['type'] ?? '');

        return LandingLayout::isRepeatable($type) ? $type.'-'.($row['id'] ?? '') : $type;
    }

    private static function clean(mixed $value): mixed
    {
        if (is_array($value)) {
            $out = [];
            foreach ($value as $key => $child) {
                // Default presentation settings are filled in by the editor on the first save.
                if (in_array($key, ['icon_align', 'meta_align', 'icon_size', 'image_align', 'image_size', 'image_focus'], true)) {
                    continue;
                }
                $child = self::clean($child);
                if ($child !== null) {
                    $out[$key] = $child;
                }
            }
            if ($out === []) {
                return null;
            }
            if (array_is_list($value)) {
                return array_values($out);
            }
            ksort($out);

            return $out;
        }
        if ($value === null || $value === '' || $value === false) {
            return null;
        }

        return is_string($value) ? trim($value) : $value;
    }
}
