<?php

namespace App\Filament\Resources\Services\Schemas;

use App\Filament\Components\ClientLogosToggle;
use App\Filament\Components\FaqRepeater;
use App\Filament\Components\IconPicker;
use App\Filament\Components\ImageUpload;
use App\Filament\Components\SeoSection;
use App\Filament\Components\WordEditor;
use App\Models\Service;
use App\Support\TestCategories;
use Filament\Forms\Components\CheckboxList;
use Filament\Forms\Components\Repeater;
use Filament\Forms\Components\RichEditor;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\TagsInput;
use Filament\Forms\Components\Textarea;
use Filament\Forms\Components\TextInput;
use Filament\Forms\Components\Toggle;
use Filament\Schemas\Components\Section;
use Filament\Schemas\Components\Tabs;
use Filament\Schemas\Components\Tabs\Tab;
use Filament\Schemas\Components\Utilities\Get;
use Filament\Schemas\Components\Utilities\Set;
use Filament\Schemas\Schema;

class ServiceForm
{
    public static function configure(Schema $schema): Schema
    {
        return $schema
            ->columns(3)
            ->components([
                Section::make('Listing')
                    ->columnSpan(2)
                    ->columns(2)
                    ->schema([
                        TextInput::make('title')->required()->maxLength(255),
                        TextInput::make('path')
                            ->required()
                            ->unique(ignoreRecord: true)
                            ->prefix('instacertify.com/')
                            ->rule(fn (?Service $record) => function (string $attribute, mixed $value, \Closure $fail) use ($record) {
                                if (\App\Models\LandingPage::websitePathTaken((string) $value, ignoreServiceId: $record?->getKey())) {
                                    $fail('This URL is already used by the website.');
                                }
                            })
                            ->helperText('Changing a live URL? Add a redirect so Google rankings carry over.')
                            ->live(onBlur: true)
                            ->afterStateUpdated(fn (Set $set, ?string $state) => $set('slug', basename((string) $state))),
                        Select::make('kind')->options(Service::KINDS)->required()->live(),
                        Select::make('region')->options(Service::REGIONS),
                        Select::make('group')->label('Category')->options(Service::GROUPS)->searchable(),
                        TextInput::make('slug')->required()->disabled()->dehydrated(),
                        Textarea::make('summary')->required()->maxLength(500)->rows(2)->columnSpanFull()
                            ->helperText('One or two sentences shown on cards and in search results.'),
                        CheckboxList::make('test_categories')->label('Industries on the Product testing page')
                            ->options(TestCategories::options())
                            ->columns(['default' => 1, 'sm' => 2, 'lg' => 4])->columnSpanFull()
                            ->helperText('Tick every industry this test belongs to. It is listed under each one.')
                            ->visible(fn (Get $get) => $get('kind') === 'testing'),
                    ]),
                Section::make('Visibility')
                    ->columnSpan(1)
                    ->schema([
                        Toggle::make('is_published')->label('Live on website')->default(true),
                        Toggle::make('is_featured')->helperText('Shown on the homepage and in menus.'),
                        ClientLogosToggle::make(),
                        ImageUpload::make('icon', 'services/icons')->label('Logo / mark')->imageEditor(false),
                        \Filament\Schemas\Components\Text::make(new \Illuminate\Support\HtmlString('Use Sample certificate at the top of this editor, or manage several pages under <a href="'.e(\App\Filament\Pages\ManageSampleCertificates::getUrl()).'" class="font-medium text-primary-600 underline">Website → Sample certificates</a>.')),
                    ]),
                Tabs::make('Page content')
                    ->columnSpanFull()
                    ->statePath('detail')
                    ->tabs([
                        Tab::make('Hero')->icon('heroicon-o-sparkles')->columns(2)->schema([
                            TextInput::make('eyebrow')->label('Small label above the headline')->placeholder('e.g. BIS CRS Certification'),
                            TextInput::make('headline')->label('Headline')->placeholder('Defaults to the title'),
                            WordEditor::body('lead')->label('Introduction under the headline')->columnSpanFull(),
                            \App\Filament\Components\ServiceSummaryFields::make(),
                            Section::make('Hero steps')->compact()->columnSpanFull()
                                ->description('Edit each step once here. The same steps appear at the top of the page and in the Process section below. The hero shows four steps at a time on desktop; visitors can scroll through any additional steps.')
                                ->schema([
                                    Toggle::make('heroStepsVisible')->label('Show steps in the hero')->default(true)
                                        ->helperText('Turning this off hides only the strip at the top. The Process section keeps its steps.'),
                                    Repeater::make('steps')->label('Process steps')
                                        ->helperText(new \Illuminate\Support\HtmlString('Drag to reorder. Leave empty to use the shared steps from <a href="'.e(\App\Filament\Pages\ManageHomePage::getUrl()).'" class="font-medium text-primary-600 underline">Website → Home page → How it works &amp; why us</a>.'))
                                        ->schema([
                                            TextInput::make('title')->required(),
                                            TextInput::make('duration')->placeholder('e.g. 3–5 days'),
                                            WordEditor::body('text')->columnSpanFull(),
                                            IconPicker::make()->placeholder('Picked from the title')
                                                ->helperText('Shown in the hero and in the process section. Optional. Left empty, the icon is picked from the title.'),
                                            ImageUpload::icon('iconImage', 'icons/services')
                                                ->helperText('Optional. Replaces the selected icon. Use a transparent PNG, WebP or SVG, 256 × 256 px, up to 1 MB.'),
                                        ])
                                        ->columns(2)->itemLabel(fn (array $state) => $state['title'] ?? null)->collapsed()->reorderable()->addActionLabel('Add step')->defaultItems(0),
                                    TextInput::make('heroStepsLinkLabel')->label('Link to the process section')->maxLength(40)
                                        ->placeholder(fn () => self::shared('linkLabel', \App\Support\PageCopy::settings()['service']['eachStep'] ?? 'Each step explained'))
                                        ->helperText('Leave empty to use the shared wording.'),
                                    Section::make('Link and duration icons')->compact()->columns(2)->collapsed()
                                        ->description(new \Illuminate\Support\HtmlString('Leave empty to use the shared icons from <a href="'.e(\App\Filament\Pages\ManageHeroDesign::getUrl()).'" class="font-medium text-primary-600 underline">Website → Hero &amp; service pages</a>. An uploaded icon replaces the selected icon.'))
                                        ->schema([
                                            IconPicker::make('heroStepsLinkIcon')->label('Each step explained link icon')->placeholder('Default arrow'),
                                            ImageUpload::icon('heroStepsLinkIconImage', 'icons/services')->label('Or upload a link icon'),
                                            IconPicker::make('heroStepsDurationIcon')->label('Duration icon')->placeholder('Default clock'),
                                            ImageUpload::icon('heroStepsDurationIconImage', 'icons/services')->label('Or upload a duration icon'),
                                        ]),
                                ]),
                            Section::make('Hero background')->compact()->columnSpanFull()->collapsed()
                                ->schema([\App\Support\HeroDesign::overrideField('heroBackground')]),
                        ]),
                        Tab::make('Overview')->icon('heroicon-o-document-text')->schema([
                            Repeater::make('keyFacts')->label('Key facts')
                                ->helperText('Shown at the start of the Overview section.')
                                ->schema([TextInput::make('label')->required(), TextInput::make('value')->required()])
                                ->columns(2)->maxItems(4)->defaultItems(0)->columnSpanFull(),
                            WordEditor::article(ImageUpload::inEditor(RichEditor::make('body')->label('Introduction'), 'services/inline'), media: true),
                            Repeater::make('includes')->label('What we handle')
                                ->helperText('Shown in the Overview section, under the introduction.')
                                ->simple(TextInput::make('value')->required())
                                ->defaultItems(0)->columnSpanFull(),
                            Repeater::make('sections')->label('Additional sections')
                                ->schema([
                                    TextInput::make('label')->placeholder('Small label, e.g. "Products covered"'),
                                    TextInput::make('heading')->required(),
                                    WordEditor::article(ImageUpload::inEditor(RichEditor::make('html')->label('Content')->required(), 'services/inline'), media: true),
                                ])
                                ->itemLabel(fn (array $state) => $state['heading'] ?? null)
                                ->collapsed()->defaultItems(0),
                        ]),
                        Tab::make('Requirements')->icon('heroicon-o-clipboard-document-list')->schema([
                            Section::make('Why it is mandatory')->statePath('consequences')->compact()->schema([
                                TextInput::make('title'),
                                WordEditor::body('text'),
                                Repeater::make('items')->schema([TextInput::make('title')->required(), WordEditor::body('text')])
                                    ->columns(2)->defaultItems(0),
                            ]),
                            Repeater::make('documents')->label('Documents required')
                                ->schema([
                                    TextInput::make('title')->required()->placeholder('e.g. Company documents'),
                                    Repeater::make('items')->simple(TextInput::make('value')->required())->defaultItems(1),
                                ])
                                ->itemLabel(fn (array $state) => $state['title'] ?? null)
                                ->collapsed()->defaultItems(0),
                            Section::make('Product table')->statePath('table')->compact()->collapsed()->schema([
                                TextInput::make('title'),
                                TextInput::make('note'),
                                TagsInput::make('columns')->placeholder('Add column'),
                                Repeater::make('rows')->schema([TagsInput::make('cells')->hiddenLabel()->placeholder('Cells in column order')])->defaultItems(0),
                            ]),
                            Section::make('Show more products')->compact()->collapsed()->columns(2)
                                ->description('Choose what happens when the product table has more rows than are shown at first.')
                                ->schema([
                                    TextInput::make('productsLimit')->label('Rows shown at first')->numeric()->integer()->minValue(1)->maxValue(100)
                                        ->placeholder(fn () => self::shared('productsLimit', '6'))
                                        ->helperText('Leave empty to use the shared setting.'),
                                    TextInput::make('productsMoreLabel')->label('Button text')->maxLength(50)
                                        ->placeholder(fn (Get $get) => self::shared('productsMoreLabel', $get('data.kind', isAbsolute: true) === 'testing' ? 'Show more' : 'Show more products'))
                                        ->helperText('Leave empty to use the default text.'),
                                    Select::make('productsMoreMode')->label('When the visitor clicks')->live()
                                        ->options([
                                            'expand' => 'Show the remaining rows on this page',
                                            'standards' => 'Open a standards list',
                                        ])
                                        ->placeholder('Automatic')->columnSpanFull()
                                        ->helperText(fn (Get $get) => self::automaticProductsHelp((string) $get('data.path', isAbsolute: true))),
                                    Select::make('productsMoreCategory')->label('Standards list')->searchable()
                                        ->options(fn () => \App\Models\StandardCategory::query()->where('is_published', true)->orderBy('title')->pluck('title', 'slug')->all())
                                        ->visible(fn (Get $get) => $get('productsMoreMode') === 'standards')
                                        ->required(fn (Get $get) => $get('productsMoreMode') === 'standards')
                                        ->dehydratedWhenHidden()->columnSpanFull(),
                                ]),
                        ]),
                        Tab::make('Process & cost')->icon('heroicon-o-banknotes')->schema([
                            \Filament\Schemas\Components\Text::make('Process steps, their durations and their icons are edited under Hero → Hero steps. They appear both at the top of the page and in the Process section.'),
                            Repeater::make('timeline')
                                ->schema([TextInput::make('phase')->required(), TextInput::make('duration')->required()])
                                ->columns(2)->defaultItems(0),
                            Repeater::make('costs')->label('Cost components')
                                ->schema([TextInput::make('title')->required(), TextInput::make('text')->label('Amount / note')->required()])
                                ->columns(2)->defaultItems(0),
                            Repeater::make('validity')->label('Validity & renewal')
                                ->simple(TextInput::make('value')->required())->defaultItems(0),
                            Section::make('Expert tip')->compact()->collapsed()
                                ->description('A highlighted note shown after the Products section. It appears only when it has content.')
                                ->schema([
                                    Toggle::make('tipVisible')->label('Show the expert tip')
                                        ->default(fn (Get $get) => $get('data.path', isAbsolute: true) !== \App\Support\SampleCertificates::CRS_PATH),
                                    \Filament\Schemas\Components\Group::make()->statePath('tip')->schema([
                                        TextInput::make('title'),
                                        WordEditor::body('text'),
                                    ]),
                                ]),
                        ]),
                        Tab::make('Sections & navigation')->icon('heroicon-o-bars-3-bottom-left')->schema([
                            Section::make('Section navigation')->compact()->columns(2)
                                ->description('The bar of links below the hero. Leave a name empty to use the shared name. Hiding a link keeps the section itself on the page.')
                                ->schema([
                                    Toggle::make('sectionTabsVisible')->label('Show the section navigation')->default(true)->columnSpanFull(),
                                    ...collect(\App\Support\HeroDesign::TABS)->map(function (string $label, string $key) {
                                        $copyKey = 'tab'.ucfirst($key === 'faq' ? 'faqs' : $key);

                                        return \Filament\Schemas\Components\Group::make()->columns(3)->schema([
                                            TextInput::make("sectionTabLabels.{$key}")->label($label)->maxLength(30)->columnSpan(2)
                                                ->placeholder(function (Get $get) use ($key, $copyKey, $label) {
                                                    if ($key === 'products' && filled($get('data.detail.headings.products', isAbsolute: true))) {
                                                        return $get('data.detail.headings.products', isAbsolute: true);
                                                    }

                                                    return \App\Support\PageCopy::settings()['service'][$copyKey] ?? $label;
                                                }),
                                            Toggle::make("hiddenSectionTabs.{$key}")->label('Hide link')->inline(false),
                                        ]);
                                    })->values()->all(),
                                ]),
                            Section::make('Custom headings')->description('Leave blank to use the default heading for each section.')
                                ->statePath('headings')->compact()->columns(2)->schema([
                                    TextInput::make('body')->label('Introduction')->placeholder('What is …?'),
                                    TextInput::make('documents')->placeholder('Documents required'),
                                    TextInput::make('products')->label('Product table tab')->placeholder('Products')
                                        ->helperText('A Products name set under Section navigation above takes priority.'),
                                    TextInput::make('steps')->label('Process')->placeholder('How it works'),
                                    TextInput::make('timeline')->placeholder('Timeline'),
                                    TextInput::make('costs')->placeholder('Cost'),
                                    TextInput::make('validity')->placeholder('Validity & renewal'),
                                    TextInput::make('faqs')->label('FAQs')->placeholder('Frequently asked questions'),
                                ]),
                            Section::make('Section intros')->description('A short paragraph shown under the section heading.')
                                ->statePath('intros')->compact()->schema([
                                    WordEditor::body('documents'),
                                    WordEditor::body('steps')->label('Process'),
                                    WordEditor::body('timeline'),
                                    WordEditor::body('costs'),
                                    WordEditor::body('validity'),
                                ]),
                        ]),
                        Tab::make('FAQs & related')->icon('heroicon-o-question-mark-circle')->schema([
                            FaqRepeater::make('faqs'),
                            Select::make('related')->label('Related services')
                                ->multiple()
                                ->searchable()
                                ->options(fn () => Service::orderBy('title')->pluck('title', 'path')),
                        ]),
                    ]),
                SeoSection::make(),
            ]);
    }

