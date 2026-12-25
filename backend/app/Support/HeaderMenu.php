<?php

namespace App\Support;

use App\Models\EquipmentCategory;
use App\Models\Industry;
use App\Models\Page;
use App\Models\Service;
use App\Models\Setting;
use Illuminate\Support\Str;

/**
 * The website header menu.
 *
 * The live website uses a mega menu: top bar items, then groups, then links.
 * Older saved menus used a flyout tree (`children`). Until a mega menu is saved,
 * the API serves the same menu the website builds from published pages.
 */
class HeaderMenu
{
    public const LEVELS = 3;

    public const ICONS = [
        'badge' => 'Badge',
        'flask' => 'Flask',
        'globe' => 'Globe',
        'file' => 'File',
        'building' => 'Building',
        'shield' => 'Shield',
    ];

    private const GROUP_LABELS = [
        'Product Certification',
        'Testing Services',
        'Wireless & Telecom',
        'Regulatory Compliance',
        'Approvals by industry',
        'Product marks',
        'Wireless approvals',
        'Management systems',
        'Market programmes',
        'Responsible sourcing',
        'Instrument categories',
        'Guides and updates',
        'Fieldwork and events',
        'Company',
    ];

    private const WIRELESS_PATHS = [
        'certification/india/wpc-eta-approval',
        'certification/india/tec-approval',
        'services/testing/wireless-testing',
        'certification/americas/fcc-certification',
        'certification/asia/mic-certificate',
        'certification/india/imei-icdr-registration',
        'certification/global-certifications/imei-registration',
        'certification/americas/anatel',
    ];

    /** @return list<array<string, mixed>> */
    public static function items(): array
    {
        return Setting::get('site', [])['nav'] ?? [];
    }

    public static function isMega(array $items): bool
    {
        foreach ($items as $item) {
            if (is_array($item) && array_key_exists('groups', $item)) {
                return true;
            }
        }

        return false;
    }

    /** Menu shown in Website → Header menu. Old flyout menus are replaced with the live website menu. */
    public static function editorItems(): array
    {
        $items = self::items();

        return self::headerMenu(self::isMega($items) ? $items : self::websiteMenu());
    }

    /**
     * Visible mega-menu items for the website API.
     *
     * @param  array<int|string, mixed>  $items
     * @return list<array<string, mixed>>
     */
    public static function forApi(array $items): array
    {
        return self::headerMenu(self::cleanMega(self::isMega($items) ? $items : self::websiteMenu()));
    }

