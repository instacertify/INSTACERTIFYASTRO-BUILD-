<?php

namespace App\Filament\Actions;

use App\Support\EquipmentCatalogue;
use Filament\Actions\Action;
use Filament\Notifications\Notification;

class EquipmentSectionAction
{
    public static function make(): Action
    {
        return Action::make('toggleEquipmentSection')
            ->label(fn () => EquipmentCatalogue::enabled() ? 'Unpublish Equipment section' : 'Publish Equipment section')
            ->icon(fn () => EquipmentCatalogue::enabled() ? 'heroicon-o-eye-slash' : 'heroicon-o-eye')
            ->color(fn () => EquipmentCatalogue::enabled() ? 'danger' : 'success')
            ->requiresConfirmation()
            ->modalHeading(fn () => EquipmentCatalogue::enabled() ? 'Unpublish the Equipment section?' : 'Publish the Equipment section?')
            ->modalDescription(fn () => EquipmentCatalogue::enabled()
                ? 'The Equipment menu and all Equipment pages will be hidden. Categories and instruments stay in the admin.'
                : 'The Equipment menu and catalogue pages will appear on the website again.')
            ->action(function (): void {
                $enabled = ! EquipmentCatalogue::enabled();
                EquipmentCatalogue::setEnabled($enabled);
                Notification::make()
                    ->success()
                    ->title($enabled ? 'Equipment section published' : 'Equipment section unpublished')
                    ->body('The website picks this up on its next build.')
                    ->send();
            });
    }
}
