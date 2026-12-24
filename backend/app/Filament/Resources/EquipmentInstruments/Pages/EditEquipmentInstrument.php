<?php

namespace App\Filament\Resources\EquipmentInstruments\Pages;

use App\Filament\Actions\EquipmentSectionAction;
use App\Filament\Resources\EquipmentInstruments\EquipmentInstrumentResource;
use Filament\Actions\Action;
use Filament\Actions\DeleteAction;
use Filament\Resources\Pages\EditRecord;

class EditEquipmentInstrument extends EditRecord
{
    protected static string $resource = EquipmentInstrumentResource::class;

    protected function mutateFormDataBeforeFill(array $data): array
    {
        return EquipmentInstrumentResource::splitIndustries(EquipmentInstrumentResource::splitImages($data));
    }

    protected function mutateFormDataBeforeSave(array $data): array
    {
        return EquipmentInstrumentResource::joinImages($data, $this->data);
    }

    protected function getHeaderActions(): array
    {
        return [
            Action::make('unpublish')->label('Unpublish page')->icon('heroicon-o-eye-slash')->color('danger')
                ->visible(fn () => $this->record->status === 'published')
                ->requiresConfirmation()
                ->action(function (): void {
                    $this->record->update(['status' => 'draft']);
                    $this->refreshFormData(['status']);
                }),
            Action::make('publish')->label('Publish page')->icon('heroicon-o-eye')->color('success')
                ->visible(fn () => $this->record->status !== 'published')
                ->action(function (): void {
                    $this->record->update(['status' => 'published']);
                    $this->refreshFormData(['status']);
                }),
            EquipmentSectionAction::make(),
            DeleteAction::make(),
        ];
    }
}
