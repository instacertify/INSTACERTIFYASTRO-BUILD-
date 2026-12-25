<?php

namespace App\Filament\Resources\EquipmentCategories;

use App\Filament\Components\ImageUpload;
use App\Filament\Components\SeoSection;
use App\Filament\Resources\EquipmentCategories\Pages\CreateEquipmentCategory;
use App\Filament\Resources\EquipmentCategories\Pages\EditEquipmentCategory;
use App\Filament\Resources\EquipmentCategories\Pages\ListEquipmentCategories;
use App\Models\EquipmentCategory;
use BackedEnum;
use Filament\Actions\Action;
use Filament\Actions\EditAction;
use Filament\Forms\Components\Textarea;
use Filament\Forms\Components\TextInput;
use Filament\Forms\Components\ToggleButtons;
use Filament\Resources\Resource;
use Filament\Schemas\Components\Section;
use Filament\Schemas\Schema;
use Filament\Support\Icons\Heroicon;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Table;
use Illuminate\Support\Str;
use UnitEnum;

class EquipmentCategoryResource extends Resource
{
    protected static ?string $model = EquipmentCategory::class;

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedSquares2x2;

    protected static string|UnitEnum|null $navigationGroup = 'Equipment';

    protected static ?string $navigationLabel = 'Categories';

    protected static ?int $navigationSort = 1;

    protected static ?string $recordTitleAttribute = 'name';

    public static function form(Schema $schema): Schema
    {
        return $schema->columns(2)->components([
            Section::make()->columnSpanFull()->columns(2)->schema([
                TextInput::make('name')->required()->live(onBlur: true)
                    ->afterStateUpdated(fn ($state, callable $set, string $operation) => $operation === 'create' ? $set('slug', Str::slug((string) $state)) : null),
                TextInput::make('slug')->required()->unique(ignoreRecord: true)->prefix('instacertify.com/equipment/'),
                TextInput::make('heading')->label('Homepage heading')->maxLength(190)->columnSpanFull()
                    ->helperText('Shown as the main heading on this category page. Leave empty to use the category name.'),
                Textarea::make('summary')->rows(2)->columnSpanFull()
                    ->helperText('Short text used on category cards and as the fallback introduction.'),
                Textarea::make('intro')->rows(4)->columnSpanFull()
                    ->helperText('Main introduction on this category homepage.'),
                ImageUpload::make('image', 'equipment/categories')->label('Homepage image')
                    ->helperText('Photo on this category homepage and in the category list. Leave empty to use the catalogue hero or an instrument photo.'),
                TextInput::make('image_alt')->label('Image description'),
                TextInput::make('sort')->numeric()->default(0),
                ToggleButtons::make('status')->options(['published' => 'Published', 'draft' => 'Unpublished'])->inline()->default('published')->required()
                    ->helperText('Unpublished category pages are hidden from the website.'),
            ]),
            SeoSection::make(reviewer: false),
        ]);
    }

    public static function table(Table $table): Table
    {
        return $table->defaultSort('sort')->columns([
            TextColumn::make('name')->searchable()->sortable(),
            TextColumn::make('slug'),
            TextColumn::make('instruments_count')->counts('instruments')->label('Instruments'),
            TextColumn::make('status')->badge()
                ->formatStateUsing(fn (string $state) => $state === 'published' ? 'Published' : 'Unpublished')
                ->color(fn (string $state) => $state === 'published' ? 'success' : 'gray'),
            TextColumn::make('sort')->sortable(),
        ])->recordActions([
            Action::make('unpublish')->label('Unpublish')->icon('heroicon-o-eye-slash')->color('danger')
                ->visible(fn (EquipmentCategory $record) => $record->status === 'published')
                ->requiresConfirmation()
                ->action(fn (EquipmentCategory $record) => $record->update(['status' => 'draft'])),
            Action::make('publish')->label('Publish')->icon('heroicon-o-eye')->color('success')
                ->visible(fn (EquipmentCategory $record) => $record->status !== 'published')
                ->action(fn (EquipmentCategory $record) => $record->update(['status' => 'published'])),
            EditAction::make(),
        ]);
    }

    public static function getPages(): array
    {
        return [
            'index' => ListEquipmentCategories::route('/'),
            'create' => CreateEquipmentCategory::route('/create'),
            'edit' => EditEquipmentCategory::route('/{record}/edit'),
        ];
    }
}
