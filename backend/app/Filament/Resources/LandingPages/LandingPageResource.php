<?php

namespace App\Filament\Resources\LandingPages;

use App\Filament\Components\IconAlign;
use App\Filament\Components\IconPicker;
use App\Filament\Components\IconSize;
use App\Filament\Components\ImageUpload;
use App\Filament\Components\PhotoLayout;
use App\Filament\Components\SeoSection;
use App\Filament\Components\WordEditor;
use App\Filament\Pages\ManageHomePage;
use App\Filament\Resources\LandingPages\Pages\CreateLandingPage;
use App\Filament\Resources\LandingPages\Pages\EditLandingPage;
use App\Filament\Resources\LandingPages\Pages\ListLandingPages;
use App\Filament\Resources\Offices\OfficeResource;
use App\Filament\Resources\Testimonials\TestimonialResource;
use App\Models\LandingPage;
use App\Models\Post;
use App\Models\Scheme;
use App\Models\Service;
use App\Support\LandingLayout;
use App\Support\SchemeClassifier;
use BackedEnum;
use Closure;
use Filament\Actions\EditAction;
use Filament\Forms\Components\ColorPicker;
use Filament\Forms\Components\Hidden;
use Filament\Forms\Components\Repeater;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\TagsInput;
use Filament\Forms\Components\Textarea;
use Filament\Forms\Components\TextInput;
use Filament\Forms\Components\Toggle;
use Filament\Forms\Components\ToggleButtons;
use Filament\Resources\Resource;
use Filament\Schemas\Components\Component;
use Filament\Schemas\Components\Group;
use Filament\Schemas\Components\Section;
use Filament\Schemas\Components\Tabs;
use Filament\Schemas\Components\Tabs\Tab;
use Filament\Schemas\Components\Text;
use Filament\Schemas\Components\Utilities\Get;
use Filament\Schemas\Schema;
use Filament\Support\Icons\Heroicon;
use Filament\Tables\Columns\IconColumn;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Table;
use Illuminate\Support\HtmlString;
use Illuminate\Support\Str;
use UnitEnum;

class LandingPageResource extends Resource
{
    protected static ?string $model = LandingPage::class;

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedCursorArrowRays;

    protected static string|UnitEnum|null $navigationGroup = 'Marketing';

    protected static ?string $navigationLabel = 'Landing pages';

    protected static ?string $recordTitleAttribute = 'title';

