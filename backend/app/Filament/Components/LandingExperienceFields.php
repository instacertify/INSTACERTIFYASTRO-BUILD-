<?php

namespace App\Filament\Components;

use App\Support\LandingEditor;
use Closure;
use Filament\Actions\Action;
use Filament\Forms\Components\Repeater;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\Textarea;
use Filament\Forms\Components\TextInput;
use Filament\Forms\Components\Toggle;
use Filament\Schemas\Components\Section;
use Filament\Schemas\Components\Tabs\Tab;
use Filament\Schemas\Components\Text;
use Filament\Schemas\Components\Utilities\Get;
use Filament\Schemas\Components\Utilities\Set;
use Filament\Support\Icons\Heroicon;
use Illuminate\Support\Str;
use Livewire\Component as LivewireComponent;

class LandingExperienceFields
{
    public static function tabs(): array
    {
        return [self::duplicateSettings(), self::testingFees(), ...LandingDedicatedFields::tabs(), self::interactive(), self::sharedContent(), self::ingressProtection(), self::lighting(), self::batteryTransport(), self::corrections()];
    }

    private static function duplicateSettings(): Tab
    {
        return Tab::make('Category & page content')->icon(Heroicon::OutlinedSquares2x2)->statePath('experience')->columns(2)
            ->visible(fn (LivewireComponent $livewire) => filled(data_get($livewire, 'data.content.experience.duplicate.source_path'))
                || (isset($livewire->record) && $livewire->record instanceof \App\Models\LandingPage && filled($livewire->record->content['experience']['duplicate']['source_path'] ?? null))
                || LandingEditor::isDedicated(LandingEditor::path($livewire), (array) data_get($livewire, 'data.content', [])))
            ->schema([
                Text::make(function (LivewireComponent $livewire): string {
                    $source = LandingEditor::source($livewire);
                    $duplicate = data_get($livewire, 'data.content.experience.duplicate.copied_from')
                        ?? (isset($livewire->record) ? ($livewire->record->content['experience']['duplicate']['copied_from'] ?? null) : null);

                    return $duplicate
                        ? 'This page keeps the design of /'.$source.'. Edit its content in the tabs below or use Fix text, images & links. Saving changes only this page.'
                        : 'Changes you make in the content tabs appear on this page. Select existing saved content below to apply it without changing it first.';
                })->color('gray')->columnSpanFull(),

                Section::make('Category')->statePath('duplicate')->columns(2)->columnSpanFull()
                    ->visible(fn (LivewireComponent $livewire) => isset($livewire->record) && $livewire->record instanceof \App\Models\LandingPage
                        && filled($livewire->record->content['experience']['duplicate']['category'] ?? null))
                    ->schema([
                        self::input('category', 'Category or product', null, 80)->required()->columnSpanFull()
                            ->helperText('Used for related resources and enquiries. Edit the main headline under 1. Top of page.'),
                        Repeater::make('replacements')->label('Replace wording across this page')->columns(2)->defaultItems(0)->maxItems(20)
                            ->addActionLabel('Add wording replacement')->columnSpanFull()
                            ->schema([
                                TextInput::make('original')->label('Original wording')->required()->maxLength(120),
                                self::input('replacement', 'New wording', null, 120)->required(),
                            ]),
                    ]),

                Select::make('edited_fields')->label('Use saved content from the content tabs')->multiple()->searchable()->columnSpanFull()
                    ->options(\App\Support\LandingEdits::FIELDS)
                    ->visible(fn (LivewireComponent $livewire) => LandingEditor::isDedicated(LandingEditor::path($livewire), (array) data_get($livewire, 'data.content', [])))
                    ->helperText('Fields you edit are added automatically. Remove a field here to show the original content of this design again.'),
            ]);
    }

    public static function ipDefaults(): array
    {
        $file = resource_path('landing-editor/ip-defaults.json');

        return is_file($file) ? (json_decode((string) file_get_contents($file), true) ?: []) : [];
    }

    public static function lm79Defaults(): array
    {
        $file = resource_path('landing-editor/lm79-defaults.json');

        return is_file($file) ? (json_decode((string) file_get_contents($file), true) ?: []) : [];
    }

    private static function loadIp(string $name, string $field, string $source, bool $lighting = false): Action
    {
        return Action::make($name)->label('Load current content')
            ->action(function (Set $set) use ($field, $source, $lighting): void {
                $defaults = $lighting ? self::lm79Defaults() : self::ipDefaults();
                $items = $defaults[$source] ?? [];
                $state = [];
                foreach ($items as $item) {
                    foreach (['conditions', 'points', 'tests'] as $key) {
                        if (isset($item[$key]) && is_array($item[$key])) {
                            if ($key === 'tests') {
                                $tests = collect($defaults['tests'] ?? [])->pluck('title', 'key')->all();
                                $item[$key] = array_map(fn ($test) => $tests[$test] ?? $test, $item[$key]);
                            }
                            $item[$key] = LandingEditor::repeaterState($item[$key], 'text');
                        }
                    }
                    $state[(string) Str::uuid()] = $item;
                }
                $set($field, $state);
            })
            ->requiresConfirmation(fn (Get $get) => filled($get($field)))
            ->modalHeading('Load current content')
            ->modalDescription('Load the default content into this list? This replaces the list currently in this field. Save the page to keep your changes.');
    }

