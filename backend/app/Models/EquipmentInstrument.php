<?php

namespace App\Models;

use App\Models\Concerns\Audited;
use App\Models\Concerns\HasSeo;
use App\Models\Concerns\Publishable;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Collection;

#[Fillable([
    'equipment_category_id', 'equipment_brand_id', 'name', 'slug', 'subcategory', 'manufacturer', 'model_number',
    'summary', 'description', 'features', 'specifications', 'applications', 'standards', 'images', 'image_alt', 'documents',
    'related_ids', 'product_type', 'measurement_range', 'industry', 'industries', 'availability',
    'calibration_status', 'calibration_source', 'calibration_date', 'calibration_details',
    'featured', 'status',
    'published_at', 'seo', 'internal',
])]
#[Hidden(['internal'])]
class EquipmentInstrument extends Model
{
    use Audited, HasSeo, Publishable;

    public const AVAILABILITY = [
        'available_on_request' => 'Available on Request',
        'made_to_order' => 'Made to Order',
        'sourcing_required' => 'Sourcing Required',
        'discontinued' => 'Discontinued',
    ];

    public const CALIBRATION = [
        'calibrated' => 'Calibrated',
        'not_calibrated' => 'Not calibrated',
    ];

    public const INDUSTRIES = [
        'Electronics',
        'Automotive',
        'Construction',
        'Chemicals',
        'Plastics and Polymers',
        'Manufacturing',
        'Research and Development',
        'Testing Laboratories',
        'Electrical Equipment',
        'Consumer Products',
    ];

    protected function casts(): array
    {
        return [
            'features' => 'array',
            'specifications' => 'array',
            'applications' => 'array',
            'standards' => 'array',
            'images' => 'array',
            'documents' => 'array',
            'related_ids' => 'array',
            'industries' => 'array',
            'internal' => 'array',
            'featured' => 'boolean',
            'calibration_date' => 'date',
        ];
    }

    public function calibrationLabel(): ?string
    {
        return $this->calibration_status
            ? (self::CALIBRATION[$this->calibration_status] ?? null)
            : null;
    }

    /** @return list<string> */
    public function industryTags(): array
    {
        $tags = collect($this->industries ?? [])->filter()->values();
        if ($tags->isEmpty() && filled($this->industry)) {
            $tags = collect([$this->industry]);
        }

        return $tags->unique()->values()->all();
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(EquipmentCategory::class, 'equipment_category_id');
    }

    public function brand(): BelongsTo
    {
        return $this->belongsTo(EquipmentBrand::class, 'equipment_brand_id');
    }

    public function url(): string
    {
        return '/equipment/'.$this->category?->slug.'/'.$this->slug;
    }

    /** @return Collection<int, EquipmentInstrument> */
    public function relatedShowcase(): Collection
    {
        $ids = collect($this->related_ids ?? [])
            ->map(fn ($id) => (int) $id)
            ->filter()
            ->unique()
            ->reject(fn (int $id) => $id === (int) $this->id)
            ->values();

        if ($ids->isNotEmpty()) {
            $marked = static::published()
                ->with(['category', 'brand'])
                ->whereIn('id', $ids)
                ->get()
                ->sortBy(fn (self $item) => $ids->search($item->id))
                ->values();

            if ($marked->isNotEmpty()) {
                return $marked;
            }
        }

        $sameCategory = static::published()
            ->with(['category', 'brand'])
            ->where('equipment_category_id', $this->equipment_category_id)
            ->where('id', '!=', $this->id)
            ->orderByDesc('featured')
            ->orderBy('name')
            ->limit(6)
            ->get();

        if ($sameCategory->isNotEmpty()) {
            return $sameCategory;
        }

        return static::published()
            ->with(['category', 'brand'])
            ->where('id', '!=', $this->id)
            ->orderByDesc('featured')
            ->orderBy('name')
            ->limit(6)
            ->get();
    }
}
