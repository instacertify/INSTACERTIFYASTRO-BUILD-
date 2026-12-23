<?php

namespace App\Filament\Resources\Standards\Pages;

use App\Filament\Concerns\PlacesStandardInLibrary;
use App\Filament\Concerns\PreviewsOnWebsite;
use App\Filament\Resources\Standards\StandardResource;
use Filament\Resources\Pages\CreateRecord;

class CreateStandard extends CreateRecord
{
    use PlacesStandardInLibrary, PreviewsOnWebsite;

    protected static string $resource = StandardResource::class;

    protected function getHeaderActions(): array
    {
        return [$this->previewAction()];
    }

    protected function mutateFormDataBeforeCreate(array $data): array
    {
        $this->complianceBefore = ['status' => null];

        return $this->stampRegulationOntoProducts($data);
    }

    protected function afterCreate(): void
    {
        $this->complianceBefore = [
            'products' => null,
            'status' => null,
            'from' => null,
            'since' => null,
            'category' => null,
            'scheme' => null,
            'locked' => false,
        ];
        $this->placeStandardInLibrary();
    }
}
