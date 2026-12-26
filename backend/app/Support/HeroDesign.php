<?php

namespace App\Support;

use App\Models\Setting;

/** Shared appearance of the hero and service-page sections. Missing values keep the current website design. */
class HeroDesign
{
    public const KEY = 'hero_design';

    public const BACKGROUNDS = [
        'waves' => 'White with grey waves and dots',
        'waves-only' => 'White with grey waves',
        'plain' => 'Plain white',
    ];

    public const LANDING_PHOTOS = [
        'auto' => 'Show small and medium photos below the text; hide large and full-width photos',
        'inline' => 'Show below the text',
        'background' => 'Show as a faint background',
        'hidden' => 'Hide the photo',
    ];

    public const TABS = [
        'overview' => 'Overview',
        'documents' => 'Documents',
        'process' => 'Process',
        'products' => 'Products',
        'cost' => 'Cost',
        'validity' => 'Validity',
        'faq' => 'FAQs',
    ];

    public const SUMMARY = [
        'products' => 'Products',
        'mandatory' => 'Mandatory now',
        'upcoming' => 'Coming soon',
        'sectors' => 'Sectors',
        'sections' => 'Sections',
    ];

    public static function settings(): array
    {
        $saved = Setting::get(self::KEY, []);

        return is_array($saved) ? $saved : [];
    }

    public static function forApi(): array
    {
        $settings = self::settings();
        $settings['background'] = array_key_exists((string) ($settings['background'] ?? ''), self::BACKGROUNDS)
            ? $settings['background'] : 'waves';
        $settings['landingPhoto'] = array_key_exists((string) ($settings['landingPhoto'] ?? ''), self::LANDING_PHOTOS)
            ? $settings['landingPhoto'] : 'auto';

        return Images::urlsFor($settings, ['iconImage', 'linkIconImage', 'durationIconImage']);
    }

    public static function overrideField(string $name): \Filament\Forms\Components\Select
    {
        return \Filament\Forms\Components\Select::make($name)
            ->label('Hero background')
            ->options(self::BACKGROUNDS)
            ->placeholder('Use the website setting')
            ->helperText(new \Illuminate\Support\HtmlString('Leave empty to use the background shared by the whole website. Change that under <a href="'.e(\App\Filament\Pages\ManageHeroDesign::getUrl()).'" class="font-medium text-primary-600 underline">Website → Hero &amp; service pages</a>.'));
    }
}