    private static function ingressProtection(): Tab
    {
        return Tab::make('IP & environmental tests')->icon(Heroicon::OutlinedBeaker)->statePath('experience.ip')->columns(2)
            ->visible(fn (LivewireComponent $livewire) => str_contains(strtolower(LandingEditor::source($livewire)), 'ingress-protection'))
            ->schema([
                self::note('For the automatic design of ingress protection landing pages. Leave a field empty to use the default content. Load the current content to edit, add, remove or reorder individual items. Use Fix text, images & links for smaller corrections.')->columnSpanFull(),

                Section::make('IP ratings')->columns(2)->columnSpanFull()->collapsed()->schema([
                    self::input('ratings_heading', 'Section heading', null, 160, 'Understanding IP ratings')->columnSpanFull(),
                    self::area('ratings_intro', 'Introduction', null, 600),
                    self::list('ratings', 'IP ratings', 'code', [
                        self::input('code', 'IP rating', null, 20)->required()->placeholder('IP65'),
                        self::input('title', 'Title', null, 160)->required(),
                        Select::make('category')->label('Category')->options(fn () => self::ipDefaults()['ratingCategories'] ?? [])->required(),
                        self::input('standard', 'Standard', null, 120)->required(),
                        self::area('solids', 'Protection against solid objects and dust', null, 500)->required(),
                        self::area('water', 'Protection against water', null, 500)->required(),
                        self::points('conditions', 'Test conditions', 10, 250),
                        self::area('applications', 'Typical products', null, 500),
                        self::area('note', 'Additional note', null, 600),
                        self::input('keywords', 'Search keywords', null, 400)->columnSpanFull(),
                    ], 30)->hintAction(self::loadIp('loadIpRatings', 'ratings', 'ratings')),
                    Toggle::make('hide_chart')->label('Hide the full IP code chart'),
                ]),

                Section::make('Other environmental and product tests')->columns(2)->columnSpanFull()->collapsed()->schema([
                    Toggle::make('hide_other')->label('Hide other tests and working environments')->columnSpanFull(),
                    self::input('other_heading', 'Section heading', null, 160, 'Other environmental, safety and performance tests')->columnSpanFull(),
                    self::area('other_intro', 'Introduction', null, 600),
                    self::list('other_tests', 'Other tests', 'title', [
                        \Filament\Forms\Components\Hidden::make('key'),
                        self::input('title', 'Test name', null, 160)->required(),
                        self::input('standard', 'Standards', null, 200)->required(),
                        Select::make('category')->label('Category')->options(fn () => self::ipDefaults()['testCategories'] ?? [])->required()->columnSpanFull(),
                        self::area('text', 'Description', null, 1000)->required(),
                        self::points('points', 'Test details', 10, 250),
                        self::input('keywords', 'Search keywords', null, 400)->columnSpanFull(),
                    ], 40)->hintAction(self::loadIp('loadIpTests', 'other_tests', 'tests')),
                ]),

                Section::make('Working environments')->columns(2)->columnSpanFull()->collapsed()->schema([
                    Toggle::make('hide_environments')->label('Hide working environment suggestions')->columnSpanFull(),
                    self::input('environments_heading', 'Section heading', null, 160, 'Testing for different working environments')->columnSpanFull(),
                    self::list('environments', 'Working environments', 'title', [
                        self::input('title', 'Environment', null, 120)->required(),
                        self::input('rating', 'Suggested IP rating', null, 20)->required(),
                        self::area('text', 'Description', null, 600),
                        self::points('tests', 'Suggested other tests', 12, 160)
                            ->helperText('Enter the exact name of each test as shown in Other environmental and product tests.'),
                    ], 16)->hintAction(self::loadIp('loadIpEnvironments', 'environments', 'environments')),
                ]),
            ]);
    }

    public static function un38Defaults(): array
    {
        $file = resource_path('landing-editor/un38-defaults.json');

        return is_file($file) ? (json_decode((string) file_get_contents($file), true) ?: []) : [];
    }

    private static function batteryTransport(): Tab
    {
        return Tab::make('UN 38.3 battery tests')->icon(Heroicon::OutlinedBeaker)->statePath('experience.un38')->columns(2)
            ->visible(fn (LivewireComponent $livewire) => LandingEditor::isUn38(LandingEditor::source($livewire)))
            ->schema([
                self::note('For the automatic design of UN 38.3 battery landing pages. Leave a field empty to use the default content. Use Fix text, images & links for smaller corrections.')->columnSpanFull(),
                Section::make('Battery tests')->columns(2)->columnSpanFull()->schema([
                    self::input('heading', 'Section heading', null, 160, 'The eight UN 38.3 battery tests')->columnSpanFull(),
                    self::area('intro', 'Introduction', null, 600),
                    self::list('tests', 'Test descriptions', 'title', [
                        Select::make('code')->label('Test')->options(fn () => collect(self::un38Defaults()['tests'] ?? [])->mapWithKeys(fn ($t) => [$t['code'] => $t['code'].' '.$t['title']])->all())->required()->distinct(),
                        self::input('title', 'Title', null, 160)->required(),
                        self::area('text', 'Description', null, 1000)->required(),
                        self::area('conditions', 'Test conditions', null, 1000),
                        self::area('criteria', 'Passing criteria', null, 1000),
                        self::area('sequence', 'Samples and sequence', null, 1000),
                    ], 8)->hintAction(Action::make('loadUn38Tests')->label('Load current content')
                        ->action(function (Set $set): void {
                            $set('tests', LandingEditor::repeaterState(self::un38Defaults()['tests'] ?? []));
                        })
                        ->requiresConfirmation(fn (Get $get) => filled($get('tests')))
                        ->modalHeading('Load current content')
                        ->modalDescription('Load the default test descriptions? This replaces the list currently in this field. Save the page to keep your changes.'))
                        ->helperText('Tests without a custom description use the default content. Which tests apply to each battery type follows UN 38.3.'),
                ]),
                Section::make('Shipping classification')->columns(2)->columnSpanFull()->collapsed()->schema([
                    Toggle::make('hide_shipping')->label('Hide shipping classification')->columnSpanFull(),
                    self::input('shipping_heading', 'Section heading', null, 160, 'UN numbers for battery shipments')->columnSpanFull(),
                    self::area('shipping_intro', 'Introduction', null, 600),
                ]),
                Section::make('Test summary')->columns(2)->columnSpanFull()->collapsed()->schema([
                    Toggle::make('hide_summary')->label('Hide test summary and retesting guide')->columnSpanFull(),
                    self::input('summary_heading', 'Section heading', null, 160, 'What a UN 38.3 test summary contains')->columnSpanFull(),
                    self::area('summary_intro', 'Introduction', null, 600),
                ]),
            ]);
    }

    private static function lighting(): Tab
    {
        return Tab::make('LM-79 & lighting tests')->icon(Heroicon::OutlinedLightBulb)->statePath('experience.lm79')->columns(2)
            ->visible(fn (LivewireComponent $livewire) => LandingEditor::isLm79(LandingEditor::source($livewire)))
            ->schema([
                self::note('For the automatic design of LM-79 lighting landing pages. Leave a field empty to use the default content. Load the current content to edit, add, remove or reorder individual items. Use Fix text, images & links for smaller corrections.')->columnSpanFull(),

                Section::make('LM-79 measurements')->columns(2)->columnSpanFull()->collapsed()->schema([
                    self::input('ratings_heading', 'Section heading', null, 160, 'What LM-79 lighting testing measures')->columnSpanFull(),
                    self::area('ratings_intro', 'Introduction', null, 600),
                    self::list('ratings', 'LM-79 measurements', 'title', [
                        self::input('code', 'Short label', null, 20)->required()->placeholder('Lumens'),
                        self::input('title', 'Title', null, 160)->required(),
                        Select::make('category')->label('Category')->options(fn () => self::lm79Defaults()['ratingCategories'] ?? [])->required(),
                        self::input('standard', 'Standard', null, 120)->required(),
                        self::input('unit', 'Unit', null, 30)->required(),
                        self::area('text', 'What it tells you', null, 1000)->required(),
                        self::area('method', 'How it is measured', null, 500)->required(),
                        self::points('conditions', 'What to consider', 10, 250),
                        self::area('applications', 'Typical products', null, 500),
                        self::input('keywords', 'Search keywords', null, 400)->columnSpanFull(),
                    ], 30)->hintAction(self::loadIp('loadLm79Measurements', 'ratings', 'ratings', true)),
                    Toggle::make('hide_chart')->label('Hide the comparison of LM-79, LM-80 and TM-21'),
                    Toggle::make('hide_calculator')->label('Hide the luminous efficacy explanation'),
                ]),

                Section::make('Other lighting tests')->columns(2)->columnSpanFull()->collapsed()->schema([
                    Toggle::make('hide_other')->label('Hide other lighting tests and product suggestions')->columnSpanFull(),
                    self::input('other_heading', 'Section heading', null, 160, 'Other safety, protection and EMC tests for lights')->columnSpanFull(),
                    self::area('other_intro', 'Introduction', null, 600),
                    self::list('other_tests', 'Other tests', 'title', [
                        \Filament\Forms\Components\Hidden::make('key'),
                        self::input('title', 'Test name', null, 160)->required(),
                        self::input('standard', 'Standards', null, 200)->required(),
                        Select::make('category')->label('Category')->options(fn () => self::lm79Defaults()['testCategories'] ?? [])->required()->columnSpanFull(),
                        self::area('text', 'Description', null, 1000)->required(),
                        self::points('points', 'Test details', 10, 250),
                        self::input('keywords', 'Search keywords', null, 400)->columnSpanFull(),
                    ], 40)->hintAction(self::loadIp('loadLm79Tests', 'other_tests', 'tests', true)),
                ]),

                Section::make('Lighting products')->columns(2)->columnSpanFull()->collapsed()->schema([
                    Toggle::make('hide_environments')->label('Hide lighting product suggestions')->columnSpanFull(),
                    self::input('environments_heading', 'Section heading', null, 160, 'Testing for different lighting products')->columnSpanFull(),
                    self::list('environments', 'Lighting products', 'title', [
                        self::input('title', 'Lighting product', null, 120)->required(),
                        self::input('rating', 'Related measurement label', null, 20)->required()
                            ->helperText('Enter the short label of an LM-79 measurement, such as Lumens, CRI or CCT.'),
                        self::area('text', 'Description', null, 600),
                        self::points('tests', 'Suggested other tests', 12, 160)
                            ->helperText('Enter the exact name of each test as shown in Other lighting tests. A complete LM-79 test is included automatically.'),
                    ], 16)->hintAction(self::loadIp('loadLm79Products', 'environments', 'environments', true)),
                ]),
            ]);
    }

