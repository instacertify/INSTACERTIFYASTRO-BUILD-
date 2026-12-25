<?php

namespace App\Filament\Pages\Auth;

use Filament\Auth\Pages\EditProfile as BaseEditProfile;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;
use SensitiveParameter;

/** Signed-in staff change their own name, login email and password. Role cannot be changed here. */
class EditProfile extends BaseEditProfile
{
    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    protected function mutateFormDataBeforeSave(#[SensitiveParameter] array $data): array
    {
        return collect($data)->only(['name', 'email', 'password'])->all();
    }

    /**
     * @param  array<string, mixed>  $data
     */
    protected function handleRecordUpdate(Model $record, #[SensitiveParameter] array $data): Model
    {
        $passwordChanged = array_key_exists('password', $data);

        $record = parent::handleRecordUpdate($record, $data);

        if ($passwordChanged) {
            $record->forceFill(['remember_token' => Str::random(60)])->save();
        }

        if (request()->hasSession() && ($passwordChanged || $record->wasChanged('email'))) {
            request()->session()->regenerate();
        }

        return $record;
    }
}
