<?php

namespace App\Filament\Resources\LandingPages\Pages;

use App\Filament\Concerns\PreviewsOnWebsite;
use App\Filament\Resources\LandingPages\LandingPageResource;
use App\Support\LandingLayout;
use Filament\Resources\Pages\CreateRecord;

class CreateLandingPage extends CreateRecord
{
    use PreviewsOnWebsite;

    use \App\Filament\Concerns\ManagesLandingVisibility;

    protected static string $resource = LandingPageResource::class;

    protected function fillForm(): void
    {
        parent::fillForm();

        if (request()->query('template') === 'lm79') {
            $content = \App\Filament\Components\LandingExperienceFields::lm79Defaults()['content'] ?? [];
            $simple = fn (array $items): array => \App\Support\LandingEditor::repeaterState($items, 'text');
            foreach (['hero', 'intro'] as $section) {
                if (isset($content[$section]['points'])) {
                    $content[$section]['points'] = $simple($content[$section]['points']);
                }
            }
            if (isset($content['related']['keywords'])) {
                $content['related']['keywords'] = LandingLayout::keywordsForForm($content['related']['keywords']);
            }
            $service = \App\Models\Service::where('path', 'services/testing/lm79')->value('path');
            $this->form->fill([
                'title' => 'LM-79 lighting testing',
                'path' => 'lp/lm79-testing',
                'status' => 'draft',
                'indexable' => false,
                'service_path' => $service,
                'content' => [...$content, 'layout' => LandingLayout::forForm($content, 'lp/lm79-testing')],
            ]);
        }

        if (request()->query('template') === 'un38') {
            $defaults = \App\Filament\Components\LandingExperienceFields::un38Defaults();
            $content = $defaults['content'] ?? [];
            $simple = fn (array $items): array => \App\Support\LandingEditor::repeaterState($items, 'text');
            foreach (['hero', 'intro'] as $section) {
                if (isset($content[$section]['points'])) {
                    $content[$section]['points'] = $simple($content[$section]['points']);
                }
            }
            if (isset($content['related']['keywords'])) {
                $content['related']['keywords'] = LandingLayout::keywordsForForm($content['related']['keywords']);
            }
            $service = \App\Models\Service::where('path', 'un38-3-testing-and-certification')->value('path');
            $this->form->fill([
                'title' => 'UN 38.3 battery testing',
                'path' => 'lp/un38-3-testing',
                'status' => 'draft',
                'indexable' => false,
                'service_path' => $service,
                'content' => [...$content, 'layout' => LandingLayout::forForm($content, 'lp/un38-3-testing')],
                'seo' => $defaults['seo'] ?? [],
            ]);
        }

        if (request()->query('template') === 'wpc') {
            $content = \App\Support\LandingDuplicate::wpcContent();
            $service = \App\Models\Service::where('path', 'certification/india/wpc-eta-approval')->value('path');
            $this->form->fill([
                'title' => 'WPC certification',
                'path' => 'wpc-certification',
                'status' => 'draft',
                'indexable' => false,
                'service_path' => $service,
                'content' => [...$content, 'layout' => LandingLayout::forForm($content, 'wpc-certification')],
            ]);
        }
    }

    protected function getHeaderActions(): array
    {
        return [$this->previewAction()];
    }

    protected function mutateFormDataBeforeCreate(array $data): array
    {
        $data['content'] = \App\Support\LandingEdits::prepareNew($data['content'] ?? [], (string) ($data['path'] ?? ''));

        return $data;
    }
}
