<?php

namespace App\Filament\Pages;

use App\Filament\Components\IconPicker;
use App\Filament\Components\ImageUpload;
use App\Filament\Resources\LandingPages\LandingPageResource;
use App\Filament\Resources\Services\ServiceResource;
use App\Models\Setting;
use App\Support\HeroDesign;
use App\Support\PageCopy;
use BackedEnum;
use Filament\Actions\Action;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\TextInput;
use Filament\Forms\Components\Toggle;
use Filament\Notifications\Notification;
use Filament\Pages\Page;
use Filament\Schemas\Components\Actions;
use Filament\Schemas\Components\EmbeddedSchema;
use Filament\Schemas\Components\Form;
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
class ManageHeroDesign extends Page
{
    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedSparkles;

    protected static string|UnitEnum|null $navigationGroup = 'Website';

    protected static ?string $navigationLabel = 'Hero & service pages';

    protected static ?string $title = 'Hero & service pages';

    protected static ?string $slug = 'hero-design';

    protected static ?int $navigationSort = -7;

    /** @var array<string, mixed> */
    public ?array $data = [];

    public static function canAccess(): bool
    {
        return auth()->user()?->canManageContent() ?? false;
    }

    public function getSubheading(): ?string
    {
        return 'Set the design once for the whole website. Each service and landing page can change these settings for itself.';
    }

    public function mount(): void
    {
        $settings = HeroDesign::settings();
        $this->form->fill([
            ...$settings,
            'background' => $settings['background'] ?? 'waves',
            'landingPhoto' => $settings['landingPhoto'] ?? 'auto',
            'summaryVisible' => $settings['summaryVisible'] ?? true,
        ]);
    }

    public function form(Schema $schema): Schema
    {
        $link = fn (string $url, string $label) => '<a href="'.e($url).'" class="font-medium text-primary-600 underline">'.e($label).'</a>';
        $copy = PageCopy::settings()['service'] ?? [];

        return $schema->statePath('data')->components([
            Tabs::make()->persistTabInQueryString()->tabs([
                Tab::make('Hero background')->icon('heroicon-o-photo')->schema([
                    Section::make('Background across the website')
                        ->description('Applies to the homepage, service pages, industry pages, articles and landing pages. The text, photos and forms on each page stay where they are.')
                        ->schema([
                            Select::make('background')->label('Background')->options(HeroDesign::BACKGROUNDS)
                                ->default('waves')->required()->selectablePlaceholder(false),
                            Select::make('landingPhoto')->label('Photos on ad landing pages')
                                ->options(HeroDesign::LANDING_PHOTOS)->default('auto')->required()->selectablePlaceholder(false)
                                ->helperText('Used when a landing page does not choose its own display. A faint background keeps the white design and the page layout.'),
                        ]),
                    Section::make('Edit the text and photos of a page')->schema([
                        Text::make(new HtmlString(
                            $link(ManageHomePage::getUrl(), 'Home page').' · '.
                            $link(ServiceResource::getUrl(), 'Services').' · '.
                            $link(LandingPageResource::getUrl(), 'Landing pages').' · '.
                            $link(ManageContactPage::getUrl(), 'Contact page')
                        )),
                        Text::make('Open a service and choose Hero to edit its headline, introduction, steps and icons. Open a landing page and choose 1. Top of page.'),
                    ]),
                ]),
                Tab::make('Service pages')->icon('heroicon-o-document-check')->schema([
                    Section::make('Hero steps')->columns(2)
                        ->description('The steps shown at the top of certification, testing and registration pages. Leave a field empty to use the built-in default. A service can set its own text and icons under Hero.')
                        ->schema([
                            TextInput::make('linkLabel')->label('Link to the process section')->maxLength(40)
                                ->placeholder(fn () => $copy['eachStep'] ?? 'Each step explained')->columnSpanFull(),
                            IconPicker::make('linkIcon')->label('Link icon')->placeholder('Default arrow'),
                            ImageUpload::icon('linkIconImage', 'icons/services')->label('Or upload a link icon'),
                            IconPicker::make('durationIcon')->label('Duration icon')->placeholder('Default clock'),
                            ImageUpload::icon('durationIconImage', 'icons/services')->label('Or upload a duration icon'),
                            Text::make(new HtmlString('Services without their own steps use the shared steps in '.$link(ManageHomePage::getUrl(), 'Website → Home page → How it works &amp; why us').'.'))->columnSpanFull(),
                        ]),
                    Section::make('Product tables')->columns(2)
                        ->description('Long product tables show the first rows and a Show more button. BIS CRS, BIS ISI and BEE pages link to their matching standards list; other pages reveal the remaining rows.')
                        ->schema([
                            TextInput::make('productsLimit')->label('Rows shown at first')->numeric()->integer()->minValue(1)->maxValue(100)
                                ->placeholder('6'),
                            TextInput::make('productsMoreLabel')->label('Show more button text')->maxLength(50)
                                ->placeholder('Show more products'),
                        ]),
                    Section::make('Section navigation and certificates')->schema([
                        Text::make(new HtmlString(
                            'Rename the section navigation for every service under '.$link(ManagePageCopy::getUrl(), 'Website → Page wording → Service pages').'. '.
                            'Manage sample certificates for several pages under '.$link(ManageSampleCertificates::getUrl(), 'Website → Sample certificates').', or open a service and choose Sample certificate.'
                        )),
                    ]),
                ]),
                Tab::make('Standards summary')->icon('heroicon-o-chart-bar')->schema([
                    Section::make('Statistics at the top of standards pages')
                        ->description('The numbers are counted automatically from the published standards. Here you can change the labels and icons.')
                        ->schema([
                            Toggle::make('summaryVisible')->label('Show the statistics')->default(true),
                            ...collect(HeroDesign::SUMMARY)->map(fn (string $label, string $key) => Section::make($label)
                                ->statePath("summary.{$key}")->compact()->columns(3)->schema([
                                    TextInput::make('label')->label('Label')->maxLength(40)->placeholder($label),
                                    IconPicker::make()->placeholder('Default icon')->helperText(null),
                                    ImageUpload::icon('iconImage', 'icons/standards'),
                                ]))->values()->all(),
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
                        Action::make('save')->label('Save hero & service pages')->submit('save')->keyBindings(['mod+s']),
                    ])->sticky(),
                ]),
        ]);
    }

    public function save(): void
    {
        $state = $this->form->getState();
        if (isset($state['productsLimit']) && $state['productsLimit'] !== '') {
            $state['productsLimit'] = (int) $state['productsLimit'];
        }
        Setting::updateOrCreate(
            ['key' => HeroDesign::KEY],
            ['value' => array_replace(HeroDesign::settings(), $state)],
        );

        Notification::make()->success()->title('Hero & service pages saved')
            ->body('The website shows the changes after its next build.')->send();
    }
}
