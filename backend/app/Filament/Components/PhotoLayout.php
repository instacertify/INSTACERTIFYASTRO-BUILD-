<?php

namespace App\Filament\Components;

use Filament\Forms\Components\Select;
use Filament\Forms\Components\ToggleButtons;
use Filament\Support\Icons\Heroicon;
use Livewire\Component as LivewireComponent;

/** Alignment, crop focus and size for landing-page photos. Empty means “use the page default”. */
class PhotoLayout
{
    public const ALIGNS = ['left' => 'Left', 'center' => 'Centre', 'right' => 'Right'];

    public const SIZES = ['small' => 'Small', 'medium' => 'Medium', 'large' => 'Large', 'full' => 'Full width'];

    public const FOCUSES = ['center' => 'Centre', 'top' => 'Top', 'bottom' => 'Bottom', 'left' => 'Left', 'right' => 'Right'];

    public static function previousDesign(LivewireComponent $livewire): bool
    {
        return data_get($livewire, 'data.content.experience.template', 'auto') === 'previous';
    }

    /** Page-wide defaults, applied to every photo that is left on “Page default”. */
    public static function pageFields(): array
    {
        return [
            Select::make('align')->label('Align all photos')->options(self::ALIGNS)
                ->placeholder('Keep each photo’s own side')
                ->helperText('Moves every photo on this page. A photo can still pick its own position below.'),
            Select::make('size')->label('Photo size')->options(self::SIZES)
                ->placeholder('Large')
                ->helperText('Small and medium photos stay narrower on wide screens and still fill a phone.')
                ->visible(fn (LivewireComponent $livewire) => self::previousDesign($livewire))
                ->dehydratedWhenHidden(),
            Select::make('focus')->label('Keep in view when cropped')->options(self::FOCUSES)
                ->placeholder('Centre')
                ->helperText('Used when a photo is trimmed to fit its frame.'),
        ];
    }

    /** Per-photo overrides. Leave a field empty to follow the page defaults. */
    public static function photoFields(bool $withAlign = true): array
    {
        $fields = [];
        if ($withAlign) {
            $fields[] = ToggleButtons::make('image_align')->label('Photo position')->options(self::ALIGNS)
                ->icons(['left' => Heroicon::OutlinedBars3BottomLeft, 'center' => Heroicon::OutlinedBars3, 'right' => Heroicon::OutlinedBars3BottomRight])
                ->inline()->grouped()
                ->helperText('Leave empty to follow “Align all photos”, or the side this photo already uses.');
        }
        $fields[] = Select::make('image_size')->label('Photo size')->options(self::SIZES)
            ->placeholder('Page default')
            ->helperText('Leave empty to follow the page photo size. The website still shrinks the photo on small screens.')
            ->visible(fn (LivewireComponent $livewire) => self::previousDesign($livewire))
            ->dehydratedWhenHidden();
        $fields[] = Select::make('image_focus')->label('Keep in view when cropped')->options(self::FOCUSES)
            ->placeholder('Page default');

        return $fields;
    }
}
