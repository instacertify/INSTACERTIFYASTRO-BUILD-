<?php

namespace App\Models;

use App\Models\Concerns\Audited;
use App\Models\Concerns\HasSeo;
use App\Models\Concerns\Publishable;
use App\Models\Concerns\StripsTrackingParams;
use App\Support\Standards\IsNumber;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

#[Fillable([
    'legacy_id', 'source', 'standard_category_id', 'title', 'slug', 'path', 'scheme', 'regulation_status', 'mandatory_from',
    'mandatory_since', 'sector', 'industry_category_id', 'description', 'products_title', 'products', 'facts', 'faqs', 'image', 'image_alt', 'status',
    'published_at', 'sort', 'seo', 'show_client_logos', 'compliance_locked', 'technical_details',
])]
class Standard extends Model
{
    use Audited, HasSeo, Publishable, StripsTrackingParams;

    public const SCHEMES = [
        'isi' => 'BIS ISI mark (Scheme-I)',
        'crs' => 'BIS CRS registration (Scheme-II)',
        'bee' => 'BEE star label',
        'iso' => 'ISO management system',
    ];

    /** Ordered strongest first: a page covering several products takes the strongest status among them. */
    public const REGULATION = [
        'mandatory' => 'Mandatory',
        'upcoming' => 'Mandatory soon',
        'deferred' => 'Coming – date not set',
        'cdsco' => 'Medical device (CDSCO)',
        'voluntary' => 'Voluntary',
        'rescinded' => 'No longer mandatory',
    ];

    public const REGULATION_COLORS = [
        'mandatory' => 'danger', 'upcoming' => 'warning', 'deferred' => 'warning',
        'cdsco' => 'info', 'voluntary' => 'gray', 'rescinded' => 'gray',
    ];

    protected function casts(): array
    {
        return ['products' => 'array', 'facts' => 'array', 'faqs' => 'array', 'mandatory_from' => 'date', 'show_client_logos' => 'boolean', 'compliance_locked' => 'boolean', 'technical_details' => 'array'];
    }

    protected static function booted(): void
    {
        static::saving(function (Standard $standard) {
            if ($standard->isDirty(['slug', 'standard_category_id'])) {
                $category = $standard->isDirty('standard_category_id')
                    ? StandardCategory::find($standard->standard_category_id)
                    : $standard->category;
                if ($category) {
                    $standard->path = trim($category->url(), '/').'/'.$standard->slug;
                }
            }
            if ($standard->isDirty('products')) {
                $standard->deriveFromProducts();
            }
            // The sector text (shown on the website) and the industry subcategory always name the same industry.
            if ($standard->isDirty('sector')) {
                $standard->industry_category_id = IndustryCategory::idFor($standard->sector);
            } elseif ($standard->isDirty('industry_category_id')) {
                $standard->sector = IndustryCategory::find($standard->industry_category_id)?->name;
            }
        });
    }

    /** An "upcoming" QCO whose enforcement date has passed is simply mandatory. */
    public static function inForce(?string $status, ?string $from): ?string
    {
        return $status === 'upcoming' && $from && $from <= now()->toDateString() ? 'mandatory' : $status;
    }

    public function currentStatus(): ?string
    {
        return self::inForce($this->regulation_status, $this->mandatory_from?->toDateString());
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(StandardCategory::class, 'standard_category_id');
    }

    public function industryCategory(): BelongsTo
    {
        return $this->belongsTo(IndustryCategory::class);
    }

    public function url(): string
    {
        return '/'.$this->path;
    }

    /** Other published standards that cite any of the same Indian Standards (e.g. the BEE label and ISI mark for ACs). */
    public function scopeSharingStandardsWith(Builder $query, Standard $standard): Builder
    {
        $keys = array_filter(explode(' ', (string) $standard->is_keys));

        return $query->whereKeyNot($standard->getKey())
            ->where(fn (Builder $q) => collect($keys)->each(fn ($key) => $q->orWhere('is_keys', 'like', "% {$key} %")))
            ->when($keys === [], fn (Builder $q) => $q->whereRaw('0 = 1'));
    }

    /** Page-level status, dates and search keys follow the product rows, so admins only edit the rows. */
    public function deriveFromProducts(): void
    {
        $rows = collect($this->products ?? []);
        // Superseded standards stay searchable: buyers still look products up by the number on older labels.
        $keys = $rows->flatMap(fn ($row) => [$row['is_number'] ?? null, ...explode(' / ', (string) ($row['replaces'] ?? ''))])
            ->map(fn ($is) => IsNumber::key($is))->filter()->unique();
        $this->is_keys = $keys->isEmpty() ? null : ' '.$keys->implode(' ').' ';

        $rank = array_flip(array_keys(self::REGULATION));
        $rated = $rows->filter(fn ($row) => isset($rank[$row['status'] ?? '']));
        if ($rated->isEmpty()) {
            return;
        }

        $status = $rated->sortBy(fn ($row) => $rank[$row['status']])->first()['status'];
        $lead = $rated->where('status', $status)
            ->sortBy(fn ($row) => [blank($row['mandatory_from'] ?? null), $row['mandatory_from'] ?? '', blank($row['since'] ?? null)])
            ->first();

        $this->regulation_status = $status;
        $this->mandatory_from = filled($lead['mandatory_from'] ?? null) ? $lead['mandatory_from'] : null;
        $this->mandatory_since = $lead['since'] ?? ($this->mandatory_from ? Carbon::parse($this->mandatory_from)->format('j M Y') : null);
        $this->sector = $rated->pluck('sector')->filter()->countBy()->sortDesc()->keys()->first() ?? $this->sector;
    }