    /**
     * The menu the website currently builds from published services, industries and pages.
     *
     * @return list<array<string, mixed>>
     */
    public static function websiteMenu(): array
    {
        $copy = HomePage::settings()['copy'] ?? [];
        $services = Service::published()->orderBy('sort')->get(['path', 'title', 'kind', 'region', 'summary']);
        $byPath = $services
            ->reject(fn (Service $service) => self::skipped($service->path, $service->title))
            ->keyBy(fn (Service $service) => $service->path);

        $indiaCerts = $byPath->filter(fn (Service $service) => $service->kind === 'certification' && $service->region === 'india');
        $wireless = array_fill_keys(self::WIRELESS_PATHS, true);
        $productCerts = $indiaCerts
            ->reject(fn (Service $service) => isset($wireless[$service->path]))
            ->map(fn (Service $service) => self::serviceLink($service))
            ->values()
            ->all();

        $serviceGroups = array_values(array_filter([
            self::group($copy, 'Product Certification', '/certification/india', 'Indian product approvals handled by our compliance team.', 'badge', $productCerts),
            self::group($copy, 'Testing Services', '/services/testing', 'Laboratory testing for products, materials and regulated goods.', 'flask', self::linksFrom($byPath, [
                'services/testing/electronics-electricals-testing',
                'services/testing/environmental-testing',
                'services/testing/toys',
                'services/testing/food-beverages-testing',
                'services/testing/rohs-testing',
                'services/testing/reach-testing',
                'services/testing/cosmetics-testing',
                'services/testing/plastics-polymers-testing',
            ])),
            self::group($copy, 'Wireless & Telecom', '/certification/india/wpc-eta-approval', 'WPC, TEC, FCC and wireless testing support.', 'globe', self::linksFrom($byPath, self::WIRELESS_PATHS)),
            self::group($copy, 'Regulatory Compliance', '/services/indian-registration-compliances', 'Registrations, EPR filings and quality assurance services.', 'file', self::linksFrom($byPath, [
                'services/indian-registration-compliances/environment-compliance/epr-for-e-waste',
                'services/indian-registration-compliances/environment-compliance/epr-for-plastic-waste',
                'services/indian-registration-compliances/environment-compliance/epr-for-battery-waste',
                'services/indian-registration-compliances/business-licenses/lmpc-for-packaging',
                'services/indian-registration-compliances/import-export/import-export-code-iec',
                'services/indian-registration-compliances/business-licenses/fssai-central-license',
                'services/qualitiy/i-assurance',
                'services/qualitiy/m-assurance',
            ])),
        ]));

        $globalGroups = array_values(array_filter([
            self::group($copy, 'Product marks', '/certification', 'Conformity marks used to place products on international markets.', 'badge', self::linksFrom($byPath, [
                'certification/emea/ce-certification',
                'certification/emea/ukca-certification',
                'certification/asia/ccc',
                'certification/asia/pse-mark-certificate',
                'certification/asia/sni',
                'certification/americas/nom-certificate',
                'certification/emea/g-mark-toys',
                'certification/emea/g-mark-lved',
            ])),
            self::group($copy, 'Wireless approvals', '/certification', 'Radio, telecom and connected-device approvals for export markets.', 'globe', self::linksFrom($byPath, [
                'certification/americas/fcc-certification',
                'certification/asia/mic-certificate',
                'certification/americas/anatel',
                'certification/global-certifications/imei-registration',
                'certification/global-certifications/mac-address-registration',
                'certification/emea/eu-cybersecurity-compliance',
                'ipv6-ready-logo-test-lab',
            ])),
            self::group($copy, 'Management systems', '/certification/global-certifications', 'International quality, safety and facility programmes.', 'shield', self::linksFrom($byPath, [
                'certification/global-certifications/iso-certification',
                'certification/global-certifications/cb-iecee',
                'certification/global-certifications/haccp',
                'certification/global-certifications/halal-certification',
                'certification/global-certifications/esd-s20-20',
            ])),
            self::group($copy, 'Market programmes', '/certification', 'Export, sector and documentation programmes for regulated goods.', 'file', self::linksFrom($byPath, [
                'certification/emea/e-mark',
                'certification/emea/saber-certification',
                'certification/emea/sfda-cpg',
                'certification/emea/sfda-cosmetics',
                'certification/emea/soncap-certificate',
                'certification/global-certifications/easc-gost-eac-mark-certification',
                'certification/global-certifications/msds-authoring',
            ])),
            self::group($copy, 'Responsible sourcing', '/certification/global-certifications', 'Ethical, environmental and supply-chain programmes.', 'building', self::linksFrom($byPath, [
                'certification/global-certifications/sedex-certificate',
                'certification/global-certifications/leather-working-group-lwg',
                'certification/global-certifications/fairtrade-certification',
                'certification/global-certifications/sefa-certification',
                'certification/global-certifications/nature-compliance',
            ])),
        ]));

        $industryLinks = Industry::published()->orderBy('sort')->get(['slug', 'name', 'summary'])
            ->map(fn (Industry $industry) => [
                'label' => $industry->name,
                'href' => '/industries/'.$industry->slug,
                'description' => self::clip($industry->summary),
            ])
            ->all();

        $items = [
            [
                'id' => 'services',
                'label' => self::navLabel($copy, 'services', 'Services'),
                'href' => '/services',
                'groups' => $serviceGroups,
            ],
            [
                'id' => 'industries',
                'label' => self::navLabel($copy, 'industries', 'Industries'),
                'href' => '/industries',
                'groups' => array_values(array_filter([
                    self::group($copy, 'Approvals by industry', '/industries', 'Certification and testing support for the sectors we serve.', 'building', $industryLinks),
                ])),
            ],
            [
                'id' => 'global',
                'label' => self::navLabel($copy, 'global', 'Global Compliance'),
                'href' => '/certification',
                'groups' => $globalGroups,
            ],
        ];

        if (EquipmentCatalogue::enabled()) {
            $categories = EquipmentCategory::published()->orderBy('sort')->orderBy('name')->get(['name', 'slug', 'summary']);
            $equipmentLinks = $categories->isNotEmpty()
                ? $categories->map(fn (EquipmentCategory $category) => [
                    'label' => $category->name,
                    'href' => $category->url(),
                    'description' => self::clip($category->summary),
                ])->all()
                : [['label' => 'All equipment', 'href' => '/equipment', 'description' => 'Browse categories and request a quotation.']];

            $items[] = [
                'id' => 'equipment',
                'label' => self::navLabel($copy, 'equipment', 'Equipment'),
                'href' => '/equipment',
                'groups' => array_values(array_filter([
                    self::group($copy, 'Instrument categories', '/equipment', 'Testing, measurement and laboratory equipment sourced for quotation.', 'flask', $equipmentLinks),
                ])),
            ];
        }

        $items[] = [
            'id' => 'resources',
            'label' => self::navLabel($copy, 'resources', 'Resources'),
            'href' => '/resources',
            'groups' => array_values(array_filter([
                self::group($copy, 'Guides and updates', '/resources', 'Practical articles, regulatory news and technical references.', 'file', [
                    self::fixedLink($copy, '/resources/blogs', 'Blog', 'Certification and testing guides from our compliance team.'),
                    self::fixedLink($copy, '/resources/news', 'Regulatory news', 'New rules, QCOs and deadlines that affect products.'),
                    self::fixedLink($copy, '/resources/update', 'Regulatory updates', 'Short notes on changing requirements and procedures.'),
                    self::fixedLink($copy, '/resources/standards', 'Standards library', 'Search Indian and international standards we track.'),
                ]),
                self::group($copy, 'Fieldwork and events', '/resources/audits', 'Audit notes and trade fairs listed on the website.', 'building', [
                    self::fixedLink($copy, '/resources/audits', 'Audits & inspections', 'Factory audit and inspection case notes.'),
                    self::fixedLink($copy, '/resources/events', 'Trade fairs & events', 'Upcoming and recent industry exhibitions.'),
                ]),
            ])),
        ];

        $items[] = [
            'id' => 'contact',
            'label' => self::navLabel($copy, 'contact', 'Contact Us'),
            'href' => '/contact',
            'groups' => [],
        ];

        return array_values(array_filter($items, fn (array $item) => ($item['groups'] ?? []) === [] || collect($item['groups'])->contains(fn (array $group) => $group['links'] !== [])));
    }

