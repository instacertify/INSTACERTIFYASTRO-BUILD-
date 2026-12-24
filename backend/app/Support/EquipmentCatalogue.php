<?php

namespace App\Support;

use App\Models\EquipmentInstrument;
use App\Models\Setting;

class EquipmentCatalogue
{
    public const PAGE_DEFAULTS = [
        'kicker' => 'Instacertify Equipment',
        'heading' => 'Precision Testing. Reliable Instruments.',
        'lead' => 'Explore a comprehensive range of testing, measurement and laboratory instruments sourced from trusted manufacturers worldwide.',
        'searchHeading' => 'Search instruments',
        'searchCopy' => 'Search by instrument name, category, brand, model number or application.',
        'featuredHeading' => 'Featured instruments',
        'featuredCopy' => 'Selected instruments from the catalogue. Request a quotation for pricing.',
        'categoriesHeading' => 'Browse by category',
        'categoriesCopy' => 'All categories are listed here. Open a category to see published instruments and request pricing.',
        'industriesHeading' => 'Industries we serve',
        'partnerHeading' => 'Your Global Partner for Testing Instruments',
        'partnerCopy' => 'Instacertify helps customers identify and source suitable testing instruments through domestic and international supplier networks. Instruments may be imported, shipped directly or dropshipped wherever feasible. This catalogue is for quotation, not online checkout.',
        'whyHeading' => 'Why choose Instacertify',
        'quoteHeading' => 'Looking for the Right Testing Instrument?',
        'quoteCopy' => 'Submit your requirement and we will prepare a quotation. Public prices are not shown.',
        'quotePageHeading' => 'Request a Quote',
        'quotePageCopy' => 'Use this form if you know the instrument, or if you only know the application. We will come back with a quotation.',
        'missingTitle' => 'Seems like we missed what you require.',
        'missingCopy' => 'Tell us about your equipment requirement. Our team will ensure the availability.',
        'missingButton' => 'Tell us your requirement',
        'quoteProductName' => 'Product name',
        'quoteProductModel' => 'Product model',
        'quoteName' => 'Full name',
        'quoteCompany' => 'Company name',
        'quoteEmail' => 'Business email',
        'quotePhone' => 'Contact number',
        'quoteCountry' => 'Country',
        'quoteLocation' => 'Delivery location',
        'quoteQuantity' => 'Required quantity',
        'quoteRequirements' => 'Technical requirements',
        'quoteAttachment' => 'Attachment (optional)',
        'quoteButton' => 'Request a Quote',
        'quoteDialogKicker' => 'Request a quote',
        'quoteDialogTitle' => 'Tell us what you need',
        'seoTitle' => 'Testing Instruments and Laboratory Equipment | Instacertify',
        'seoDescription' => 'Browse testing, measurement and laboratory instruments by category. Request a quotation. Prices are not published.',
    ];

    public const WHY_DEFAULTS = [
        ['title' => 'Global Manufacturer Network', 'text' => 'We identify suitable instruments through domestic and international supplier networks.'],
        ['title' => 'Multiple Product Categories', 'text' => 'Testing, measurement, calibration and laboratory equipment can be sourced in one place.'],
        ['title' => 'Technical Product Assistance', 'text' => 'Share the application and we will help narrow the instrument options.'],
        ['title' => 'Competitive Sourcing', 'text' => 'Quotations are prepared against the requirement, without a public price list.'],
        ['title' => 'Import and Delivery Coordination', 'text' => 'Where feasible we coordinate import, direct shipment or dropshipping.'],
        ['title' => 'Customer Support', 'text' => 'The same team stays with the enquiry from requirement to quotation.'],
    ];

    public const LISTS = [
        'industries',
        'subcategories',
        'productTypes',
        'measurementRanges',
        'applications',
        'standards',
        'calibrationSources',
    ];

    public static function enabled(): bool
    {
        $value = Setting::get('site', [])['equipment']['enabled'] ?? true;

        return filter_var($value, FILTER_VALIDATE_BOOLEAN);
    }

    /** @return array{enabled: bool} */
    public static function forSite(): array
    {
        return ['enabled' => self::enabled()];
    }

