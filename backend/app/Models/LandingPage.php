<?php

namespace App\Models;

use App\Models\Concerns\Audited;
use App\Models\Concerns\HasSeo;
use App\Models\Concerns\Publishable;
use App\Models\Concerns\StripsTrackingParams;
use App\Support\TestCategories;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

/** A focused page for paid search campaigns: one offer, one form, no site navigation. */
#[Fillable(['title', 'path', 'status', 'published_at', 'indexable', 'service_path', 'content', 'seo'])]
class LandingPage extends Model
{
    use Audited, HasSeo, Publishable, StripsTrackingParams;

    protected function casts(): array
    {
        return [
            'content' => 'array',
            'indexable' => 'boolean',
        ];
    }

    public function url(): string
    {
        return '/'.$this->path;
    }

    /** Paths served by dedicated website files, which an ad page must not take. */
    public const RESERVED_PATHS = [
        'contact', 'services', 'industries', 'faq', 'html-sitemap', 'sitemap', 'careers', 'thank-you', 'pay', 'search',
        'resources', 'resources/blogs', 'resources/news', 'resources/audits', 'resources/update', 'resources/events',
        'resources/standards', 'certification', 'certification/india', 'certification/emea', 'certification/asia',
        'certification/americas', 'certification/global-certifications', 'services/testing',
        'services/indian-registration-compliances', 'services/qualitiy',
    ];

    public static function reservedPath(string $path): bool
    {
        $path = trim($path, '/');
        if ($path === '' || in_array($path, self::RESERVED_PATHS, true)) {
            return true;
        }

        foreach (['industries/', 'careers/', 'author/', 'resources/'] as $prefix) {
            if (str_starts_with($path, $prefix)) {
                return true;
            }
        }

        foreach ([...array_keys(TestCategories::ALL), ...array_keys(TestCategories::MOVED)] as $category) {
            if ($path === 'services/testing/'.$category) {
                return true;
            }
        }

        return Industry::where('slug', $path)->exists();
    }

    /** Another page, service or landing page already owns this URL, or the website already uses it. */
    public static function pathTaken(string $path, ?int $ignoreId = null): bool
    {
        $path = trim($path, '/');

        return self::reservedPath($path)
            || Page::where('path', $path)->exists()
            || Service::where('path', $path)->exists()
            || static::where('path', $path)->when($ignoreId, fn ($q) => $q->whereKeyNot($ignoreId))->exists();
    }

    /** A CMS page or service URL that would hide a page the website already serves. */
    public static function websitePathTaken(string $path, ?string $ignorePage = null, ?int $ignoreServiceId = null): bool
    {
        $path = trim($path, '/');

        return self::reservedPath($path)
            || str_starts_with($path, 'lp/')
            || static::where('path', $path)->exists()
            || Page::where('path', $path)->when($ignorePage, fn ($q) => $q->where('path', '!=', $ignorePage))->exists()
            || Service::where('path', $path)->when($ignoreServiceId, fn ($q) => $q->whereKeyNot($ignoreServiceId))->exists();
    }
}