    private static function testingFees(): Tab
    {
        return Tab::make('Testing fees')->icon(Heroicon::OutlinedBanknotes)->statePath('experience.testing_fees')->columns(2)->schema([
            self::note('Shown on every landing page design. This section explains laboratory testing fees. Instacertify’s own fees are not displayed on the website. Leave a field empty to use the default content shown in grey. Use Fix text, images & links to change the position of this section.')->columnSpanFull(),
            Toggle::make('hidden')->label('Hide the testing fees section')->columnSpanFull(),
            self::input('heading', 'Section heading', null, 160, 'Understanding laboratory testing fees')->columnSpanFull(),
            self::area('intro', 'Introduction', null, 600)
                ->placeholder(function (LivewireComponent $livewire): string {
                    $source = LandingEditor::source($livewire).' '.LandingEditor::path($livewire);

                    return preg_match('/testing|test$|ingress|lm.?79|un.?38|emi|emc|nutrition/i', $source)
                        ? 'If your product needs laboratory testing, we’ll send you a written testing quote before any testing begins.'
                        : 'If your product needs laboratory testing, we’ll send you a written testing quote before any testing begins.';
                }),
            self::input('lab_title', 'Laboratory fees heading', null, 120, 'Lab fees'),
            self::input('quote_title', 'Testing quote heading', null, 120, 'Your testing quote'),
            self::area('lab_text', 'Laboratory fees explanation', null, 600)
                ->placeholder('The charge from the independent partner laboratory that carries out your tests. It depends on the tests, standards and number of samples.')
                ->columnSpan(1),
            self::area('quote_text', 'Testing quote explanation', null, 600)
                ->placeholder('A written quote for the tests agreed for your product.')
                ->columnSpan(1),
            self::area('note', 'What the testing quote includes', null, 1000)
                ->placeholder('This quote covers only the testing listed in it. Government fees, certification fees and other services are not included. Testing starts after you approve the written quote.'),
            self::input('enquire_button', 'Enquiry button', null, 80, 'Request a testing quote'),
            self::input('call_button', 'Call button', null, 80, 'Call us')
                ->helperText('The phone number from the site settings appears after this text.'),
            ImageUpload::make('image', 'landing/sections', maxWidth: 1400)->label('Image (optional)')->imagePreviewHeight('140')->columnSpanFull(),
            self::input('image_alt', 'Image description (alt text)', null, 140)->requiredWith('image')->columnSpanFull(),
        ]);
    }