    public static function form(Schema $schema): Schema
    {
        return $schema
            ->columns(1)
            ->components([
                Section::make('Page setup')
                    ->description('One page per ad group works best: the headline should repeat the keyword people searched for.')
                    ->columns(2)
                    ->schema([
                        TextInput::make('title')->label('Internal name')->required()->maxLength(120)
                            ->helperText('Only shown in the admin, e.g. "Google Ads – BIS certification".'),
                        TextInput::make('path')->label('URL')->required()->maxLength(120)->live(onBlur: true)
                            ->prefix('instacertify.com/')
                            ->placeholder('bis-certification')
                            ->helperText('Any free URL works, such as bis-certification. Add lp/ only if you want ad pages kept apart, e.g. lp/bis-certification.')
                            ->regex('/^[a-z0-9]+(?:[-\/][a-z0-9]+)*$/')
                            ->validationMessages(['regex' => 'Use lowercase letters, numbers, hyphens and slashes only.'])
                            ->rule(fn (?LandingPage $record): Closure => function (string $attribute, $value, Closure $fail) use ($record) {
                                if (LandingPage::pathTaken((string) $value, $record?->getKey())) {
                                    $fail('Another page already uses this URL.');
                                }
                            }),
                        ToggleButtons::make('status')->options(LandingPage::STATUSES)->inline()->default('draft')->required()
                            ->colors(['draft' => 'gray', 'published' => 'success']),
                        Select::make('service_path')->label('Service for leads')->searchable()
                            ->options(fn () => Service::orderBy('title')->pluck('title', 'path'))
                            ->helperText('Enquiries from this page are tagged with this service.'),
                        Toggle::make('indexable')->label('Show in Google search results')->default(false)
                            ->helperText('Keep off for ad-only pages so they don’t compete with your main pages in search. Google Ads can still use the page.')
                            ->columnSpanFull(),
                    ]),

                Group::make()->statePath('content')->schema([
                    Tabs::make()->vertical()->persistTabInQueryString()->tabs([
                        Tab::make('Sections & header')->icon(Heroicon::OutlinedBars3)->schema([
                            self::note('This page only. Drag to change the order. Uncheck Show this section to hide it, or delete it to take it off the page. The section heading is the name visitors see. A header name puts that section in the menu at the top; leave it empty to keep the section off the menu. Add Image tiles, Photo gallery, Feature cards, Text and photo, or Quote band as many times as you need.'),
                            Group::make()->statePath('header')->columns(2)->schema([
                                TextInput::make('quote')->label('Header and phone-bar quote button')->maxLength(30)->placeholder('Free quote'),
                                TextInput::make('menu_quote')->label('Button in the phone menu')->maxLength(40)->placeholder('Get my free quote'),
                                TextInput::make('call')->label('Call button on the phone bar')->maxLength(20)->placeholder('Call'),
                                TextInput::make('whatsapp')->label('WhatsApp button on the phone bar')->maxLength(30)->placeholder('WhatsApp'),
                                Toggle::make('show_phone')->label('Show the phone number in the header')->default(true),
                            ]),
                            Section::make('Photos on this page')->compact()->columns(3)->statePath('images')
                                ->description(fn (\Livewire\Component $livewire) => PhotoLayout::previousDesign($livewire)
                                    ? 'These defaults apply to every photo on this landing page. Each photo can still set its own position, size and crop. The website shrinks photos on phones and tablets automatically.'
                                    : 'These defaults apply to every photo on this landing page. Each photo can still set its own position and crop. The website shrinks photos on phones and tablets automatically.')
                                ->schema(PhotoLayout::pageFields()),
                            Hidden::make('interactive_layout'),
                            self::note('All landing pages use the same section order until you rearrange it. EMI/EMC, MSDS, LMPC and WPC keep their own service-specific content. Use Fix text, images & links to hide or reorder every section, including photos, testing fees, related articles, related services and sections unique to each design.'),
                            Repeater::make('layout')->label('Sections, top to bottom')
                                ->reorderable()->collapsible()->cloneable(false)->defaultItems(0)
                                ->addActionLabel('Add section')
                                ->itemLabel(fn (array $state): string => trim((string) ($state['heading'] ?? '')) ?: (LandingLayout::SECTIONS[$state['type'] ?? ''] ?? 'Section'))
                                ->schema([
                                    Select::make('type')->label('Section type')->options(LandingLayout::SECTIONS)->live()
                                        ->disableOptionWhen(function (string $value, Get $get, ?string $state): bool {
                                            if (LandingLayout::isRepeatable($value) || $value === $state) {
                                                return false;
                                            }

                                            return collect($get('../../layout') ?? [])->contains(fn ($row) => ($row['type'] ?? null) === $value);
                                        }),
                                    Toggle::make('enabled')->label('Show this section')->default(true)
                                        ->helperText('Uncheck to hide the section without deleting its content.'),
                                    TextInput::make('heading')->label('Section heading')->maxLength(120)
                                        ->helperText('The name visitors see on the page. Leave empty to use the heading on that section’s tab.'),
                                    TextInput::make('menu')->label('Header name')->maxLength(24)
                                        ->helperText('Shown in the header menu. Leave empty to keep this section out of the menu.'),
                                    Hidden::make('id'),
                                    WordEditor::body('intro', 240)->label('Introduction')
                                        ->visible(fn (Get $get) => in_array($get('type'), ['tiles', 'gallery', 'features'], true))->columnSpanFull(),
                                    WordEditor::body('text', 900)->label('Text')
                                        ->visible(fn (Get $get) => in_array($get('type'), ['block', 'cta'], true))->columnSpanFull()
                                        ->helperText('Leave an empty line between paragraphs.'),
                                    TextInput::make('button')->label('Button text')->maxLength(40)->placeholder('Get my free quote')
                                        ->visible(fn (Get $get) => $get('type') === 'cta'),
                                    Repeater::make('points')->label('Ticks')->simple(TextInput::make('text')->required()->maxLength(120))
                                        ->maxItems(8)->defaultItems(0)->visible(fn (Get $get) => $get('type') === 'block'),
                                    ImageUpload::make('image', 'landing/sections', maxWidth: 1400)->label('Photo')->imagePreviewHeight('140')
                                        ->visible(fn (Get $get) => $get('type') === 'block')
                                        ->helperText('Leave empty to show the text full width, with no empty photo column.'),
                                    TextInput::make('image_alt')->label('Photo description (alt text)')->maxLength(140)
                                        ->requiredWith('image')->visible(fn (Get $get) => $get('type') === 'block'),
                                    TextInput::make('image_caption')->label('Caption under the photo')->maxLength(120)
                                        ->visible(fn (Get $get) => $get('type') === 'block'),
                                    ...collect(PhotoLayout::photoFields())->map(fn ($field) => $field->getName() === 'image_size'
                                        ? $field->visible(fn (Get $get, \Livewire\Component $livewire) => $get('type') === 'block' && PhotoLayout::previousDesign($livewire))
                                        : $field->visible(fn (Get $get) => $get('type') === 'block'))->all(),
                                    Repeater::make('items')->label('Tiles')->columns(2)->maxItems(12)->defaultItems(0)->reorderable()
                                        ->itemLabel(fn (array $state) => $state['title'] ?? $state['caption'] ?? $state['alt'] ?? $state['image_alt'] ?? null)->collapsible()
                                        ->visible(fn (Get $get) => in_array($get('type'), ['tiles', 'gallery', 'features'], true))
                                        ->helperText('Add as many tiles as you need. A photo is optional on image tiles and feature cards; leave it empty to keep the card text-only, with no empty photo box.')
                                        ->schema([
                                            TextInput::make('title')->label('Tile heading')->maxLength(80),
                                            Textarea::make('text')->rows(2)->maxLength(200)->columnSpanFull(),
                                            ImageUpload::make('image', 'landing/tiles', maxWidth: 1200)->label('Photo')->imagePreviewHeight('120')->columnSpanFull()
                                                ->helperText('Optional except on a photo gallery. Landscape photos fill the tile.'),
                                            TextInput::make('image_alt')->label('Photo description (alt text)')->maxLength(140)
                                                ->requiredWith('image'),
                                            TextInput::make('alt')->label('Gallery photo description (alt text)')->maxLength(140),
                                            TextInput::make('caption')->label('Caption')->maxLength(90),
                                            TextInput::make('href')->label('Link')->maxLength(200)
                                                ->placeholder('/certification/…')
                                                ->helperText('Optional. A page on this site, starting with /, or a full https:// address.')
                                                ->rule(fn () => self::siteHrefRule()),
                                            IconPicker::make(),
                                            ImageUpload::icon('iconImage', 'icons/landing')->columnSpanFull(),
                                        ]),
                                ])->columns(2),
                        ]),

                        \App\Filament\Components\LandingVisibilityFields::tab(),

                        ...\App\Filament\Components\LandingExperienceFields::tabs(),

                        Tab::make('Image showcase')->icon(Heroicon::OutlinedPhoto)->statePath('showcase')->columns(2)->schema([
                            self::note('Every landing page shows photos and preparation steps for its service. Leave these fields empty to use the photos and text for this service. Adding your own photos shows a gallery that visitors can open to see each photo larger.'),
                            Toggle::make('hidden')->label('Hide the image showcase')->default(false)->columnSpanFull(),
                            TextInput::make('heading')->label('Section heading')->maxLength(120)
                                ->placeholder(fn (\Livewire\Component $livewire) => (string) (data_get(\App\Support\LandingEditor::catalog(\App\Support\LandingEditor::source($livewire)), 'current.showcase.heading') ?: 'A closer look at our work')),
                            Select::make('position')->label('Where to show the photos')->default('middle')
                                ->options([
                                    'top' => 'Directly after the top of the page',
                                    'middle' => 'Automatic: before How it works, or directly after the top when there is no About section',
                                    'bottom' => 'Before client reviews',
                                ])
                                ->helperText('Applies to every landing page design. A custom order under Fix text, images & links takes priority.'),
                            Textarea::make('intro')->label('Introduction')->rows(2)->maxLength(300)->columnSpanFull()
                                ->placeholder(fn (\Livewire\Component $livewire) => (string) data_get(\App\Support\LandingEditor::catalog(\App\Support\LandingEditor::source($livewire)), 'current.showcase.intro', '')),
                            Repeater::make('points')->label('Preparation steps')->columns(2)->maxItems(6)->defaultItems(0)
                                ->reorderable()->collapsible()->columnSpanFull()->addActionLabel('Add preparation step')
                                ->itemLabel(fn (array $state): ?string => $state['title'] ?? null)
                                ->helperText('Leave empty to use the preparation steps for this service. Your steps also appear when you upload your own photos.')
                                ->hintAction(\Filament\Actions\Action::make('loadShowcasePoints')->label('Load current content')
                                    ->action(function (\Filament\Schemas\Components\Utilities\Set $set, \Livewire\Component $livewire): void {
                                        $points = data_get(\App\Support\LandingEditor::catalog(\App\Support\LandingEditor::source($livewire)), 'current.showcase.points', []);
                                        $set('points', \App\Support\LandingEditor::repeaterState(array_values((array) $points)));
                                    })
                                    ->requiresConfirmation(fn (Get $get) => filled($get('points'))))
                                ->schema([
                                    TextInput::make('title')->label('Title')->required()->maxLength(120),
                                    Textarea::make('text')->label('Description')->rows(2)->maxLength(300),
                                ]),
                            TextInput::make('button')->label('Enquiry button')->maxLength(80)->placeholder('Discuss your requirements')->columnSpanFull(),
                            Select::make('mode')->label('Existing EMI/EMC and MSDS photos')->default('append')->columnSpanFull()
                                ->options([
                                    'append' => 'Show these photos together with the existing page photos',
                                    'replace' => 'Show only the photos added here',
                                ])
                                ->helperText('Applies to EMI/EMC and MSDS pages. Your existing photos remain saved in their original sections.'),
                            Repeater::make('photos')->label('Showcase photos')->columns(2)->maxItems(12)->defaultItems(0)->reorderable()->collapsible()
                                ->addActionLabel('Add photo')
                                ->itemLabel(fn (array $state): ?string => $state['caption'] ?? $state['alt'] ?? null)
                                ->columnSpanFull()
                                ->schema([
                                    ImageUpload::make('image', 'landing/showcase', maxWidth: 1600)->label('Photo')->required()->columnSpanFull()->imagePreviewHeight('140'),
                                    TextInput::make('alt')->label('Photo description (alt text)')->required()->maxLength(140)
                                        ->helperText('Describe what the photo shows for visitors using a screen reader.'),
                                    TextInput::make('caption')->label('Caption under the photo')->maxLength(120),
                                    Select::make('image_focus')->label('Photo focus')->default('center')
                                        ->options(['center' => 'Center', 'top' => 'Top', 'bottom' => 'Bottom', 'left' => 'Left', 'right' => 'Right']),
                                ]),
                        ]),

                        Tab::make('MSDS: UN GHS & REACH')->icon(Heroicon::OutlinedGlobeAlt)->statePath('msds_regulations')->columns(2)
                            ->visible(fn (\Livewire\Component $livewire) => \App\Filament\Components\LandingDedicatedFields::design($livewire) === 'msds')->schema([
                            self::note('For MSDS landing pages. Edit the information about UN GHS, EU REACH and UN transport, and add an optional image for each topic. Leave a field empty to use the default text and illustration.'),
                            Toggle::make('hidden')->label('Hide the UN GHS and REACH section')->default(false)->columnSpanFull(),
                            TextInput::make('heading')->label('Section heading')->maxLength(160)->columnSpanFull()
                                ->placeholder('UN GHS, REACH and transport requirements for your SDS'),
                            Textarea::make('intro')->label('Introduction')->rows(2)->maxLength(600)->columnSpanFull(),
                            ...collect([
                                'ghs' => 'UN GHS',
                                'reach' => 'EU REACH and CLP',
                                'transport' => 'UN transport',
                            ])->map(fn (string $label, string $key) => Section::make($label)
                                ->statePath($key)->columns(2)->columnSpanFull()->collapsed()
                                ->schema([
                                    TextInput::make('heading')->label('Heading')->maxLength(160)->columnSpanFull(),
                                    Textarea::make('text')->label('Description')->rows(4)->maxLength(1200)->columnSpanFull(),
                                    Repeater::make('points')->label('Key points')->simple(TextInput::make('text')->required()->maxLength(200))
                                        ->maxItems(6)->defaultItems(0)->reorderable()->columnSpanFull(),
                                    ImageUpload::make('image', 'landing/sections', maxWidth: 1400)->label('Image')->imagePreviewHeight('140')->columnSpanFull(),
                                    TextInput::make('image_alt')->label('Image description (alt text)')->maxLength(140)->requiredWith('image'),
                                    Select::make('image_focus')->label('Image focus')->default('center')
                                        ->options(['center' => 'Center', 'top' => 'Top', 'bottom' => 'Bottom', 'left' => 'Left', 'right' => 'Right']),
                                ]))->values()->all(),
                        ]),

                        Tab::make('1. Top of page')->icon(Heroicon::OutlinedSparkles)->statePath('hero')->columns(2)->schema([
                            \App\Filament\Components\LandingDedicatedFields::contentSection('hero'),
                            self::note('The headline and key points are on the left, and the enquiry form is on the right within the same top section. On phones, the enquiry form follows the introduction. Use Service information to edit the WhatsApp link and Testing fees to explain testing quotes.'),
                            TextInput::make('headline')->label('Headline (H1)')->required()->maxLength(80)->columnSpanFull()->live(onBlur: true)
                                ->helperText('Repeat the searched keyword in plain words, e.g. "BIS Certification for Your Product – ISI & CRS".'),
                            Textarea::make('subheadline')->rows(2)->maxLength(240)->columnSpanFull()->live(onBlur: true)
                                ->helperText('One or two sentences: who it is for and what they get. Use the keyword once here too.'),
                            Repeater::make('points')->label('Key points (ticks under the headline)')
                                ->simple(TextInput::make('text')->required()->maxLength(140))
                                ->maxItems(4)->defaultItems(0)->reorderable()->columnSpanFull(),
                            TextInput::make('price_note')->label('Price line')->maxLength(120)
                                ->placeholder('BIS fee from ₹7,000 for CRS')->helperText('Bold line under the ticks. Government fees only. Do not put consulting prices here.'),
                            IconAlign::make('price_align')->label('Price line alignment')
                                ->helperText('Use this when the page must mention a fee and the option cards are not showing a price.'),
                            TextInput::make('reply_note')->label('Response promise')->maxLength(80)
                                ->placeholder('We reply within 30 minutes in office hours')->helperText('Small line under the buttons.'),
                            \App\Support\HeroDesign::overrideField('background_style')->columnSpanFull(),
                            ImageUpload::make('image', 'landing/hero', maxWidth: 1400)->label('Hero photo')->columnSpanFull()
                                ->imagePreviewHeight('160')
                                ->helperText('Choose below how this photo appears with the hero background.'),
                            TextInput::make('image_alt')->label('Hero photo description (alt text)')->maxLength(140)
                                ->requiredWith('image')->columnSpanFull(),
                            Select::make('photo_display')->label('How to show the hero photo')->live()->columnSpanFull()
                                ->options(function (\Livewire\Component $livewire, Get $get): array {
                                    $options = \App\Support\HeroDesign::LANDING_PHOTOS;
                                    if (PhotoLayout::previousDesign($livewire)) {
                                        return $options;
                                    }
                                    $supported = array_intersect_key($options, array_flip(['inline', 'hidden']));
                                    $current = $get('photo_display');
                                    if (is_string($current) && isset($options[$current]) && ! isset($supported[$current])) {
                                        // Keep a previously saved choice valid without changing the website.
                                        $supported[$current] = 'Saved setting: hero photo not shown in this design';
                                    }

                                    return $supported;
                                })
                                ->placeholder(fn (\Livewire\Component $livewire) => PhotoLayout::previousDesign($livewire) ? 'Use the website setting' : 'Do not show the hero photo')
                                ->helperText(fn (\Livewire\Component $livewire) => PhotoLayout::previousDesign($livewire)
                                    ? 'Website setting: '.\App\Support\HeroDesign::LANDING_PHOTOS[\App\Support\HeroDesign::forApi()['landingPhoto']].'. Choose “Show below the text” to make any uploaded hero photo clearly visible.'
                                    : 'Choose “Show below the text” to show the uploaded hero photo in this design.'),
                            ...PhotoLayout::photoFields(),
                            Section::make('Separate background photo')->compact()->columns(2)->columnSpanFull()->collapsed()
                                ->visible(fn (\Livewire\Component $livewire) => PhotoLayout::previousDesign($livewire))
                                ->dehydratedWhenHidden()
                                ->description('Optional. Used when the photo display is “Show as a faint background”. It replaces the hero photo in the background, and the hero photo then appears below the text.')
                                ->schema([
                                    ImageUpload::make('backdrop', 'landing/hero', maxWidth: 1920)->label('Hero backdrop image')->columnSpanFull()
                                        ->imagePreviewHeight('160')
                                        ->helperText('A wide landscape photo works best.'),
                                    TextInput::make('backdrop_alt')->label('Backdrop description (alt text)')->maxLength(140)
                                        ->helperText('Optional. Leave empty if the backdrop is decorative.'),
                                    ColorPicker::make('hue')->label('Previous banner hue')->hidden()->dehydratedWhenHidden(),
                                ]),
                            TextInput::make('cta')->label('Main button text')->maxLength(40)->placeholder('Get my free quote')
                                ->helperText('Used on the top button and the closing button. The form button can be set separately below.'),
                            Section::make('Enquiry form')->compact()->columns(2)->columnSpanFull()
                                ->description('Every label on this page’s quote box. Leave a label empty to use the site-wide wording.')
                                ->schema([
                                    TextInput::make('form_title')->label('Form heading')->maxLength(80)->placeholder('Get your BIS quote'),
                                    TextInput::make('form_button')->label('Form button')->maxLength(40)->placeholder('Get my free quote')
                                        ->helperText('Leave empty to use the main button text.'),
                                    TextInput::make('form_subtitle')->label('Text under the form heading')->maxLength(140)->columnSpanFull()
                                        ->placeholder('Itemised quote with fees, testing and timeline. No obligation.'),
                                    TextInput::make('form_note')->label('Line under the form')->maxLength(120),
                                    TextInput::make('form_success')->label('Message after sending')->maxLength(160)->columnSpanFull()
                                        ->placeholder('A specialist will call or WhatsApp you shortly with the next steps.'),
                                    TextInput::make('name_label')->label('Name field')->maxLength(40)->placeholder('Name'),
                                    TextInput::make('phone_label')->label('Phone field')->maxLength(40)->placeholder('Phone / WhatsApp'),
                                    TextInput::make('email_label')->label('Email field')->maxLength(40)->placeholder('Email'),
                                    TextInput::make('product_label')->label('Product field')->maxLength(40)->placeholder('Product or requirement'),
                                    TextInput::make('product_placeholder')->label('Hint in the requirement field')->maxLength(80)->columnSpanFull()
                                        ->placeholder('Describe your requirement.')
                                        ->helperText('Leave empty to use the site-wide hint from Website → Contact boxes.'),
                                    TextInput::make('optional_label')->label('Word beside an optional field')->maxLength(20)->placeholder('(optional)'),
                                    Toggle::make('email_required')->label('Email is required'),
                                    Toggle::make('show_company')->label('Ask for the company name')->live(),
                                    TextInput::make('company_label')->label('Company field')->maxLength(40)->placeholder('Company name')
                                        ->visible(fn (Get $get) => $get('show_company'))->dehydratedWhenHidden(),
                                    Toggle::make('company_required')->label('Company name is required')
                                        ->visible(fn (Get $get) => $get('show_company'))->dehydratedWhenHidden(),
                                    Toggle::make('show_certification')->label('Show the certification, already filled in')->live(),
                                    TextInput::make('certification_label')->label('Certification field')->maxLength(40)->placeholder('Required certification')
                                        ->visible(fn (Get $get) => $get('show_certification'))->dehydratedWhenHidden(),
                                    TextInput::make('certification')->label('Certification shown on the form')->maxLength(80)
                                        ->helperText('Leave empty to use the page keyword.')
                                        ->visible(fn (Get $get) => $get('show_certification'))->dehydratedWhenHidden(),
                                ]),
                        ]),

                        Tab::make('2. Trust strip')->icon(Heroicon::OutlinedCheckBadge)->schema([
                            self::note('Right under the top section: up to 4 short facts in outlined boxes with an icon, then the moving strip of client logos. The star rating sits under the headline.'),
                            TextInput::make('trust.heading')->label('Section heading')->maxLength(120)
                                ->helperText('Optional. Shown above the numbers. Leave empty to keep this strip without a title.'),
                            IconAlign::make('stats_icon_align'),
                            Repeater::make('stats')->label('Numbers')->columns(3)->maxItems(4)->defaultItems(0)->reorderable()->schema([
                                TextInput::make('value')->required()->maxLength(20)->placeholder('42,818+'),
                                TextInput::make('label')->required()->maxLength(40)->placeholder('Happy customers'),
                                IconPicker::make()->placeholder('Picked from the label')
                                    ->helperText('Optional. Left empty, the icon is picked from the label: people for customers, a pin for offices, a gavel for "mandatory".'),
                                ImageUpload::icon('iconImage', 'icons/landing')->columnSpanFull(),
                            ]),
                            Group::make()->statePath('trust')->columns(2)->schema([
                                TextInput::make('logos_title')->label('Heading above the logos')->maxLength(80)
                                    ->placeholder('Trusted by leading brands across the globe'),
                                Text::make(new HtmlString('The logos themselves are shared by every page and edited under <a href="'.e(ManageHomePage::getUrl()).'" class="font-semibold text-primary-600 hover:underline">Website → Home page → Client logos</a>.'))
                                    ->color('gray'),
                                Toggle::make('hide_logos')->label('Hide the client logos on this page'),
                                Toggle::make('hide_rating')->label('Hide the star rating under the buttons')
                                    ->helperText('The rating and its link come from Site settings → Social & rating; the faces from Website → Testimonials.'),
                                TextInput::make('rating_caption')->label('Line under the stars')->maxLength(60)->placeholder('Rated by 28 clients')
                                    ->helperText('Leave empty to use the review count.'),
                            ]),
                        ]),

                        Tab::make('3. BIS certification costs')->icon(Heroicon::OutlinedMagnifyingGlass)->statePath('finder')->columns(2)->schema([
                            self::note('Explains BIS government fees and laboratory testing, and invites visitors to call or enquire. Only shown when switched on.'),
                            Toggle::make('enabled')->label('Show BIS certification costs')->columnSpanFull()
                                ->helperText('Visitors can read this information without entering their details. Consulting prices are never shown.'),
                            TextInput::make('heading')->maxLength(90)->placeholder('Understanding BIS certification costs'),
                            Textarea::make('intro')->rows(2)->maxLength(240)->columnSpanFull(),
                            Section::make('Previously saved fee search settings')->collapsed()->columnSpanFull()
                                ->description('These settings belonged to the previous BIS fee search. They remain saved here. Use Fix text, images & links to edit the current explanation.')
                                ->schema([
                                TextInput::make('consulting_note')->label('Consulting fee line')->maxLength(60)->hidden(),
                                TextInput::make('search_by')->label('Search-by label')->maxLength(30)->placeholder('Search by'),
                                TextInput::make('show_label')->label('Filter label')->maxLength(20)->placeholder('Show'),
                                TextInput::make('mode_name')->label('Product-name tab')->maxLength(30)->placeholder('Product name'),
                                TextInput::make('mode_is')->label('IS-number tab')->maxLength(30)->placeholder('IS number'),
                                TextInput::make('mode_hsn')->label('HSN tab')->maxLength(30)->placeholder('HSN code'),
                                TextInput::make('more_label')->label('Show-more button')->maxLength(40)->placeholder('Show more products'),
                                TextInput::make('explore_label')->label('Product button')->maxLength(40)->placeholder('Explore this product'),
                                TagsInput::make('suggestions')->label('Popular searches')->placeholder('Add a product and press Enter')
                                    ->splitKeys(['Enter', ','])->columnSpanFull(),
                                Section::make('CRS fees')->description('The same for every CRS product.')->compact()->columns(4)->columnSpanFull()->schema([
                                    TextInput::make('crs_fee_micro')->label('Micro')->numeric()->minValue(0)->prefix('₹')->placeholder('7000'),
                                    TextInput::make('crs_fee_small')->label('Small')->numeric()->minValue(0)->prefix('₹')->placeholder('14500'),
                                    TextInput::make('crs_fee_medium')->label('Medium')->numeric()->minValue(0)->prefix('₹')->placeholder('27000'),
                                    TextInput::make('crs_fee_large')->label('Large and foreign')->numeric()->minValue(0)->prefix('₹')->placeholder('27000'),
                                    TextInput::make('crs_test_from')->label('Testing from')->numeric()->minValue(0)->prefix('₹')->placeholder('20000'),
                                ]),
                                Section::make('ISI: other BIS charges')->description('Paid on every ISI mark product by Indian manufacturers. Foreign manufacturers see “Get a detailed quote”. Minimum marking fees come from each product in Standards.')
                                    ->compact()->columns(3)->columnSpanFull()->schema([
                                        TextInput::make('isi_application_fee')->label('Application charge')->numeric()->minValue(0)->prefix('₹')->placeholder('1000'),
                                        TextInput::make('isi_licence_fee')->label('Licence fee')->numeric()->minValue(0)->prefix('₹')->placeholder('1000'),
                                        TextInput::make('isi_audit_fee')->label('Audit charges')->numeric()->minValue(0)->prefix('₹')->placeholder('7000'),
                                    ]),
                            ]),
                        ]),

                        Tab::make('4. About the service')->icon(Heroicon::OutlinedPhoto)->statePath('intro')->columns(2)->schema([
                            self::note('A short explainer with a photo beside it, e.g. "What is BIS certification?". Answers the question behind the search before the options. Hidden when the text is empty.'),
                            TextInput::make('heading')->maxLength(120)->placeholder('What is BIS certification?')->columnSpanFull()
                                ->helperText('Use the keyword. A question works well because it matches how people search.'),
                            WordEditor::body('text', 700)->columnSpanFull()
                                ->helperText('What the certification is. Two to four plain sentences. Leave an empty line between paragraphs.'),
                            TextInput::make('why_label')->label('Heading for “why it is required”')->maxLength(60)->placeholder('Why it is required'),
                            WordEditor::body('why', 400)->label('Why it is required')->columnSpanFull(),
                            TextInput::make('products_label')->label('Heading for products covered')->maxLength(60)->placeholder('Which products are covered'),
                            WordEditor::body('products', 400)->label('Which products are covered')->columnSpanFull(),
                            TextInput::make('authority_label')->label('Heading for the regulator')->maxLength(60)->placeholder('Who regulates it'),
                            WordEditor::body('authority', 300)->label('Who regulates it')->columnSpanFull(),
                            Repeater::make('points')->label('Key facts (ticks)')->simple(TextInput::make('text')->required()->maxLength(120))
                                ->maxItems(5)->defaultItems(0)->reorderable()->columnSpanFull(),
                            ImageUpload::make('image', 'landing', maxWidth: 1400)->label('Photo')->columnSpanFull()
                                ->imagePreviewHeight('160')
                                ->helperText('A real photo works best: your team on site, a test in the lab, a product with its certificate. Landscape, at least 1200 px wide. Leave empty to use a photo related to this service. The previously saved BIS logo is displayed as a product photo on the website; upload another photo to change it.'),
                            TextInput::make('image_alt')->label('Photo description (alt text)')->maxLength(140)
                                ->requiredWith('image')
                                ->helperText('What the photo shows, for Google Images and screen readers. Required with a photo.'),
                            TextInput::make('image_caption')->label('Caption under the photo')->maxLength(120),
                            ...PhotoLayout::photoFields(),
                        ]),

                        Tab::make('Scope of services')->icon(Heroicon::OutlinedClipboardDocumentList)->statePath('scope')->schema([
                            self::note('What the service covers: testing, documents, filing and follow-up. Hidden when there are no items.'),
                            TextInput::make('heading')->maxLength(120)->placeholder('What we handle'),
                            WordEditor::body('intro', 240),
                            Repeater::make('items')->label('Services')->columns(2)->maxItems(12)->defaultItems(0)->reorderable()
                                ->itemLabel(fn (array $state) => $state['title'] ?? null)->collapsible()
                                ->schema([
                                    TextInput::make('title')->required()->maxLength(60),
                                    WordEditor::body('text', 200)->columnSpanFull(),
                                ]),
                        ]),

                        Tab::make('5. Options')->icon(Heroicon::OutlinedSquares2x2)->statePath('options')->schema([
                            self::note('Side-by-side boxes, each with its own quote button. Add as many option tiles as you need. Hidden when there are no options.'),
                            TextInput::make('heading')->maxLength(120)->placeholder('Which option do you need?'),
                            WordEditor::body('intro', 240),
                            TextInput::make('price_label')->label('Price column heading')->maxLength(30)->placeholder('Consulting')
                                ->hidden()->dehydratedWhenHidden(),
                            TextInput::make('timeline_label')->label('Timeline column heading')->maxLength(30)->placeholder('Timeline'),
                            Toggle::make('show_price')->label('Show the price on option cards')->default(true)->hidden()->dehydratedWhenHidden(),
                            IconAlign::make('meta_align')->label('Alignment when no price is shown')
                                ->helperText('Aligns the timeline, or the price, when a card shows only one of them.'),
                            IconAlign::make('icon_align'),
                            IconSize::make('icon_size'),
                            Repeater::make('items')->label('Option cards')->columns(2)->maxItems(12)->defaultItems(0)->reorderable()
                                ->addActionLabel('Add option tile')
                                ->itemLabel(fn (array $state) => $state['title'] ?? null)->collapsible()
                                ->schema([
                                    TextInput::make('title')->required()->maxLength(60)->placeholder('ISI Mark')->columnSpanFull()
                                        ->helperText('Its button reads "Get my … quote".'),
                                    Section::make('Heading icon')->icon(Heroicon::OutlinedPhoto)->compact()->columns(2)->columnSpanFull()
                                        ->description('Shown beside the title. Pick a Google icon, upload your own icon, or use a mark or logo image. The image wins when more than one is set.')
                                        ->schema([
                                            IconPicker::make()->label('Icon of your choice')
                                                ->helperText('Search any Google icon, e.g. verified, factory or science.'),
                                            ImageUpload::icon('iconImage', 'icons/landing')
                                                ->helperText('Optional. Replaces the Google icon. Transparent PNG, WebP or SVG; empty space around it is trimmed.'),
                                            ImageUpload::make('image', 'landing/marks', 480)->label('Or a mark or logo image')->imageEditor(false)->imagePreviewHeight('96')
                                                ->helperText('E.g. the ISI mark or the BIS Standard Mark. Official artwork only – BIS treats look-alike marks as spurious. PNG or SVG on white or transparent.'),
                                            IconSize::card(),
                                            TextInput::make('image_alt')->label('Image description (alt text)')->maxLength(120)->requiredWith('image')
                                                ->placeholder('ISI mark specimen'),
                                            TextInput::make('image_caption')->label('Line under the image')->maxLength(160)->columnSpanFull()
                                                ->placeholder('IS number above the mark, licence number CM/L-… below'),
                                            ...PhotoLayout::photoFields(),
                                        ]),
                                    TextInput::make('audience')->label('Who it is for')->maxLength(120)->placeholder('Steel, cement, appliances, toys…')->columnSpanFull(),
                                    TextInput::make('timeline')->maxLength(40)->placeholder('3–6 months'),
                                    TextInput::make('price')->label('Price')->maxLength(40)->placeholder('Best-value quote – let’s talk')
                                        ->hidden()->dehydratedWhenHidden(),
                                    TextInput::make('button')->label('Button text')->maxLength(50)->placeholder('Get my ISI Mark quote')
                                        ->helperText('Leave empty to use “Get my” and the option name.'),
                                    TextInput::make('link')->label('Link on this card')->maxLength(200)
                                        ->placeholder('/certification/india/bis-isi-mark-domestic-manufacturers')
                                        ->helperText('Optional. A page on this site, starting with /, or a full https:// address.')
                                        ->rule(fn () => self::siteHrefRule()),
                                    TextInput::make('link_label')->label('Link text')->maxLength(40)->placeholder('Read more'),
                                    Repeater::make('points')->simple(TextInput::make('text')->required()->maxLength(100))
                                        ->maxItems(4)->defaultItems(0)->columnSpanFull(),
                                ]),
                        ]),

                        Tab::make('6. Us vs others')->icon(Heroicon::OutlinedScale)->statePath('compare')->schema([
                            self::note('Two columns: common problems with a cross, what we do with a tick. Hidden when the right column is empty.'),
                            TextInput::make('heading')->maxLength(120)->placeholder('What we do differently'),
                            WordEditor::body('intro', 500),
                            TextInput::make('bad_title')->label('Left column heading')->maxLength(60)->placeholder('How it usually goes'),
                            Repeater::make('bad')->label('Left column: common problems (cross)')->simple(TextInput::make('text')->required()->maxLength(160))
                                ->maxItems(5)->defaultItems(0)->reorderable(),
                            TextInput::make('good_title')->label('Right column heading')->maxLength(60)->placeholder('How we do it'),
                            Repeater::make('good')->label('Right column: what we do instead (tick)')->simple(TextInput::make('text')->required()->maxLength(160))
                                ->maxItems(5)->defaultItems(0)->reorderable(),
                        ]),

                        Tab::make('7. How it works')->icon(Heroicon::OutlinedListBullet)->statePath('steps')->schema([
                            \App\Filament\Components\LandingDedicatedFields::contentSection('steps'),
                            self::note('Numbered steps in a row, each with an icon. Hidden when empty.'),
                            TextInput::make('heading')->maxLength(120)->placeholder('How it works'),
                            IconAlign::make('icon_align')->helperText('Applies to every step. On phones the steps always run down the left side.'),
                            Repeater::make('items')->label('Steps')->columns(2)->maxItems(8)->defaultItems(0)->reorderable()
                                ->itemLabel(fn (array $state) => $state['title'] ?? null)->collapsible()
                                ->schema([
                                    TextInput::make('title')->required()->maxLength(60),
                                    IconPicker::make()->placeholder('Picked from the title')
                                        ->helperText('Optional. Left empty, the icon is picked from the title.'),
                                    Textarea::make('text')->rows(2)->maxLength(400)->columnSpanFull(),
                                    ImageUpload::icon('iconImage', 'icons/landing')->columnSpanFull(),
                                ]),
                        ]),

                        Tab::make('8. Photos of our work')->icon(Heroicon::OutlinedCamera)->statePath('work')->schema([
                            self::note('A row of real photos with captions after "How it works". Only audits tagged with this page’s certifications are shown, newest first; the section is hidden when none match and no photos are uploaded.'),
                            Toggle::make('hidden')->label('Hide this section on this page'),
                            TextInput::make('heading')->maxLength(120)->placeholder('Recent work by our team'),
                            WordEditor::body('intro', 240)
                                ->placeholder('Factory audits, inspections and certification projects we have handled, in India and abroad.'),
                            Select::make('schemes')->label('Show audits for these certifications')->multiple()
                                ->options(fn () => Scheme::options())
                                ->helperText(fn (Get $get) => self::matchingAudits($get('schemes'), $get('types')))
                                ->live(),
                            Select::make('types')->label('Type of work')->multiple()
                                ->options(SchemeClassifier::WORK_TYPES)->placeholder('Any type')
                                ->live(),
                            Select::make('posts')->label('Or pick audits by hand')->multiple()->searchable()->maxItems(6)
                                ->options(fn () => Post::published()->where('type', 'audit')->whereNotNull('image')->latest('published_at')->pluck('title', 'slug'))
                                ->helperText('Their photo and title are shown. Picked audits replace the certification filter above. Pick up to 6; otherwise the 3 newest matches are shown.'),
                            Repeater::make('photos')->label('Or upload your own photos')->columns(2)->maxItems(6)->defaultItems(0)->reorderable()
                                ->itemLabel(fn (array $state) => $state['caption'] ?? null)->collapsible()
                                ->helperText('Shown before the audits. Certificates handed over, lab tests, site visits, trade fairs.')
                                ->schema([
                                    ImageUpload::make('image', 'landing/work', maxWidth: 1200)->required()->columnSpanFull()->imagePreviewHeight('120'),
                                    TextInput::make('alt')->label('Photo description (alt text)')->required()->maxLength(140),
                                    TextInput::make('caption')->maxLength(90),
                                    ...PhotoLayout::photoFields(false),
                                ]),
                        ]),

                        Tab::make('9. Video')->icon(Heroicon::OutlinedPlayCircle)->statePath('video')->columns(2)->schema([
                            self::note('One YouTube video after the photos. The page only loads YouTube when the visitor presses play, so it stays fast. Hidden when there is no link.'),
                            TextInput::make('url')->label('YouTube link')->url()->maxLength(200)->columnSpanFull()
                                ->placeholder('https://www.youtube.com/watch?v=…')
                                ->regex('#^https://(www\.|m\.)?(youtube\.com/(watch\?v=|shorts/|embed/)|youtu\.be/)[\w-]{11}#')
                                ->validationMessages(['regex' => 'Paste a YouTube video link.']),
                            TextInput::make('heading')->maxLength(120)->placeholder('See how it works in 2 minutes'),
                            TextInput::make('title')->label('Video title')->maxLength(100)
                                ->helperText('Read out by screen readers and used for Google’s video listing.'),
                            WordEditor::body('text', 240)->columnSpanFull(),
                        ]),

                        Tab::make('10. Why choose us')->icon(Heroicon::OutlinedStar)->statePath('benefits')->schema([
                            self::note('Up to 4 reasons, each with an icon, beside a photo. Hidden when empty.'),
                            TextInput::make('heading')->maxLength(120)->placeholder('Why choose Instacertify'),
                            ...self::sectionPhoto('A photo of your lab, office or work on site, about 1200 × 900 px. Leave empty to show the reasons full width.'),
                            ...PhotoLayout::photoFields(),
                            IconAlign::make('icon_align'),
                            Repeater::make('items')->label('Reasons')->columns(2)->maxItems(8)->defaultItems(0)->reorderable()
                                ->itemLabel(fn (array $state) => $state['title'] ?? null)->collapsible()
                                ->schema([
                                    IconPicker::make(),
                                    TextInput::make('title')->required()->maxLength(60),
                                    Textarea::make('text')->rows(2)->maxLength(160)->columnSpanFull(),
                                    ImageUpload::icon('iconImage', 'icons/landing')->columnSpanFull(),
                                ]),
                        ]),

                        Tab::make('11. Documents')->icon(Heroicon::OutlinedDocumentText)->statePath('checklist')->schema([
                            \App\Filament\Components\LandingDedicatedFields::contentSection('checklist'),
                            self::note('Up to 6 lists, e.g. separate documents for importers, manufacturers and packers. Hidden when there are no lists.'),
                            TextInput::make('heading')->maxLength(120)->placeholder('What you’ll need to send us'),
                            WordEditor::body('intro', 300),
                            Repeater::make('groups')->label('Lists')->columns(1)->maxItems(6)->defaultItems(0)->reorderable()
                                ->itemLabel(fn (array $state) => $state['title'] ?? null)->collapsible()
                                ->schema([
                                    TextInput::make('title')->maxLength(80),
                                    Repeater::make('items')->simple(TextInput::make('text')->required()->maxLength(200))
                                        ->maxItems(20)->defaultItems(0)->reorderable(),
                                ]),
                            TextInput::make('note')->label('Note under the lists')->maxLength(400),
                            ...self::sectionPhoto('A photo of the documents or samples, about 1200 × 900 px. Leave empty to show the lists full width.'),
                            ...PhotoLayout::photoFields(),
                        ]),

                        Tab::make('12. Reviews')->icon(Heroicon::OutlinedChatBubbleLeftRight)->statePath('reviews')->schema([
                            self::note('Three client reviews with their star ratings. Reviews that mention this page’s service come first.'),
                            Text::make(new HtmlString('Every page of the website shows reviews from one list, edited under <a href="'.e(TestimonialResource::getUrl()).'" class="font-semibold text-primary-600 hover:underline">Website → Testimonials</a>. Add a review there and it appears on the home page, the service pages and every landing page the next time the website is rebuilt.'))
                                ->color('gray'),
                            Toggle::make('hidden')->label('Hide the reviews on this page'),
                            TextInput::make('heading')->maxLength(120)->placeholder('What clients say'),
                            TextInput::make('link_label')->label('Link beside the rating')->maxLength(40)->placeholder('Read them all'),
                            TextInput::make('rating_caption')->label('Rating line')->maxLength(80)->placeholder('4.9 out of 5 from 28 reviews')
                                ->helperText('Leave empty to use the live rating and review count.'),
                        ]),

                        Tab::make('13. Products & keywords')->icon(Heroicon::OutlinedHashtag)->statePath('related')->schema([
                            self::note('Products or phrases shown on this landing page. Add a link on a tile when it should open another page. Hidden when there are no products.'),
                            Text::make(fn (\Livewire\Component $livewire) => \App\Support\LandingEditor::isDedicated(\App\Support\LandingEditor::source($livewire), (array) data_get($livewire, 'data.content', []))
                                ? 'This design has its own product information. Saving changes in this tab adds or updates a separate products section on the page.'
                                : 'The first eight products are shown initially. Visitors can use Show more products to see the rest.')
                                ->color('gray')->columnSpanFull(),
                            TextInput::make('heading')->maxLength(120)->placeholder('Related products'),
                            WordEditor::body('intro', 240)
                                ->helperText('One plain sentence that can carry the other ways people search, e.g. "BIS registration", "ISI licence".'),
                            Repeater::make('keywords')->label('Products')->columns(2)->maxItems(100)->defaultItems(0)->reorderable()
                                ->itemLabel(fn (array $state) => $state['text'] ?? null)
                                ->helperText('Each product can open the enquiry form, or open another page when a link is added.')
                                ->schema([
                                    TextInput::make('text')->label('Product')->required()->maxLength(80),
                                    TextInput::make('href')->label('Link')->maxLength(200)
                                        ->placeholder('/certification/…')
                                        ->helperText('Optional. A page on this site, starting with /, or a full https:// address.')
                                        ->rule(fn () => self::siteHrefRule()),
                                ]),
                            ...\App\Filament\Components\LandingExperienceFields::additionalProducts(),
                            TextInput::make('ask_prefix')->label('Words before the ask link')->maxLength(40)->placeholder('Product not listed?'),
                            TextInput::make('ask')->label('Ask link text')->maxLength(60)->placeholder('Ask us – the check is free'),
                        ]),

                        Tab::make('14. FAQ')->icon(Heroicon::OutlinedQuestionMarkCircle)->statePath('faqs')->schema([
                            \App\Filament\Components\LandingDedicatedFields::contentSection('faqs'),
                            self::note('Heading and a short help box with the phone number on the left, numbered questions on the right. The first question starts open. Up to 20, also sent to Google as FAQ structured data. Hidden when empty.'),
                            TextInput::make('heading')->maxLength(120)->placeholder('Common questions'),
                            WordEditor::body('intro', 200)->placeholder('Straight answers to what buyers ask before they enquire.'),
                            TextInput::make('help_title')->label('Help box heading')->maxLength(60)->placeholder('Still have a question?'),
                            TextInput::make('help_text')->label('Help box text')->maxLength(120)->placeholder('Ask a specialist – the first check is free.'),
                            Repeater::make('items')->label('Questions')->maxItems(20)->defaultItems(0)->reorderable()
                                ->itemLabel(fn (array $state) => $state['question'] ?? null)->collapsible()
                                ->schema([
                                    TextInput::make('question')->required()->maxLength(160),
                                    WordEditor::body('answer', 1200)->required(),
                                ]),
                        ]),

                        Tab::make('15. Our offices')->icon(Heroicon::OutlinedMapPin)->statePath('offices')->schema([
                            self::note('Office addresses with directions and phone, after the FAQ.'),
                            Text::make(new HtmlString('The offices themselves are shared by every page and edited under <a href="'.e(OfficeResource::getUrl()).'" class="font-semibold text-primary-600 hover:underline">Website → Offices</a>.'))
                                ->color('gray'),
                            Toggle::make('hidden')->label('Hide the offices on this page'),
                            TextInput::make('heading')->maxLength(120)->placeholder('Our offices'),
                            WordEditor::body('intro', 200)
                                ->placeholder('Prefer to meet in person? Visit one of our offices, or call and we’ll come to you.'),
                            TextInput::make('directions')->label('Directions link')->maxLength(30)->placeholder('Get directions'),
                        ]),

                        Tab::make('16. Closing & declaration')->icon(Heroicon::OutlinedMegaphone)->schema([
                            \App\Filament\Components\LandingDedicatedFields::contentSection('other'),
                            self::note('Blue band with the quote button and the call button, then the declaration. WhatsApp stays on the phone bar. Hide the closing band from Sections & header if this page does not need it.'),
                            Group::make()->statePath('closing')->columns(2)->schema([
                                TextInput::make('heading')->maxLength(90)->placeholder('Start with a free check')->columnSpanFull(),
                                WordEditor::body('text', 200)->columnSpanFull(),
                                TextInput::make('call_label')->label('Call button')->maxLength(40)
                                    ->placeholder('The phone number')
                                    ->helperText('Leave empty to show the phone number.'),
                                Toggle::make('show_call')->label('Show the call button')->default(true),
                            ]),
                            TextInput::make('disclaimer_heading')->label('Declaration heading')->maxLength(40)->placeholder('Declaration'),
                            TextInput::make('footer_note')->label('Footer line')->maxLength(180)->columnSpanFull()
                                ->placeholder('Instacertify is a regulatory consultancy and testing marketplace for product testing and compliance solutions. We are not a regulatory body or agency.'),
                            WordEditor::body('disclaimer', 800)->label('Declaration')
                                ->helperText('Leave empty for the standard text: private consultancy, not a government body, testing by accredited partner labs, government and lab fees at actuals.'),
                        ]),
                    ]),
                ]),

                SeoSection::make(),

                Section::make('Ad & SEO check')
                    ->icon(Heroicon::OutlinedClipboardDocumentCheck)
                    ->description('Updates as you edit. Google Ads rates the landing page on how closely it matches the searched words, so repeat the keyword in the headline, the title and the first lines.')
                    ->columnSpanFull()
                    ->schema([Text::make(fn (Get $get) => self::adCheck($get))]),
            ]);
    }

