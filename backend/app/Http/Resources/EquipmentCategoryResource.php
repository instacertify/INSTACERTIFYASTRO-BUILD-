<?php

namespace App\Http\Resources;

use App\Models\EquipmentCategory;
use App\Support\Images;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin EquipmentCategory */
class EquipmentCategoryResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $full = $request->routeIs('api.equipment.category');

        return [
            'name' => $this->name,
            'slug' => $this->slug,
            'url' => $this->url(),
            'heading' => $this->heading ?: $this->name,
            'summary' => $this->summary,
            'intro' => $this->when($full, $this->intro),
            'image' => Images::url($this->image),
            'imageAlt' => $this->image_alt ?: $this->name,
            'instrumentCount' => $this->when(isset($this->instruments_count), $this->instruments_count),
            'seo' => $this->when($full, fn () => $this->seoMeta($this->name, $this->summary ?: $this->intro)),
        ];
    }
}