    /** Grouped link choices for the admin picker: [group => [url => title]]. */
    public static function linkOptions(): array
    {
        $services = Service::where('is_published', true)->orderBy('title')->get(['path', 'title', 'kind']);
        $kind = fn (string $k) => $services->where('kind', $k)->mapWithKeys(fn (Service $s) => ['/'.$s->path => $s->title])->all();

        return array_filter([
            'Hub pages' => [
                '/certification' => 'All certifications',
                '/certification/india' => 'India certifications',
                '/certification/emea' => 'Europe & Middle East certifications',
                '/certification/asia' => 'Asia certifications',
                '/certification/americas' => 'Americas certifications',
                '/certification/global-certifications' => 'Global certifications',
                '/services' => 'All services',
                '/services/testing' => 'Product testing',
                '/services/indian-registration-compliances' => 'Indian registrations & licences',
                '/services/qualitiy' => 'Quality assurance',
                '/industries' => 'Industries',
                '/equipment' => 'Equipment',
                '/resources' => 'Resources',
                '/resources/blogs' => 'Blog',
                '/resources/news' => 'Regulatory news',
                '/resources/update' => 'Regulatory updates',
                '/resources/audits' => 'Audits & inspections',
                '/resources/events' => 'Events',
                '/resources/standards' => 'Standards library',
                '/about' => 'About Instacertify',
                '/trust' => 'Trust Center',
                '/faq' => 'FAQ',
                '/contact' => 'Contact',
                '/careers' => 'Careers',
            ],
            'Testing categories' => collect(TestCategories::options())->mapWithKeys(fn (string $label, string $slug) => ['/services/testing/'.$slug => $label])->all(),
            'Certifications' => $kind('certification'),
            'Testing services' => $kind('testing'),
            'Registrations & licences' => $kind('registration'),
            'Quality' => $kind('quality'),
            'Industries' => Industry::orderBy('sort')->get(['slug', 'name'])->flatMap(fn (Industry $i) => [
                '/industries/'.$i->slug => $i->name,
                '/industries/'.$i->slug.'#certification' => "{$i->name}: certification",
                '/industries/'.$i->slug.'#testing' => "{$i->name}: testing",
            ])->all(),
            'Equipment categories' => EquipmentCategory::published()->orderBy('sort')->orderBy('name')->get(['name', 'slug'])
                ->mapWithKeys(fn (EquipmentCategory $category) => [$category->url() => $category->name])
                ->all(),
            'Pages' => Page::published()->orderBy('title')->get(['path', 'title'])->mapWithKeys(fn (Page $p) => ['/'.$p->path => $p->title])->all(),
        ]);
    }