    private static function interactive(): Tab
    {
        return Tab::make('Service information')->icon(Heroicon::OutlinedAdjustmentsHorizontal)->statePath('experience')->columns(2)->schema([
            self::note('Leave a field empty to use the default content shown in grey. Changes appear on the website after it is published and rebuilt. Use Preview to check unsaved changes.'),
            Select::make('template')->label('Page design')->default('auto')->selectablePlaceholder(false)->live()->columnSpanFull()
                ->options([
                    'auto' => 'Automatic: use the design made for this service',
                    'unified' => 'Shared informative design',
                    'previous' => 'Previous landing page design',
                ])
                ->afterStateUpdated(function ($state, $old, LivewireComponent $livewire): void {
                    $record = isset($livewire->record) && $livewire->record instanceof \App\Models\LandingPage ? $livewire->record : null;
                    if (! $record) {
                        return;
                    }
                    $content = (array) data_get($livewire, 'data.content', []);
                    $rows = (array) ($content['layout'] ?? []);
                    if ($rows === []) {
                        return;
                    }
                    $original = $record->content ?? [];
                    $content['experience']['template'] = $state ?: 'auto';
                    $content['experience']['duplicate'] = $original['experience']['duplicate'] ?? [];

                    if ($old === 'previous' && $state !== 'previous' && empty($original['interactive_layout'])
                        && empty($content['interactive_layout'])) {
                        $added = \App\Support\LandingLayout::addInteractive($rows, $record->path, $content);
                        $queue = array_keys($rows);
                        $next = [];
                        foreach ($added as $row) {
                            $key = $queue[0] ?? null;
                            if ($key !== null && ($rows[$key] ?? null) === $row) {
                                array_shift($queue);
                            } else {
                                $key = (string) Str::uuid();
                            }
                            $next[$key] = $row;
                        }
                        $rows = $next;
                        data_set($livewire->data, 'content.interactive_layout', true);
                    }

                    $baseline = \App\Support\LandingLayout::forForm($original, $record->path);
                    $custom = \App\Support\LandingLayout::hasCustomOrder($original, $record->path);
                    if (! $custom) {
                        $current = array_values($rows);
                        $matchesSaved = ! \App\Support\LandingLayout::reordered($baseline, $current);
                        $previous = $content;
                        $previous['experience']['template'] = $old ?: 'auto';
                        $previousDefault = \App\Support\LandingLayout::sortDefault($current, $record->path, $previous);
                        if ($matchesSaved || ! \App\Support\LandingLayout::reordered($current, $previousDefault)) {
                            $rows = \App\Support\LandingLayout::sortDefault($rows, $record->path, $content);
                        }
                    }
                    data_set($livewire->data, 'content.layout', $rows);
                })
                ->helperText('EMI/EMC, MSDS, LMPC, WPC, ingress protection, LM-79 and UN 38.3 have their own designs and editing tabs. All other pages use the shared informative design.'),
            Toggle::make('hide_waves')->label('Hide decorative blue and grey waves')->hidden()->dehydratedWhenHidden(),
            Toggle::make('hide_whatsapp')->label('Hide WhatsApp links on this page'),

            Section::make('Top of page and contact links')->columns(2)->columnSpanFull()->collapsed()
                ->description('The top of the page invites visitors to call or send an enquiry. Edit the main headline and enquiry button under 1. Top of page.')
                ->schema([
                    self::input('hero_eyebrow', 'Small heading above the main headline', 'eyebrow', 120),
                    self::input('whatsapp', 'WhatsApp link text', null, 80, 'WhatsApp us'),
                    Toggle::make('hide_hero_search')->label('Hide the search at the top')->columnSpanFull()
                        ->visible(false)->dehydratedWhenHidden(),
                    self::input('search_label', 'Search label', null, 120, 'Search by product, requirement or standard')
                        ->visible(false)->dehydratedWhenHidden(),
                    self::input('search_placeholder', 'Hint inside the search box', 'search', 120)
                        ->visible(false)->dehydratedWhenHidden(),
                    self::input('search_button', 'Search button', null, 40, 'Search')
                        ->visible(false)->dehydratedWhenHidden(),
                    self::input('popular_label', 'Label before popular searches', null, 40, 'Popular:')
                        ->visible(false)->dehydratedWhenHidden(),
                    self::points('popular', 'Popular searches', 10, 60)
                        ->visible(false)->dehydratedWhenHidden()
                        ->helperText(fn (LivewireComponent $livewire) => self::defaultList(LandingEditor::topic($livewire)['popular'] ?? []))
                        ->hintAction(self::load('loadPopular', 'popular', 'popular', 'text')),
                ]),

            Section::make('Service overview')->statePath('planner')->columns(2)->columnSpanFull()->collapsed()
                ->description('Explains the service and its requirements in readable cards. Visitors can call or send an enquiry. EMI/EMC, MSDS, LMPC and WPC have their own editing tabs.')
                ->schema([
                    self::input('heading', 'Section heading', 'plannerHeading', 160)->columnSpanFull(),
                    self::area('intro', 'Introduction', 'plannerIntro', 600),
                    self::input('question', 'First question', 'question', 120)->columnSpanFull()->hidden()->dehydratedWhenHidden(),
                    self::list('routes', 'Requirements explained on this page', 'title', [
                        self::input('title', 'Requirement', null, 120)->required(),
                        self::input('timeline', 'Timeline (optional)', null, 80),
                        self::area('description', 'Description', null, 600),
                        self::input('standards', 'Standards or tags, separated by commas', null, 300)->columnSpanFull(),
                        self::points('points', 'What to expect', 10, 200),
                        self::input('keywords', 'Search keywords', null, 400)->columnSpanFull(),
                        self::link('link', 'Read more link (optional)'),
                    ], 16)
                        ->helperText('Empty: the page uses the Options tab, or the default requirements for this service. Load the current requirements to edit them here.')
                        ->hintAction(self::load('loadRoutes', 'routes', 'routes')),
                    self::input('role_label', 'Business types heading', null, 120, 'Information for different businesses'),
                    self::input('stage_label', 'Getting started heading', null, 120, 'Getting started with this service'),
                    self::list('roles', 'Business types', 'label', [
                        self::input('label', 'Business type', null, 120)->required()->columnSpanFull(),
                        self::area('text', 'Advice for this business', null, 600),
                    ], 12)->hintAction(self::load('loadRoles', 'roles', 'roles')),
                    self::list('stages', 'Starting points', 'label', [
                        self::input('label', 'Starting point', null, 120)->required()->columnSpanFull(),
                        self::area('text', 'Advice for this starting point', null, 600),
                    ], 12)->hintAction(self::load('loadStages', 'stages', 'stages')),
                    self::input('product_label', 'Product field label', null, 100, 'Product or business')->hidden()->dehydratedWhenHidden(),
                    self::input('product_placeholder', 'Hint inside the product field', 'product', 120)->hidden()->dehydratedWhenHidden(),
                    self::input('result_label', 'Label above the plan', null, 80, 'Your initial plan')->hidden()->dehydratedWhenHidden(),
                    self::input('button', 'Enquiry button', null, 60, 'Send an enquiry'),
                    self::area('note', 'Note under the service overview', null, 400),
                ]),

            Section::make('Service details')->statePath('explorer')->columns(2)->columnSpanFull()->collapsed()
                ->description('Each topic is explained in a card with a link to ask about it. On dedicated ingress protection, LM-79 and UN 38.3 pages, edit the main tests in their own tabs; topics added here appear as additional information.')
                ->schema([
                    self::input('heading', 'Section heading', 'explorerHeading', 160)->columnSpanFull()
                        ->label(fn (LivewireComponent $livewire) => \App\Support\LandingLayout::specializedHeading(
                            LandingEditor::source($livewire), (array) data_get($livewire, 'data.content', [])
                        ) ? 'Additional topics heading' : 'Section heading')
                        ->helperText(function (LivewireComponent $livewire): ?string {
                            $special = \App\Support\LandingLayout::specializedHeading(
                                LandingEditor::source($livewire), (array) data_get($livewire, 'data.content', [])
                            );

                            return $special ? 'Used only for the additional topics added here. Edit the main tests heading in the testing tab for this service.' : null;
                        }),
                    self::area('intro', 'Introduction', 'explorerIntro', 600),
                    self::list('items', 'Topics', 'title', [
                        self::input('badge', 'Short label', null, 12),
                        self::input('title', 'Topic', null, 120)->required(),
                        self::area('text', 'Description', null, 800),
                        self::points('points', 'Key points', 10, 200),
                        self::input('keywords', 'Search keywords', null, 400)->columnSpanFull(),
                    ], 20)
                        ->helperText('Empty: the page shows the default topics for this service. Load them to edit, reorder or remove individual topics.')
                        ->hintAction(self::load('loadExplorer', 'items', 'explorer')),
                    Select::make('tool')->label('Additional explanation')->placeholder('Use the explanation for this service')
                        ->options([
                            'none' => 'No additional explanation',
                            'ip' => 'Understanding IP ratings',
                            'imei' => 'Understanding IMEI numbers',
                            'nutrition' => 'Understanding nutrition values per serving',
                            'epr' => 'Keeping records of annual quantities',
                            'shipment' => 'Preparing for a shipping date',
                        ])->columnSpanFull(),
                    self::input('button', 'Enquiry button', null, 60, 'Send an enquiry'),
                    self::area('note', 'Note under the topics', null, 400),
                ]),

            Section::make('Further reading')->statePath('library')->columns(2)->columnSpanFull()->collapsed()
                ->schema([
                    self::input('heading', 'Section heading', null, 160, 'Further reading')->columnSpanFull(),
                    self::area('intro', 'Introduction', null, 600),
                    self::list('items', 'Recommended resources for this page', 'title', [
                        self::input('title', 'Title', null, 160)->required()->columnSpanFull(),
                        self::area('text', 'Summary', null, 300),
                        Select::make('category')->label('Category')->default('guides')->required()
                            ->options(['services' => 'Services', 'standards' => 'Standards', 'guides' => 'Guides', 'updates' => 'Regulatory updates']),
                        TextInput::make('href')->label('Page on this website')->required()->maxLength(300)->placeholder('/resources/blogs/…')
                            ->rule(fn () => function (string $attribute, mixed $value, Closure $fail) {
                                $v = trim((string) $value);
                                if (! str_starts_with($v, '/') || str_starts_with($v, '//') || ! LandingEditor::safeLink($v)) {
                                    $fail('Use a page on this website, starting with /.');
                                }
                            }),
                    ], 12)->helperText('The page shows up to six of these resources. Leave empty to show three related resources automatically.'),
                    self::points('hidden', 'Hide resources', 30, 300)
                        ->helperText('Enter the exact title or website path of each resource to hide from this page’s library.'),
                ]),

            Section::make('Related services')->statePath('related_links')->columns(2)->columnSpanFull()->collapsed()
                ->description('Shown on every landing page design, together with the services chosen under Articles & related services. The website chooses related services and guides automatically. Add your own links to show them first. Hiding this section also hides the services showcase.')
                ->schema([
                    Toggle::make('hidden')->label('Hide this section')->columnSpanFull(),
                    self::input('heading', 'Section heading', null, 160, 'Related services')->columnSpanFull(),
                    self::area('intro', 'Introduction', null, 600),
                    self::input('button', 'Enquiry button', null, 80, 'Ask about your product')->columnSpanFull(),
                    self::list('items', 'Links to show first', 'title', [
                        self::input('title', 'Title', null, 160)->required()->columnSpanFull(),
                        self::area('text', 'Summary', null, 300),
                        TextInput::make('href')->label('Page on this website')->required()->maxLength(300)->placeholder('/services/…')->columnSpanFull()
                            ->rule(fn () => function (string $attribute, mixed $value, Closure $fail) {
                                $v = trim((string) $value);
                                if (! str_starts_with($v, '/') || str_starts_with($v, '//') || ! LandingEditor::safeLink($v)) {
                                    $fail('Use a page on this website, starting with /.');
                                }
                            }),
                    ], 6, 'Add related link'),
                ]),

            Section::make('Closing enquiry form')->statePath('closing')->columns(2)->columnSpanFull()->collapsed()
                ->schema([
                    self::input('form_title', 'Form heading', null, 80, 'Send your requirements'),
                    self::input('form_button', 'Form button', null, 40, 'Get my free quote'),
                    self::input('form_subtitle', 'Text under the form heading', null, 160, 'Our team will help you confirm the next steps.')->columnSpanFull(),
                ]),
        ]);
    }

