<?php

namespace App\Filament\Concerns;

use App\Support\LandingVisibility;
use Filament\Resources\Pages\CreateRecord;
use Filament\Resources\Pages\EditRecord;

trait ManagesLandingVisibility
{
    private function authorizeLandingVisibility(): void
    {
        if ($this instanceof EditRecord) {
            abort_unless(static::getResource()::canEdit($this->getRecord()), 403);
        } elseif ($this instanceof CreateRecord) {
            abort_unless(static::getResource()::canCreate(), 403);
        }
    }

    public function setLandingElementVisibility(string $key, bool $hidden): void
    {
        $this->authorizeLandingVisibility();
        $saved = LandingVisibility::saved($this);
        if ($hidden) {
            $element = LandingVisibility::elements($this)[$key] ?? null;
            if (! $element || ! empty($element['required'])) {
                return;
            }
            $saved[$key] = $element;
        } else {
            unset($saved[$key]);
        }
        data_set($this->data, 'content.experience.hidden_elements', array_values($saved));
    }

    public function hideLandingElementText(string $text, string $section = ''): void
    {
        $this->authorizeLandingVisibility();
        $text = trim(preg_replace('/\s+/u', ' ', $text) ?? '');
        if ($text === '' || mb_strlen($text) > 3000) {
            return;
        }
        $elements = LandingVisibility::elements($this);
        $sections = LandingVisibility::sections($this, $elements);
        if ($section !== '' && ! array_key_exists($section, $sections)) {
            $section = '';
        }
        if ($section === 'page-chrome') {
            $section = '';
        }
        $key = 't'.substr(sha1($section.'|'.$text), 0, 16);
        $saved = LandingVisibility::saved($this);
        $saved[$key] = [
            'key' => $key, 'section' => $section, 'mode' => 'text',
            'kind' => 'Text', 'label' => $text, 'text' => $text,
        ];
        data_set($this->data, 'content.experience.hidden_elements', array_values($saved));
    }
}