    private static function adCheck(Get $get): HtmlString
    {
        $keyword = trim((string) $get('seo.keyword'));
        $headline = trim((string) $get('content.hero.headline'));
        $subheadline = trim((string) $get('content.hero.subheadline'));
        $title = trim((string) $get('seo.title')) ?: ($headline === '' ? '' : "{$headline} | Instacertify");
        $description = trim((string) $get('seo.description')) ?: $subheadline;

        $checks = [];
        if ($keyword === '') {
            $checks[] = [false, 'Add a primary keyword under SEO & sharing to check the headline, title and description against it.'];
        } else {
            foreach (['Headline (H1)' => $headline, 'Meta title' => $title, 'Text under the headline' => $subheadline, 'Meta description' => $description] as $label => $text) {
                $checks[] = match (self::mentions($keyword, $text)) {
                    'exact' => [true, "{$label} contains “{$keyword}”."],
                    'words' => [true, "{$label} has every word of “{$keyword}”, in a different order."],
                    default => [false, "{$label} doesn’t mention “{$keyword}”."],
                };
            }
        }

        $titleLength = mb_strlen($title);
        $checks[] = [$titleLength > 0 && $titleLength <= 60, "Meta title: {$titleLength} characters".($titleLength > 60 ? ' – Google may cut it after about 60.' : '.')];
        $descriptionLength = mb_strlen($description);
        $checks[] = [$descriptionLength >= 70 && $descriptionLength <= 155, "Meta description: {$descriptionLength} characters".match (true) {
            $descriptionLength > 155 => ' – Google may cut it after about 155.',
            $descriptionLength < 70 => ' – aim for 70 to 155.',
            default => '.',
        }];

        $faqs = count(array_filter((array) $get('content.faqs.items')));
        $checks[] = [$faqs >= 3, $faqs >= 3 ? "{$faqs} FAQs, sent to Google as structured data." : "{$faqs} FAQs – add at least 3 questions buyers ask before they enquire."];

        $photo = filled($get('content.intro.image'));
        $sectionPhotos = collect(['intro', 'benefits', 'checklist'])->filter(fn (string $tab) => filled($get("content.{$tab}.image")))->count();
        $checks[] = [$sectionPhotos >= 2, $sectionPhotos >= 2
            ? 'Photos break up the page further down.'
            : 'Few photos below the top – add them under About the service, Why choose us and Documents.'];
        if ($photo && blank($get('content.intro.image_alt'))) {
            $checks[] = [false, 'The About photo needs a description (alt text).'];
        }
        $checks[] = [filled($get('content.steps.items')), filled($get('content.steps.items')) ? '“How it works” steps are filled in.' : 'Add the steps under How it works – buyers want to know what happens after they enquire.'];

        $publicCopy = implode(' ', array_filter([
            $title, $description, $headline, $subheadline,
            (string) $get('content.hero.price_note'),
            json_encode($get('content'), JSON_UNESCAPED_UNICODE) ?: '',
        ]));
        $checks[] = [! preg_match('/₹\s*[\d,]+/', $title.$headline.$description), preg_match('/₹\s*[\d,]+/', $title.$headline.$description)
            ? 'Remove rupee amounts from the title, headline and meta description. Consulting prices must not be shown on ad pages.'
            : 'Title, headline and meta description do not show a consulting price.'];
        $optionPrices = collect((array) $get('content.options.items'))->contains(fn ($item) => is_array($item) && preg_match('/₹\s*[\d,]+/', (string) ($item['price'] ?? '')));
        $checks[] = [! $optionPrices, $optionPrices
            ? 'An option card shows a rupee consulting price. Use “Itemised quote” instead.'
            : 'Option cards do not show consulting prices.'];
        $riskyClaim = (bool) preg_match('/guarantee|100%\s+(accredited|valid|compliance|verifiable)/i', $publicCopy);
        $checks[] = [! $riskyClaim, $riskyClaim
            ? 'Avoid guarantees and “100%” claims. Google Ads treats absolute promises as misleading.'
            : 'No guarantee or “100%” claim found.'];
        $impliesAccredited = (bool) preg_match('/\bwe are (an? )?(nabl[- ])?accredited\b|\bwe (hold|have)\b.{0,24}\baccreditation\b|\bour (own )?lab\b|\bour nabl\b/i', $publicCopy);
        $checks[] = [! $impliesAccredited, $impliesAccredited
            ? 'Do not imply Instacertify is accredited or runs its own lab. Say audits go through accredited certification bodies and testing through partner labs.'
            : 'Copy does not imply Instacertify holds accreditation or runs a lab.'];

        $linkedService = filled($get('service_path'));
        $checks[] = [$linkedService, $linkedService
            ? 'This page is linked to a service, so visitors can move between the two pages.'
            : 'Link this page to its main service to help visitors find the full requirements.'];
        $superlative = (bool) preg_match('/\b(best costing|best in the market|cheapest|lowest price|official government partner|100% verifiable)\b/iu', $publicCopy);
        $checks[] = [! $superlative, $superlative
            ? 'Review absolute or comparative claims. Describe the service with facts you can support.'
            : 'No unsupported comparative claims found.'];

        $items = collect($checks)->map(fn (array $check) => sprintf(
            '<li style="display:flex;gap:.5rem;align-items:flex-start"><span style="font-weight:700;color:%s">%s</span><span>%s</span></li>',
            $check[0] ? '#16a34a' : '#d97706',
            $check[0] ? '✓' : '!',
            e($check[1]),
        ))->implode('');

        $url = 'instacertify.com › '.str_replace('/', ' › ', trim((string) $get('path')) ?: 'page-url');
        $visibility = $get('indexable') ? '' : '<p style="margin-top:.75rem;font-size:.8125rem;opacity:.75">This page is hidden from Google search, as ad-only pages should be. Google Ads still checks it for the landing page experience part of Quality Score.</p>';

        return new HtmlString(
            '<ul style="display:grid;gap:.5rem;font-size:.875rem">'.$items.'</ul>'
            .'<p style="margin-top:1.25rem;font-size:.8125rem;font-weight:600">Preview in Google search</p>'
            .'<div style="margin-top:.5rem;max-width:600px;padding:.875rem 1rem;border:1px solid #e5e7eb;border-radius:.5rem;background:#fff;font-family:Arial,sans-serif">'
            .'<div style="font-size:12px;color:#4d5156">'.e($url).'</div>'
            .'<div style="margin-top:4px;font-size:20px;line-height:1.3;color:#1a0dab">'.e(Str::limit($title ?: 'Meta title', 60)).'</div>'
            .'<div style="margin-top:4px;font-size:14px;line-height:1.58;color:#4d5156">'.e(Str::limit($description ?: 'Meta description', 155)).'</div>'
            .'</div>'.$visibility
        );
    }