    public static function articleOptions(): array
    {
        return \App\Models\Post::published()
            ->whereIn('type', ['blog', 'news', 'update'])
            ->orderByDesc('published_at')
            ->get(['id', 'type', 'slug', 'title'])
            ->filter(fn ($post) => ! preg_match('/\bFMCS\b|foreign manufacturers? certification scheme/i', $post->title.' '.$post->slug))
            ->mapWithKeys(fn ($post) => [$post->url() => $post->title])
            ->all();
    }

    public static function landingOptions(): array
    {
        $out = [];
        foreach (\App\Models\LandingPage::orderBy('title')->get(['id', 'title', 'path']) as $page) {
            $path = $page->path;
            $href = in_array($path, ['emi-emc-testingi', 'lp/emi-emc-testingi'], true) ? '/emi-emc-testing' : '/'.$path;
            if (! preg_match('/\bFMCS\b|foreign manufacturers? certification scheme/i', $page->title.' '.$path)) {
                $out[$href] = $page->title.' — '.$href;
            }
        }
        foreach (['wpc-certification' => 'WPC certification', 'lp/lm79-testing' => 'LM-79 lighting testing', 'lp/un38-3-testing' => 'UN 38.3 battery testing'] as $path => $title) {
            $out['/'.$path] ??= $title.' — /'.$path;
        }

        return $out;
    }

    public static function additionalProducts(): array
    {
        return [
            Section::make('Additional products')->columns(2)->columnSpanFull()->schema([
                Text::make(function (LivewireComponent $livewire): string {
                    $mode = data_get($livewire, 'data.content.related.additional_mode') ?: 'auto';
                    if ($mode === 'none') {
                        return 'Only the main products above are shown.';
                    }
                    if ($mode === 'custom') {
                        return 'The additional products entered below are shown after the main products.';
                    }
                    if (\App\Support\LandingShowcase::isBis($livewire)) {
                        $products = array_column(\App\Support\LandingShowcase::additionalProducts($livewire), 'text');

                        return $products
                            ? 'Additional BIS products shown automatically: '.implode(', ', $products).'. Any products entered below are also added.'
                            : 'Add main products above to show the additional BIS products.';
                    }

                    return 'Add more products below to show them after the main products.';
                })->color('gray')->columnSpanFull(),
                Select::make('additional_mode')->label('Additional products to show')->live()->columnSpanFull()
                    ->placeholder(fn (LivewireComponent $livewire) => \App\Support\LandingShowcase::isBis($livewire)
                        ? 'Default BIS products and products entered here'
                        : 'Products entered here')
                    ->options(fn (LivewireComponent $livewire) => [
                        'auto' => \App\Support\LandingShowcase::isBis($livewire)
                            ? 'Default BIS products and products entered here'
                            : 'Add the products entered here',
                        'custom' => 'Only the additional products entered here',
                        'none' => 'No additional products',
                    ]),
                self::list('additional_products', 'Additional products', 'text', [
                    self::input('text', 'Product', null, 80)->required(),
                    self::link('href', 'Link (optional)')->maxLength(200)
                        ->helperText('Optional. Leave empty to open the enquiry form.'),
                ], 100, 'Add product')
                    ->visible(fn (Get $get) => $get('additional_mode') !== 'none')
                    ->dehydratedWhenHidden()
                    ->hintAction(Action::make('loadAdditionalProducts')->label('Load default BIS products')
                        ->visible(fn (LivewireComponent $livewire) => \App\Support\LandingShowcase::isBis($livewire))
                        ->action(function (Set $set, Get $get, LivewireComponent $livewire): void {
                            $items = \App\Support\LandingShowcase::additionalProducts($livewire);
                            if (($get('additional_mode') ?: 'auto') === 'auto') {
                                foreach (\App\Support\LandingLayout::keywordsForForm($get('additional_products')) as $item) {
                                    $exists = collect($items)->contains(fn ($p) => mb_strtolower($p['text']) === mb_strtolower($item['text']));
                                    if (! $exists) {
                                        $items[] = $item;
                                    }
                                }
                            }
                            $set('additional_products', LandingEditor::repeaterState($items));
                            $set('additional_mode', 'custom');
                        })
                        ->requiresConfirmation()
                        ->modalHeading('Load default BIS products')
                        ->modalDescription('Load the additional BIS products into this list so you can edit, remove or reorder them? Save the page to keep your changes.')),
            ]),
            Section::make('Product buttons and note')->columns(2)->columnSpanFull()->collapsed()->schema([
                self::input('more_button', 'Show more button', null, 80, 'Show more products')
                    ->helperText('Used by the shared interactive design when there are more than eight products.'),
                self::input('less_button', 'Show fewer button', null, 80, 'Show fewer products')
                    ->helperText('Used by the shared interactive design.'),
                self::area('product_note', 'Note below the products', null, 400)
                    ->placeholder(fn (LivewireComponent $livewire) => \App\Support\LandingShowcase::isBis($livewire)
                        ? 'These are some of the products we help with. BIS certification and registration cover many more products; ask us about yours.'
                        : 'No note'),
                Toggle::make('hide_product_note')->label('Hide the note below the products')->columnSpanFull(),
            ]),
        ];
    }

