<?php

namespace App\Filament\Resources\EquipmentEnquiries;

use App\Filament\Resources\EquipmentEnquiries\Pages\EditEquipmentEnquiry;
use App\Filament\Resources\EquipmentEnquiries\Pages\ListEquipmentEnquiries;
use App\Models\EquipmentEnquiry;
use BackedEnum;
use Filament\Actions\Action;
use Filament\Actions\EditAction;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\Textarea;
use Filament\Forms\Components\TextInput;
use Filament\Resources\Resource;
use Filament\Schemas\Components\Section;
use Filament\Schemas\Schema;
use Filament\Support\Icons\Heroicon;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Filters\SelectFilter;
use Filament\Tables\Table;
use UnitEnum;

class EquipmentEnquiryResource extends Resource
{
    protected static ?string $model = EquipmentEnquiry::class;

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedInbox;

    protected static string|UnitEnum|null $navigationGroup = 'CRM';

    protected static ?string $navigationLabel = 'Equipment enquiries';

    protected static ?int $navigationSort = 4;

    protected static ?string $recordTitleAttribute = 'name';

    public static function form(Schema $schema): Schema
    {
        return $schema->components([
            Section::make()->columns(2)->schema([
                TextInput::make('uuid')->label('Enquiry ID')->disabled(),
                Select::make('status')->options(EquipmentEnquiry::STATUSES)->required(),
                TextInput::make('name')->disabled(),
                TextInput::make('company')->disabled(),
                TextInput::make('email')->disabled(),
                TextInput::make('phone')->disabled(),
                TextInput::make('product_name')->disabled(),
                TextInput::make('model_number')->disabled(),
                TextInput::make('quantity')->disabled(),
                TextInput::make('country')->disabled(),
                TextInput::make('delivery_location')->disabled(),
                Textarea::make('requirements')->disabled()->columnSpanFull(),
                TextInput::make('attachment_name')->label('Attachment')->disabled()->placeholder('None'),
                Textarea::make('notes')->columnSpanFull(),
            ]),
        ]);
    }

    public static function table(Table $table): Table
    {
        return $table->defaultSort('created_at', 'desc')->columns([
            TextColumn::make('created_at')->dateTime()->sortable(),
            TextColumn::make('name')->searchable(),
            TextColumn::make('product_name')->label('Product')->placeholder('General'),
            TextColumn::make('company')->placeholder('—'),
            TextColumn::make('status')->badge(),
        ])->filters([
            SelectFilter::make('status')->options(EquipmentEnquiry::STATUSES),
        ])->recordActions([EditAction::make()]);
    }

    public static function getPages(): array
    {
        return [
            'index' => ListEquipmentEnquiries::route('/'),
            'edit' => EditEquipmentEnquiry::route('/{record}/edit'),
        ];
    }

    public static function canCreate(): bool
    {
        return false;
    }

    public static function attachmentAction(): Action
    {
        return Action::make('attachment')->label('Open attachment')->icon('heroicon-o-document-arrow-down')->color('gray')
            ->visible(fn (EquipmentEnquiry $record) => filled($record->attachment_path))
            ->url(fn (EquipmentEnquiry $record) => route('filament.admin.equipment-enquiries.attachment', $record), shouldOpenInNewTab: true);
    }
}
