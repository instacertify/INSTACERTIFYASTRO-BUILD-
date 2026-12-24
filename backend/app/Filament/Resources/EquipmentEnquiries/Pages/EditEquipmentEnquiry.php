<?php

namespace App\Filament\Resources\EquipmentEnquiries\Pages;

use App\Filament\Resources\EquipmentEnquiries\EquipmentEnquiryResource;
use Filament\Resources\Pages\EditRecord;

class EditEquipmentEnquiry extends EditRecord
{
    protected static string $resource = EquipmentEnquiryResource::class;

    protected function getHeaderActions(): array
    {
        return [
            EquipmentEnquiryResource::attachmentAction()->color('primary'),
        ];
    }
}
