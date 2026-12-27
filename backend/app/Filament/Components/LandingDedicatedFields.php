<?php

namespace App\Filament\Components;

use App\Support\LandingEditor;
use Closure;
use Filament\Actions\Action;
use Filament\Forms\Components\Repeater;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\Textarea;
use Filament\Forms\Components\TextInput;
use Filament\Schemas\Components\Actions;
use Filament\Schemas\Components\Section;
use Filament\Schemas\Components\Tabs\Tab;
use Filament\Schemas\Components\Text;
use Filament\Schemas\Components\Utilities\Get;
use Filament\Schemas\Components\Utilities\Set;
use Filament\Support\Icons\Heroicon;
use Illuminate\Support\Arr;
use Illuminate\Support\HtmlString;
use Illuminate\Support\Str;
use Livewire\Component as LivewireComponent;

class LandingDedicatedFields
{
    private static ?array $defaults = null;

    public const CONTENT = [
        'hero' => 'Top of page and enquiry form',
        'steps' => 'How it works',
        'checklist' => 'Documents',
        'faqs' => 'FAQ',
        'other' => 'Contact links, reviews, offices and closing section',
    ];

    public static function defaults(string $design, ?string $group = null): array
    {
        if (self::$defaults === null) {
            $file = resource_path('landing-editor/dedicated-defaults.json');
            self::$defaults = is_file($file) ? (json_decode((string) file_get_contents($file), true) ?: []) : [];
        }

        return $group === null ? (self::$defaults[$design] ?? []) : (self::$defaults[$design][$group] ?? []);
    }

    public static function design(LivewireComponent $livewire): ?string
    {
        $path = LandingEditor::source($livewire);
        if (! LandingEditor::isDedicated($path, (array) data_get($livewire, 'data.content', []))) {
            return null;
        }
        $p = preg_replace('#^lp/#', '', $path);

        return match (true) {
            str_starts_with($p, 'emi-emc') => 'emc',
            str_starts_with($p, 'msds') => 'msds',
            str_starts_with($p, 'lmpc') => 'lmpc',
            str_starts_with($p, 'wpc') => 'wpc',
            default => null,
        };
    }