    /** Whether the text has the keyword as a phrase ("exact"), has all its words ("words"), or misses it. */
    private static function mentions(string $keyword, string $text): string|false
    {
        $normal = fn (string $value) => ' '.Str::of($value)->lower()->replaceMatches('/[^\p{L}\p{N}]+/u', ' ')->squish().' ';
        $phrase = $normal($keyword);
        $haystack = $normal($text);
        if (trim($phrase) === '' || trim($haystack) === '') {
            return false;
        }
        if (str_contains($haystack, $phrase)) {
            return 'exact';
        }
        $words = array_filter(explode(' ', trim($phrase)), fn (string $word) => mb_strlen($word) > 2);

        return $words && collect($words)->every(fn (string $word) => str_contains($haystack, ' '.$word)) ? 'words' : false;
    }

    /** Rejects protocol-relative and other off-site addresses that are not a full https:// URL. */
    private static function siteHrefRule(): Closure
    {
        return function (string $attribute, mixed $value, Closure $fail) {
            if (trim((string) $value) === '') {
                return;
            }
            if (! LandingLayout::safeHref($value)) {
                $fail('Use a path starting with /, or a full https:// address.');
            }
        };
    }

    /** Where the section sits on the page and when it shows, so editors can match the admin to what they see. */
    private static function note(string $text): Text
    {
        return Text::make($text)->color('gray')->columnSpanFull();
    }

