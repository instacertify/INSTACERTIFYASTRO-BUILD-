<?php

namespace App\Models;

use App\Models\Concerns\Audited;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['name', 'slug', 'logo', 'website', 'authorised', 'is_published', 'sort'])]
class EquipmentBrand extends Model
{
    use Audited;

    protected function casts(): array
    {
        return ['authorised' => 'boolean', 'is_published' => 'boolean'];
    }

    public function scopePublished(Builder $query): Builder
    {
        return $query->where('is_published', true);
    }

    public function instruments(): HasMany
    {
        return $this->hasMany(EquipmentInstrument::class);
    }
}
