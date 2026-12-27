<?php

namespace App\Filament\Resources\LandingPages\Pages;

use App\Filament\Concerns\PreviewsOnWebsite;
use App\Filament\Resources\LandingPages\LandingPageResource;
use App\Support\LandingLayout;
use Filament\Actions\Action;
use Filament\Actions\DeleteAction;
use Filament\Resources\Pages\EditRecord;

class EditLandingPage extends EditRecord
{
    use PreviewsOnWebsite;
    use \App\Filament\Concerns\ManagesLandingVisibility;

    protected static string $resource = LandingPageResource::class;

    protected function getHeaderActions(): array
    {
        return [
            $this->previewAction(),
            \App\Filament\Components\DuplicateLandingPage::make()->record($this->getRecord()),
            Action::make('view')->label('View on site')->icon('heroicon-o-arrow-top-right-on-square')->color('gray')
                ->url(fn () => rtrim(config('instacertify.frontend_url'), '/').$this->record->url(), shouldOpenInNewTab: true),
            DeleteAction::make(),
        ];
    }

    protected function mutateFormDataBeforeFill(array $data): array
    {
        $data['content'] ??= [];
        $path = $data['path'] ?? null;
        $data['content'] = \App\Support\LandingEdits::fillDefaults($data['content']);
        $data['content'] = \App\Support\LandingExtraSections::migrate($data['content'], $path);
        $legacy = \App\Support\LandingDedicatedContent::legacyFields($path, $data['content']);
        if ($legacy) {
            $data['content']['experience']['edited_fields'] = \App\Support\LandingDedicatedContent::effectiveFields($path, $data['content']);
        }
        $data['content']['layout'] = LandingLayout::forForm($data['content'], $path);
        if (isset($data['content']['related']['keywords'])) {
            $data['content']['related']['keywords'] = LandingLayout::keywordsForForm($data['content']['related']['keywords']);
        }

        return $data;
    }

    protected function mutateFormDataBeforeSave(array $data): array
    {
        /** @var \App\Models\LandingPage $record */
        $record = $this->getRecord();
        $data['content'] = \App\Support\LandingEdits::prepare($data['content'] ?? [], $record);

        // Changing a page's URL keeps the design and default content of that page.
        if (isset($data['path']) && trim((string) $data['path'], '/') !== $record->path
            && empty($data['content']['experience']['duplicate'])) {
            $data['content']['experience']['duplicate'] = [
                'source_path' => $record->path,
                'copied_from' => $record->path,
            ];
        }

        return $data;
    }
}
