<?php

namespace App\Filament\Resources\Services\Pages;

use App\Filament\Resources\Services\ServiceResource;
use Filament\Actions\CreateAction;
use Filament\Resources\Pages\ListRecords;

class ListServices extends ListRecords
{
    protected static string $resource = ServiceResource::class;

    protected function getHeaderActions(): array
    {
        return [
            \Filament\Actions\Action::make('heroDesign')->label('Shared hero & service settings')
                ->icon('heroicon-o-sparkles')->color('gray')
                ->url(\App\Filament\Pages\ManageHeroDesign::getUrl())
                ->visible(fn () => \App\Filament\Pages\ManageHeroDesign::canAccess()),
            CreateAction::make(),
        ];
    }
}
