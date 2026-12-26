<?php

namespace App\Support;

use App\Models\Industry;
use App\Models\LandingPage;
use App\Models\Page;
use App\Models\Service;
use App\Models\Setting;
use App\Models\Standard;

/** Sample certificate showcases, shown before the FAQ on the pages an editor turns on. */
class SampleCertificates
{
    public const KEY = 'sample_certificates';

    public const CRS_PATH = 'certification/india/bis-crs-mark-certification';

    /** @return array{items: list<array<string, mixed>>} */
    public static function settings(): array
    {
        $saved = Setting::get(self::KEY);
        if (is_array($saved) && array_key_exists('items', $saved)) {
            return ['items' => array_values($saved['items'] ?? [])];
        }

        return ['items' => [[
            'path' => self::CRS_PATH,
            'enabled' => true,
            'heading' => null,
            'description' => null,
            'image' => null,
            'imageAlt' => null,
        ]]];
    }

    /** @return list<array<string, mixed>> */
    public static function forApi(): array
    {
        return collect(self::settings()['items'])
            ->filter(fn ($item) => is_array($item) && filled($item['path'] ?? null) && ! empty($item['enabled']))
            ->map(fn (array $item) => [
                'path' => $item['path'],
                'heading' => $item['heading'] ?? null,
                'description' => $item['description'] ?? null,
                'image' => Images::url($item['image'] ?? null),
                'imageAlt' => $item['imageAlt'] ?? null,
            ])
            ->values()
            ->all();
    }

    /** @return array<string, array<string, string>> */
    public static function pageOptions(): array
    {
        $label = fn (string $title, string $path) => "{$title} (/" . trim($path, '/') . ')';
        $groups = [];

        foreach (Service::query()->orderBy('title')->get(['title', 'path', 'kind']) as $service) {
            $group = match ($service->kind) {
                'testing' => 'Testing services',
                'registration' => 'Registrations and compliance',
                'quality' => 'Quality assurance',
                default => 'Certification services',
            };
            $groups[$group][$service->path] = $label($service->title, $service->path);
        }

        $hubs = [
            'services' => 'All services',
            'certification' => 'All certifications',
            'certification/india' => 'India certifications',
            'certification/emea' => 'Europe & Middle East certifications',
            'certification/asia' => 'Asia certifications',
            'certification/americas' => 'Americas certifications',
            'certification/global-certifications' => 'Global certifications',
            'services/testing' => 'Product testing',
            'services/indian-registration-compliances' => 'Indian registrations and compliance',
            'services/qualitiy' => 'Quality assurance',
        ];
        foreach (Service::GROUPS as $key => $title) {
            $hubs["services/indian-registration-compliances/{$key}"] = $title;
        }
        foreach (TestCategories::options() as $key => $title) {
            $hubs["services/testing/{$key}"] = "{$title} testing";
        }
        foreach ($hubs as $path => $title) {
            $groups['Overview pages'][$path] = $label($title, $path);
        }

        foreach (Industry::query()->orderBy('name')->get(['name', 'slug']) as $industry) {
            $path = "industries/{$industry->slug}";
            $groups['Industries'][$path] = $label($industry->name, $path);
        }
        foreach (Standard::query()->orderBy('title')->get(['title', 'path']) as $standard) {
            $groups['Standards'][$standard->path] = $label($standard->title, $standard->path);
        }
        foreach (Page::query()->where('template', '!=', 'about')->orderBy('title')->get(['title', 'path']) as $page) {
            $groups['Other pages'][$page->path] = $label($page->title, $page->path);
        }
        foreach (LandingPage::query()->orderBy('title')->get(['title', 'path']) as $page) {
            $groups['Campaign pages'][$page->path] = $label($page->title, $page->path);
        }

        $known = [];
        foreach ($groups as $group => $options) {
            foreach ($options as $path => $text) {
                if (isset($known[$path])) {
                    unset($groups[$group][$path]);
                } else {
                    $known[$path] = true;
                }
            }
        }
        foreach (self::settings()['items'] as $item) {
            $path = $item['path'] ?? null;
            if (filled($path) && ! isset($known[$path])) {
                $groups['Saved pages'][$path] = '/'.$path;
                $known[$path] = true;
            }
        }

        return $groups;
    }
}
