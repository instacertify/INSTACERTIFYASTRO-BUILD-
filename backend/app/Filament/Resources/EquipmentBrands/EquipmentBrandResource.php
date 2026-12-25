<?php

namespace App\Filament\Resources\EquipmentBrands;

use App\Filament\Components\ImageUpload;
use App\Filament\Resources\EquipmentBrands\Pages\CreateEquipmentBrand;
use App\Filament\Resources\EquipmentBrands\Pages\EditEquipmentBrand;
use App\Filament\Resources\EquipmentBrands\Pages\ListEquipmentBrands;
use App\Models\EquipmentBrand;
use BackedEnum;
use Filament\Actions\EditAction;
use Filament\Forms\Components\TextInput;
use Filament\Forms\Components\Toggle;
use Filament\Resources\Resource;
use Filament\Schemas\Components\Section;
use Filament\Schemas\Schema;
use Filament\Support\Icons\Heroicon;
use Filament\Tables\Columns\IconColumn;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Table;
use Illuminate\Support\Str;
use UnitEnum;

class EquipmentBrandResource extends Resource
{
    protected static ?string $model = EquipmentBrand::class;

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedTag;

    protected static string|UnitEnum|null $navigationGroup = 'Equipment';

    protected static ?string $navigationLabel = 'Brands';

    protected static ?int $navigationSort = 2;

    protected static ?string $recordTitleAttribute = 'name';

    public static function form(Schema $schema): Schema
    {
        return $schema->components([
            Section::make()->columns(2)->schema([
                TextInput::make('name')->required()->live(onBlur: true)
                    ->afterStateUpdated(fn ($state, callable $set, string $operation) => $operation === 'create' ? $set('slug', Str::slug((string) $state)) : null),
                TextInput::make('slug')->required()->unique(ignoreRecord: true),
                ImageUpload::logo('logo', 'equipment/brands')->label('Logo'),
                TextInput::make('website')->url(),
                Toggle::make('authorised')->label('Authorised to show on the website')
                    ->helperText('Only authorised brands appear on the public Equipment pages.'),
                Toggle::make('is_published')->label('Published')->default(true),
                TextInput::make('sort')->numeric()->default(0),
            ]),
        ]);
    }

    public static function table(Table $table): Table
    {
        return $table->defaultSort('sort')->columns([
            TextColumn::make('name')->searchable(),
            IconColumn::make('authorised')->boolean(),
            IconColumn::make('is_published')->boolean()->label('Published'),
            TextColumn::make('sort'),
        ])->recordActions([EditAction::make()]);
    }

    public static function getPages(): array
    {
        return [
            'index' => ListEquipmentBrands::route('/'),
            'create' => CreateEquipmentBrand::route('/create'),
            'edit' => EditEquipmentBrand::route('/{record}/edit'),
        ];
    }
}
