<?php

namespace App\Filament\Pages;

use App\Filament\Components\IconAlign;
use App\Filament\Components\IconPicker;
use App\Filament\Components\ImageUpload;
use App\Filament\Components\WordEditor;
use App\Filament\Resources\Offices\OfficeResource;
use App\Models\Setting;
use App\Support\Careers;
use App\Support\Images;
use App\Support\Privacy;
use App\Support\TestCategories;
use App\Support\ThemeColors;
use App\Support\TrackingParams;
use BackedEnum;
use Filament\Actions\Action;
use Filament\Forms\Components\ColorPicker;
use Filament\Forms\Components\FileUpload;
use Filament\Forms\Components\Repeater;
use Filament\Forms\Components\Textarea;
use Filament\Forms\Components\TextInput;
use Filament\Forms\Components\Toggle;
use Filament\Forms\Components\ToggleButtons;
use Filament\Notifications\Notification;
use Filament\Pages\Page;
use Filament\Schemas\Components\Actions;
use Filament\Schemas\Components\EmbeddedSchema;
use Filament\Schemas\Components\Fieldset;
use Filament\Schemas\Components\Form;
use Filament\Schemas\Components\Grid;
use Filament\Schemas\Components\Section;
use Filament\Schemas\Components\Tabs;
use Filament\Schemas\Components\Tabs\Tab;
use Filament\Schemas\Components\Text;
use Filament\Schemas\Schema;
use Filament\Support\Icons\Heroicon;
use Illuminate\Support\Arr;
use Illuminate\Support\HtmlString;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Livewire\Features\SupportFileUploads\TemporaryUploadedFile;
use UnitEnum;

/**
 * @property-read Schema $form
 */
class ManageSite extends Page
{
    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedCog6Tooth;

    protected static string|UnitEnum|null $navigationGroup = 'Settings';

    protected static ?string $navigationLabel = 'Site settings';

    protected static ?string $title = 'Site settings';

    protected static ?int $navigationSort = 1;

    /** @var array<string, mixed> */
    public ?array $data = [];

    public static function canAccess(): bool
    {
        return auth()->user()?->isAdmin() ?? false;
    }

    protected function getHeaderActions(): array
    {
        return [
            Action::make('changePassword')
                ->label('Change password')
                ->icon(Heroicon::OutlinedKey)
                ->color('gray')
                ->url(fn () => filament()->getProfileUrl()),
        ];
    }

    public function mount(): void
    {
        $this->form->fill([...Setting::get('site', []), 'privacy' => Privacy::settings(), 'careers' => Careers::settings(), 'colors' => ThemeColors::settings()]);
    }

