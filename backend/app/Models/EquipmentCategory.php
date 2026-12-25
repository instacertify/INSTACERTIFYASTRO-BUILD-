<?php

namespace App\Models;

use App\Models\Concerns\Audited;
use App\Models\Concerns\HasSeo;
use App\Models\Concerns\Publishable;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['name', 'slug', 'heading', 'summary', 'intro', 'image', 'image_alt', 'status', 'published_at', 'sort', 'seo'])]
class EquipmentCategory extends Model
{
    use Audited, HasSeo, Publishable;

    public function instruments(): HasMany
    {
        return $this->hasMany(EquipmentInstrument::class);
    }

    public function url(): string
    {
        return '/equipment/'.$this->slug;
    }
}