    public static function tabs(): array
    {
        $s = fn (string $label) => ['text', $label];
        $a = fn (string $label) => ['area', $label];
        $l = fn (string $label) => ['list', $label];

        $designs = [
            'wpc' => ['WPC declaration & RF reports', [
                'bands' => ['Frequencies, RF standards and GSR numbers', [
                    'label' => $s('Wireless technology'), 'band' => $s('Frequency band'),
                    'gsr' => $s('GSR number'), 'date' => $s('Notification date'),
                    'standard' => $s('RF test standard'), 'note' => $a('What to check'),
                ]],
                'checks' => ['RF report checklist', ['title' => $s('Check'), 'text' => $a('Explanation')]],
                'devices' => ['Wireless devices', [
                    'label' => $s('Device'), 'short' => $s('Short name'),
                    'note' => $a('Advice'), 'related' => $l('Related approvals'),
                ]],
                'radios' => ['Previously saved radio technologies', ['label' => $s('Technology'), 'band' => $s('Frequency band')]],
                'products' => ['Previously saved searchable products', []],
                'applicants' => ['Applicant types', ['label' => $s('Applicant'), 'text' => $a('Advice')]],
                'process' => ['Responsibilities in each process step', [
                    'you' => $a('What the visitor does'), 'us' => $a('What Instacertify does'),
                ]],
                'approvals' => ['Related approvals', [
                    'title' => $s('Approval'), 'subtitle' => $s('Short description'),
                    'text' => $a('Explanation'), 'href' => ['link', 'Read more link'],
                ]],
                'blockers' => ['Help with common problems', [
                    'label' => $s('Problem'), 'title' => $s('Solution heading'),
                    'text' => $a('Explanation'), 'points' => $l('What we do'), 'action' => $s('Enquiry button'),
                ]],
            ]],
            'emc' => ['EMI/EMC tests & products', [
                'tests' => ['EMI/EMC tests', [
                    'title' => $s('Test name'), 'standard' => $s('Standards'),
                    'description' => $a('Description'), 'keywords' => $a('Search keywords'),
                ]],
                'products' => ['Products and their standards', [
                    'label' => $s('Product category'), 'short' => $s('Short name'),
                    'examples' => $a('Example products'), 'standards' => $l('Standards'),
                    'note' => $a('Advice'), 'keywords' => $a('Search keywords'),
                ]],
                'markets' => ['Destination markets', ['label' => $s('Market'), 'note' => $a('Advice')]],
            ]],
            'msds' => ['MSDS products & safety data', [
                'products' => ['Products', ['label' => $s('Product'), 'note' => $a('Advice')]],
                'markets' => ['Destination markets', [
                    'label' => $s('Market'), 'standard' => $s('Requirements'), 'note' => $a('Advice'),
                ]],
                'sections' => ['16 sections of a safety data sheet', ['title' => $s('Section title'), 'text' => $a('Explanation')]],
            ]],
            'lmpc' => ['LMPC roles, products & labels', [
                'roles' => ['Business roles and documents', [
                    'label' => $s('Business role'), 'title' => $s('Heading'),
                    'description' => $a('Description'), 'route' => $s('Registration route'),
                    'authority' => $a('Authority'), 'note' => $a('Note'),
                    'documents' => $l('Required documents'),
                ]],
                'products' => ['Products', ['label' => $s('Product'), 'note' => $a('Advice')]],
                'labels' => ['Product label declarations', [
                    'title' => $s('Declaration'), 'text' => $a('Explanation'),
                    'imported' => $a('Example for imported products'), 'domestic' => $a('Example for domestic products'),
                ]],
            ]],
        ];

        $tabs = [];
        foreach ($designs as $design => [$title, $groups]) {
            $schema = [
                Text::make('Load the current content to edit it. Items left out keep their default content. Delete an item here to restore its default. Use Fix text, images & links to change any other text, hide sections or reorder them.')
                    ->color('gray')->columnSpanFull(),
            ];
            if ($design === 'wpc') {
                $schema[] = Section::make('RF report and GSR introduction')->columns(2)->columnSpanFull()->collapsed()->schema([
                    self::text('heading', 'Section heading', 160)
                        ->placeholder('RF reports and WPC requirements')->columnSpanFull(),
                    self::area('intro', 'Introduction', 1000)
                        ->placeholder('For wireless products that operate in licence-exempt frequency bands, the applicant makes a one-time WPC ETA self-declaration for each product. The declaration is based on your RF test report and must state the GSR number that applies to each frequency.'),
                ]);
            }
            foreach ($groups as $group => [$label, $fields]) {
                $description = null;
                if ($design === 'wpc' && $group === 'process') {
                    $description = 'Edit the process step titles and descriptions under 7. How it works.';
                } elseif ($design === 'lmpc' && $group === 'roles') {
                    $description = 'Document lists entered here take priority over the documents under 11. Documents.';
                } elseif ($design === 'lmpc' && $group === 'labels') {
                    $description = 'The example labels may show a retail product’s MRP. Consulting prices are not shown.';
                } elseif ($design === 'wpc' && $group === 'products') {
                    $description = 'This list was used by the previous product search. Edit Wireless devices to change the products explained on the current page.';
                }
                $schema[] = Section::make($label)->description($description)->columnSpanFull()->collapsed()
                    ->schema([self::group($design, $group, $label, $fields)]);
            }
            $tabs[] = Tab::make($title)->icon(Heroicon::OutlinedAdjustmentsHorizontal)
                ->statePath('experience.interactive.'.$design)->columns(2)
                ->visible(fn (LivewireComponent $livewire) => self::design($livewire) === $design)
                ->schema($schema);
        }

        return $tabs;
    }

    private static function options(string $design, string $group): array
    {
        $out = [];
        foreach (self::defaults($design, $group) as $i => $item) {
            $label = $item['label'] ?? $item['title'] ?? $item['name'] ?? $item['you'] ?? (string) $item['item_id'];
            if (($design === 'wpc' && $group === 'process') || ($design === 'msds' && $group === 'sections')) {
                $label = ($i + 1).'. '.$label;
            }
            $out[(string) $item['item_id']] = $label;
        }

        return $out;
    }

    private static function itemState(array $item, array $fields): array
    {
        $out = ['item_id' => (string) ($item['item_id'] ?? '')];
        foreach ($fields as $name => [$type]) {
            if (! array_key_exists($name, $item)) {
                continue;
            }
            $out[$name] = $type === 'list'
                ? LandingEditor::repeaterState(array_values((array) $item[$name]), 'text')
                : $item[$name];
        }

        return $out;
    }