    public static function setEnabled(bool $enabled): void
    {
        $setting = Setting::firstOrNew(['key' => 'site']);
        $value = $setting->value ?? [];
        $value['equipment'] = [...($value['equipment'] ?? []), 'enabled' => $enabled];
        $setting->value = $value;
        $setting->save();
    }

    /** @return array<string, mixed> */
    public static function stored(): array
    {
        return Setting::get('site', [])['equipment'] ?? [];
    }

    /** @return array<string, mixed> */
    public static function page(): array
    {
        $stored = self::stored()['page'] ?? [];
        $page = [...self::PAGE_DEFAULTS];
        foreach (self::PAGE_DEFAULTS as $key => $default) {
            if (filled($stored[$key] ?? null)) {
                $page[$key] = $stored[$key];
            }
        }
        $why = collect($stored['why'] ?? self::WHY_DEFAULTS)
            ->filter(fn ($item) => filled($item['title'] ?? null) && filled($item['text'] ?? null))
            ->values()
            ->all();
        $page['why'] = $why !== [] ? $why : self::WHY_DEFAULTS;

        return $page;
    }

    /** @return list<string> */
    public static function list(string $name): array
    {
        $defaults = $name === 'industries' ? EquipmentInstrument::INDUSTRIES : [];
        $stored = self::stored()['lists'][$name] ?? [];
        $live = self::liveValues($name);

        return collect([...$defaults, ...$stored, ...$live])
            ->map(fn ($value) => trim((string) $value))
            ->filter()
            ->unique()
            ->sort()
            ->values()
            ->all();
    }

    /** @return array<string, string> */
    public static function choices(string $name): array
    {
        $values = self::list($name);

        return array_combine($values, $values) ?: [];
    }

    /** @param  string|list<string>|null  $values */
    public static function remember(string $name, string|array|null $values): void
    {
        $items = collect(is_array($values) ? $values : [$values])
            ->map(fn ($value) => trim((string) $value))
            ->filter()
            ->all();
        if ($items === []) {
            return;
        }

        $setting = Setting::firstOrNew(['key' => 'site']);
        $site = $setting->value ?? [];
        $equipment = $site['equipment'] ?? [];
        $lists = $equipment['lists'] ?? [];
        $lists[$name] = collect([...(self::list($name)), ...$items])->unique()->sort()->values()->all();
        $equipment['lists'] = $lists;
        $site['equipment'] = $equipment;
        $setting->value = $site;
        $setting->save();
    }

    /** @param  array<string, mixed>  $data */
    public static function saveAdmin(array $data): void
    {
        $setting = Setting::firstOrNew(['key' => 'site']);
        $site = $setting->value ?? [];
        $equipment = $site['equipment'] ?? [];
        $equipment['page'] = $data['page'] ?? ($equipment['page'] ?? []);
        $equipment['lists'] = [];
        foreach (self::LISTS as $list) {
            $equipment['lists'][$list] = collect($data['lists'][$list] ?? [])
                ->map(fn ($value) => trim((string) $value))
                ->filter()
                ->unique()
                ->values()
                ->all();
        }
        $site['equipment'] = $equipment;
        $setting->value = $site;
        $setting->save();
    }

    /** @return array<string, mixed> */
    public static function forApi(): array
    {
        return [
            'page' => self::page(),
            'industries' => self::list('industries'),
        ];
    }

    /** @return array<string, mixed> */
    public static function forForm(): array
    {
        $lists = [];
        foreach (self::LISTS as $list) {
            $lists[$list] = self::list($list);
        }

        return [
            'page' => self::page(),
            'lists' => $lists,
        ];
    }

    /** @return list<string> */
    private static function liveValues(string $name): array
    {
        $instruments = EquipmentInstrument::query()->get();

        return match ($name) {
            'industries' => $instruments->flatMap(fn (EquipmentInstrument $item) => $item->industryTags())->all(),
            'subcategories' => $instruments->pluck('subcategory')->all(),
            'productTypes' => $instruments->pluck('product_type')->all(),
            'measurementRanges' => $instruments->pluck('measurement_range')->all(),
            'applications' => $instruments->flatMap(fn (EquipmentInstrument $item) => $item->applications ?? [])->all(),
            'standards' => $instruments->flatMap(fn (EquipmentInstrument $item) => $item->standards ?? [])->all(),
            'calibrationSources' => $instruments->pluck('calibration_source')->all(),
            default => [],
        };
    }
}
