<?php

namespace App\Filament\Components;

use App\Support\LandingVisibility;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\ViewField;
use Filament\Schemas\Components\Tabs\Tab;
use Filament\Schemas\Components\Text;
use Filament\Schemas\Components\Utilities\Get;
use Livewire\Component as LivewireComponent;

class LandingVisibilityFields
{
    public static function tab(): Tab
    {
        return Tab::make('Show / Do not show')->icon('heroicon-o-eye-slash')->statePath('experience')
            ->badge(function (LivewireComponent $livewire): ?string {
                $count = count(LandingVisibility::saved($livewire));

                return $count ? (string) $count : null;
            })
            ->schema([
                Text::make('Choose a section to see every element in it. Select Do not show to hide an element without deleting its content. The remaining elements automatically adjust to fill the space. Select Show to restore it.')->color('gray')->columnSpanFull(),
                Select::make('visibility_section')->label('Section')->searchable()->live()->dehydrated(false)
                    ->default('landing-hero')->selectablePlaceholder(false)->columnSpanFull()
                    ->options(function (LivewireComponent $livewire): array {
                        $out = [];
                        foreach (LandingVisibility::sections($livewire) as $id => $label) {
                            $out[$id === '' ? '__other' : $id] = $label;
                        }

                        return $out;
                    }),
                Select::make('visibility_kind')->label('Element type')->placeholder('All elements')->live()->dehydrated(false)->columnSpanFull()
                    ->options(function (LivewireComponent $livewire, Get $get): array {
                        $section = self::selected($get('visibility_section'));
                        $kinds = [];
                        foreach (LandingVisibility::elements($livewire) as $element) {
                            if ((string) ($element['section'] ?? '') === $section) {
                                $kind = (string) ($element['kind'] ?? 'Element');
                                $kinds[$kind] = $kind;
                            }
                        }
                        ksort($kinds);

                        return $kinds;
                    }),
                ViewField::make('hidden_elements')->hiddenLabel()->columnSpanFull()
                    ->view('filament.forms.landing-visibility')
                    ->viewData(function (LivewireComponent $livewire, Get $get): array {
                        $section = self::selected($get('visibility_section'));
                        $kind = (string) ($get('visibility_kind') ?? '');
                        $all = LandingVisibility::elements($livewire);
                        $saved = LandingVisibility::saved($livewire);
                        $elements = array_values(array_filter($all, fn ($e) => (string) ($e['section'] ?? '') === $section
                            && ($kind === '' || ($e['kind'] ?? '') === $kind)));

                        return [
                            'elements' => $elements,
                            'savedElements' => $saved,
                            'visibilitySections' => LandingVisibility::sections($livewire, $all),
                            'selectedSection' => $section,
                        ];
                    }),
            ]);
    }

    private static function selected(mixed $value): string
    {
        if ($value === '__other') {
            return '';
        }

        return is_string($value) && $value !== '' ? $value : 'landing-hero';
    }
}
