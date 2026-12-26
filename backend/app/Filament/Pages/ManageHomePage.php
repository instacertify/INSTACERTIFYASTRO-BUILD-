<?php

namespace App\Filament\Pages;

use App\Filament\Components\IconAlign;
use App\Filament\Components\IconPicker;
use App\Filament\Components\ImageUpload;
use App\Filament\Components\RichSnippetFields;
use App\Filament\Components\WordEditor;
use App\Filament\Concerns\PreviewsOnWebsite;
use App\Models\Event;
use App\Models\Post;
use App\Models\Service;
use App\Models\Setting;
use App\Support\HomePage;
use App\Support\Preview;
use BackedEnum;
use Filament\Actions\Action;
use Filament\Forms\Components\CheckboxList;
use Filament\Forms\Components\Repeater;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\Textarea;
use Filament\Forms\Components\TextInput;
use Filament\Forms\Components\Toggle;
use Filament\Notifications\Notification;
use Filament\Pages\Page;
use Filament\Schemas\Components\Actions;
use Filament\Schemas\Components\EmbeddedSchema;
use Filament\Schemas\Components\Form;
use Filament\Schemas\Components\Grid;
use Filament\Schemas\Components\Section;
use Filament\Schemas\Components\Tabs;
use Filament\Schemas\Components\Tabs\Tab;
use Filament\Schemas\Schema;
use Filament\Support\Icons\Heroicon;
use UnitEnum;

/**
 * @property-read Schema $form
 */
class ManageHomePage extends Page
{
    use PreviewsOnWebsite;

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedHome;

    protected static string|UnitEnum|null $navigationGroup = 'Website';

    protected static ?string $navigationLabel = 'Home page';

    protected static ?string $title = 'Home page';

    protected static ?string $slug = 'home-page';

    protected static ?int $navigationSort = -10;

    /** @var array<string, mixed> */
    public ?array $data = [];

    public static function canAccess(): bool
    {
        return auth()->user()?->canManageContent() ?? false;
    }

    public function getSubheading(): ?string
    {
        return 'Edit every heading, line and button on the front page, including the header words. Use Show sections to turn off any block that is not needed. Hidden sections keep their content.';
    }

    public function mount(): void
    {
        $this->form->fill(HomePage::settings());
    }

    protected function getHeaderActions(): array
    {
        return [$this->previewAction()];
    }

    protected function previewUrl(): string
    {
        return Preview::forHome(Preview::withoutUploads($this->form->getState(shouldCallHooksBefore: false), HomePage::settings()));
    }