    /** ISI and BEE pages sit in the section that matches their current regulation. */
    public function libraryCategorySlug(): ?string
    {
        $status = $this->currentStatus() ?? $this->regulation_status;
        $current = $this->category?->slug ?? StandardCategory::find($this->standard_category_id)?->slug;
        $isi = $this->scheme === 'isi' || in_array($current, ['mandatory-bis-standard', 'voluntary-bis-standards'], true);
        $bee = $this->scheme === 'bee' || in_array($current, ['bee-mandatory-star-labelling', 'bee-voluntary-star-labelling'], true);

        if ($isi && in_array($status, ['voluntary', 'cdsco', 'rescinded'], true)) {
            return 'voluntary-bis-standards';
        }
        if ($isi && in_array($status, ['mandatory', 'upcoming', 'deferred'], true)) {
            return 'mandatory-bis-standard';
        }
        if ($bee && $status === 'voluntary') {
            return 'bee-voluntary-star-labelling';
        }
        if ($bee && in_array($status, ['mandatory', 'upcoming', 'deferred'], true)) {
            return 'bee-mandatory-star-labelling';
        }

        return null;
    }

    /**
     * Moves the page into the matching library section and keeps the old URL working.
     * Historical corrections that must keep a Google URL do not call this.
     */
    public function syncLibraryPlacement(): void
    {
        $targetSlug = $this->libraryCategorySlug();
        $currentSlug = $this->category?->slug ?? StandardCategory::find($this->standard_category_id)?->slug;
        if (! $targetSlug || ! $currentSlug || $targetSlug === $currentSlug) {
            return;
        }
        if (! in_array($currentSlug, $this->pairedCategorySlugs($targetSlug), true)) {
            return;
        }

        $category = StandardCategory::where('slug', $targetSlug)->first();
        if (! $category) {
            return;
        }

        $from = '/'.$this->path;
        $this->standard_category_id = $category->id;
        $this->unsetRelation('category');
        $this->slug = self::uniqueSlug($category->id, $this->slug, $this->id);
        $this->save();
        $this->redirectOldPath($from);
    }

    public function redirectOldPath(string $from): void
    {
        $from = Redirect::normalizeFrom($from);
        $to = $this->url();
        if ($from === $to) {
            return;
        }

        Redirect::updateOrCreate(
            ['from_path' => $from],
            ['to_path' => $to, 'status_code' => 301, 'is_active' => true],
        );
        Redirect::where('from_path', $to)->where('is_active', true)->update(['is_active' => false]);
        Redirect::where('to_path', $from)->where('is_active', true)->where('from_path', '!=', $from)
            ->update(['to_path' => $to]);
    }

    public static function uniqueSlug(int $categoryId, string $slug, ?int $ignoreId = null): string
    {
        $candidate = $slug;
        for ($i = 2; self::where('standard_category_id', $categoryId)->where('slug', $candidate)
            ->when($ignoreId, fn ($query) => $query->whereKeyNot($ignoreId))->exists(); $i++) {
            $candidate = "{$slug}-{$i}";
        }

        return $candidate;
    }

    /** True when status, dates, fees or the library section changed, ignoring product photos. */
    public function complianceChangedFrom(?array $originalProducts, mixed $originalStatus, mixed $originalFrom, mixed $originalSince, mixed $originalCategory, mixed $originalScheme): bool
    {
        if ($this->regulation_status !== $originalStatus
            || (string) $this->mandatory_from?->toDateString() !== (string) ($originalFrom instanceof Carbon ? $originalFrom->toDateString() : $originalFrom)
            || $this->mandatory_since !== $originalSince
            || (int) $this->standard_category_id !== (int) $originalCategory
            || $this->scheme !== $originalScheme) {
            return true;
        }

        $strip = fn (?array $rows) => collect($rows ?? [])->map(fn ($row) => collect($row)->except('image')->all())->values()->all();

        return $strip($originalProducts) != $strip($this->products);
    }

    /** @return list<string> */
    private function pairedCategorySlugs(string $targetSlug): array
    {
        return match ($targetSlug) {
            'mandatory-bis-standard', 'voluntary-bis-standards' => ['mandatory-bis-standard', 'voluntary-bis-standards'],
            'bee-mandatory-star-labelling', 'bee-voluntary-star-labelling' => ['bee-mandatory-star-labelling', 'bee-voluntary-star-labelling'],
            default => [$targetSlug],
        };
    }
}
