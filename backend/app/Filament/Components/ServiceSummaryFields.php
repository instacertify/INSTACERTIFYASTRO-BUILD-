<?php

namespace App\Filament\Components;

use Filament\Forms\Components\Textarea;
use Filament\Forms\Components\TextInput;
use Filament\Schemas\Components\Section;

class ServiceSummaryFields
{
    public static function make(string $statePath = 'summaryDetails'): Section
    {
        return Section::make('Facts and project example')
            ->description('Optional. Only fields with content appear on the website. Enter verified information. The reviewer and review date are edited in the SEO & sharing section.')
            ->statePath($statePath)
            ->compact()
            ->collapsed()
            ->columns(2)
            ->columnSpanFull()
            ->schema([
                Textarea::make('directAnswer')->label('Direct answer under the headline')
                    ->helperText('Two or three sentences. Leave empty to use the existing introduction.')
                    ->rows(3)->maxLength(1200)->columnSpanFull(),
                TextInput::make('price')->label('Price')->maxLength(255),
                TextInput::make('time')->label('Typical time')->maxLength(255),
                TextInput::make('authority')->label('Issuing authority')->maxLength(255),
                TextInput::make('validity')->label('Validity')->maxLength(255),
                Textarea::make('documents')->label('Documents')->rows(2)->maxLength(1000)->columnSpanFull(),
                TextInput::make('projectTitle')->label('Project example title')->maxLength(255)->columnSpanFull(),
                Textarea::make('projectText')->label('Project example')->rows(4)->maxLength(4000)->columnSpanFull(),
            ]);
    }
}