    /**
     * @param  array<int|string, mixed>  $items
     * @return list<array<string, mixed>>
     */
    private static function cleanMega(array $items): array
    {
        return collect($items)
            ->filter(fn ($item) => is_array($item) && filled($item['label'] ?? null) && filled($item['href'] ?? null) && empty($item['hidden']))
            ->map(function (array $item) {
                $groups = collect($item['groups'] ?? [])
                    ->filter(fn ($group) => is_array($group) && filled($group['label'] ?? null) && filled($group['href'] ?? null) && empty($group['hidden']))
                    ->map(function (array $group) {
                        $links = collect($group['links'] ?? [])
                            ->filter(fn ($link) => is_array($link) && filled($link['label'] ?? null) && filled($link['href'] ?? null) && empty($link['hidden']))
                            ->map(fn (array $link) => array_filter([
                                'label' => trim($link['label']),
                                'href' => trim($link['href']),
                                'description' => filled($link['description'] ?? null) ? trim($link['description']) : null,
                            ]))
                            ->values()
                            ->all();

                        return array_filter([
                            'label' => trim($group['label']),
                            'href' => trim($group['href']),
                            'description' => filled($group['description'] ?? null) ? trim($group['description']) : null,
                            'icon' => isset(self::ICONS[$group['icon'] ?? '']) ? $group['icon'] : null,
                            'links' => $links,
                        ], fn ($value) => $value !== null && $value !== []);
                    })
                    ->filter(fn (array $group) => ($group['links'] ?? []) !== [])
                    ->values()
                    ->all();

                $id = filled($item['id'] ?? null) ? trim((string) $item['id']) : Str::slug($item['label']);

                return [
                    'id' => $id !== '' ? $id : 'menu',
                    'label' => trim($item['label']),
                    'href' => trim($item['href']),
                    'groups' => $groups,
                ];
            })
            ->values()
            ->all();
    }

