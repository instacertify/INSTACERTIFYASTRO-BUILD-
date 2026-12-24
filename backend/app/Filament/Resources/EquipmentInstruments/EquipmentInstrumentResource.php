<?php

namespace App\Filament\Resources\EquipmentInstruments;

use App\Filament\Components\ImageUpload;
use App\Filament\Components\SeoSection;
use App\Filament\Components\WordEditor;
use App\Filament\Resources\EquipmentInstruments\Pages\CreateEquipmentInstrument;
use App\Filament\Resources\EquipmentInstruments\Pages\EditEquipmentInstrument;
use App\Filament\Resources\EquipmentInstruments\Pages\ListEquipmentInstruments;
use App\Models\EquipmentInstrument;
use App\Support\EquipmentCatalogue;
use BackedEnum;
use Filament\Actions\Action;
use Filament\Actions\BulkAction;
use Filament\Actions\BulkActionGroup;
use Filament\Actions\EditAction;
use Filament\Forms\Components\DatePicker;
use Filament\Forms\Components\FileUpload;
use Filament\Forms\Components\Repeater;
use Filament\Forms\Components\RichEditor;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\TagsInput;
use Filament\Forms\Components\Textarea;
use Filament\Forms\Components\TextInput;
use Filament\Forms\Components\Toggle;
use Filament\Forms\Components\ToggleButtons;
use Filament\Resources\Resource;
use Filament\Schemas\Components\Section;
use Filament\Schemas\Components\Utilities\Get;
use Filament\Schemas\Schema;
use Filament\Support\Icons\Heroicon;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Columns\ToggleColumn;
use Filament\Tables\Filters\SelectFilter;
use Filament\Tables\Filters\TernaryFilter;
use Filament\Tables\Table;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;
use UnitEnum;

class EquipmentInstrumentResource extends Resource
{
    protected static ?string $model = EquipmentInstrument::class;

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedWrenchScrewdriver;

    protected static string|UnitEnum|null $navigationGroup = 'Equipment';

    protected static ?string $navigationLabel = 'Instruments';

    protected static ?string $modelLabel = 'instrument';

    protected static ?int $navigationSort = 3;

    protected static ?string $recordTitleAttribute = 'name';

