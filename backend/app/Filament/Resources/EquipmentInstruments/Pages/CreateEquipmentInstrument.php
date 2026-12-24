<?php

namespace App\Filament\Resources\EquipmentInstruments\Pages;

use App\Filament\Resources\EquipmentInstruments\EquipmentInstrumentResource;
use Filament\Resources\Pages\CreateRecord;

class CreateEquipmentInstrument extends CreateRecord
{
    protected static string $resource = EquipmentInstrumentResource::class;

    protected function mutateFormDataBeforeCreate(array $data): array
    {
        return EquipmentInstrumentResource::joinImages($data, $this->data);
    }
}