    /** Use the documents currently shown for each LMPC role. */
    private static function items(string $design, string $group, LivewireComponent $livewire): array
    {
        $items = self::defaults($design, $group);
        if ($design !== 'lmpc' || $group !== 'roles') {
            return $items;
        }
        $content = (array) data_get($livewire, 'data.content', []);
        $active = (array) data_get($content, 'experience.edited_fields', []);
        if (isset($livewire->record) && $livewire->record instanceof \App\Models\LandingPage
            && ! array_key_exists('edited_fields', (array) ($content['experience'] ?? []))) {
            $active = \App\Support\LandingDedicatedContent::effectiveFields($livewire->record->path, $livewire->record->content ?? []);
        }
        $groups = in_array('checklist.groups', $active, true)
            ? array_values(array_filter((array) data_get($content, 'checklist.groups', []), 'is_array'))
            : [];
        $find = function (string $pattern) use ($groups): array {
            foreach ($groups as $g) {
                if (preg_match($pattern, (string) ($g['title'] ?? ''))) {
                    return array_values(array_filter(array_map(
                        fn ($v) => is_array($v) ? (string) ($v['text'] ?? '') : (string) $v,
                        (array) ($g['items'] ?? [])
                    ), fn ($v) => $v !== ''));
                }
            }

            return [];
        };
        $importer = $find('/importer/i');
        $packer = $find('/manufacturer|packer/i');
        foreach ($items as $i => $item) {
            $custom = match ($item['item_id']) {
                'importer' => $importer,
                'manufacturer', 'packer' => $packer,
                default => [],
            };
            if ($custom) {
                $items[$i]['documents'] = $custom;
            }
        }

        return $items;
    }

    private static function group(string $design, string $group, string $label, array $fields): Repeater
    {
        $products = $design === 'wpc' && $group === 'products';
        $load = Action::make('loadDedicated'.Str::studly($design.$group))->label('Load current content')
            ->action(function (Set $set, LivewireComponent $livewire) use ($design, $group, $fields, $products): void {
                $state = [];
                foreach (self::items($design, $group, $livewire) as $item) {
                    if ($products) {
                        unset($item['item_id']);
                        $state[(string) Str::uuid()] = $item;
                    } else {
                        $state[(string) Str::uuid()] = self::itemState($item, $fields);
                    }
                }
                $set($group, $state);
            })
            ->requiresConfirmation(fn (Get $get) => filled($get($group)))
            ->modalHeading('Load current content')
            ->modalDescription('Load the default content into this list? This replaces the list currently in this field. Save the page to keep your changes.');

        if ($products) {
            return Repeater::make($group)->label($label)->columns(2)->defaultItems(0)->maxItems(60)
                ->reorderable()->collapsible()->collapsed()->columnSpanFull()->addActionLabel('Add product')
                ->itemLabel(fn (array $state): ?string => $state['name'] ?? null)
                ->schema([
                    self::text('name', 'Product name', 120)->required(),
                    Select::make('device')->label('Device')->options(fn () => self::options('wpc', 'devices'))->required(),
                    Select::make('radios')->label('Radio technologies')->multiple()
                        ->options(fn () => self::options('wpc', 'radios'))->columnSpanFull(),
                    self::area('keywords', 'Search keywords', 600),
                ])->hintAction($load);
        }

        $schema = [
            Select::make('item_id')->label('Item to edit')->required()->searchable()->distinct()->live()->columnSpanFull()
                ->options(fn () => self::options($design, $group))
                ->afterStateUpdated(function ($state, Set $set, LivewireComponent $livewire) use ($design, $group, $fields): void {
                    foreach (self::items($design, $group, $livewire) as $item) {
                        if ((string) $item['item_id'] === (string) $state) {
                            foreach (self::itemState($item, $fields) as $name => $value) {
                                if ($name !== 'item_id') {
                                    $set($name, $value);
                                }
                            }
                            break;
                        }
                    }
                }),
        ];
        foreach ($fields as $name => [$type, $fieldLabel]) {
            if ($design === 'lmpc' && $group === 'labels' && in_array($name, ['imported', 'domestic'], true)) {
                $schema[] = Textarea::make($name)->label($fieldLabel)->rows(2)->maxLength(300)->columnSpanFull()
                    ->rule(fn () => function (string $attribute, mixed $value, Closure $fail): void {
                        if (is_string($value) && preg_match('/\bFMCS\b|foreign manufacturers? certification scheme/i', $value)) {
                            $fail('Use “BIS certification for foreign manufacturers” or another description here.');
                        }
                    });
            } elseif ($type === 'list') {
                $schema[] = Repeater::make($name)->label($fieldLabel)
                    ->simple(TextInput::make('text')->required()->maxLength(300)->rule(fn () => self::copyRule()))
                    ->maxItems(20)->defaultItems(0)->reorderable()->columnSpanFull();
            } elseif ($type === 'link') {
                $schema[] = TextInput::make($name)->label($fieldLabel)->maxLength(2000)->columnSpanFull()
                    ->rule(fn () => function (string $attribute, mixed $value, Closure $fail): void {
                        if (filled($value) && ! LandingEditor::safeLink($value)) {
                            $fail('Use a page starting with /, a section starting with #, or a full https:// address.');
                        }
                    });
            } elseif ($type === 'area') {
                $schema[] = self::area($name, $fieldLabel, 1200);
            } else {
                $schema[] = self::text($name, $fieldLabel, 200);
            }
        }

        return Repeater::make($group)->label($label)->columns(2)->defaultItems(0)
            ->maxItems(max(1, count(self::defaults($design, $group))))
            ->collapsible()->collapsed()->columnSpanFull()->addActionLabel('Edit another item')
            ->itemLabel(function (array $state) use ($design, $group): ?string {
                $id = $state['item_id'] ?? null;

                return $id !== null && $id !== '' ? (self::options($design, $group)[(string) $id] ?? null) : null;
            })
            ->schema($schema)->hintAction($load);
    }