    public static function form(Schema $schema): Schema
    {
        return $schema->columns(3)->components([
            Section::make('Public information')->columnSpan(2)->columns(2)->schema([
                TextInput::make('name')->required()->live(onBlur: true)
                    ->afterStateUpdated(fn ($state, callable $set, string $operation) => $operation === 'create' ? $set('slug', Str::slug((string) $state)) : null),
                TextInput::make('slug')->required(),
                Select::make('equipment_category_id')->label('Category')->relationship('category', 'name')->required()->searchable()->preload(),
                Select::make('equipment_brand_id')->label('Brand')->relationship('brand', 'name')->searchable()->preload(),
                TextInput::make('manufacturer'),
                TextInput::make('model_number')->label('Model number'),
                self::optionSelect('subcategory', 'Subcategory', 'subcategories'),
                self::optionSelect('product_type', 'Product type', 'productTypes'),
                self::optionSelect('measurement_range', 'Measurement range', 'measurementRanges'),
                self::optionSelect('industries', 'Industry tags', 'industries')
                    ->multiple()
                    ->helperText('Choose from the list or add a new industry. Visitors can filter by these tags.')
                    ->columnSpanFull(),
                Textarea::make('summary')->rows(2)->columnSpanFull(),
                WordEditor::article(ImageUpload::inEditor(RichEditor::make('description'), 'equipment/inline'), media: true)->columnSpanFull(),
                TagsInput::make('features')->columnSpanFull(),
                Repeater::make('specifications')->columnSpanFull()->schema([
                    TextInput::make('parameter')->required(),
                    TextInput::make('value')->required(),
                ])->columns(2)->helperText('Add only verified manufacturer specifications.'),
                self::optionSelect('applications', 'Applications', 'applications')
                    ->multiple()
                    ->helperText('Choose from the list or add a new application.')
                    ->columnSpanFull(),
                self::optionSelect('standards', 'Applicable standards', 'standards')
                    ->multiple()
                    ->helperText('Only verified IS, ISO, IEC or ASTM references. Choose from the list or add a new standard.')
                    ->columnSpanFull(),
                ImageUpload::make('main_image', 'equipment/instruments')
                    ->label('Main image')
                    ->helperText('This is the main photo on the instrument page. Replace it here to change the image.')
                    ->columnSpanFull(),
                TextInput::make('image_alt')->label('Main image description')->maxLength(190)->columnSpanFull(),
                ImageUpload::make('gallery_images', 'equipment/instruments')
                    ->label('More images')
                    ->multiple()
                    ->reorderable()
                    ->helperText('Optional extra photos. Visitors can switch these on the instrument page.')
                    ->columnSpanFull(),
                Repeater::make('documents')->columnSpanFull()->schema([
                    TextInput::make('label')->placeholder('Datasheet'),
                    FileUpload::make('path')->acceptedFileTypes(['application/pdf'])
                        ->disk(config('instacertify.media_disk'))->directory('equipment/documents')->visibility('public'),
                ])->helperText('Only uploaded, approved documents appear on the website.'),
            ]),
            Section::make('Calibration')->columnSpanFull()->columns(2)->schema([
                Select::make('calibration_status')
                    ->label('Calibration status')
                    ->options(EquipmentInstrument::CALIBRATION)
                    ->live()
                    ->helperText('Leave empty until the calibration status has been verified. This is shown on the instrument page.'),
                self::optionSelect('calibration_source', 'Calibrated from', 'calibrationSources')
                    ->visible(fn (Get $get) => $get('calibration_status') === 'calibrated')
                    ->helperText('Choose a saved source or add the laboratory or organisation that calibrated the instrument. Enter only a verified source.'),
                DatePicker::make('calibration_date')
                    ->label('Calibration date')
                    ->visible(fn (Get $get) => $get('calibration_status') === 'calibrated'),
                Textarea::make('calibration_details')
                    ->label('Calibration details')
                    ->rows(3)
                    ->columnSpanFull()
                    ->helperText('Certificate number, due date or other verified notes. Do not add unverified claims.'),
            ]),
            Section::make('Related instruments')->columnSpanFull()->schema([
                Select::make('related_ids')
                    ->label('Mark related instruments')
                    ->multiple()
                    ->searchable()
                    ->preload()
                    ->options(fn (?EquipmentInstrument $record) => EquipmentInstrument::query()
                        ->when($record?->id, fn ($query, $id) => $query->whereKeyNot($id))
                        ->orderBy('name')
                        ->pluck('name', 'id'))
                    ->helperText('These instruments are showcased on this instrument page. Leave empty to show other instruments from the same category.'),
            ]),
            Section::make('Publishing')->columnSpan(1)->schema([
                ToggleButtons::make('status')->options(['published' => 'Published', 'draft' => 'Unpublished'])->inline()->default('draft')->required()
                    ->helperText('Unpublished instrument pages are hidden from the website.'),
                Select::make('availability')->options(EquipmentInstrument::AVAILABILITY)
                    ->helperText('Leave empty until the status has been verified.'),
                Toggle::make('featured')
                    ->label('Feature this instrument')
                    ->helperText('Featured instruments appear on the equipment list pages, category pages and instrument pages.'),
            ]),
            Section::make('Internal only')->columnSpanFull()->collapsed()
                ->description('Never shown on the website, public API or search.')
                ->visible(fn () => auth()->user()?->isAdmin() ?? false)
                ->columns(2)
                ->statePath('internal')
                ->schema([
                    TextInput::make('supplier_name'),
                    TextInput::make('supplier_country'),
                    TextInput::make('supplier_sku'),
                    TextInput::make('supplier_contact'),
                    TextInput::make('purchase_cost'),
                    TextInput::make('selling_price'),
                    TextInput::make('target_margin'),
                    TextInput::make('moq')->label('Minimum order quantity'),
                    TextInput::make('procurement_time'),
                    TextInput::make('shipping_method'),
                    TextInput::make('import_charges'),
                    TextInput::make('customs_logistics'),
                    TextInput::make('warranty'),
                    FileUpload::make('supplier_documents')->multiple()
                        ->disk('local')->directory('equipment-internal')->visibility('private'),
                ]),
            SeoSection::make(reviewer: false),
        ]);
    }

