<?php

namespace App\Filament\Components;

use Filament\Forms\Components\ToggleButtons;

/** How large a section's icons, marks and uploaded icon images are drawn. */
class IconSize
{
    public const OPTIONS = ['small' => 'Small', 'medium' => 'Medium', 'large' => 'Large', 'full' => 'Extra large'];

    public static function make(string $name = 'icon_size'): ToggleButtons
    {
        return ToggleButtons::make($name)
            ->label('Icon size')
            ->options(self::OPTIONS)
            ->inline()
            ->grouped()
            ->in(array_keys(self::OPTIONS))
            ->helperText('Applies to every card in this section. Leave empty to keep the current size. A card can still pick its own size.');
    }

    public static function card(string $name = 'icon_size'): ToggleButtons
    {
        return ToggleButtons::make($name)
            ->label('Icon size on this card')
            ->options(self::OPTIONS)
            ->inline()
            ->grouped()
            ->helperText('Leave empty to follow the section icon size.');
    }
}
