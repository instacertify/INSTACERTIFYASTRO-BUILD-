<?php

namespace App\Filament\Resources\LandingPages\Pages;

use App\Filament\Resources\LandingPages\LandingPageResource;
use App\Models\LandingPage;
use Filament\Actions\Action;
use Filament\Actions\CreateAction;
use Filament\Resources\Pages\ListRecords;

class ListLandingPages extends ListRecords
{
    protected static string $resource = LandingPageResource::class;

    protected ?string $subheading = 'Focused pages for Google Ads: one offer, one form, no menu. Duplicate an existing page to create and edit a landing page for a new category.';

    protected function getHeaderActions(): array
    {
        return [
            Action::make('editWpc')->label('Edit WPC certification page')->color('gray')
                ->url(function (): string {
                    $page = LandingPage::where('path', 'wpc-certification')->first();

                    return $page
                        ? LandingPageResource::getUrl('edit', ['record' => $page])
                        : LandingPageResource::getUrl('create', ['template' => 'wpc']);
                }),
            Action::make('editLm79')->label('Edit LM-79 lighting page')->color('gray')
                ->url(function (): string {
                    $page = LandingPage::where('path', 'lp/lm79-testing')->first();

                    return $page
                        ? LandingPageResource::getUrl('edit', ['record' => $page])
                        : LandingPageResource::getUrl('create', ['template' => 'lm79']);
                }),
            Action::make('editUn38')->label('Edit UN 38.3 battery page')->color('gray')
                ->url(function (): string {
                    $page = LandingPage::where('path', 'lp/un38-3-testing')->first();

                    return $page
                        ? LandingPageResource::getUrl('edit', ['record' => $page])
                        : LandingPageResource::getUrl('create', ['template' => 'un38']);
                }),
            \App\Filament\Components\DuplicateLandingPage::make(true),
            CreateAction::make(),
        ];
    }
}
