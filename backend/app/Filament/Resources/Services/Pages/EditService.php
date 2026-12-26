<?php

namespace App\Filament\Resources\Services\Pages;

use App\Filament\Concerns\PreviewsOnWebsite;
use App\Filament\Resources\Services\Schemas\ServiceForm;
use App\Filament\Resources\Services\ServiceResource;
use Filament\Actions\DeleteAction;
use Filament\Resources\Pages\EditRecord;

class EditService extends EditRecord
{
    use PreviewsOnWebsite;

    protected static string $resource = ServiceResource::class;

    protected function getHeaderActions(): array
    {
        return [
            $this->previewAction(),
            $this->sampleCertificateAction(),
            DeleteAction::make(),
        ];
    }

    private function sampleCertificateAction(): \Filament\Actions\Action
    {
        $find = function (): array {
            foreach (\App\Support\SampleCertificates::settings()['items'] as $item) {
                if (($item['path'] ?? null) === $this->getRecord()->path) {
                    return $item;
                }
            }

            return ['enabled' => false];
        };

        return \Filament\Actions\Action::make('sampleCertificate')
            ->label('Sample certificate')
            ->icon('heroicon-o-document-check')
            ->color('gray')
            ->visible(fn () => auth()->user()?->canManageContent() ?? false)
            ->modalHeading('Sample certificate')
            ->modalDescription('Shown before the FAQ on this service page. Saving here changes only this page’s sample certificate.')
            ->modalSubmitActionLabel('Save sample certificate')
            ->fillForm($find)
            ->schema([
                \Filament\Forms\Components\Toggle::make('enabled')->label('Show sample certificate')->default(false)
                    ->helperText('Turn off to hide it. Its text and image stay saved.'),
                \Filament\Forms\Components\TextInput::make('heading')->label('Heading')->maxLength(120)
                    ->helperText('Leave empty to use the default heading.'),
                \Filament\Forms\Components\Textarea::make('description')->label('Description')->rows(3)->maxLength(500)
                    ->helperText('Leave empty to use the default description.'),
                \App\Filament\Components\ImageUpload::make('image', 'sample-certificates')->label('Certificate image')
                    ->imageEditor(false)->imagePreviewHeight('160')
                    ->helperText('Optional. Recommended size: 1200 × 1600 px (portrait) or 1600 × 1200 px (landscape), PNG, JPG or WebP, up to 8 MB. Use an image marked as a sample and remove personal details. Leave empty to show the built-in illustrated sample.'),
                \Filament\Forms\Components\TextInput::make('imageAlt')->label('Describe the image')->maxLength(160),
            ])
            ->action(function (array $data): void {
                \Illuminate\Support\Facades\DB::transaction(function () use ($data): void {
                    $path = $this->getRecord()->fresh()->path;
                    \App\Models\Setting::query()->where('key', \App\Support\SampleCertificates::KEY)->lockForUpdate()->first();
                    $items = \App\Support\SampleCertificates::settings()['items'];
                    $entry = [
                        'path' => $path,
                        'enabled' => (bool) ($data['enabled'] ?? false),
                        'heading' => $data['heading'] ?? null,
                        'description' => $data['description'] ?? null,
                        'image' => $data['image'] ?? null,
                        'imageAlt' => $data['imageAlt'] ?? null,
                    ];
                    $found = false;
                    foreach ($items as $i => $item) {
                        if (($item['path'] ?? null) === $path) {
                            $items[$i] = array_replace($item, $entry);
                            $found = true;
                        }
                    }
                    if (! $found) {
                        $items[] = $entry;
                    }
                    \App\Models\Setting::updateOrCreate(
                        ['key' => \App\Support\SampleCertificates::KEY],
                        ['value' => ['items' => array_values($items)]],
                    );
                });
                \Filament\Notifications\Notification::make()->success()->title('Sample certificate saved')
                    ->body('The website shows the changes after its next build.')->send();
            });
    }

    protected function mutateFormDataBeforeFill(array $data): array
    {
        $data = ServiceForm::tableRowsForEditor($data);
        if (! isset($data['detail']) || is_array($data['detail'])) {
            $detail = $data['detail'] ?? [];
            $detail['heroStepsVisible'] ??= true;
            $detail['sectionTabsVisible'] ??= true;
            $detail['tipVisible'] ??= ($data['path'] ?? null) !== \App\Support\SampleCertificates::CRS_PATH;
            $data['detail'] = $detail;
        }

        return $data;
    }

    protected function mutateFormDataBeforeSave(array $data): array
    {
        return ServiceForm::tableRowsForWebsite($data);
    }
}
