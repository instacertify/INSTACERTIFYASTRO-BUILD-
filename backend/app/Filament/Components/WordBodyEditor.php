<?php

namespace App\Filament\Components;

use App\Filament\Components\StateCasts\WrapPlainCopyCast;
use Filament\Forms\Components\RichEditor;
use Filament\Schemas\Components\StateCasts\Contracts\StateCast;

/** Rich editor that wraps stored plain text before TipTap reads it as HTML. */
class WordBodyEditor extends RichEditor
{
    /**
     * @return array<StateCast>
     */
    public function getDefaultStateCasts(): array
    {
        return [
            new WrapPlainCopyCast,
            ...parent::getDefaultStateCasts(),
        ];
    }
}