    /**
     * The website header shows Contact Us instead of About Us.
     *
     * @param  list<array<string, mixed>>  $items
     * @return list<array<string, mixed>>
     */
    private static function headerMenu(array $items): array
    {
        $kept = array_values(array_filter($items, function ($item) {
            if (! is_array($item)) {
                return false;
            }
            $label = strtolower(trim((string) ($item['label'] ?? '')));

            return ($item['id'] ?? '') !== 'about'
                && ($item['href'] ?? '') !== '/about'
                && ! in_array($label, ['about', 'about us'], true);
        }));

        foreach ($kept as $item) {
            if (($item['id'] ?? '') === 'contact' || ($item['href'] ?? '') === '/contact') {
                return $kept;
            }
        }

        $kept[] = ['id' => 'contact', 'label' => 'Contact Us', 'href' => '/contact', 'groups' => []];

        return $kept;
    }

    /**
     * @param  \Illuminate\Support\Collection<string, Service>  $byPath
     * @param  list<string>  $paths
     * @return list<array<string, mixed>>
     */
    private static function linksFrom($byPath, array $paths): array
    {
        return collect($paths)
            ->map(fn (string $path) => $byPath->get($path))
            ->filter()
            ->map(fn (Service $service) => self::serviceLink($service))
            ->values()
            ->all();
    }

    /** @return array{label: string, href: string, description: string|null} */
    private static function serviceLink(Service $service): array
    {
        return [
            'label' => $service->title,
            'href' => '/'.$service->path,
            'description' => self::clip($service->summary),
        ];
    }

    /**
     * @param  array<string, mixed>  $copy
     * @param  list<array<string, mixed>>  $links
     * @return array<string, mixed>|null
     */
    private static function group(array $copy, string $label, string $href, string $description, string $icon, array $links): ?array
    {
        if ($links === []) {
            return null;
        }

        $words = self::groupCopy($copy, $label, $description);

        return [
            'label' => $words['label'],
            'href' => $href,
            'description' => $words['description'],
            'icon' => $icon,
            'links' => $links,
        ];
    }

    /** @param  array<string, mixed>  $copy */
    private static function navLabel(array $copy, string $id, string $fallback): string
    {
        $label = collect($copy['nav'] ?? [])->firstWhere('id', $id)['label'] ?? null;

        return filled($label) ? trim((string) $label) : $fallback;
    }

    /**
     * @param  array<string, mixed>  $copy
     * @return array{label: string, description: string}
     */
    private static function groupCopy(array $copy, string $label, string $description): array
    {
        $index = array_search($label, self::GROUP_LABELS, true);
        $edited = $index === false ? null : ($copy['navGroups'][$index] ?? null);

        return [
            'label' => filled($edited['label'] ?? null) ? trim((string) $edited['label']) : $label,
            'description' => filled($edited['description'] ?? null) ? trim((string) $edited['description']) : $description,
        ];
    }

    /**
     * @param  array<string, mixed>  $copy
     * @return array{label: string, href: string, description: string}
     */
    private static function fixedLink(array $copy, string $href, string $label, string $description): array
    {
        $edited = collect($copy['navLinks'] ?? [])->firstWhere('href', $href);

        return [
            'label' => filled($edited['label'] ?? null) ? trim((string) $edited['label']) : $label,
            'href' => $href,
            'description' => filled($edited['description'] ?? null) ? trim((string) $edited['description']) : $description,
        ];
    }

    private static function skipped(string $path, string $title): bool
    {
        return (bool) preg_match('/fmcs/i', $path.' '.$title);
    }

    private static function clip(?string $text, int $max = 88): ?string
    {
        $value = trim(preg_replace('/\s+/', ' ', (string) $text) ?? '');
        if ($value === '') {
            return null;
        }

        return mb_strlen($value) > $max ? rtrim(mb_substr($value, 0, $max - 1)).'…' : $value;
    }
}
