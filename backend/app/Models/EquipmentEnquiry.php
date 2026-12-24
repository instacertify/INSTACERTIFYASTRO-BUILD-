<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

#[Fillable([
    'equipment_instrument_id', 'equipment_category_id', 'product_name', 'model_number', 'name', 'company',
    'email', 'phone', 'country', 'delivery_location', 'quantity', 'requirements', 'attachment_path',
    'attachment_name', 'source_page', 'consent', 'consent_version', 'consented_at', 'status', 'notes',
    'ip', 'user_agent',
])]
#[Hidden(['ip', 'user_agent', 'notes', 'attachment_path'])]
class EquipmentEnquiry extends Model
{
    public const STATUSES = [
        'new' => 'New',
        'in_progress' => 'In progress',
        'quoted' => 'Quoted',
        'closed' => 'Closed',
    ];

    protected static function booted(): void
    {
        static::creating(function (EquipmentEnquiry $enquiry) {
            $enquiry->uuid ??= (string) Str::uuid();
        });
        static::deleted(fn (EquipmentEnquiry $enquiry) => $enquiry->deleteAttachment());
    }

    public function deleteAttachment(): void
    {
        if ($this->attachment_path) {
            Storage::disk('local')->delete($this->attachment_path);
        }
    }

    protected function casts(): array
    {
        return ['consent' => 'boolean', 'consented_at' => 'datetime'];
    }

    public function instrument(): BelongsTo
    {
        return $this->belongsTo(EquipmentInstrument::class, 'equipment_instrument_id');
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(EquipmentCategory::class, 'equipment_category_id');
    }
}
