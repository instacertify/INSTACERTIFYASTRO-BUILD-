<?php

namespace App\Http\Resources;

use App\Models\EquipmentInstrument;
use App\Support\Images;
use App\Support\RichContent;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin EquipmentInstrument */
class EquipmentInstrumentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $full = $request->routeIs('api.equipment.instrument');
        $images = collect($this->images ?? [])->filter()->map(fn ($path) => Images::url(is_array($path) ? ($path['path'] ?? null) : $path))->filter()->values();
        $documents = collect($this->documents ?? [])->map(function ($doc) {
            $path = is_array($doc) ? ($doc['path'] ?? $doc['file'] ?? null) : $doc;
            $url = Images::url($path);
            if (! $url) {
                return null;
            }

            return [
                'label' => is_array($doc) ? ($doc['label'] ?? 'Document') : 'Document',
                'url' => $url,
            ];
        })->filter()->values();

        return [
            'name' => $this->name,
            'slug' => $this->slug,
            'url' => $this->url(),
            'category' => $this->whenLoaded('category', fn () => $this->category ? [
                'name' => $this->category->name,
                'slug' => $this->category->slug,
                'url' => $this->category->url(),
            ] : null),
            'brand' => $this->whenLoaded('brand', fn () => $this->brand?->name),
            'manufacturer' => $this->manufacturer,
            'modelNumber' => $this->model_number,
            'subcategory' => $this->subcategory,
            'summary' => $this->summary,
            'productType' => $this->product_type,
            'measurementRange' => $this->measurement_range,
            'industry' => $this->industryTags()[0] ?? null,
            'industries' => $this->industryTags(),
            'availability' => $this->availability ? (EquipmentInstrument::AVAILABILITY[$this->availability] ?? null) : null,
            'calibrationStatus' => $this->calibrationLabel(),
            'calibrationSource' => $this->calibration_status === 'calibrated' ? $this->calibration_source : null,
            'calibrationDate' => $this->calibration_status === 'calibrated' ? $this->calibration_date?->toDateString() : null,
            'calibrationDetails' => $this->calibration_details,
            'featured' => (bool) $this->featured,
            'image' => $images->first(),
            'imageAlt' => $this->image_alt ?: $this->name,
            'images' => $images->all(),
            'features' => $this->when($full, $this->features ?? []),
            'specifications' => $this->specifications ?? [],
            'applications' => $this->applications ?? [],
            'standards' => $this->standards ?? [],
            'documents' => $this->when($full, $documents->all()),
            'description' => $this->when($full, fn () => RichContent::render($this->description)),
            'related' => $this->when($full, fn () => $this->relatedShowcase()
                ->map(fn (EquipmentInstrument $item) => [
                    'name' => $item->name,
                    'slug' => $item->slug,
                    'url' => $item->url(),
                    'category' => $item->category ? [
                        'name' => $item->category->name,
                        'slug' => $item->category->slug,
                        'url' => $item->category->url(),
                    ] : null,
                    'brand' => $item->brand?->name,
                    'modelNumber' => $item->model_number,
                    'summary' => $item->summary,
                    'featured' => (bool) $item->featured,
                    'image' => Images::url(is_array($item->images[0] ?? null) ? ($item->images[0]['path'] ?? null) : ($item->images[0] ?? null)),
                    'imageAlt' => $item->image_alt ?: $item->name,
                    'specifications' => $item->specifications ?? [],
                ])->all()),
            'seo' => $this->when($full, fn () => $this->seoMeta($this->name, $this->summary ?: $this->description)),
        ];
    }
}