    public static function showcaseOptions(LivewireComponent $livewire, mixed $state = null): array
    {
        $options = \App\Support\LandingShowcase::options(LandingEditor::path($livewire));
        if (is_string($state) && $state !== '') {
            $found = false;
            foreach ($options as $group) {
                if (array_key_exists($state, $group)) {
                    $found = true;
                }
            }
            if (! $found) {
                $options['Previously saved'] = [$state => $state.' (not shown on this page)'];
            }
        }

        return $options;
    }

    public static function showcaseTitle(mixed $href): string
    {
        if (! is_string($href) || $href === '') {
            return '';
        }
        foreach (\App\Support\LandingShowcase::pages() as $page) {
            if (\App\Support\LandingShowcase::url($page['path']) === $href || '/'.$page['path'] === $href) {
                return $page['name'];
            }
        }

        return (string) (\App\Models\Service::where('path', trim($href, '/'))->value('title') ?: $href);
    }

    public static function exclusionOptions(): array
    {
        $out = self::landingOptions();
        foreach (\App\Models\Service::published()->orderBy('title')->get(['id', 'path', 'title']) as $service) {
            $href = $service->url();
            if (! isset($out[$href]) && ! preg_match('/\bFMCS\b|foreign manufacturers? certification scheme/i', $service->title.' '.$href)) {
                $out[$href] = $service->title.' — '.$href;
            }
        }

        return $out;
    }

    private static function sharedContent(): Tab
    {
        $articles = fn () => self::articleOptions();

        return Tab::make('Articles & related services')->icon(Heroicon::OutlinedBookOpen)->statePath('experience')->columns(2)->schema([
            self::note('Every landing page follows the same order: top of page, service introduction with photos, requirements, testing fees, how it works, documents, reviews, FAQs, related articles, closing enquiry form, related services and the declaration. These settings work on every design. Leave a field empty to use the default content.')->columnSpanFull(),

            Section::make('Services to showcase')->statePath('directory')->columns(2)->columnSpanFull()->schema([
                self::note('Shown on every landing page design, within Related services. By default, visitors see only services related to this page.')->columnSpanFull(),
                Toggle::make('hidden')->label('Hide the services showcase')->live()->columnSpanFull(),
                Select::make('mode')->label('Which services to show')->live()->columnSpanFull()
                    ->placeholder('Related services, chosen automatically')
                    ->options([
                        'related' => 'Related services, chosen automatically',
                        'selected' => 'Only the services I choose',
                        'all' => 'All landing pages',
                    ]),
                Select::make('limit')->label('Number of related services')->live()->placeholder('6')
                    ->options([3 => '3', 4 => '4', 6 => '6', 8 => '8', 9 => '9', 12 => '12'])
                    ->visible(fn (Get $get) => ! in_array($get('mode'), ['selected', 'all'], true))
                    ->dehydratedWhenHidden(),
                Toggle::make('hide_resources')->label('Hide the resource cards above the services')
                    ->helperText('Use this to show only the services showcase in this section.'),
                self::input('heading', 'List heading', null, 160)->columnSpanFull()
                    ->placeholder(fn (Get $get) => $get('mode') === 'all'
                        ? 'All certification, registration and testing services'
                        : 'Explore related services'),
                self::area('intro', 'Introduction to the services', null, 600),
                Text::make(function (LivewireComponent $livewire): string {
                    $items = \App\Support\LandingShowcase::automatic($livewire);
                    $names = array_column($items, 'name');

                    return $names
                        ? 'Automatically shown on this page: '.implode(', ', $names).'.'
                        : 'No related services are currently available for this page.';
                })->color('gray')->columnSpanFull()
                    ->visible(fn (Get $get) => ! in_array($get('mode'), ['selected', 'all'], true)),

                self::list('items', 'Services chosen for this page', 'title', [
                    Select::make('href')->label('Service')->required()->searchable()->columnSpanFull()->live()
                        ->options(fn (LivewireComponent $livewire, Select $component) => self::showcaseOptions($livewire, $component->getState())),
                    self::input('title', 'Custom title (optional)', null, 160)
                        ->placeholder(fn (Get $get) => self::showcaseTitle($get('href'))),
                    self::area('text', 'Custom description (optional)', null, 300)
                        ->placeholder(function (Get $get): string {
                            $href = $get('href');
                            if (! is_string($href) || $href === '') {
                                return '';
                            }
                            foreach (\App\Support\LandingShowcase::pages() as $page) {
                                if (\App\Support\LandingShowcase::url($page['path']) === $href || '/'.$page['path'] === $href) {
                                    $source = \App\Support\LandingDuplicate::sourcePath($page['path'], $page['content']);
                                    $category = trim((string) ($page['content']['experience']['duplicate']['category'] ?? ''));
                                    if ($category === '' || ! \App\Support\LandingShowcase::categoryChanged($source, $category)) {
                                        if (in_array($source, ['emi-emc-testingi', 'lp/emi-emc-testingi', 'lp/emi-emc-testing'], true)) {
                                            $source = 'emi-emc-testing';
                                        }
                                        $description = \App\Support\LandingShowcase::defaults()['descriptions'][$source] ?? null;
                                        if ($description) {
                                            return $description;
                                        }
                                    }

                                    return 'Explore the requirements and next steps for '.$page['name'].'.';
                                }
                            }

                            return 'Read the full service details, requirements and documents.';
                        }),
                ], 24, 'Add service')
                    ->itemLabel(fn (array $state): ?string => filled($state['title'] ?? null)
                        ? (string) $state['title']
                        : (filled($state['href'] ?? null) ? self::showcaseTitle($state['href']) : null))
                    ->helperText('Choose landing pages or other website services. Drag to change the order. Only these services appear in the showcase.')
                    ->required(fn (Get $get) => $get('mode') === 'selected')
                    ->visible(fn (Get $get) => $get('mode') === 'selected')
                    ->dehydratedWhenHidden()
                    ->hintAction(Action::make('loadRelatedServices')->label('Load related services')
                        ->action(function (Set $set, LivewireComponent $livewire): void {
                            $items = array_map(fn ($item) => [
                                'href' => $item['href'], 'title' => null, 'text' => null,
                            ], \App\Support\LandingShowcase::automatic($livewire));
                            $set('items', LandingEditor::repeaterState($items));
                        })
                        ->requiresConfirmation(fn (Get $get) => filled($get('items')))
                        ->modalHeading('Load related services')
                        ->modalDescription('Load the related services for this page into the form? This replaces the services currently chosen here. Save the page to keep your changes.')),

                Select::make('hidden_pages')->label('Services to exclude')->multiple()->searchable()->columnSpanFull()
                    ->options(fn () => self::exclusionOptions())
                    ->helperText('These services will not appear in this page’s services section.'),
            ]),

            Section::make('Articles on related topics')->statePath('articles')->columns(2)->columnSpanFull()->schema([
                Toggle::make('hidden')->label('Hide related articles')->columnSpanFull(),
                self::input('heading', 'Section heading', null, 160, 'Articles on related topics')->columnSpanFull(),
                self::area('intro', 'Introduction', null, 600)
                    ->placeholder('Practical guides to help you understand the requirements and prepare your next steps.'),
                Select::make('items')->label('Choose articles')->multiple()->searchable()->maxItems(3)->columnSpanFull()
                    ->options($articles)
                    ->helperText('Choose up to three published articles. Leave empty to choose articles on similar topics automatically.'),
                Select::make('mode')->label('When fewer than three articles are chosen')->default('fill')->selectablePlaceholder(false)->columnSpanFull()
                    ->options([
                        'fill' => 'Add automatic articles to show three',
                        'selected' => 'Show only the chosen articles',
                    ]),
                Select::make('hidden_articles')->label('Articles to exclude')->multiple()->searchable()->columnSpanFull()
                    ->options($articles)
                    ->helperText('These articles will not appear in the related articles section.'),
            ]),

        ]);
    }