    public function form(Schema $schema): Schema
    {
        return $schema->statePath('data')->components([
            Tabs::make()->persistTabInQueryString()->tabs([
                Tab::make('Company')->icon('heroicon-o-building-office')->columns(2)->schema([
                    TextInput::make('name')->required(),
                    TextInput::make('tagline'),
                    Textarea::make('description')->rows(2)->columnSpanFull()->helperText('Default meta description and footer blurb.'),
                    TextInput::make('url')->label('Website URL')->url()->required(),
                ]),
                Tab::make('Branding')->icon('heroicon-o-swatch')->schema([
                    ImageUpload::make('logo', 'branding', maxWidth: 840)->label('Website logo')
                        ->imageEditor(false)->imagePreviewHeight('72')
                        ->helperText('Shown in the header and given to Google as the company logo. A wide SVG, or a transparent PNG or WebP about 420 × 72 px. Leave empty to use the default Instacertify logo.'),
                    FileUpload::make('favicon')->label('Favicon')
                        ->disk(config('instacertify.media_disk'))
                        ->directory('branding')
                        ->visibility('public')
                        ->acceptedFileTypes(['image/png', 'image/jpeg', 'image/webp', 'image/x-icon', 'image/vnd.microsoft.icon'])
                        ->maxSize(1024)
                        ->imagePreviewHeight('96')
                        ->saveUploadedFileUsing(fn (TemporaryUploadedFile $file) => Images::storeFavicon($file->get())
                            ?? throw ValidationException::withMessages(['data.favicon' => 'This file is not a readable PNG, JPG, WebP or ICO image.']))
                        ->helperText('The small icon in browser tabs, bookmarks, Google search results and the admin panel. Upload a square PNG of at least 512 × 512 pixels (ICO also works). Empty transparent edges are trimmed and it is fitted into a square automatically, without cropping. Leave empty to use the default Instacertify icon.'),
                    Section::make('Website colours')->statePath('colors')->compact()->columns(2)
                        ->description('These colours are used across the website. Heading, body, brand, accent and button colours must stay dark enough for white or light pages (WCAG AA). Leave a field empty to keep the professional default.')
                        ->schema([
                            self::colorField('brand', 'Brand colour', ThemeColors::DEFAULTS['brand'], 'Navy used for headings, links, icons and dark sections.', onWhite: false),
                            self::colorField('accent', 'Accent colour', ThemeColors::DEFAULTS['accent'], 'Used for highlights and landing-page buttons. White text sits on this colour.', onWhite: false),
                            self::colorField('cta', 'Quote button colour', ThemeColors::DEFAULTS['cta'], 'The orange “Get a free quote” buttons. White text sits on this colour.', onWhite: false),
                            self::colorField('heading', 'Heading colour', ThemeColors::DEFAULTS['heading'], 'Page titles and section headings.', onWhite: true),
                            self::colorField('body', 'Body text colour', ThemeColors::DEFAULTS['body'], 'Paragraphs and general copy. Secondary captions are derived from this and kept readable.', onWhite: true),
                        ]),
                    Section::make('Hero colour and watermark')->compact()->columns(2)
                        ->description('Page heroes other than the homepage use this light colour. The quality lab photo sits faintly behind those headlines. The homepage hero stays white and does not use this background photo. Replace the photo with another image, moving GIF or short video.')
                        ->schema([
                            ColorPicker::make('heroColor')->label('Hero colour')->hex()->placeholder('#e6f4f9')->default('#e6f4f9')
                                ->helperText('Light blue #e6f4f9 is the default for page heroes other than the homepage. Use a light colour so dark headings stay readable.')
                                ->dehydrateStateUsing(fn (?string $state) => ThemeColors::hex($state) ?? '#e6f4f9')
                                ->rule(fn () => function (string $attribute, mixed $value, \Closure $fail) {
                                    if (filled($value) && ! ThemeColors::hex($value)) {
                                        $fail('Use a colour like #e6f4f9.');
                                    }
                                }),
                            ColorPicker::make('heroWatermarkHue')->label('Watermark tint')->hex()->placeholder('#075477')->default('#075477')
                                ->helperText('Tints the watermark on page heroes other than the homepage. Ocean blue #075477 is the default.')
                                ->dehydrateStateUsing(fn (?string $state) => ThemeColors::hex($state) ?? '#075477')
                                ->rule(fn () => function (string $attribute, mixed $value, \Closure $fail) {
                                    if (filled($value) && ! ThemeColors::hex($value)) {
                                        $fail('Use a colour like #075477.');
                                    }
                                }),
                            Toggle::make('heroWatermarkVisible')->label('Show the hero image')->default(true)->columnSpanFull()
                                ->helperText('Turn this off to keep the colour wash only. The homepage hero does not show this background photo.'),
                            ImageUpload::media('heroWatermark', 'branding', maxWidth: 1920)->label('Hero image, GIF or video')->columnSpanFull()
                                ->helperText('Leave empty to keep the quality lab photo. Upload another photo, animated GIF, animated WebP or short MP4/WebM to change it on page heroes other than the homepage, including landing pages.'),
                        ]),
                    Section::make('Admin login')->compact()->columns(2)
                        ->description('The colour wash over the photo on the admin sign-in screen.')
                        ->schema([
                            ColorPicker::make('loginHue')->label('Hue')->hex()->placeholder('#075477')->default('#075477')
                                ->helperText('Changes the login panel hue. Light colours are deepened so the white text stays readable.')
                                ->dehydrateStateUsing(fn (?string $state) => ThemeColors::hex($state) ?? '#075477')
                                ->rule(fn () => function (string $attribute, mixed $value, \Closure $fail) {
                                    if (filled($value) && ! ThemeColors::hex($value)) {
                                        $fail('Use a colour like #075477.');
                                    }
                                }),
                        ]),
                ]),
                Tab::make('Contact')->icon('heroicon-o-phone')->columns(2)->statePath('contact')->schema([
                    TextInput::make('phone')->label('Phone (display)')->required(),
                    TextInput::make('phoneE164')->label('Phone (for links)')->placeholder('+919999118039')->required(),
                    TextInput::make('whatsapp')->label('WhatsApp number')->placeholder('919999118039')->required(),
                    TextInput::make('email')->email()->required(),
                    TextInput::make('address')->columnSpanFull(),
                    TextInput::make('hours')->label('Business hours'),
                    TextInput::make('responseTime')->label('Response promise')->placeholder('We reply within 1 business day'),
                ]),
                Tab::make('Social & rating')->icon('heroicon-o-share')->schema([
                    Text::make(new HtmlString('Office locations and their maps are managed under <a href="'.e(OfficeResource::getUrl()).'" class="font-semibold text-primary-600 hover:underline">Website → Offices</a>.')),
                    Section::make('Social media icons')->statePath('social')->compact()->columns(2)
                        ->description('Shown as icons in the website footer, in this order, and shared with Google as the company\'s official profiles. Leave a field empty to hide that icon.')
                        ->schema([
                            self::socialField('linkedin', 'LinkedIn', 'https://www.linkedin.com/company/instacertify', ['linkedin.com']),
                            self::socialField('youtube', 'YouTube', 'https://www.youtube.com/@instacertify', ['youtube.com', 'youtu.be']),
                            self::socialField('instagram', 'Instagram', 'https://www.instagram.com/instacertify/', ['instagram.com']),
                            self::socialField('facebook', 'Facebook', 'https://www.facebook.com/instacertify', ['facebook.com', 'fb.com', 'fb.me']),
                            self::socialField('twitter', 'X (Twitter)', 'https://x.com/instacertify', ['x.com', 'twitter.com']),
                            self::socialField('pinterest', 'Pinterest', 'https://pinterest.com/instacertify', ['pinterest.com', 'pinterest.co.in', 'pin.it']),
                        ]),
                    Section::make('Google rating shown in search results')->statePath('rating')->compact()->columns(2)
                        ->description('Also shown with client photos under the buttons at the top of service and ad landing pages. Keep it in step with your Google Business Profile.')
                        ->schema([
                            TextInput::make('value')->label('Average rating')->numeric()->minValue(1)->maxValue(5)->step(0.1),
                            TextInput::make('count')->label('Number of reviews')->numeric(),
                            TextInput::make('url')->label('Link to your Google reviews')->url()->columnSpanFull()
                                ->placeholder('https://g.page/r/…/review')
                                ->helperText('From Google Business Profile → Read reviews. With a Google link the rating shows the Google logo and opens your reviews; without one it links to the reviews on the page.'),
                        ]),
                ]),
                Tab::make('Testing industries')->icon('heroicon-o-beaker')->statePath('testCategories')->schema([
                    Text::make('Icons for the industry tiles on the Product testing page. Which tests sit in each industry is set on each testing service.'),
                    IconAlign::make(),
                    Grid::make(['default' => 1, 'lg' => 2])->schema(collect(TestCategories::ALL)->map(fn (array $category, string $slug) => Fieldset::make($category['label'])
                        ->statePath($slug)->columns(1)->schema([
                            IconPicker::make()->placeholder($category['icon'])
                                ->helperText("Leave empty for the default icon ({$category['icon']})."),
                            ImageUpload::icon('iconImage', 'icons/testing'),
                        ]))->values()->all()),
                ]),
                Tab::make('Homepage')->icon('heroicon-o-home')->schema([
                    Text::make(new HtmlString('The hero, tiles, icons, client logos, FAQs and every other part of the front page are edited under <a href="'.e(ManageHomePage::getUrl()).'" class="font-semibold text-primary-600 hover:underline">Website → Home page</a>.')),
                ]),
                Tab::make('Popup')->icon('heroicon-o-window')->columns(2)->statePath('popup')->schema([
                    Toggle::make('enabled')->label('Open the enquiry popup automatically')->columnSpanFull()
                        ->helperText('Desktop only: opens after the delay or when the visitor moves to leave. Never shown again for 7 days once closed, or 30 days after an enquiry. The "Get a free quote" buttons always open it.'),
                    Text::make(new HtmlString('The popup\'s heading, button and other wording are edited under <a href="'.e(ManageContactBoxes::getUrl()).'" class="font-semibold text-primary-600 hover:underline">Website → Contact boxes</a>.'))->columnSpanFull(),
                    TextInput::make('delay')->label('Delay (seconds)')->numeric()->minValue(5)->default(25),
                    Section::make('Side image')->compact()->columns(2)->columnSpanFull()
                        ->description('Shown to the left of the form on tablets, laptops and monitors. Hidden on phones so the form fits the screen. Leave empty for the form on its own.')
                        ->schema([
                            ImageUpload::make('image', 'popup', maxWidth: 1200)->label('Image')
                                ->imageEditorAspectRatios(['4:5', '3:4', '2:3', null])
                                ->imagePreviewHeight('220')
                                ->helperText('A portrait photo of at least 800 × 1000 px works best; it is cropped to fill the panel. Use your own or licensed photos, not AI-generated people presented as your team.'),
                            Grid::make(1)->schema([
                                TextInput::make('imageAlt')->label('Image description (alt text)')->maxLength(150)
                                    ->placeholder('e.g. Engineer checking a product label in our Noida office')
                                    ->helperText('Read out by screen readers. Leave empty if the image is only decoration.'),
                                ToggleButtons::make('imageFocus')->label('Keep in view when cropped')->inline()->default('center')
                                    ->options(['left' => 'Left', 'center' => 'Centre', 'right' => 'Right'])
                                    ->helperText('The panel is tall and narrow, so the sides of most photos are trimmed. Pick the side with the person or product that must stay visible.'),
                            ]),
                        ]),
                ]),
                Tab::make('Enquiry form')->icon('heroicon-o-chat-bubble-left-right')->schema([
                    Text::make(new HtmlString('The wording of every enquiry form, the contact page, the popup and the thank-you page is edited under <a href="'.e(ManageContactBoxes::getUrl()).'" class="font-semibold text-primary-600 hover:underline">Website → Contact boxes</a>.')),
                ]),
                Tab::make('Internal links')->icon('heroicon-o-link')->schema([
                    Toggle::make('autolinksEnabled')->label('Automatically link keywords in articles and service pages')->default(true)
                        ->helperText('Only the first mention of each keyword is linked, never inside headings or existing links, and never to the page itself.'),
                    TextInput::make('autolinksMax')->label('Maximum automatic links per page')->numeric()->minValue(1)->maxValue(20)->default(6),
                    Repeater::make('autolinks')->label('Keywords')
                        ->helperText('Comma-separate variations. Phrases written in ALL CAPS (e.g. REACH, WPC) only match in capitals, so ordinary words are not linked.')
                        ->schema([
                            TextInput::make('keywords')->required()->placeholder('BIS CRS, CRS registration')->columnSpan(2),
                            TextInput::make('url')->label('Links to')->required()->placeholder('/certification/india/bis-crs-mark-certification')
                                ->rule(fn () => function (string $attribute, mixed $value, \Closure $fail) {
                                    if (! preg_match('#^(/(?!/)|https?://(www\.)?instacertify\.com(/|$))[^\s"\'<>\\\\]*$#i', trim((string) $value))) {
                                        $fail('Internal links only: a path on this site such as /certification/india/bis-crs-mark-certification.');
                                    }
                                }),
                        ])
                        ->columns(3)->collapsed()->reorderable()->addActionLabel('Add keyword')
                        ->itemLabel(fn (array $state) => isset($state['keywords']) ? str($state['keywords'])->limit(60).' → '.($state['url'] ?? '') : null)
                        ->defaultItems(0),
                ]),
                Tab::make('Equipment')->icon('heroicon-o-wrench-screwdriver')->statePath('equipment')->schema([
                    Toggle::make('enabled')->label('Publish the Equipment section')->default(true)
                        ->helperText('Turn this off to unpublish the whole Equipment section: the menu and every Equipment page. Categories and instruments stay in the admin.'),
                ]),
                Tab::make('Careers page')->icon('heroicon-o-briefcase')->statePath('careers')->schema([
                    TextInput::make('headline')->required()->maxLength(90)->default(Careers::DEFAULTS['headline']),
                    WordEditor::body('intro', 400)->required()->default(Careers::DEFAULTS['intro']),
                    Repeater::make('perks')->label('Why work with us')
                        ->schema([
                            TextInput::make('title')->required()->maxLength(60),
                            Textarea::make('text')->rows(2)->required()->maxLength(200),
                        ])
                        ->columns(2)->reorderable()->maxItems(6)->default(Careers::DEFAULTS['perks'])
                        ->itemLabel(fn (array $state) => $state['title'] ?? null),
                    Toggle::make('generalApplications')->label('Accept CVs without a specific vacancy')->default(true)
                        ->helperText('Shows a "Send us your CV" form on the careers page, even when no positions are open.'),
                    Text::make('Open, edit and close vacancies under Careers → Vacancies.'),
                ]),
                Tab::make('Privacy & cookies')->icon('heroicon-o-shield-check')->columns(2)->statePath('privacy')->schema([
                    TextInput::make('version')->label('Privacy / cookie policy version')->required()->default(Privacy::DEFAULTS['version'])->maxLength(20)
                        ->helperText('Change this (e.g. 2026-11) whenever you update the Privacy or Cookie Policy. Every visitor is then asked for cookie consent again, and new enquiries record this version.'),
                    TextInput::make('grievanceOfficer')->label('Grievance Officer / DPO name')->required()->default(Privacy::DEFAULTS['grievanceOfficer'])
                        ->helperText('Shown in the cookie notice. DPDP Act s. 8(9) and GDPR Art. 13 require a named contact for privacy requests.'),
                    TextInput::make('grievanceEmail')->label('Privacy contact email')->email()->required()->default(Privacy::DEFAULTS['grievanceEmail']),
                    Section::make('Retention — applied automatically every night')->compact()->columns(2)->columnSpanFull()->schema([
                        TextInput::make('consentLogMonths')->label('Keep cookie consent records')->numeric()->minValue(12)->suffix('months')
                            ->default(Privacy::DEFAULTS['consentLogMonths'])->helperText('Minimum 12 (proof of consent). The visitor\'s IP address is deleted with the record. Visitors are told this period in the cookie settings and the Cookie Policy.'),
                        TextInput::make('leadMonths')->label('Anonymise closed leads after')->numeric()->minValue(6)->suffix('months')
                            ->default(Privacy::DEFAULTS['leadMonths'])->helperText('Won/lost leads untouched for this long lose name, email, phone and notes.'),
                        TextInput::make('ipDays')->label('Remove enquiry IP addresses after')->numeric()->minValue(30)->suffix('days')
                            ->default(Privacy::DEFAULTS['ipDays'])->helperText('Kept for spam/fraud checks and as evidence of consent. Visitors are told this period under every enquiry form.'),
                        TextInput::make('applicationMonths')->label('Delete CVs & anonymise job applications after')->numeric()->minValue(1)->maxValue(36)->suffix('months')
                            ->default(Privacy::DEFAULTS['applicationMonths'])->helperText('Counted from the last update. Candidates are told this period when they apply.'),
                    ]),
                ]),
                Tab::make('Tracking & verification')->icon('heroicon-o-chart-bar')->statePath('integrations')->schema([
                    Text::make('Every tool below loads only after the visitor accepts the matching cookie category (analytics or marketing), and is listed in the cookie notice and Cookie Policy automatically. Tools start after the page has finished loading, so they do not slow it down. Leave a field empty to switch that tool off. You can paste the ID or the whole code snippet the tool gives you; only the ID is kept. Changes go live a few minutes after saving.'),
                    Section::make('Analytics & tag management')->compact()->columns(2)->schema([
                        self::trackingId('gtm', 'Google Tag Manager container ID', 'GTM-XXXXXXX', '/^GTM-[A-Z0-9]{4,12}$/', find: '/GTM-[A-Z0-9]{4,12}/i')
                            ->helperText('Tag Manager → the ID next to the container name. Loads after analytics or marketing consent, with Google Consent Mode set to the visitor\'s choice. Enquiries (generate_lead) and contact taps (click_call, click_whatsapp, click_email) are sent to the GA4 tag in the container automatically; do not add GA4 event tags for them, or they are counted twice.'),
                        self::trackingId('googleTag', 'Google Analytics 4 measurement ID', 'G-XXXXXXXXXX', '/^(G|GT)-[A-Z0-9]{4,15}$/', find: '/\b(?:G|GT)-[A-Z0-9]{4,15}\b/i')
                            ->helperText('Analytics → Admin → Data streams → your web stream. Leave empty if GA4 is already set up inside Tag Manager, or visits are counted twice. Check it in Analytics → Reports → Realtime.'),
                        self::trackingId('clarity', 'Microsoft Clarity project ID', 'abcd1234ef', '/^[a-z0-9]{6,20}$/', upper: false, find: '/(?:"script",\s*"|clarity\.ms\/tag\/)([a-z0-9]{6,20})/i')
                            ->helperText('Clarity → Settings → Overview → Project ID. Session recordings and heatmaps; loads after analytics consent. Clarity shows "Installed" once the first visitor has accepted analytics cookies.'),
                        TextInput::make('matomoSiteId')->label('Matomo site ID')->numeric()->placeholder('1')
                            ->helperText('Only used when the self-hosted Matomo server is configured.'),
                    ]),
                    Section::make('Advertising & conversions')->compact()->columns(2)->schema([
                        self::trackingId('googleAds', 'Google Ads tag ID', 'AW-123456789', '/^AW-\d{6,15}$/', find: '/AW-\d{6,15}/i')
                            ->helperText('Google Ads → Goals → Conversions → your lead action → Tag setup.'),
                        self::adsLabel('googleAdsLeadLabel', 'Google Ads lead conversion label', 'Counted each time an enquiry form is sent.'),
                        self::adsLabel('googleAdsCallLabel', 'Google Ads call-click conversion label', 'Optional. Counted each time a visitor taps a phone number.'),
                        self::adsLabel('googleAdsWhatsappLabel', 'Google Ads WhatsApp-click conversion label', 'Optional. Counted each time a visitor opens WhatsApp from the site.'),
                        self::trackingId('metaPixel', 'Meta (Facebook) Pixel ID', '123456789012345', '/^\d{10,20}$/', find: '/\b(\d{10,20})\b/')
                            ->helperText('Meta Events Manager → Data sources → your pixel. Sends "Lead" when an enquiry is sent and "Contact" when a visitor taps call, WhatsApp or email.'),
                        self::trackingId('linkedinPartner', 'LinkedIn Insight Tag partner ID', '1234567', '/^\d{4,12}$/', find: '/\b(\d{4,12})\b/')
                            ->helperText('LinkedIn Campaign Manager → Analyze → Insight Tag.'),
                        self::trackingId('linkedinLeadConversion', 'LinkedIn lead conversion ID', '12345678', '/^\d{4,12}$/', find: '/conversion_id\D{0,5}(\d{4,12})/i')
                            ->helperText('Optional. Campaign Manager → Analyze → Conversion tracking → your conversion → "Event-specific" method → the conversion ID. Counted each time an enquiry form is sent.'),
                        self::trackingId('microsoftAds', 'Microsoft Advertising (Bing Ads) UET tag ID', '123456789', '/^\d{4,12}$/', find: '/\b(\d{4,12})\b/')
                            ->helperText('Microsoft Advertising → Tools → UET tag → the tag ID. Sends "submit_lead_form" when an enquiry is sent and "click_call" / "click_whatsapp" / "click_email" on contact taps; use these as custom-event conversion goals.'),
                    ]),
                    Section::make('Search engine indexing')->compact()->columns(2)->schema([
                        TextInput::make('searchConsoleProperty')->label('Search Console property')->placeholder('https://instacertify.com/')
                            ->helperText('Saved for the SEO overview. Connecting the Search Console API needs a service account on the server; this field does not store that key.'),
                        Toggle::make('blockTrainingCrawlers')->label('Block training-only AI crawlers')
                            ->helperText('When on, robots.txt asks GPTBot, Google-Extended, CCBot, anthropic-ai, Bytespider and similar training crawlers not to crawl. Search and answer engines that use the same public pages stay allowed.'),
                        TextInput::make('indexNowKey')->label('IndexNow key')->placeholder('3f9a1c…')->maxLength(128)
                            ->dehydrateStateUsing(fn (?string $state) => filled($state) ? trim($state) : null)
                            ->rule('regex:/^[A-Za-z0-9-]{8,128}$/')
                            ->validationMessages(['regex' => 'Use 8–128 letters, numbers or dashes, e.g. the key Bing Webmaster Tools generates.'])
                            ->helperText('Bing Webmaster Tools → IndexNow → copy the API key (or make up 32 random letters and numbers). After every publish, new and changed pages are sent to Bing, Yandex and other IndexNow search engines so they are crawled within minutes. Google does not use IndexNow; submit https://instacertify.com/sitemap.xml in Search Console instead.'),
                    ]),
                    Section::make('Site ownership verification')->compact()->columns(2)
                        ->description('Paste the code or the whole <meta> tag the tool gives you; only the code is kept. Not needed if you verified through DNS.')
                        ->schema([
                            self::verification('googleVerification', 'Google Search Console', 'google-site-verification'),
                            self::verification('bingVerification', 'Bing Webmaster Tools', 'msvalidate.01'),
                            self::verification('yandexVerification', 'Yandex Webmaster', 'yandex-verification'),
                            self::verification('pinterestVerification', 'Pinterest', 'p:domain_verify'),
                            self::verification('facebookVerification', 'Meta (Facebook) domain verification', 'facebook-domain-verification'),
                            self::verification('ahrefsVerification', 'Ahrefs Webmaster Tools', 'ahrefs-site-verification'),
                        ]),
                    Section::make('Verification files')->compact()->collapsed()
                        ->description('For tools that verify with an uploaded file instead of a meta tag, e.g. Google\'s google1234abcd.html or Bing\'s BingSiteAuth.xml. Each file is served from the top of the website, e.g. https://instacertify.com/BingSiteAuth.xml.')
                        ->schema([
                            Repeater::make('verificationFiles')->hiddenLabel()
                                ->schema([
                                    TextInput::make('name')->label('File name')->required()->maxLength(100)
                                        ->placeholder('google1234abcd.html')
                                        ->dehydrateStateUsing(fn (?string $state) => trim((string) $state))
                                        ->rule(fn () => function (string $attribute, mixed $value, \Closure $fail) {
                                            $name = trim((string) $value);
                                            if (! preg_match('/^[A-Za-z0-9_-][A-Za-z0-9_.-]{0,95}\.(html|txt|xml)$/', $name)) {
                                                $fail('Use the exact file name the tool gives you, ending in .html, .txt or .xml (letters, numbers, dots, dashes and underscores only).');
                                            } elseif (preg_match('/^(robots\.txt|index\.html|404\.html|sitemap.*\.xml)$/i', $name)) {
                                                $fail('This name is used by the website itself.');
                                            }
                                        }),
                                    Textarea::make('content')->label('File contents')->required()->rows(3)->maxLength(5000)
                                        ->helperText('Paste everything inside the file, exactly as downloaded.'),
                                ])
                                ->collapsed()->defaultItems(0)->maxItems(10)->addActionLabel('Add verification file')
                                ->itemLabel(fn (array $state) => $state['name'] ?? null),
                        ]),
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
                        Action::make('save')->label('Save settings')->submit('save')->keyBindings(['mod+s']),
                    ])->sticky(),
                ]),
        ]);
    }

