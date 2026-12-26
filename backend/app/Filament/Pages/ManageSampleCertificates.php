<?php

namespace App\Filament\Pages;

use App\Filament\Components\ImageUpload;
use App\Models\Setting;
use App\Support\SampleCertificates;
use BackedEnum;
use Filament\Actions\Action;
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
use Filament\Schemas\Components\Section;
use Filament\Schemas\Schema;
use Filament\Support\Icons\Heroicon;
use UnitEnum;

/**
 * @property-read Schema $form
 */
class ManageSampleCertificates extends Page
{
    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedDocumentCheck;

    protected static string|UnitEnum|null $navigationGroup = 'Website';

    protected static ?string $navigationLabel = 'Sample certificates';

    protected static ?string $title = 'Sample certificates';

    protected static ?string $slug = 'sample-certificates';

    protected static ?int $navigationSort = -6;

    /** @var array<string, mixed> */
    public ?array $data = [];

    public static function canAccess(): bool
    {
        return auth()->user()?->canManageContent() ?? false;
    }

    public function getSubheading(): ?string
    {
        return 'Show or hide a sample certificate before the FAQ on certification, testing, compliance and other service pages. Pages that are not listed here do not show one.';
    }

    public function mount(): void
    {
        $this->form->fill(SampleCertificates::settings());
    }

    public function form(Schema $schema): Schema
    {
        return $schema->statePath('data')->components([
            Section::make('Certificate showcase')->schema([
                Repeater::make('items')->label('Pages')
                    ->schema([
                        Select::make('path')->label('Page')->required()->searchable()->distinct()
                            ->options(fn () => SampleCertificates::pageOptions())
                            ->live(),
                        Toggle::make('enabled')->label('Show sample certificate')->default(true)
                            ->helperText('Turn off to hide the showcase. Its text and image stay saved.'),
                        TextInput::make('heading')->label('Heading')->maxLength(120)
                            ->placeholder('Sample certificate for this page')
                            ->helperText('Leave empty to use the page name.'),
                        Textarea::make('description')->label('Description')->rows(3)->maxLength(500)
                            ->helperText('Leave empty to use the default description.'),
                        ImageUpload::make('image', 'sample-certificates')->label('Certificate image')
                            ->imageEditor(false)->imagePreviewHeight('160')->columnSpanFull()
                            ->helperText('Optional. Recommended size: 1200 × 1600 px (portrait) or 1600 × 1200 px (landscape), PNG, JPG or WebP, up to 8 MB. Use an image marked as a sample and remove personal details. Leave empty to show the built-in illustrated sample.'),
                        TextInput::make('imageAlt')->label('Describe the image')->maxLength(160)->columnSpanFull()
                            ->helperText('Used as alt text for an uploaded image.'),
                    ])
                    ->columns(2)
                    ->defaultItems(0)
                    ->reorderable(false)
                    ->collapsible()
                    ->addActionLabel('Add page')
                    ->itemLabel(function (array $state): ?string {
                        if (blank($state['path'] ?? null)) {
                            return null;
                        }

                        return '/'.$state['path'].' · '.(! empty($state['enabled']) ? 'On' : 'Off');
                    }),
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
                        Action::make('save')->label('Save sample certificates')->submit('save')->keyBindings(['mod+s']),
                    ])->sticky(),
                ]),
        ]);
    }

    public function save(): void
    {
        $state = $this->form->getState();
        $items = array_values(array_map(fn (array $item) => [
            'path' => $item['path'],
            'enabled' => (bool) ($item['enabled'] ?? false),
            'heading' => $item['heading'] ?? null,
            'description' => $item['description'] ?? null,
            'image' => $item['image'] ?? null,
            'imageAlt' => $item['imageAlt'] ?? null,
        ], $state['items'] ?? []));

        Setting::updateOrCreate(['key' => SampleCertificates::KEY], ['value' => ['items' => $items]]);

        Notification::make()->success()->title('Sample certificates saved')
            ->body('The website shows the changes after its next build.')->send();
    }
}
