<?php

namespace App\Http\Resources;

use App\Models\Post;
use App\Models\Scheme;
use App\Models\Service;
use App\Support\Images;
use App\Support\RichContent;
use App\Support\SchemeClassifier;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Post */
class PostResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $full = $request->routeIs('api.posts.show') || $request->boolean('content');

        return [
            'type' => $this->type,
            'slug' => $this->slug,
            'url' => $this->url(),
            'title' => $this->title,
            'excerpt' => $this->excerpt ?: str($this->content)->stripTags()->squish()->limit(180)->toString(),
            'image' => Images::url($this->image),
            'imageAlt' => $this->image_alt ?: $this->title,
            'imageWidth' => $this->image_width,
            'imageHeight' => $this->image_height,
            'category' => $this->whenLoaded('category', fn () => $this->category ? ['name' => $this->category->name, 'slug' => $this->category->slug] : null),
            'industry' => $this->whenLoaded('industryCategory', fn () => $this->industryCategory ? ['name' => $this->industryCategory->name, 'slug' => $this->industryCategory->slug] : null),
            'schemes' => $this->whenLoaded('schemes', fn () => $this->schemes->map(fn (Scheme $s) => ['name' => $s->name, 'slug' => $s->slug])->all()),
            'workType' => $this->work_type,
            'workTypeLabel' => SchemeClassifier::WORK_TYPES[$this->work_type] ?? null,
            'author' => $this->whenLoaded('author', fn () => $this->author ? new AuthorResource($this->author) : null),
            'readingTime' => $this->reading_time,
            'publishedAt' => $this->published_at?->toIso8601String(),
            'updatedAt' => $this->updated_at?->toIso8601String(),
            'content' => $this->when($full, fn () => RichContent::render($this->content)),
            'faqs' => $this->when($full, fn () => $this->faqs ?? []),
            'seo' => $this->when($full, fn () => $this->seoMeta($this->title, $this->excerpt ?: $this->content)),
            'showClientLogos' => $this->when($full, fn () => (bool) $this->show_client_logos),
            'notificationNumber' => $this->when($full && $this->type === 'update', fn () => $this->notification_number),
            'governmentSource' => $this->when($full && $this->type === 'update', fn () => $this->government_source),
            'effectiveDate' => $this->when($full && $this->type === 'update', fn () => $this->effective_date?->toDateString()),
            'affectedProducts' => $this->when($full && $this->type === 'update', fn () => $this->affected_products ?? []),
            'technicalExplanation' => $this->when($full && $this->type === 'update', fn () => $this->technical_explanation),
            'relatedServices' => $this->when($full, fn () => $this->relatedServices()),
        ];
    }

    /** @return list<array{title: string, url: string, path: string}> */
    private function relatedServices(): array
    {
        $paths = array_values(array_filter($this->related_service_paths ?? []));
        if ($paths === []) {
            return [];
        }

        return Service::published()->whereIn('path', $paths)->get()
            ->sortBy(fn (Service $service) => array_search($service->path, $paths, true))
            ->map(fn (Service $service) => ['title' => $service->title, 'url' => $service->url(), 'path' => $service->path])
            ->values()
            ->all();
    }
}