    private static function corrections(): Tab
    {
        return Tab::make('Fix text, images & links')->icon(Heroicon::OutlinedPencilSquare)->statePath('experience')->schema([
            self::note('Works on every landing page, including EMI/EMC, MSDS, LMPC and WPC. Add a correction below. Delete the correction to restore the original content. These corrections take priority over the other tabs.'),

            self::list('corrections', 'Text corrections', 'original', [
                self::picker('pick_text', 'Find text on this page', 'original', function (LivewireComponent $livewire, Get $get) {
                    return LandingEditor::texts($livewire, $get('scope') ?: null);
                }),
                Textarea::make('original')->label('Original text')->required()->rows(2)->maxLength(3000)->columnSpanFull()
                    ->helperText('Choose text above, or copy the exact text from the website.'),
                Toggle::make('remove')->label('Remove this text')->live()->columnSpanFull(),
                self::area('replacement', 'Replacement text', null, 3000)
                    ->required(fn (Get $get) => ! $get('remove'))
                    ->visible(fn (Get $get) => ! $get('remove')),
                Select::make('mode')->label('How to match')->default('exact')->selectablePlaceholder(false)
                    ->options([
                        'exact' => 'The whole heading, paragraph or button',
                        'partial' => 'A word or phrase inside other text',
                    ]),
                Select::make('scope')->label('Where to apply')->placeholder('Whole page')->searchable()->live()
                    ->options(fn (LivewireComponent $livewire) => ['landing-hero' => 'Top of page'] + LandingEditor::sections($livewire)),
            ], 100, 'Add text correction'),

            Section::make('Images')->columnSpanFull()->collapsed()->schema([
                self::list('image_replacements', 'Replace, describe or hide images', 'original_alt', [
                    self::picker('pick_image', 'Find an image on this page', 'original_alt', function (LivewireComponent $livewire) {
                        $out = [];
                        foreach (LandingEditor::catalog(LandingEditor::source($livewire))['images'] ?? [] as $image) {
                            $out[$image['alt']] = $image['alt'];
                        }
                        $content = (array) data_get($livewire, 'data.content', []);
                        $walk = function ($v) use (&$walk, &$out): void {
                            if (! is_array($v)) {
                                return;
                            }
                            foreach ($v as $k => $child) {
                                if (in_array($k, ['alt', 'image_alt'], true) && is_string($child) && $child !== '') {
                                    $out[$child] = $child;
                                } elseif (is_array($child)) {
                                    $walk($child);
                                }
                            }
                        };
                        $walk($content);

                        return $out;
                    }),
                    TextInput::make('original_alt')->label('Current image description')->required()->maxLength(300)->columnSpanFull()
                        ->helperText('Every image on this page with this description will be changed.'),
                    ImageUpload::make('image', 'landing/sections', maxWidth: 1600)->label('Replacement image')->imagePreviewHeight('140')->columnSpanFull(),
                    self::input('alt', 'New image description', null, 160)->columnSpanFull(),
                    Toggle::make('hidden')->label('Hide this image')->columnSpanFull(),
                ], 30, 'Add image change'),
            ]),

            Section::make('Links')->columnSpanFull()->collapsed()->schema([
                self::list('link_replacements', 'Change link destinations', 'original', [
                    self::picker('pick_link', 'Find a link on this page', 'original', function (LivewireComponent $livewire) {
                        $out = [];
                        foreach (LandingEditor::catalog(LandingEditor::source($livewire))['links'] ?? [] as $link) {
                            if (str_starts_with($link['href'], '/_image')) {
                                continue;
                            }
                            $out[$link['href']] = Str::limit($link['text'] ?: 'Link', 80).' — '.Str::limit($link['href'], 120);
                        }

                        return $out;
                    }),
                    TextInput::make('original')->label('Current link')->required()->maxLength(2000)->columnSpanFull(),
                    self::link('href', 'New destination')->required()->columnSpanFull(),
                ], 50, 'Add link change'),
            ]),

            Section::make('Hide or reorder sections')->columnSpanFull()->collapsed()
                ->description('Sections & header also controls the order and visibility. The settings here apply afterwards.')
                ->schema([
                    Select::make('hidden_sections')->label('Hidden sections')->multiple()->searchable()->columnSpanFull()
                        ->options(fn (LivewireComponent $livewire) => LandingEditor::sections($livewire))
                        ->helperText('The top of the page stays visible because it contains the main enquiry form.'),
                    Select::make('expanded_sections')->label('Always show these sections expanded')->multiple()->searchable()->columnSpanFull()
                        ->options(function (LivewireComponent $livewire) {
                            $collapsible = ['wpc-approvals', 'wpc-consulting', 'wpc-help', 'knowledge-library', 'compare', 'lmpc-channels',
                                'sds-sections', 'products', 'emc-standards', 'wpc-explorer', 'compliance-planner', 'service-explorer',
                                'environmental-tests', 'wpc-rf'];

                            return array_intersect_key(LandingEditor::sections($livewire), array_fill_keys($collapsible, true));
                        })
                        ->helperText('Secondary details are collapsed by default on every landing page. Select sections here to show their content without requiring a click.'),
                    self::list('section_order', 'Custom section order', 'section', [
                        Select::make('section')->label('Section')->required()->searchable()->distinct()->columnSpanFull()
                            ->options(function (LivewireComponent $livewire) {
                                $sections = LandingEditor::sections($livewire);
                                unset($sections['landing-declaration']);

                                return $sections;
                            }),
                    ], 40, 'Add section to order')
                        ->helperText('Drag sections into the order you want. Sections left out keep their current positions.')
                        ->hintAction(Action::make('loadSectionOrder')->label('Load current sections')
                            ->action(function (Set $set, Get $get, LivewireComponent $livewire): void {
                                $sections = LandingEditor::sections($livewire);
                                unset($sections['landing-declaration']);
                                $set('section_order', LandingEditor::repeaterState(array_map(fn ($id) => ['section' => (string) $id], array_keys($sections))));
                            })
                            ->requiresConfirmation()
                            ->modalDescription('This replaces the custom order in this form. Nothing is published until you save.')),
                ]),

            Section::make('Additional sections')->columnSpanFull()->collapsed()->schema([
                \Filament\Forms\Components\Hidden::make('stable_extra_sections'),
                self::list('extra_sections', 'Additional sections', 'heading', [
                    \Filament\Forms\Components\Hidden::make('id')
                        ->default(fn () => \App\Support\LandingExtraSections::newId()),
                    self::input('heading', 'Heading', null, 160)->required()->columnSpanFull(),
                    self::area('text', 'Text', null, 3000)->rows(4)->helperText('Leave an empty line between paragraphs.'),
                    ImageUpload::make('image', 'landing/sections', maxWidth: 1400)->label('Image')->imagePreviewHeight('140')->columnSpanFull(),
                    self::input('image_alt', 'Image description (alt text)', null, 140)->requiredWith('image')->columnSpanFull(),
                    self::input('button', 'Button text (optional)', null, 60),
                    self::link('href', 'Button destination')->helperText('Leave empty to send visitors to the enquiry form.'),
                    Select::make('position')->label('Position')->default('before-faq')->selectablePlaceholder(false)
                        ->options(['top' => 'After the top of the page', 'before-faq' => 'Before the FAQs', 'bottom' => 'Before the declaration']),
                    Select::make('style')->label('Appearance')->default('light')->selectablePlaceholder(false)
                        ->options(['light' => 'Light background', 'blue' => 'Instacertify blue']),
                ], 12, 'Add section'),
            ]),
        ]);
    }