    public function form(Schema $schema): Schema
    {
        return $schema->statePath('data')->components([
            Tabs::make()->persistTabInQueryString()->tabs([
                Tab::make('Show sections')->icon(Heroicon::OutlinedEye)->schema([
                    Section::make('Homepage sections')->columns(2)
                        ->description('Turn off any section that is not needed. The content stays saved and can be shown again later.')
                        ->schema([
                            Toggle::make('stats.visible')->label('Numbers in the hero'),
                            Toggle::make('copy.heroSecondaryVisible')->label('Second hero button'),
                            Toggle::make('copy.heroImageVisible')->label('Hero photo'),
                            Toggle::make('hero.showForm')->label('Enquiry form under the hero'),
                            Toggle::make('copy.stripVisible')->label('Service strip'),
                            Toggle::make('clientLogosEnabled')->label('Client logos'),
                            Toggle::make('copy.expertiseVisible')->label('Expertise'),
                            Toggle::make('copy.tickerVisible')->label('News ticker'),
                            Toggle::make('copy.tickerTipsVisible')->label('Updates in the ticker'),
                            Toggle::make('whatWeDo.visible')->label('What we do'),
                            Toggle::make('industries.visible')->label('Industries'),
                            Toggle::make('whyUs.visible')->label('Why choose us'),
                            Toggle::make('process.visible')->label('How it works'),
                            Toggle::make('copy.reachVisible')->label('Global reach'),
                            Toggle::make('fieldwork.visible')->label('Audits and events'),
                            Toggle::make('marks.visible')->label('Approval marks'),
                            Toggle::make('popular.visible')->label('Popular certifications'),
                            Toggle::make('explore.visible')->label('Browse by market'),
                            Toggle::make('latest.visible')->label('Latest resources'),
                            Toggle::make('testimonials.visible')->label('Client stories'),
                            Toggle::make('promos.visible')->label('Promo cards'),
                            Toggle::make('faq.visible')->label('FAQ'),
                            Toggle::make('copy.ctaVisible')->label('Closing band'),
                        ]),
                ]),
                Tab::make('Hero')->icon(Heroicon::OutlinedSparkles)->statePath('hero')->schema([
                    \Filament\Schemas\Components\Text::make(new \Illuminate\Support\HtmlString('The background behind the homepage headline is shared with the rest of the website. Change it under <a href="'.e(ManageHeroDesign::getUrl()).'" class="font-medium text-primary-600 underline">Website → Hero &amp; service pages</a>. The photos and slides beside the headline are edited below.')),
                    Section::make('Headline')->columns(2)->collapsed()->schema([
                        TextInput::make('badge')->label('Earlier small line (kept for older layouts)')->maxLength(60)->columnSpanFull()
                            ->helperText('The current front page headline is edited under Current page text.'),
                        TextInput::make('title')->label('Earlier headline')->required()->maxLength(90)->columnSpanFull()
                            ->helperText('Kept so older layouts and previews still have a headline. The current front page uses Current page text.'),
                        TextInput::make('highlight')->label('Coloured end of the earlier headline')->maxLength(60),
                        WordEditor::body('intro', 300)->columnSpanFull(),
                        Toggle::make('showSearch')->label('Show the site search bar under the headline')->live()->columnSpanFull()
                            ->helperText('Visitors search certifications, testing, standards, products, HSN codes and guides. It takes the place of the main button and phone number here.'),
                        TextInput::make('buttonLabel')->label('Earlier main button text')->required()->maxLength(40)
                            ->helperText(fn ($get) => $get('showSearch') ? 'Still shown under “How it works” further down the page.' : null),
                        TextInput::make('buttonLink')->label('Earlier main button link')->required()->placeholder('/contact'),
                        Toggle::make('showPhone')->label('Show the phone number button next to it')->columnSpanFull()
                            ->visible(fn ($get) => ! $get('showSearch')),
                    ]),
                    Section::make('Beside the headline')->compact()->schema([
                        Toggle::make('showForm')->label('Show the enquiry form instead of the photo slides')
                            ->helperText('With the form off, the main button opens the enquiry pop-up.')->live(),
                        Repeater::make('pillars')->label('Photo slides')
                            ->helperText('They play in turn beside the headline, with the title and text over the bottom of the photo.')
                            ->schema([
                                TextInput::make('title')->required()->maxLength(30)->placeholder('Be tested'),
                                IconPicker::make(),
                                ImageUpload::icon('iconImage', 'icons/home')->columnSpanFull(),
                                Textarea::make('text')->rows(2)->maxLength(110)->columnSpanFull()->helperText('Fits two lines over the photo.'),
                                ImageUpload::media('image', 'hero/slides', maxWidth: 1600)->label('Photo, GIF, WebP or short video')->columnSpanFull()
                                    ->helperText('Landscape, at least 1200 × 900 px. PNG, JPG, WebP, GIF, MP4 or WebM. Leave empty to use the built-in photo for this icon.'),
                            ])->columns(2)->maxItems(6)->reorderableWithDragAndDrop()->collapsible()->addActionLabel('Add slide')
                            ->itemLabel(fn (array $state) => $state['title'] ?? null)
                            ->visible(fn ($get) => ! $get('showForm')),
                        Grid::make(2)->visible(fn ($get) => (bool) $get('showForm'))->schema([
                            TextInput::make('formTitle')->label('Form title')->maxLength(70)
                                ->helperText('Leave empty to use the heading from Settings → Site settings → Enquiry form.'),
                            TextInput::make('formSubtitle')->label('Form subtitle')->maxLength(120),
                        ]),
                    ]),
                    Section::make('Hero image')->compact()->columns(2)->schema([
                        ImageUpload::media('image', 'hero', maxWidth: 2400)->label('Hero image, GIF, WebP or short video')->columnSpanFull()
                            ->helperText('Shown on the front page hero. PNG, JPG, WebP, GIF, AVIF, MP4 or WebM, up to 16 MB. Landscape, at least 1920 × 1000 px. Leave empty for the built-in photo. If scrolling slides are added below, those play instead.'),
                        TextInput::make('imageAlt')->label('Describe the image')->helperText('For screen readers and Google Images. Leave empty if purely decorative.'),
                        Select::make('overlay')->label('Text style')->options([
                            'light' => 'Dark text on a light wash (bright photos)',
                            'dark' => 'White text on a dark wash (dark or busy photos)',
                        ])->default('light')->selectablePlaceholder(false),
                        Select::make('position')->label('Keep this part of the photo in view')->options([
                            'center' => 'Centre', 'top' => 'Top', 'bottom' => 'Bottom', 'left' => 'Left', 'right' => 'Right',
                        ])->default('center')->selectablePlaceholder(false),
                    ]),
                    Section::make('Scrolling hero media')->compact()->schema([
                        TextInput::make('slideSeconds')->label('Seconds on each slide')->numeric()->minValue(3)->maxValue(15)->default(5)
                            ->helperText('Used when two or more slides are uploaded. The hero then changes on its own.'),
                        Repeater::make('slides')->label('Slides')
                            ->helperText('Add two or more images, animated GIF or WebP files, or short videos. They scroll on their own beside the headline. Drag to reorder.')
                            ->schema([
                                ImageUpload::media('image', 'hero/slides', maxWidth: 2400)->label('Image, GIF, WebP or video')->required()->columnSpanFull(),
                                TextInput::make('imageAlt')->label('Describe this slide')->maxLength(140)
                                    ->helperText('For screen readers and Google Images.'),
                                Toggle::make('hidden')->label('Hide from the website'),
                            ])
                            ->reorderableWithDragAndDrop()
                            ->collapsible()
                            ->maxItems(8)
                            ->addActionLabel('Add slide')
                            ->itemLabel(fn (array $state) => ($state['imageAlt'] ?? null) ?: 'Hero slide'),
                    ]),
                ]),

                Tab::make('Numbers & logos')->icon(Heroicon::OutlinedChartBar)->schema([
                    Section::make('Numbers strip')->statePath('stats')->compact()->schema([
                        Toggle::make('visible')->label('Show this section'),
                        IconAlign::make(),
                        Repeater::make('items')->hiddenLabel()->schema([
                            TextInput::make('value')->required()->maxLength(10)->placeholder('98%'),
                            TextInput::make('label')->required()->maxLength(40),
                            IconPicker::make(),
                            ImageUpload::icon('iconImage', 'icons/home'),
                        ])->grid(2)->maxItems(4)->reorderableWithDragAndDrop()->addActionLabel('Add number')
                            ->itemLabel(fn (array $state) => trim(($state['value'] ?? '').' '.($state['label'] ?? '')) ?: null),
                    ]),
                    Section::make('Approval marks strip')->statePath('marks')->compact()->columns(2)->schema([
                        Toggle::make('visible')->label('Show this section')->columnSpanFull(),
                        TextInput::make('title')->label('Heading')->maxLength(80),
                        Repeater::make('items')->label('Marks')->columnSpanFull()
                            ->schema([
                                TextInput::make('label')->required()->maxLength(40),
                                TextInput::make('href')->label('Link')->required()->placeholder('/certification/india'),
                                TextInput::make('id')->hidden()->dehydrated(),
                            ])->columns(2)->reorderableWithDragAndDrop()->collapsed()
                            ->itemLabel(fn (array $state) => $state['label'] ?? null)
                            ->helperText('The logo stays with each mark. Edit the name visitors see and the page it opens.'),
                    ]),
                    Section::make('Client logos')->compact()
                        ->description('One logo library for the home page and the certification and testing service pages.')
                        ->schema([
                            Toggle::make('clientLogosEnabled')->label('Show the scrolling logo strip below the hero'),
                            Toggle::make('clientLogosOnServices')->label('Also show it on certification and testing service pages'),
                            TextInput::make('clientLogosTitle')->label('Strip heading')->maxLength(80),
                            Repeater::make('clientLogos')->label('Logos')
                                ->helperText('Drag to reorder. All logos show at the same height, in grey, and turn colour on hover.')
                                ->schema([
                                    ImageUpload::logo('image', 'logos')->required()->imagePreviewHeight('80'),
                                    TextInput::make('name')->label('Company name')->required()->helperText('Used as alt text.'),
                                    TextInput::make('url')->label('Link (optional)')->url()->placeholder('https://…'),
                                ])
                                ->grid(3)->reorderableWithDragAndDrop()->addActionLabel('Add logo')->collapsed()
                                ->itemLabel(fn (array $state) => $state['name'] ?? null)->defaultItems(0),
                        ]),
                ]),

                Tab::make('Services & markets')->icon(Heroicon::OutlinedSquares2x2)->schema([
                    Section::make('What we do')->statePath('whatWeDo')->compact()->columns(2)
                        ->description('The row of round icons after the client logos. Four tiles fit one row.')
                        ->schema([
                            ...self::sectionHeading(),
                            Textarea::make('intro')->label('Line under the heading')->rows(2)->maxLength(200)->columnSpanFull(),
                            IconAlign::make(default: 'center'),
                            self::tiles('items', 'Tiles', withLink: true)->maxItems(4)->columnSpanFull(),
                        ]),
                    Section::make('Popular certifications')->statePath('popular')->compact()->columns(2)
                        ->description('The homepage section "The approvals our clients ask for most". Recommended icon size: 256 × 256 px (square), transparent PNG, WebP or SVG, up to 1 MB.')
                        ->schema([
                        ...self::sectionHeading(link: true),
                        IconAlign::make(),
                        Section::make('Icons for featured service cards')->statePath('featuredIcons')->compact()->columns(2)->columnSpanFull()
                            ->description('Change the icon of any featured service card shown on the homepage. Recommended size: 256 × 256 px (square). Use a transparent PNG, WebP or SVG, up to 1 MB.')
                            ->visible(fn (\Filament\Schemas\Components\Utilities\Get $get) => empty($get('data.popular.items', isAbsolute: true)))
                            ->schema(fn () => self::featuredIconFields()),
                        Repeater::make('items')->label('Tiles')->columnSpanFull()
                            ->helperText('Leave empty to show the services marked "Featured" (up to 8). Add tiles to choose different services or change their order; open a tile to change its icon.')
                            ->schema([
                                Select::make('path')->label('Service')->required()->searchable()
                                    ->options(fn () => Service::query()->where('is_published', true)->orderBy('title')->pluck('title', 'path')->all()),
                                IconPicker::make(),
                                ImageUpload::icon('iconImage', 'icons/home')
                                    ->label('Custom icon image')
                                    ->helperText(self::POPULAR_ICON_HELP)
                                    ->columnSpanFull(),
                            ])
                            ->columns(2)->maxItems(12)->reorderableWithDragAndDrop()->collapsed()->addActionLabel('Add tile')->defaultItems(0)
                            ->itemLabel(fn (array $state) => filled($state['path'] ?? null) ? Service::query()->where('path', $state['path'])->value('title') : null),
                    ]),
                    Section::make('Browse by market')->statePath('explore')->compact()->columns(2)->schema([
                        ...self::sectionHeading(),
                        self::tiles('items', 'Tiles', withLink: true)->columnSpanFull(),
                    ]),
                    Section::make('Industries')->statePath('industries')->compact()->columns(2)
                        ->description('The industry tiles and photos come from Website → Industries.')
                        ->schema(self::sectionHeading(link: true)),
                ]),

                Tab::make('How it works & why us')->icon(Heroicon::OutlinedListBullet)->schema([
                    Section::make('How it works')->statePath('process')->compact()->columns(2)
                        ->description('These steps also appear on certification and registration pages that have no steps of their own.')
                        ->schema([
                            ...self::sectionHeading(),
                            Textarea::make('intro')->label('Line under the heading')->rows(2)->maxLength(200)->columnSpanFull(),
                            IconAlign::make(default: 'center')->helperText('Applies to every step on the home page. On phones the steps always run down the left side.'),
                            self::tiles('items', 'Steps')->helperText('Four steps fit one row. Keep titles to a word or two and texts to a similar length so the columns line up. Service pages that use these steps let visitors scroll when there are more than four.')->maxItems(6)->columnSpanFull(),
                        ]),
                    Section::make('Steps for testing services')->statePath('testingProcess')->compact()
                        ->description('Shown on product testing pages instead of the steps above. Not shown on the home page.')
                        ->schema([
                            self::tiles('items', 'Steps')->maxItems(6),
                        ]),
                    Section::make('Why choose us')->statePath('whyUs')->compact()->columns(2)->schema([
                        ...self::sectionHeading(link: true),
                        Textarea::make('intro')->rows(2)->maxLength(300)->columnSpanFull(),
                        IconAlign::make(),
                        self::tiles('items', 'Reasons')->maxItems(6)->columnSpanFull(),
                    ]),
                ]),

                Tab::make('Stories & promos')->icon(Heroicon::OutlinedMegaphone)->schema([
                    Section::make('Client stories')->statePath('testimonials')->compact()->columns(2)
                        ->description('The testimonials themselves are managed under Website → Testimonials.')
                        ->schema(self::sectionHeading()),
                    Section::make('Audits & events')->statePath('fieldwork')->compact()->columns(2)
                        ->description('Shown after the industries. Lists the 3 newest articles from Audits & inspections beside the events chosen below.')
                        ->schema([
                            ...self::sectionHeading(),
                            TextInput::make('intro')->label('Line under the heading')->maxLength(160)->columnSpanFull(),
                            Select::make('eventsShow')->label('Events to show')->live()->selectablePlaceholder(false)->default('upcoming')
                                ->options([
                                    'upcoming' => 'Next upcoming events (recent past ones fill any gap)',
                                    'recent' => 'Most recently added events',
                                    'picked' => 'Only the events I pick',
                                ]),
                            Select::make('eventsCount')->label('How many')->options(array_combine(range(2, 6), range(2, 6)))
                                ->default(4)->selectablePlaceholder(false)
                                ->visible(fn ($get) => $get('eventsShow') !== 'picked'),
                            Select::make('events')->label('Events')->multiple()->maxItems(6)->searchable()->columnSpanFull()
                                ->options(fn () => Event::published()->orderByDesc('starts_at')->pluck('title', 'slug')->all())
                                ->helperText('Shown in the order you pick them; past and upcoming events alike.')
                                ->visible(fn ($get) => $get('eventsShow') === 'picked')
                                ->required(fn ($get) => $get('eventsShow') === 'picked'),
                            TextInput::make('eventsHeading')->label('Events column heading')->maxLength(60)->columnSpanFull()
                                ->placeholder('Upcoming trade fairs')
                                ->helperText('Leave empty for “Upcoming trade fairs”, or “Trade fairs & events” when past events are among them.'),
                        ]),
                    Section::make('Latest resources')->statePath('latest')->compact()->columns(2)
                        ->description('The newest posts from each section ticked below, one column per section. Updates itself on every build.')
                        ->schema([
                            ...self::sectionHeading(),
                            TextInput::make('intro')->label('Line under the heading')->maxLength(160)->columnSpanFull(),
                            CheckboxList::make('types')->label('Sections')->options(Post::SECTIONS)->columns(2)->required(),
                            Select::make('perType')->label('Posts per section')->options(array_combine(range(2, 5), range(2, 5)))
                                ->default(3)->selectablePlaceholder(false),
                        ]),
                    Section::make('Promo cards')->statePath('promos')->compact()->schema([
                        Toggle::make('visible')->label('Show this section'),
                        Repeater::make('items')->hiddenLabel()->schema([
                            Grid::make(2)->schema([
                                TextInput::make('eyebrow')->label('Small label')->maxLength(50),
                                IconPicker::make(),
                                ImageUpload::icon('iconImage', 'icons/home')->columnSpanFull(),
                                TextInput::make('title')->required()->maxLength(90)->columnSpanFull(),
                                Textarea::make('text')->rows(2)->maxLength(200)->columnSpanFull(),
                                TextInput::make('href')->label('Link')->required()->placeholder('/resources/events'),
                                TextInput::make('imageAlt')->label('Describe the photo'),
                                ImageUpload::make('image', 'home')->label('Photo')->columnSpanFull()
                                    ->helperText('Optional. The first two cards keep their built-in photo when empty; other cards show the icon instead.'),
                            ]),
                        ])->grid(2)->maxItems(4)->reorderableWithDragAndDrop()->addActionLabel('Add card')
                            ->itemLabel(fn (array $state) => $state['title'] ?? null),
                    ]),
                ]),

                Tab::make('FAQ')->icon(Heroicon::OutlinedQuestionMarkCircle)->statePath('faq')->schema([
                    Section::make()->compact()->columns(2)->schema([
                        ...self::sectionHeading(),
                        TextInput::make('intro')->label('Line under the heading')->maxLength(120)->helperText('Followed by an "Ask a specialist" link.'),
                    ]),
                    Repeater::make('items')->label('Questions')->schema([
                        TextInput::make('q')->label('Question')->required()->maxLength(160),
                        WordEditor::body('a', 800)->label('Answer')->required(),
                    ])->collapsed()->reorderableWithDragAndDrop()->addActionLabel('Add question')
                        ->itemLabel(fn (array $state) => $state['q'] ?? null)
                        ->helperText('Also published to Google as FAQ structured data.'),
                ]),

                Tab::make('Current page text')->icon(Heroicon::OutlinedPencilSquare)->statePath('copy')->schema([
                    Section::make('Headline')->compact()->columns(2)->schema([
                        TextInput::make('heroKicker')->label('Small line above the headline')->maxLength(80)->columnSpanFull(),
                        TextInput::make('heroTitle')->label('First headline line')->maxLength(80),
                        TextInput::make('heroTitleLine2')->label('Second headline line')->maxLength(80),
                        Textarea::make('heroIntro')->label('Introduction')->rows(3)->maxLength(400)->columnSpanFull(),
                        TextInput::make('heroPrimaryLabel')->label('Main button text')->maxLength(40),
                        TextInput::make('heroPrimaryLink')->label('Main button link')->placeholder('/services'),
                        TextInput::make('heroSecondaryLabel')->label('Second button text')->maxLength(40),
                        TextInput::make('heroSecondaryLink')->label('Second button link')->placeholder('/contact'),
                        Toggle::make('heroSecondaryVisible')->label('Show the second hero button')->columnSpanFull(),
                        Toggle::make('heroImageVisible')->label('Show the hero photo')->columnSpanFull(),
                    ]),
                    Section::make('Header')->compact()->columns(2)
                        ->description('Button words in the site header. Menu names here apply until Website → Header menu is saved; after that, edit the menu there.')
                        ->schema([
                            TextInput::make('headerTalk')->label('Talk button')->maxLength(30),
                            TextInput::make('headerSearch')->label('Search label')->maxLength(30),
                            TextInput::make('headerCall')->label('Call button')->maxLength(30),
                            TextInput::make('headerViewAll')->label('View-all link')->maxLength(40)->helperText('{label} is the menu name.'),
                            TextInput::make('headerAll')->label('All-links label')->maxLength(40)->helperText('{label} is the group name.'),
                            Repeater::make('nav')->label('Top menu names')->columnSpanFull()
                                ->schema([
                                    TextInput::make('id')->hidden()->dehydrated(),
                                    TextInput::make('label')->required()->maxLength(40),
                                ])->reorderable(false)->addable(false)->deletable(false)
                                ->itemLabel(fn (array $state) => $state['label'] ?? null),
                            Repeater::make('navGroups')->label('Menu group headings')->columnSpanFull()
                                ->schema([
                                    TextInput::make('label')->required()->maxLength(60),
                                    TextInput::make('description')->maxLength(140),
                                ])->columns(2)->collapsed()->reorderable(false)->addable(false)->deletable(false)
                                ->itemLabel(fn (array $state) => $state['label'] ?? null),
                            Repeater::make('navLinks')->label('Fixed menu links')->columnSpanFull()
                                ->schema([
                                    TextInput::make('href')->hidden()->dehydrated(),
                                    TextInput::make('label')->required()->maxLength(40),
                                    TextInput::make('description')->maxLength(140),
                                ])->columns(2)->collapsed()->reorderable(false)->addable(false)->deletable(false)
                                ->itemLabel(fn (array $state) => $state['label'] ?? null),
                        ]),
                    Section::make('Service strip')->compact()->schema([
                        Toggle::make('stripVisible')->label('Show this section'),
                        Repeater::make('strip')->hiddenLabel()->schema([
                            TextInput::make('label')->required()->maxLength(40),
                            TextInput::make('href')->label('Link')->required(),
                        ])->columns(2)->reorderableWithDragAndDrop()->maxItems(6)
                            ->itemLabel(fn (array $state) => $state['label'] ?? null),
                    ]),
                    Section::make('Expertise')->compact()->columns(2)->schema([
                        Toggle::make('expertiseVisible')->label('Show this section')->columnSpanFull(),
                        TextInput::make('expertiseKicker')->label('Small label above the heading')->maxLength(40),
                        TextInput::make('expertiseHeading')->label('Heading')->maxLength(120)->columnSpanFull(),
                        Textarea::make('expertiseText')->label('Text')->rows(3)->maxLength(400)->columnSpanFull(),
                        TextInput::make('expertiseLink')->label('Link text')->maxLength(40),
                        TextInput::make('expertiseLinkUrl')->label('Link')->placeholder('/services'),
                    ]),
                    Section::make('News ticker')->compact()->columns(2)->schema([
                        Toggle::make('tickerVisible')->label('Show this section')->columnSpanFull(),
                        Toggle::make('tickerTipsVisible')->label('Show updates')->columnSpanFull()
                            ->helperText('Turn this off to remove updates from the ticker. Regulatory news can stay.'),
                        TextInput::make('tickerLive')->label('Live label')->maxLength(20),
                        TextInput::make('tickerLabel')->label('Ticker heading')->maxLength(40),
                        TextInput::make('tickerNewsKind')->label('News label')->maxLength(20),
                        TextInput::make('tickerTipKind')->label('Update label')->maxLength(20),
                        Repeater::make('tickerTips')->label('Updates')->columnSpanFull()
                            ->helperText('Leave empty to keep showing the latest blog guides. Add an update to choose the wording and link. Delete an update to remove it.')
                            ->schema([
                                TextInput::make('title')->label('Update')->required()->maxLength(140),
                                TextInput::make('href')->label('Link')->required()->placeholder('/resources/blogs/example'),
                                TextInput::make('publishedAt')->label('Date')->placeholder('2026-12-07')->maxLength(20),
                            ])->columns(3)->reorderableWithDragAndDrop()->maxItems(8)
                            ->itemLabel(fn (array $state) => $state['title'] ?? null),
                    ]),
                    Section::make('Section labels')->compact()->columns(2)->schema([
                        TextInput::make('viewDetails')->label('Card link text')->maxLength(30),
                        TextInput::make('industriesKicker')->label('Industries small label')->maxLength(40),
                        TextInput::make('industriesLinkHint')->label('All-industries line')->maxLength(60),
                        TextInput::make('whyKicker')->label('Why-us small label')->maxLength(40),
                        TextInput::make('processKicker')->label('How-it-works small label')->maxLength(40),
                        TextInput::make('latestKicker')->label('Insights small label')->maxLength(40),
                        TextInput::make('exploreIntro')->label('Line under the browse heading')->maxLength(160)->columnSpanFull(),
                        TextInput::make('exploreSeeAll')->label('See-all link')->maxLength(60)->helperText('{count} and {title} are filled in.'),
                        TextInput::make('exploreMore')->label('More-about link')->maxLength(60)->helperText('{title} is filled in.'),
                        TextInput::make('faqLink')->label('FAQ contact link')->maxLength(40),
                    ]),
                    Section::make('Global reach')->compact()->columns(2)->schema([
                        Toggle::make('reachVisible')->label('Show this section')->columnSpanFull(),
                        TextInput::make('reachKicker')->label('Small label above the heading')->maxLength(40),
                        TextInput::make('reachHeading')->label('Heading')->maxLength(90)->helperText('{countries} is the countries figure from the numbers strip.')->columnSpanFull(),
                        Textarea::make('reachText')->label('Text')->rows(3)->maxLength(400)->columnSpanFull(),
                        TextInput::make('reachLink')->label('Link text')->maxLength(40),
                        TextInput::make('reachLinkUrl')->label('Link')->placeholder('/certification'),
                        Repeater::make('markets')->label('Market names')->columnSpanFull()
                            ->schema([
                                TextInput::make('path')->hidden()->dehydrated(),
                                TextInput::make('mark')->required()->maxLength(20),
                                TextInput::make('country')->required()->maxLength(40),
                            ])->columns(2)->collapsed()->reorderable(false)->addable(false)->deletable(false)
                            ->itemLabel(fn (array $state) => trim(($state['mark'] ?? '').' · '.($state['country'] ?? '')) ?: null),
                    ]),
                    Section::make('Audits and events labels')->compact()->columns(2)->schema([
                        TextInput::make('auditsHeading')->label('Audits heading')->maxLength(60),
                        TextInput::make('auditsLink')->label('All audits link')->maxLength(30),
                        TextInput::make('eventsLink')->label('All events link')->maxLength(30),
                        TextInput::make('pastEvent')->label('Past event label')->maxLength(30),
                        TextInput::make('eventsNote')->label('Line under the events')->maxLength(80)->columnSpanFull(),
                        TextInput::make('eventsNoteLink')->label('Events contact link')->maxLength(80)->columnSpanFull(),
                    ]),
                    Section::make('Closing band')->compact()->columns(2)->schema([
                        Toggle::make('ctaVisible')->label('Show this section')->columnSpanFull(),
                        TextInput::make('ctaHeading')->label('Heading')->maxLength(90)->columnSpanFull(),
                        TextInput::make('ctaText')->label('Line under the heading')->maxLength(120)->columnSpanFull(),
                        TextInput::make('ctaButton')->label('Button text')->maxLength(40),
                        TextInput::make('ctaLink')->label('Button link')->placeholder('/contact'),
                        TextInput::make('subscribed')->label('Newsletter confirmed message')->maxLength(120)->columnSpanFull(),
                        TextInput::make('unsubscribed')->label('Newsletter stopped message')->maxLength(120)->columnSpanFull(),
                    ]),
                ]),

                Tab::make('SEO')->icon(Heroicon::OutlinedMagnifyingGlass)->statePath('seo')->schema([
                    TextInput::make('title')->label('Browser and Google title')->required()->maxLength(70)
                        ->hint(fn (?string $state) => mb_strlen((string) $state).'/70'),
                    Textarea::make('description')->label('Google description')->required()->rows(3)->maxLength(160)
                        ->hint(fn (?string $state) => mb_strlen((string) $state).'/160'),
                    RichSnippetFields::make(),
                ]),
            ]),
        ]);
    }