    /** @return array<int, Component> */
    private static function sectionPhoto(string $help): array
    {
        return [
            ImageUpload::make('image', 'landing/sections', maxWidth: 1400)->label('Photo')->imagePreviewHeight('160')->helperText($help),
            TextInput::make('image_alt')->label('Photo description (alt text)')->maxLength(140)->requiredWith('image')
                ->helperText('What the photo shows, for Google Images and screen readers. Required with a photo.'),
        ];
    }

    /** FMCS audits are never shown on landing pages, so they aren't counted. */
    private static function matchingAudits(?array $schemes, ?array $types): string
    {
        if (blank($schemes)) {
            return 'Leave empty to match audits whose title shares this page’s keyword.';
        }
        $titles = Post::published()->where('type', 'audit')->whereNotNull('image')->where('title', 'not like', '%FMCS%')
            ->whereHas('schemes', fn ($q) => $q->whereIn('slug', $schemes))
            ->when(filled($types), fn ($q) => $q->whereIn('work_type', $types))
            ->latest('published_at')->pluck('title');

        return $titles->isEmpty()
            ? 'No published audit has these tags yet, so only uploaded photos show. Tag audits under Resources → Audits & inspections.'
            : $titles->count().' matching '.Str::plural('audit', $titles->count()).', newest first: '.$titles->take(3)->map(fn ($t) => '“'.Str::limit($t, 60).'”')->implode(', ').($titles->count() > 3 ? ' …' : '');
    }

    public static function table(Table $table): Table
    {
        return $table
            ->defaultSort('updated_at', 'desc')
            ->columns([
                TextColumn::make('title')->searchable(['title', 'path'])->description(fn (LandingPage $record) => $record->url())->wrap(),
                TextColumn::make('status')->badge()->color(fn (string $state) => $state === 'published' ? 'success' : 'gray'),
                IconColumn::make('indexable')->label('In Google')->boolean(),
                TextColumn::make('updated_at')->since()->sortable(),
            ])
            ->recordActions([
                EditAction::make(),
                \App\Filament\Components\DuplicateLandingPage::make(),
            ]);
    }

    public static function getPages(): array
    {
        return [
            'index' => ListLandingPages::route('/'),
            'create' => CreateLandingPage::route('/create'),
            'edit' => EditLandingPage::route('/{record}/edit'),
        ];
    }
}
