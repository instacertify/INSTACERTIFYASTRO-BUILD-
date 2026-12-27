<?php

namespace App\Http\Resources;

use App\Models\LandingPage;
use App\Support\Images;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin LandingPage */
class LandingPageResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $full = $request->routeIs('api.landing-pages.show') || $request->boolean('full');
        $content = $this->content ?? [];
        if ($full) {
            $content = \App\Support\LandingDedicatedContent::migrate($this->path, $content);
            // Older testing pages displayed the heading from Sections & header first.
            $special = \App\Support\LandingLayout::specializedHeading($this->path, $content);
            if ($special && empty($content['experience']['specialized_headings'])) {
                foreach ((array) ($content['layout'] ?? []) as $row) {
                    if (is_array($row) && ($row['type'] ?? '') === 'explorer' && filled($row['heading'] ?? null)) {
                        \Illuminate\Support\Arr::set($content, $special, $row['heading']);
                    }
                }
            }
        }
        $seo = $this->seoMeta($content['hero']['headline'] ?? $this->title, $content['hero']['subheadline'] ?? null);
        if (! $this->indexable) {
            $seo['robots'] = 'noindex,follow';
        }

        return [
            'path' => $this->path,
            'url' => $this->url(),
            'updatedAt' => $this->updated_at?->toIso8601String(),
            'servicePath' => $this->when($full, $this->service_path),
            'content' => $this->when($full, fn () => self::clean(Images::urlsFor($content, ['iconImage', 'image', 'backdrop']))),
            'seo' => $this->when($full, $seo),
        ];
    }

    /** Drops empty rows and blank strings so the frontend only checks for presence. */
    private static function clean(mixed $value): mixed
    {
        if (is_string($value)) {
            return trim($value) === '' ? null : trim($value);
        }
        if (! is_array($value)) {
            return $value;
        }
        $out = array_filter(array_map(self::clean(...), $value), fn ($v) => $v !== null && $v !== []);

        return array_is_list($value) ? array_values($out) : $out;
    }
}