    public function content(Schema $schema): Schema
    {
        return $schema->components([
            Form::make([EmbeddedSchema::make('form')])
                ->id('form')
                ->livewireSubmitHandler('save')
                ->footer([
                    Actions::make([
                        Action::make('save')->label('Save home page')->submit('save')->keyBindings(['mod+s']),
                    ])->sticky(),
                ]),
        ]);
    }

    public function save(): void
    {
        $setting = Setting::firstOrNew(['key' => 'home']);
        $value = HomePage::merge(HomePage::settings(), $this->form->getState());
        $previous = Setting::get('home') ?? [];
        $copy = is_array($value['copy'] ?? null) ? $value['copy'] : [];
        $previousCopy = is_array($previous['copy'] ?? null) ? $previous['copy'] : null;
        $previousHasCopyText = is_array($previousCopy) && ! HomePage::copyMatchesDefaults($previousCopy, empty($previous['tickerUpdates']));
        // Saving other home page fields must not lock in the default Current page text.
        if (! $previousHasCopyText && HomePage::copyMatchesDefaults($copy, false)) {
            $flags = [];
            foreach (HomePage::copyVisibilityKeys() as $key) {
                $default = HomePage::defaults()['copy'][$key] ?? true;
                if (array_key_exists($key, $copy) && (bool) $copy[$key] !== (bool) $default) {
                    $flags[$key] = (bool) $copy[$key];
                }
            }
            if ($flags !== []) {
                $value['copy'] = $flags;
            } else {
                unset($value['copy']);
            }
        }
        $value['tickerUpdates'] = true;
        $setting->value = $value;
        $setting->save();

        Notification::make()->success()->title('Home page saved')->body('The website shows the changes after its next build.')->send();
    }