    public function save(): void
    {
        $setting = Setting::firstOrNew(['key' => 'site']);
        $uploads = ['favicon', 'logo', 'popup.image', 'heroWatermark'];
        $previous = collect($uploads)->mapWithKeys(fn (string $key) => [$key => Arr::get($setting->value ?? [], $key)]);
        $state = $this->form->getState();
        $state['popup'] = [...($setting->value['popup'] ?? []), ...($state['popup'] ?? [])];
        $state['colors'] = ThemeColors::normalize($state['colors'] ?? []);
        $state['integrations']['verificationFiles'] = array_values($state['integrations']['verificationFiles'] ?? []);
        $setting->value = array_replace($setting->value ?? [], $state);
        $setting->save();

        foreach ($previous as $key => $path) {
            if ($path && $path !== Arr::get($setting->value, $key)) {
                Images::disk()->delete($path);
            }
        }

        Notification::make()->success()->title('Settings saved')->body('The website picks this up on its next build.')->send();
    }

    private static function colorField(string $name, string $label, string $default, string $help, bool $onWhite): ColorPicker
    {
        return ColorPicker::make($name)->label($label)->hex()->placeholder($default)->default($default)
            ->helperText($help)
            ->dehydrateStateUsing(fn (?string $state) => ThemeColors::hex($state) ?? $default)
            ->rule(fn () => function (string $attribute, mixed $value, \Closure $fail) use ($default, $onWhite) {
                if (! filled($value)) {
                    return;
                }
                $hex = ThemeColors::hex($value);
                if (! $hex) {
                    $fail("Use a colour like {$default}.");

                    return;
                }
                $against = $onWhite ? '#ffffff' : $hex;
                $ink = $onWhite ? $hex : '#ffffff';
                if (ThemeColors::contrast($ink, $against) < 4.5) {
                    $fail($onWhite
                        ? 'This colour is too light to read on a white page. Pick a darker shade.'
                        : 'White text would be hard to read on this colour. Pick a darker shade.');
                }
            });
    }

