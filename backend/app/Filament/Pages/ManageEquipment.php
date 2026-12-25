<?php

namespace App\Filament\Pages;

use App\Support\EquipmentCatalogue;
use BackedEnum;
use Filament\Actions\Action;
use Filament\Forms\Components\Repeater;
use Filament\Forms\Components\TagsInput;
use Filament\Forms\Components\Textarea;
use Filament\Forms\Components\TextInput;
use Filament\Notifications\Notification;
use Filament\Pages\Page;
use Filament\Schemas\Components\Actions;
use Filament\Schemas\Components\EmbeddedSchema;
use Filament\Schemas\Components\Form;
use Filament\Schemas\Components\Section;
use Filament\Schemas\Components\Tabs;
use Filament\Schemas\Components\Tabs\Tab;
use Filament\Schemas\Schema;
use Filament\Support\Icons\Heroicon;
use UnitEnum;

/**
 * @property-read Schema $form
 */
class ManageEquipment extends Page
{
    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedWrenchScrewdriver;

    protected static string|UnitEnum|null $navigationGroup = 'Equipment';

    protected static ?string $navigationLabel = 'Catalogue page';

    protected static ?string $title = 'Equipment catalogue';

    protected static ?string $slug = 'equipment-catalogue';

    protected static ?int $navigationSort = 0;

    /** @var array<string, mixed> */
    public ?array $data = [];

    public static function canAccess(): bool
    {
        return auth()->user()?->canManageContent() ?? false;
    }

    public function getSubheading(): ?string
    {
        return 'Edit the Equipment page wording and the dropdown lists used on instrument forms. Leave a wording field empty to keep the current default.';
    }

    public function mount(): void
    {
        $this->form->fill(EquipmentCatalogue::forForm());
    }