    private static function shared(string $key, string $fallback): string
    {
        $value = \App\Support\HeroDesign::settings()[$key] ?? null;

        return filled($value) ? (string) $value : $fallback;
    }

    private static function automaticProductsHelp(string $path): string
    {
        $slug = match (true) {
            $path === \App\Support\SampleCertificates::CRS_PATH => 'mandatory-crs-standards',
            str_contains($path, 'bis-isi') => 'mandatory-bis-standard',
            str_contains($path, 'bee-certification') => 'bee-mandatory-star-labelling',
            default => null,
        };
        if ($slug === 'mandatory-crs-standards') {
            return 'Automatic opens /resources/standards/mandatory-crs-standards.';
        }
        if ($slug && ($category = \App\Models\StandardCategory::query()->where('slug', $slug)->where('is_published', true)->first())) {
            return 'Automatic opens '.$category->title.'.';
        }

        return 'Automatic shows the remaining rows on this page.';
    }

    /**
     * The website stores table rows as plain lists of cells; the editor edits each row as {cells: [...]}.
     *
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    public static function tableRowsForEditor(array $data): array
    {
        if (is_array($data['detail']['table']['rows'] ?? null)) {
            $data['detail']['table']['rows'] = array_map(
                fn ($row) => ['cells' => array_values(array_filter((array) $row, 'is_string'))],
                $data['detail']['table']['rows'],
            );
        }

        return $data;
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    public static function tableRowsForWebsite(array $data): array
    {
        if (is_array($data['detail']['table']['rows'] ?? null)) {
            $data['detail']['table']['rows'] = array_values(array_map(
                fn ($row) => array_values((array) ($row['cells'] ?? [])),
                $data['detail']['table']['rows'],
            ));
        }

        return $data;
    }
}