    private static function copyRule(): Closure
    {
        return function (string $attribute, mixed $value, Closure $fail): void {
            if (! is_string($value)) {
                return;
            }
            if (preg_match('/\bFMCS\b|foreign manufacturers? certification scheme/i', $value)) {
                $fail('Use “BIS certification for foreign manufacturers” or another description here.');
            }
            if (preg_match('/(?:₹|\bRs\.?|\bINR|\$|€|£)\s*\d|\b\d[\d,.]*\s*(?:rupees|INR)\b/iu', $value)) {
                $fail('Remove the price. Consulting prices are not shown on landing pages.');
            }
        };
    }

    private static function text(string $name, string $label, int $max): TextInput
    {
        return TextInput::make($name)->label($label)->maxLength($max)->rule(fn () => self::copyRule());
    }

    private static function area(string $name, string $label, int $max): Textarea
    {
        return Textarea::make($name)->label($label)->rows(2)->maxLength($max)->columnSpanFull()
            ->rule(fn () => self::copyRule());
    }

    /** Fields that can be loaded from the rendered page into the standard content tabs. */
    private static function contentFields(string $section): array
    {
        return match ($section) {
            'hero' => [
                'hero.headline', 'hero.subheadline', 'hero.points', 'hero.reply_note', 'hero.cta',
                'hero.form_title', 'hero.form_subtitle', 'hero.form_button', 'hero.form_success',
                'experience.hero_eyebrow',
            ],
            'steps' => ['steps.heading', 'steps.items'],
            'checklist' => ['checklist.heading', 'checklist.intro', 'checklist.groups'],
            'faqs' => ['faqs.heading', 'faqs.items'],
            'other' => [
                'experience.search_label', 'experience.search_placeholder', 'experience.search_button',
                'experience.whatsapp', 'experience.closing.form_title', 'experience.closing.form_subtitle',
                'experience.closing.form_button', 'reviews.heading', 'offices.heading', 'work.heading',
                'closing.heading', 'closing.text',
            ],
            default => [],
        };
    }

    private static function tracked(string $field): string
    {
        return match ($field) {
            'experience.search_label', 'experience.search_placeholder', 'experience.search_button' => 'experience.hero_search',
            'experience.closing.form_title', 'experience.closing.form_subtitle', 'experience.closing.form_button' => 'experience.closing',
            default => $field,
        };
    }

    public static function current(LivewireComponent $livewire, string $field): mixed
    {
        return Arr::get(LandingEditor::catalog(LandingEditor::source($livewire))['current'] ?? [], $field);
    }

