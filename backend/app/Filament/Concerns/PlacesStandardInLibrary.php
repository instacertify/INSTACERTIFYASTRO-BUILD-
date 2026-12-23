<?php

namespace App\Filament\Concerns;

use App\Models\Standard;

/** After an editor saves status, dates or fees, keep the page in the matching library section. */
trait PlacesStandardInLibrary
{
    /** @var array<string, mixed> */
    private array $complianceBefore = [];

    protected function rememberCompliance(): void
    {
        /** @var Standard $record */
        $record = $this->record;
        $this->complianceBefore = [
            'products' => $record->products,
            'status' => $record->regulation_status,
            'from' => $record->mandatory_from,
            'since' => $record->mandatory_since,
            'category' => $record->standard_category_id,
            'scheme' => $record->scheme,
            'locked' => (bool) $record->compliance_locked,
        ];
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    protected function stampRegulationOntoProducts(array $data): array
    {
        $status = $data['regulation_status'] ?? null;
        $before = $this->complianceBefore['status'] ?? null;
        if (! filled($status) || $status === $before) {
            return $data;
        }

        $data['products'] = collect($data['products'] ?? [])
            ->map(fn (array $row) => array_merge($row, ['status' => $status]))
            ->all();

        return $data;
    }

    protected function placeStandardInLibrary(): void
    {
        /** @var Standard $record */
        $record = $this->record->fresh();
        $changed = $record->complianceChangedFrom(
            $this->complianceBefore['products'] ?? null,
            $this->complianceBefore['status'] ?? null,
            $this->complianceBefore['from'] ?? null,
            $this->complianceBefore['since'] ?? null,
            $this->complianceBefore['category'] ?? null,
            $this->complianceBefore['scheme'] ?? null,
        );

        if ($changed) {
            $record->compliance_locked = true;
            $record->save();
            $record->syncLibraryPlacement();
        } elseif (! $record->compliance_locked && ($this->complianceBefore['locked'] ?? false)) {
            $record->compliance_locked = false;
            $record->save();
        }

        $this->record = $record->fresh();
    }
}
