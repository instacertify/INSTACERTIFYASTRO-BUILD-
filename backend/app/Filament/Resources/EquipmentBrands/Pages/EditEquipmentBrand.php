<?php

namespace App\Filament\Resources\EquipmentBrands\Pages;

use App\Filament\Resources\EquipmentBrands\EquipmentBrandResource;
use Filament\Actions\DeleteAction;
use Filament\Resources\Pages\EditRecord;

class EditEquipmentBrand extends EditRecord
{
    protected static string $resource = EquipmentBrandResource::class;

    protected function getHeaderActions(): array
    {
        return [DeleteAction::make()];
    }
}
