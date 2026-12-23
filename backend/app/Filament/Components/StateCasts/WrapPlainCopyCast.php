<?php

namespace App\Filament\Components\StateCasts;

use App\Support\WordCopy;
use Filament\Schemas\Components\StateCasts\Contracts\StateCast;

class WrapPlainCopyCast implements StateCast
{
    public function get(mixed $state): mixed
    {
        return $state;
    }

    public function set(mixed $state): mixed
    {
        return WordCopy::forEditor($state);
    }
}