    private const POPULAR_ICON_HELP = 'Recommended size: 256 × 256 px (square). Use a transparent PNG, WebP or SVG, up to 1 MB. Displayed at 32 × 32 px on the homepage without cropping. Empty space around the icon is trimmed automatically. Remove the image to restore the default icon.';

    /** @return list<\Filament\Forms\Components\FileUpload> */
    private static function featuredIconFields(): array
    {
        $featured = Service::published()->where('is_featured', true)->orderBy('sort')->limit(8)->get(['id', 'path', 'title']);
        $saved = HomePage::settings()['popular']['featuredIcons'] ?? [];
        $savedPaths = [];
        foreach (is_array($saved) ? $saved : [] as $key => $entry) {
            if (is_array($entry) && filled($entry['iconImage'] ?? null)) {
                $path = HomePage::popularIconPath((string) $key);
                if ($path !== null) {
                    $savedPaths[] = $path;
                }
            }
        }
        if ($savedPaths !== []) {
            $featured = $featured->concat(
                Service::query()->whereIn('path', $savedPaths)->whereNotIn('id', $featured->pluck('id'))->orderBy('sort')->get(['id', 'path', 'title'])
            );
        }

        return $featured->map(fn (Service $service) => ImageUpload::icon(HomePage::popularIconKey($service->path).'.iconImage', 'icons/home')
            ->label($service->title)
            ->helperText(self::POPULAR_ICON_HELP)
            ->dehydratedWhenHidden()
        )->values()->all();
    }

    /** @return list<mixed> */
    private static function sectionHeading(bool $link = false): array
    {
        return [
            Toggle::make('visible')->label('Show this section')->columnSpanFull(),
            TextInput::make('eyebrow')->label('Small label above the heading')->maxLength(40),
            TextInput::make('heading')->required()->maxLength(90),
            ...($link ? [
                TextInput::make('linkLabel')->label('Link text')->maxLength(40),
                TextInput::make('linkUrl')->label('Link')->placeholder('/services'),
            ] : []),
        ];
    }

    private static function tiles(string $name, string $label, bool $withLink = false): Repeater
    {
        return Repeater::make($name)->label($label)
            ->schema([
                TextInput::make('title')->required()->maxLength(60),
                IconPicker::make(),
                ImageUpload::icon('iconImage', 'icons/home')->columnSpanFull(),
                Textarea::make('text')->rows(2)->maxLength(240)->columnSpanFull(),
                ...($withLink ? [TextInput::make('href')->label('Link')->required()->placeholder('/certification/india')->columnSpanFull()] : []),
            ])
            ->columns(2)->collapsed()->reorderableWithDragAndDrop()->addActionLabel('Add tile')
            ->itemLabel(fn (array $state) => $state['title'] ?? null);
    }
}