    public static function hasHeroSearch(LivewireComponent $livewire): bool
    {
        $content = (array) data_get($livewire, 'data.content', []);
        if (($content['experience']['template'] ?? 'auto') === 'previous') {
            return false;
        }

        return ! in_array(LandingDedicatedFields::design($livewire), ['msds', 'lmpc'], true);
    }

    private static function note(string $text): Text
    {
        return Text::make($text)->color('gray')->columnSpanFull();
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

    private static function input(string $name, string $label, ?string $defaultKey = null, int $max = 120, ?string $placeholder = null): TextInput
    {
        $field = TextInput::make($name)->label($label)->maxLength($max)->rule(fn () => self::copyRule());
        if ($defaultKey !== null || $placeholder !== null) {
            $field->placeholder(function (LivewireComponent $livewire, TextInput $component) use ($name, $defaultKey, $placeholder): string {
                $current = self::currentPlaceholder($livewire, $component->getStatePath());
                if ($current !== '') {
                    return $current;
                }

                return $defaultKey !== null ? (string) (LandingEditor::topic($livewire)[$defaultKey] ?? '') : (string) $placeholder;
            });
        }

        return $field;
    }

    private static function area(string $name, string $label, ?string $defaultKey, int $max): Textarea
    {
        $field = Textarea::make($name)->label($label)->rows(2)->maxLength($max)->columnSpanFull()->rule(fn () => self::copyRule());
        if ($defaultKey !== null) {
            $field->placeholder(function (LivewireComponent $livewire, Textarea $component) use ($defaultKey): string {
                $current = self::currentPlaceholder($livewire, $component->getStatePath());

                return $current !== '' ? $current : (string) (LandingEditor::topic($livewire)[$defaultKey] ?? '');
            });
        }

        return $field;
    }

    private static function currentPlaceholder(LivewireComponent $livewire, ?string $path): string
    {
        $path = (string) $path;
        if (! str_starts_with($path, 'data.content.experience.')) {
            return '';
        }
        $key = substr($path, strlen('data.content.'));
        $value = LandingDedicatedFields::current($livewire, $key);

        return is_string($value) ? $value : '';
    }

    private static function link(string $name, string $label): TextInput
    {
        return TextInput::make($name)->label($label)->maxLength(2000)->placeholder('/certification/…')
            ->helperText('A page starting with /, a section starting with #, or a full https:// address.')
            ->rule(fn () => function (string $attribute, mixed $value, Closure $fail): void {
                if (filled($value) && ! LandingEditor::safeLink($value)) {
                    $fail('Use a page starting with /, a section starting with #, or a full https:// address.');
                }
            });
    }

    private static function points(string $name, string $label, int $max, int $length): Repeater
    {
        return Repeater::make($name)->label($label)
            ->simple(TextInput::make('text')->required()->maxLength($length)->rule(fn () => self::copyRule()))
            ->maxItems($max)->defaultItems(0)->reorderable()->columnSpanFull();
    }

    private static function list(string $name, string $label, string $title, array $schema, int $max, string $add = 'Add item'): Repeater
    {
        return Repeater::make($name)->label($label)->columns(2)->maxItems($max)->defaultItems(0)
            ->reorderable()->collapsible()->collapsed()->columnSpanFull()->addActionLabel($add)
            ->itemLabel(function (array $state) use ($title): ?string {
                $value = $state[$title] ?? null;

                return is_string($value) && $value !== '' ? Str::limit($value, 100) : null;
            })
            ->schema($schema);
    }

    private static function picker(string $name, string $label, string $target, Closure $options): Select
    {
        return Select::make($name)->label($label)->placeholder('Search…')->searchable()->dehydrated(false)->columnSpanFull()
            ->options(function (LivewireComponent $livewire, Get $get) use ($options): array {
                return array_slice($options($livewire, $get), 0, 30, true);
            })
            ->getSearchResultsUsing(function (LivewireComponent $livewire, Get $get, ?string $search) use ($options): array {
                $all = $options($livewire, $get);
                $search = trim((string) $search);
                if ($search !== '') {
                    $all = array_filter($all, fn ($label, $value) => mb_stripos((string) $value, $search) !== false || mb_stripos((string) $label, $search) !== false, ARRAY_FILTER_USE_BOTH);
                }

                return array_slice($all, 0, 50, true);
            })
            ->getOptionLabelUsing(fn (?string $value): ?string => $value)
            ->live()
            ->afterStateUpdated(function ($state, Set $set) use ($target): void {
                if (filled($state)) {
                    $set($target, (string) $state);
                }
            });
    }

    private static function load(string $name, string $field, string $source, ?string $simple = null): Action
    {
        return Action::make($name)->label('Load current content')
            ->action(function (Set $set, Get $get, LivewireComponent $livewire) use ($field, $source, $simple): void {
                $items = LandingEditor::topic($livewire)[$source] ?? [];
                if (is_array($items)) {
                    $set($field, LandingEditor::repeaterState(array_values($items), $simple));
                }
            })
            ->requiresConfirmation(fn (Get $get) => filled($get($field)))
            ->modalHeading('Load current content')
            ->modalDescription('Load the default content for this service into the form? This replaces the list currently in this field. Save the page to keep your changes.');
    }

    private static function defaultList(array $items): string
    {
        return 'Leave empty to use the defaults'.($items ? ': '.implode(', ', array_map('strval', $items)) : '.').($items ? '.' : '');
    }
}
