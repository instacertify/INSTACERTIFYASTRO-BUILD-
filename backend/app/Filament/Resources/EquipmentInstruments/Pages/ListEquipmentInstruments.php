<?php

namespace App\Filament\Resources\EquipmentInstruments\Pages;

use App\Filament\Actions\EquipmentSectionAction;
use App\Filament\Resources\EquipmentInstruments\EquipmentInstrumentResource;
use Filament\Actions\CreateAction;
use Filament\Resources\Pages\ListRecords;

class ListEquipmentInstruments extends ListRecords
{
    protected static string $resource = EquipmentInstrumentResource::class;

    protected function getHeaderActions(): array
    {
        return [EquipmentSectionAction::make(), CreateAction::make()];
    }
}