    public static function table(Table $table): Table
    {
        return $table->defaultSort('name')->columns([
            TextColumn::make('name')->searchable()->sortable(),
            TextColumn::make('category.name')->label('Category'),
            TextColumn::make('brand.name')->label('Brand')->placeholder('—'),
            TextColumn::make('model_number')->label('Model')->placeholder('—'),
            TextColumn::make('industries')->label('Industries')->badge()->placeholder('—')->toggleable(),
            TextColumn::make('related_ids')->label('Related')->formatStateUsing(fn ($state) => is_array($state) ? (string) count($state) : '0')->toggleable(),
            TextColumn::make('calibration_status')->label('Calibration')
                ->formatStateUsing(fn (?string $state) => $state ? (EquipmentInstrument::CALIBRATION[$state] ?? $state) : '—')
                ->placeholder('—')
                ->toggleable(),
            ToggleColumn::make('featured')->label('Featured'),
            TextColumn::make('status')->badge()
                ->formatStateUsing(fn (string $state) => $state === 'published' ? 'Published' : 'Unpublished')
                ->color(fn (string $state) => $state === 'published' ? 'success' : 'gray'),
        ])->filters([
            SelectFilter::make('equipment_category_id')->label('Category')->relationship('category', 'name'),
            SelectFilter::make('status')->options(['published' => 'Published', 'draft' => 'Unpublished']),
            TernaryFilter::make('featured')->label('Featured'),
            SelectFilter::make('calibration_status')->label('Calibration')->options(EquipmentInstrument::CALIBRATION),
            SelectFilter::make('availability')->label('Availability')->options(EquipmentInstrument::AVAILABILITY),
            SelectFilter::make('industries')->label('Industry')
                ->options(fn () => EquipmentCatalogue::choices('industries'))
                ->query(fn ($query, array $data) => $query->when(
                    $data['value'] ?? null,
                    fn ($query, string $industry) => $query->where(function ($query) use ($industry) {
                        $query->whereJsonContains('industries', $industry)->orWhere('industry', $industry);
                    })
                )),
        ])->recordActions([
            Action::make('unpublish')->label('Unpublish')->icon('heroicon-o-eye-slash')->color('danger')
                ->visible(fn (EquipmentInstrument $record) => $record->status === 'published')
                ->requiresConfirmation()
                ->action(fn (EquipmentInstrument $record) => $record->update(['status' => 'draft'])),
            Action::make('publish')->label('Publish')->icon('heroicon-o-eye')->color('success')
                ->visible(fn (EquipmentInstrument $record) => $record->status !== 'published')
                ->action(fn (EquipmentInstrument $record) => $record->update(['status' => 'published'])),
            Action::make('feature')->label('Feature')->icon('heroicon-o-star')->color('warning')
                ->visible(fn (EquipmentInstrument $record) => ! $record->featured)
                ->action(fn (EquipmentInstrument $record) => $record->update(['featured' => true])),
            Action::make('unfeature')->label('Unfeature')->icon('heroicon-o-star')->color('gray')
                ->visible(fn (EquipmentInstrument $record) => (bool) $record->featured)
                ->action(fn (EquipmentInstrument $record) => $record->update(['featured' => false])),
            EditAction::make(),
        ])->toolbarActions([
            BulkActionGroup::make([
                BulkAction::make('publish')->icon('heroicon-o-check-circle')->requiresConfirmation()
                    ->action(fn (Collection $records) => $records->each->update(['status' => 'published'])),
                BulkAction::make('unpublish')->icon('heroicon-o-eye-slash')->requiresConfirmation()
                    ->action(fn (Collection $records) => $records->each->update(['status' => 'draft'])),
                BulkAction::make('feature')->icon('heroicon-o-star')->requiresConfirmation()
                    ->action(fn (Collection $records) => $records->each->update(['featured' => true])),
                BulkAction::make('unfeature')->icon('heroicon-o-star')->requiresConfirmation()
                    ->action(fn (Collection $records) => $records->each->update(['featured' => false])),
            ]),
        ]);
    }