    public static function contentSection(string $section): Section
    {
        $fields = self::contentFields($section);

        return Section::make('Content shown on this design')->compact()->columnSpanFull()->collapsed()
            ->description('This design has its own content. The fields below may contain older saved content, which appears only when you edit or select it.')
            ->visible(fn (LivewireComponent $livewire) => self::design($livewire) !== null && collect($fields)->contains(fn ($f) => filled(self::current($livewire, $f))))
            ->schema([
                Text::make(function (LivewireComponent $livewire) use ($fields): HtmlString {
                    $edited = (array) data_get($livewire, 'data.content.experience.edited_fields', []);
                    $html = '<dl style="display:grid;gap:.6rem;margin:0">';
                    foreach ($fields as $field) {
                        $value = self::current($livewire, $field);
                        if (blank($value)) {
                            continue;
                        }
                        $tracked = self::tracked($field);
                        $label = \App\Support\LandingEdits::FIELDS[$tracked] ?? $field;
                        if ($tracked !== $field) {
                            $label .= ': '.Str::of(Str::afterLast($field, '.'))->replace('_', ' ')->lower();
                        }
                        if (in_array($tracked, $edited, true)) {
                            $saved = data_get($livewire, 'data.content.'.$field);
                            if (filled($saved)) {
                                $value = $saved;
                            }
                        }
                        $html .= '<div><dt style="font-weight:600">'.e($label).'</dt><dd style="margin:0">'.self::display($value).'</dd></div>';
                    }

                    return new HtmlString($html.'</dl>');
                })->columnSpanFull(),
                Actions::make([
                    Action::make('loadDisplayed'.Str::studly($section))->label('Load displayed content into this tab')
                        ->icon(Heroicon::OutlinedArrowDownTray)->color('gray')
                        ->action(function (Set $set, LivewireComponent $livewire) use ($fields): void {
                            self::loadContent($set, $livewire, $fields);
                        })
                        ->requiresConfirmation()
                        ->modalHeading('Load displayed content')
                        ->modalDescription('Copy the content shown on this design into the fields of this tab? This replaces the corresponding fields in the form. Use Preview to check it, then save to keep your changes.'),
                ])->columnSpanFull(),
            ]);
    }

    private static function loadContent(Set $set, LivewireComponent $livewire, array $fields): void
    {
        $edited = array_values((array) data_get($livewire, 'data.content.experience.edited_fields', []));
        foreach ($fields as $field) {
            $value = self::current($livewire, $field);
            if (blank($value)) {
                continue;
            }
            $tracked = self::tracked($field);
            // Keep changes the editor has already applied.
            if (in_array($tracked, $edited, true) && filled(data_get($livewire, 'data.content.'.$field))) {
                continue;
            }
            if ($field === 'hero.points') {
                $value = LandingEditor::repeaterState(array_values($value), 'text');
            } elseif ($field === 'checklist.groups') {
                $state = [];
                foreach ($value as $group) {
                    $group['items'] = LandingEditor::repeaterState(array_values($group['items'] ?? []), 'text');
                    $state[(string) Str::uuid()] = $group;
                }
                $value = $state;
            } elseif (in_array($field, ['steps.items', 'faqs.items'], true)) {
                $value = LandingEditor::repeaterState(array_values($value));
            }
            $set('/data.content.'.$field, $value);
            if (str_ends_with($field, '.heading')) {
                $type = Str::before($field, '.');
                foreach ((array) data_get($livewire, 'data.content.layout', []) as $key => $row) {
                    if (is_array($row) && ($row['type'] ?? null) === $type) {
                        $set('/data.content.layout.'.$key.'.heading', $value);
                    }
                }
            }
            $edited[] = $tracked;
        }
        $set('/data.content.experience.edited_fields', array_values(array_unique($edited)));
    }

    private static function display(mixed $value): string
    {
        if (! is_array($value)) {
            return e(strip_tags((string) $value));
        }
        $html = '<ul style="list-style:disc;padding-left:1.25rem;margin:0">';
        foreach ($value as $item) {
            if (is_array($item)) {
                if (isset($item['question'])) {
                    $line = '<strong>'.e($item['question']).'</strong><br>'.self::display($item['answer'] ?? '');
                } elseif (isset($item['items'])) {
                    $line = '<strong>'.e((string) ($item['title'] ?? '')).'</strong>'.self::display($item['items']);
                } else {
                    $line = '<strong>'.e((string) ($item['title'] ?? $item['text'] ?? '')).'</strong>'
                        .(isset($item['title'], $item['text']) ? ' — '.self::display($item['text']) : '');
                }
            } else {
                $line = self::display($item);
            }
            $html .= '<li>'.$line.'</li>';
        }

        return $html.'</ul>';
    }
}
