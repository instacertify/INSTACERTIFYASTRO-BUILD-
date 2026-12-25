<?php

namespace App\Filament\Pages;

use App\Filament\Resources\Offices\OfficeResource;
use App\Models\Setting;
use App\Support\ContactBoxes;
use BackedEnum;
use Filament\Actions\Action;
use Filament\Forms\Components\Repeater;
use Filament\Forms\Components\Textarea;
use Filament\Forms\Components\TextInput;
use Filament\Notifications\Notification;
use Filament\Pages\Page;
use Filament\Schemas\Components\Actions;
use Filament\Schemas\Components\EmbeddedSchema;
use Filament\Schemas\Components\Form;
use Filament\Schemas\Components\Grid;
use Filament\Schemas\Components\Section;
use Filament\Schemas\Components\Tabs;
use Filament\Schemas\Components\Tabs\Tab;
use Filament\Schemas\Components\Text;
use Filament\Schemas\Schema;
use Filament\Support\Icons\Heroicon;
use Illuminate\Support\HtmlString;
use UnitEnum;

/**
 * @property-read Schema $form
 */
class ManageContactPage extends Page
{
    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedEnvelope;

    protected static string|UnitEnum|null $navigationGroup = 'Website';

    protected static ?string $navigationLabel = 'Contact Us page';

    protected static ?string $title = 'Contact Us page';

    protected static ?string $slug = 'contact-page';

    protected static ?int $navigationSort = -7;

    /** @var array<string, mixed> */
    public ?array $data = [];

    public static function canAccess(): bool
    {
        return auth()->user()?->canManageContent() ?? false;
    }

    public function getSubheading(): ?string
    {
        return 'Edit the wording currently shown on /contact. Phone, email and office hours also appear in the header and footer. Office addresses and maps are edited under Website → Offices.';
    }

    public function mount(): void
    {
        $this->form->fill($this->current());
    }