    /** @param  array<string, mixed>  $data */
    public static function splitImages(array $data): array
    {
        $images = self::imagePaths($data['images'] ?? []);
        $data['main_image'] = $images[0] ?? null;
        $data['gallery_images'] = array_slice($images, 1);

        return $data;
    }

    /**
     * @param  array<string, mixed>  $data
     * @param  array<string, mixed>  $state
     */
    public static function joinImages(array $data, array $state = []): array
    {
        $data['images'] = [
            ...self::imagePaths($state['main_image'] ?? $data['main_image'] ?? null),
            ...self::imagePaths($state['gallery_images'] ?? $data['gallery_images'] ?? []),
        ];
        unset($data['main_image'], $data['gallery_images']);
        $data['industries'] = self::imagePaths($state['industries'] ?? $data['industries'] ?? []);
        $data['industry'] = $data['industries'][0] ?? null;
        $data['related_ids'] = collect($state['related_ids'] ?? $data['related_ids'] ?? [])
            ->map(fn ($id) => (int) $id)
            ->filter()
            ->unique()
            ->values()
            ->all();
        $data['applications'] = self::imagePaths($state['applications'] ?? $data['applications'] ?? []);
        $data['standards'] = self::imagePaths($state['standards'] ?? $data['standards'] ?? []);

        EquipmentCatalogue::remember('industries', $data['industries'] ?? []);
        EquipmentCatalogue::remember('subcategories', $data['subcategory'] ?? null);
        EquipmentCatalogue::remember('productTypes', $data['product_type'] ?? null);
        EquipmentCatalogue::remember('measurementRanges', $data['measurement_range'] ?? null);
        EquipmentCatalogue::remember('applications', $data['applications'] ?? []);
        EquipmentCatalogue::remember('standards', $data['standards'] ?? []);
        EquipmentCatalogue::remember('calibrationSources', $data['calibration_source'] ?? null);

        return $data;
    }

    private static function optionSelect(string $name, string $label, string $list): Select
    {
        return Select::make($name)
            ->label($label)
            ->searchable()
            ->preload()
            ->native(false)
            ->options(fn () => EquipmentCatalogue::choices($list))
            ->createOptionForm([
                TextInput::make('value')->label($label)->required()->maxLength(190),
            ])
            ->createOptionUsing(function (array $data) use ($list) {
                $value = trim((string) ($data['value'] ?? ''));
                EquipmentCatalogue::remember($list, $value);

                return $value;
            });
    }

    /** @param  array<string, mixed>  $data */
    public static function splitIndustries(array $data): array
    {
        $tags = self::imagePaths($data['industries'] ?? []);
        if ($tags === [] && filled($data['industry'] ?? null)) {
            $tags = [(string) $data['industry']];
        }
        $data['industries'] = $tags;

        return $data;
    }

    /** @return list<string> */
    public static function imagePaths(mixed $value): array
    {
        if (blank($value)) {
            return [];
        }

        $items = is_array($value) ? $value : [$value];

        return array_values(array_filter(array_map(function ($item) {
            if (is_string($item) && $item !== '') {
                return $item;
            }

            return is_array($item) ? ($item['path'] ?? null) : null;
        }, $items)));
    }

    public static function getPages(): array
    {
        return [
            'index' => ListEquipmentInstruments::route('/'),
            'create' => CreateEquipmentInstrument::route('/create'),
            'edit' => EditEquipmentInstrument::route('/{record}/edit'),
        ];
    }
}