    /** @param  string|null  $find  picks the ID out of a pasted code snippet; the first capture group, else the whole match */
    private static function trackingId(string $name, string $label, string $example, string $pattern, bool $upper = true, ?string $find = null): TextInput
    {
        $id = function (?string $state) use ($pattern, $upper, $find): ?string {
            $case = fn (string $value) => $upper ? strtoupper($value) : strtolower($value);
            $value = $case(trim((string) $state));
            if ($value === '' || preg_match($pattern, $value) || ! $find || ! preg_match($find, (string) $state, $m)) {
                return $value === '' ? null : $value;
            }

            return $case($m[1] ?? $m[0]);
        };

        return TextInput::make($name)->label($label)->placeholder($example)->maxLength(5000)
            ->dehydrateStateUsing($id)
            ->rule(fn () => function (string $attribute, mixed $value, \Closure $fail) use ($id, $pattern, $example) {
                $value = $id((string) $value);
                if (filled($value) && ! preg_match($pattern, $value)) {
                    $fail("This does not look like a valid ID. It should look like {$example}.");
                }
            });
    }

    private static function adsLabel(string $name, string $label, string $help): TextInput
    {
        $clean = fn (?string $state) => filled($state) ? trim(Str::afterLast($state, '/')) : null;

        return TextInput::make($name)->label($label)->placeholder('AbC-D_efGhIjKlMnOp')
            ->dehydrateStateUsing($clean)
            ->rule(fn () => function (string $attribute, mixed $value, \Closure $fail) use ($clean) {
                if (filled($value) && ! preg_match('/^[A-Za-z0-9_-]{6,40}$/', (string) $clean((string) $value))) {
                    $fail('Paste the conversion label, e.g. AbC-D_efGhIjKlMnOp.');
                }
            })
            ->helperText("The part after the slash in \"AW-123456789/AbC-D_efG\" (Google Ads → Goals → Conversions → the action → Tag setup). {$help}");
    }

