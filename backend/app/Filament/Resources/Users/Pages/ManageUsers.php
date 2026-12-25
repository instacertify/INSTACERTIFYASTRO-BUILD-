<?php

namespace App\Filament\Resources\Users\Pages;

use App\Filament\Resources\Users\UserResource;
use App\Models\User;
use Filament\Actions\CreateAction;
use Filament\Resources\Pages\ManageRecords;
use Illuminate\Support\Str;

class ManageUsers extends ManageRecords
{
    protected static string $resource = UserResource::class;

    protected function getHeaderActions(): array
    {
        return [
            CreateAction::make()
                ->mutateDataUsing(function (array $data): array {
                    unset($data['currentPassword'], $data['password_confirmation']);

                    return $data;
                })
                ->after(function (User $record): void {
                    $record->forceFill(['remember_token' => Str::random(60)])->save();
                }),
        ];
    }
}
