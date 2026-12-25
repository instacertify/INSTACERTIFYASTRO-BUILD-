<?php

namespace App\Filament\Resources\EquipmentBrands\Pages;

use App\Filament\Actions\EquipmentSectionAction;
use App\Filament\Resources\EquipmentBrands\EquipmentBrandResource;
use Filament\Actions\CreateAction;
use Filament\Resources\Pages\ListRecords;

class ListEquipmentBrands extends ListRecords
{
    protected static string $resource = EquipmentBrandResource::class;

    protected function getHeaderActions(): array
    {
        return [EquipmentSectionAction::make(), CreateAction::make()];
    }
}