    private static function verification(string $name, string $label, string $metaName): TextInput
    {
        $code = fn (?string $state) => filled($state)
            ? trim(preg_match('/content\s*=\s*["\']([^"\']+)["\']/i', $state, $m) ? $m[1] : $state)
            : null;

        return TextInput::make($name)->label($label)->placeholder("<meta name=\"{$metaName}\" content=\"…\">")->maxLength(300)
            ->dehydrateStateUsing($code)
            ->rule(fn () => function (string $attribute, mixed $value, \Closure $fail) use ($code) {
                if (filled($value) && ! preg_match('/^[A-Za-z0-9_\-.=+\/]{6,120}$/', (string) $code($value))) {
                    $fail('Paste just the verification code, or the full <meta> tag.');
                }
            });
    }

    /** @param  list<string>  $hosts */
    private static function socialField(string $name, string $label, string $example, array $hosts): TextInput
    {
        return TextInput::make($name)->label($label)->url()->maxLength(255)->placeholder($example)
            ->dehydrateStateUsing(fn (?string $state) => TrackingParams::profileUrl($state))
            ->rule(fn () => function (string $attribute, mixed $value, \Closure $fail) use ($label, $hosts) {
                $host = strtolower((string) parse_url((string) $value, PHP_URL_HOST));
                $matches = collect($hosts)->contains(fn ($h) => $host === $h || str_ends_with($host, ".{$h}"));
                if (filled($value) && (! str_starts_with((string) $value, 'https://') || ! $matches)) {
                    $fail("Enter the full https:// link to your {$label} page (e.g. https://{$hosts[0]}/…).");
                }
            });
    }
}