    public function form(Schema $schema): Schema
    {
        return $schema->statePath('data')->components([
            Tabs::make()->persistTabInQueryString()->tabs([
                Tab::make('Page wording')->schema([
                    Section::make('Main equipment page')->columns(2)->schema([
                        TextInput::make('page.kicker')->label('Kicker')->placeholder(EquipmentCatalogue::PAGE_DEFAULTS['kicker']),
                        TextInput::make('page.heading')->label('Heading')->placeholder(EquipmentCatalogue::PAGE_DEFAULTS['heading']),
                        Textarea::make('page.lead')->label('Introduction')->rows(2)->columnSpanFull()->placeholder(EquipmentCatalogue::PAGE_DEFAULTS['lead']),
                        TextInput::make('page.searchHeading')->label('Search heading'),
                        TextInput::make('page.searchCopy')->label('Search introduction'),
                        TextInput::make('page.featuredHeading')->label('Featured heading'),
                        TextInput::make('page.featuredCopy')->label('Featured introduction'),
                        TextInput::make('page.categoriesHeading')->label('Categories heading'),
                        TextInput::make('page.categoriesCopy')->label('Categories introduction'),
                        TextInput::make('page.industriesHeading')->label('Industries heading'),
                        TextInput::make('page.partnerHeading')->label('Partner heading'),
                        Textarea::make('page.partnerCopy')->label('Partner text')->rows(3)->columnSpanFull(),
                        TextInput::make('page.whyHeading')->label('Why choose heading'),
                        TextInput::make('page.quoteHeading')->label('Quote heading'),
                        Textarea::make('page.quoteCopy')->label('Quote introduction')->rows(2)->columnSpanFull(),
                        TextInput::make('page.seoTitle')->label('Page title')->columnSpanFull(),
                        Textarea::make('page.seoDescription')->label('Meta description')->rows(2)->columnSpanFull(),
                    ]),
                    Section::make('Why choose Instacertify')->schema([
                        Repeater::make('page.why')->label('Reasons')->schema([
                            TextInput::make('title')->required(),
                            Textarea::make('text')->rows(2)->required(),
                        ])->columns(2)->reorderable()->itemLabel(fn (array $state) => $state['title'] ?? null),
                    ]),
                    Section::make('Quote and missing equipment')->columns(2)->schema([
                        TextInput::make('page.quotePageHeading')->label('Quote page heading'),
                        Textarea::make('page.quotePageCopy')->label('Quote page introduction')->rows(2)->columnSpanFull(),
                        TextInput::make('page.missingTitle')->label('Missing equipment heading')->columnSpanFull(),
                        Textarea::make('page.missingCopy')->label('Missing equipment text')->rows(2)->columnSpanFull(),
                        TextInput::make('page.missingButton')->label('Missing equipment button'),
                    ]),
                    Section::make('Quote form headings')->columns(2)->schema([
                        TextInput::make('page.quoteProductName')->label('Product name')->placeholder(EquipmentCatalogue::PAGE_DEFAULTS['quoteProductName']),
                        TextInput::make('page.quoteProductModel')->label('Product model')->placeholder(EquipmentCatalogue::PAGE_DEFAULTS['quoteProductModel']),
                        TextInput::make('page.quoteName')->label('Full name')->placeholder(EquipmentCatalogue::PAGE_DEFAULTS['quoteName']),
                        TextInput::make('page.quoteCompany')->label('Company name')->placeholder(EquipmentCatalogue::PAGE_DEFAULTS['quoteCompany']),
                        TextInput::make('page.quoteEmail')->label('Business email')->placeholder(EquipmentCatalogue::PAGE_DEFAULTS['quoteEmail']),
                        TextInput::make('page.quotePhone')->label('Contact number')->placeholder(EquipmentCatalogue::PAGE_DEFAULTS['quotePhone']),
                        TextInput::make('page.quoteCountry')->label('Country')->placeholder(EquipmentCatalogue::PAGE_DEFAULTS['quoteCountry']),
                        TextInput::make('page.quoteLocation')->label('Delivery location')->placeholder(EquipmentCatalogue::PAGE_DEFAULTS['quoteLocation']),
                        TextInput::make('page.quoteQuantity')->label('Required quantity')->placeholder(EquipmentCatalogue::PAGE_DEFAULTS['quoteQuantity']),
                        TextInput::make('page.quoteRequirements')->label('Technical requirements')->placeholder(EquipmentCatalogue::PAGE_DEFAULTS['quoteRequirements']),
                        TextInput::make('page.quoteAttachment')->label('Attachment')->placeholder(EquipmentCatalogue::PAGE_DEFAULTS['quoteAttachment']),
                        TextInput::make('page.quoteButton')->label('Submit button')->placeholder(EquipmentCatalogue::PAGE_DEFAULTS['quoteButton']),
                        TextInput::make('page.quoteDialogKicker')->label('Popup kicker')->placeholder(EquipmentCatalogue::PAGE_DEFAULTS['quoteDialogKicker']),
                        TextInput::make('page.quoteDialogTitle')->label('Popup heading')->placeholder(EquipmentCatalogue::PAGE_DEFAULTS['quoteDialogTitle']),
                    ]),
                ]),
                Tab::make('Dropdown lists')->schema([
                    TagsInput::make('lists.industries')->label('Industries')->helperText('Used on instrument forms, filters and the Industries we serve list.'),
                    TagsInput::make('lists.subcategories')->label('Subcategories'),
                    TagsInput::make('lists.productTypes')->label('Product types'),
                    TagsInput::make('lists.measurementRanges')->label('Measurement ranges'),
                    TagsInput::make('lists.applications')->label('Applications'),
                    TagsInput::make('lists.standards')->label('Applicable standards'),
                    TagsInput::make('lists.calibrationSources')->label('Calibration sources')->helperText('Laboratories or organisations that can appear in Calibrated from.'),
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
                        Action::make('save')->label('Save catalogue')->submit('save')->keyBindings(['mod+s']),
                    ])->sticky(),
                ]),
        ]);
    }

    public function save(): void
    {
        EquipmentCatalogue::saveAdmin($this->form->getState());
        $this->form->fill(EquipmentCatalogue::forForm());

        Notification::make()->success()->title('Equipment catalogue saved')->body('The website starts updating in a few seconds.')->send();
    }
}