    public function form(Schema $schema): Schema
    {
        return $schema->statePath('data')->components([
            Tabs::make()->persistTabInQueryString()->tabs([
                Tab::make('Beside the form')->schema([
                    Section::make('Page heading')->compact()->columns(2)->statePath('contactPage')->schema([
                        self::text('breadcrumb', 'Breadcrumb', 30),
                        self::text('kicker', 'Small heading above the page title', 40),
                        self::text('heading', 'Page heading', 90)->columnSpanFull(),
                        self::area('intro', 'Introduction', 400)->columnSpanFull(),
                        self::list('points', 'Ticked points', 'Add point', 6)->columnSpanFull(),
                        self::text('note', 'Line under the points', 120)->columnSpanFull()
                            ->helperText('Shown under the ticked points. Leave empty to use the site-wide response promise.'),
                    ]),
                    Section::make('Phone, email and hours')->compact()->columns(2)->statePath('contact')->schema([
                        Text::make('These details also appear in the header, footer and other pages.')->columnSpanFull(),
                        TextInput::make('phone')->label('Phone (display)')->required()->maxLength(40),
                        TextInput::make('phoneE164')->label('Phone (for links)')->required()->maxLength(20),
                        TextInput::make('whatsapp')->label('WhatsApp number')->required()->maxLength(20),
                        TextInput::make('email')->label('Email')->email()->required()->maxLength(120),
                        TextInput::make('hours')->label('Office hours')->maxLength(80)->columnSpanFull(),
                        TextInput::make('responseTime')->label('Site-wide response promise')->maxLength(120)->columnSpanFull()
                            ->helperText('Used on the Contact Us page when the line under the points is empty, and on the FAQ page.'),
                    ]),
                    Section::make('Contact tiles')->compact()->columns(2)->statePath('contactPage')->schema([
                        self::text('callLabel', 'Phone tile', 40),
                        self::text('emailLabel', 'Email tile', 40),
                        self::text('whatsappLabel', 'WhatsApp tile', 40),
                        self::text('whatsappText', 'WhatsApp tile text', 60),
                        self::text('hoursLabel', 'Office hours tile', 40),
                    ]),
                ]),

                Tab::make('Enquiry form')->schema([
                    Section::make('Form heading')->compact()->columns(2)->schema([
                        Grid::make(2)->statePath('contactPage')->schema([
                            self::text('formKicker', 'Small heading above the form', 40),
                            self::text('formHeading', 'Form heading', 90),
                        ]),
                        Grid::make(2)->statePath('leadForm')->schema([
                            TextInput::make('contactTitle')->label('Heading inside the form')->maxLength(70),
                            TextInput::make('contactButton')->label('Send button')->maxLength(40),
                            TextInput::make('contactSubtitle')->label('Line under the heading')->maxLength(160)->columnSpanFull(),
                        ]),
                    ]),
                    Section::make('Step 1')->compact()->columns(2)->statePath('contactPage')->schema([
                        self::text('stepOne', 'Step 1 name', 40),
                        self::text('requirementLabel', '"What do you need?" heading', 60),
                        self::text('selectOne', 'Empty choice in a list', 40),
                        self::text('requirementTesting', 'Choice: testing', 40),
                        self::text('requirementCertification', 'Choice: certification', 40),
                        self::text('requirementInspection', 'Choice: inspection', 40),
                        self::text('requirementOther', 'Choice: other requirement', 40),
                        self::text('continue', 'Continue button', 40),
                        self::text('manufacturerLabel', '"You are a" heading', 40),
                        self::text('manufacturerIndian', 'Choice: Indian manufacturer', 40),
                        self::text('manufacturerForeign', 'Choice: foreign manufacturer', 40),
                        self::text('manufacturerImporter', 'Choice: importer or brand owner', 40),
                        self::text('manufacturerOther', 'Choice: other business', 40),
                        self::text('timelineLabel', 'Timeline heading', 40),
                        self::text('timelineUrgent', 'Choice: urgent', 40),
                        self::text('timelineShort', 'Choice: 1–3 months', 40),
                        self::text('timelineMedium', 'Choice: 3–6 months', 40),
                        self::text('timelineExploring', 'Choice: just exploring', 40),
                    ]),
                    Section::make('Step 2')->compact()->columns(2)->schema([
                        Grid::make(2)->statePath('contactPage')->schema([
                            self::text('stepTwo', 'Step 2 name', 40),
                            self::text('companyLabel', 'Company label', 40),
                            self::text('messageLabel', 'Message heading', 60),
                            self::text('messagePlaceholder', 'Example in the message field', 80),
                            self::text('back', 'Back button', 30),
                            self::consent()->columnSpanFull(),
                            self::text('marketing', 'Newsletter tick box', 160)->columnSpanFull(),
                        ]),
                        Grid::make(2)->statePath('leadForm')->schema([
                            Text::make('These field names are shared with the other enquiry forms.')->columnSpanFull(),
                            TextInput::make('nameLabel')->label('Name heading')->maxLength(40),
                            TextInput::make('phoneLabel')->label('Phone heading')->maxLength(40),
                            TextInput::make('emailLabel')->label('Email heading')->maxLength(40),
                            TextInput::make('productLabel')->label('Requirement heading')->maxLength(40),
                            TextInput::make('productPlaceholder')->label('Hint in the requirement field')->maxLength(80)->columnSpanFull(),
                        ]),
                        Grid::make(3)->statePath('form')->schema([
                            self::text('optional', 'Word beside an optional field', 20),
                            self::text('phonePlaceholder', 'Example in the phone field', 40),
                            self::text('emailPlaceholder', 'Example in the email field', 60),
                        ]),
                    ]),
                ]),

                Tab::make('Offices')->schema([
                    Text::make(new HtmlString('Office names, addresses, maps and which office is the headquarters are edited under <a href="'.e(OfficeResource::getUrl()).'" class="font-semibold text-primary-600 hover:underline">Website → Offices</a>.')),
                    Section::make('Offices wording')->compact()->columns(2)->statePath('contactPage')->schema([
                        self::text('officesKicker', 'Small heading above the offices', 40),
                        self::text('officesHeading', 'Heading', 90),
                        self::area('officesIntro', 'Introduction', 300)
                            ->helperText('{offices} is replaced with the office names, e.g. "Noida, Mumbai and Chennai".')
                            ->columnSpanFull(),
                        self::text('otherOffices', 'Leftover office group', 40),
                        self::text('mainOffice', 'Main office badge', 40),
                        self::text('headquarters', 'Headquarters badge', 40),
                        self::text('officeFallback', 'Office badge when no type is set', 40),
                        self::text('callMeta', 'Call label', 30),
                        self::text('officeEmail', 'Office email label', 30),
                        self::text('generalEmail', 'General email label', 40),
                        self::text('businessHours', 'Business hours label', 40),
                        self::text('hoursFallback', 'When hours are missing', 40),
                        self::text('directions', 'Directions button', 40),
                        self::text('callOffice', 'Call this office button', 40),
                    ]),
                ]),

                Tab::make('International clients')->schema([
                    Section::make('Bottom band')->compact()->statePath('contactPage')->schema([
                        self::text('internationalKicker', 'Small heading', 40),
                        self::text('internationalHeading', 'Heading', 90),
                        self::area('internationalText', 'Text', 300),
                        self::text('internationalButton', 'Button', 40),
                    ]),
                ]),

                Tab::make('Search engines')->schema([
                    Section::make('Page title and description')->compact()->statePath('contactPage')->schema([
                        self::text('seoTitle', 'Page title', 70),
                        self::area('seoDescription', 'Meta description', 170),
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
                        Action::make('save')->label('Save Contact Us page')->submit('save')->keyBindings(['mod+s']),
                    ])->sticky(),
                ]),
        ]);
    }

    public function save(): void
    {
        $state = $this->form->getState();
        $page = $state['contactPage'] ?? [];
        if (is_array($page['points'] ?? null)) {
            $page['points'] = array_values($page['points']);
        }

        $setting = Setting::firstOrNew(['key' => 'site']);
        $site = $setting->value ?? [];
        $boxes = $site['contactBoxes'] ?? [];
        $boxes['contactPage'] = [...($boxes['contactPage'] ?? []), ...$page];
        if (is_array($state['form'] ?? null)) {
            $boxes['form'] = [...($boxes['form'] ?? []), ...$state['form']];
        }

        $setting->value = [
            ...$site,
            'contact' => [...($site['contact'] ?? []), ...($state['contact'] ?? [])],
            'leadForm' => [...($site['leadForm'] ?? []), ...($state['leadForm'] ?? [])],
            'contactBoxes' => $boxes,
        ];
        $setting->save();

        Notification::make()->success()->title('Contact Us page saved')->body('The website starts updating in a few seconds.')->send();
    }

    /** @return array<string, mixed> */
    private function current(): array
    {
        $site = Setting::get('site', []);
        $page = ContactBoxes::settings()['contactPage'] ?? [];
        $form = ContactBoxes::settings()['form'] ?? [];
        $lead = $site['leadForm'] ?? [];
        $contact = $site['contact'] ?? [];

        $page['breadcrumb'] = filled($page['breadcrumb'] ?? null) ? $page['breadcrumb'] : 'Contact';
        $page['note'] = filled($page['note'] ?? null) ? $page['note'] : ($contact['responseTime'] ?? '');
        $page['points'] = array_values($page['points'] ?? []);

        return [
            'contactPage' => $page,
            'form' => [
                'optional' => $form['optional'] ?? '(optional)',
                'phonePlaceholder' => $form['phonePlaceholder'] ?? '+91 98xxx xxxxx',
                'emailPlaceholder' => $form['emailPlaceholder'] ?? 'you@company.com',
            ],
            'leadForm' => [
                'contactTitle' => filled($lead['contactTitle'] ?? null) ? $lead['contactTitle'] : (filled($lead['title'] ?? null) ? $lead['title'] : 'Free Expert Assessment'),
                'contactSubtitle' => filled($lead['contactSubtitle'] ?? null) ? $lead['contactSubtitle'] : (filled($lead['subtitle'] ?? null) ? $lead['subtitle'] : 'Takes under a minute. Two quick steps.'),
                'contactButton' => filled($lead['contactButton'] ?? null) ? $lead['contactButton'] : 'Get my free quote',
                'nameLabel' => filled($lead['nameLabel'] ?? null) ? $lead['nameLabel'] : 'Full name',
                'phoneLabel' => filled($lead['phoneLabel'] ?? null) ? $lead['phoneLabel'] : 'Phone / WhatsApp',
                'emailLabel' => filled($lead['emailLabel'] ?? null) ? $lead['emailLabel'] : 'Work email',
                'productLabel' => filled($lead['productLabel'] ?? null) ? $lead['productLabel'] : 'Product',
                'productPlaceholder' => filled($lead['productPlaceholder'] ?? null) ? $lead['productPlaceholder'] : 'Describe your requirement.',
            ],
            'contact' => [
                'phone' => $contact['phone'] ?? '',
                'phoneE164' => $contact['phoneE164'] ?? '',
                'whatsapp' => $contact['whatsapp'] ?? '',
                'email' => $contact['email'] ?? '',
                'hours' => $contact['hours'] ?? '',
                'responseTime' => $contact['responseTime'] ?? '',
            ],
        ];
    }

    private static function text(string $key, string $label, int $max): TextInput
    {
        return TextInput::make($key)->label($label)->maxLength($max);
    }

    private static function area(string $key, string $label, int $max): Textarea
    {
        return Textarea::make($key)->label($label)->rows(2)->maxLength($max);
    }

    private static function list(string $key, string $label, string $add, int $max): Repeater
    {
        return Repeater::make($key)->label($label)
            ->simple(TextInput::make('text')->hiddenLabel()->required()->maxLength(120))
            ->reorderableWithButtons()->maxItems($max)->defaultItems(0)->addActionLabel($add);
    }

    private static function consent(): TextInput
    {
        return self::text('consent', 'Consent tick box', 300)
            ->helperText('Required before sending. The words "Privacy Policy" become a link to the policy.')
            ->rule(fn () => function (string $attribute, mixed $value, \Closure $fail) {
                if (filled($value) && stripos((string) $value, 'privacy policy') === false) {
                    $fail('Keep the words "Privacy Policy" in this text, so visitors can open the policy before they agree.');
                }
            });
    }
}
