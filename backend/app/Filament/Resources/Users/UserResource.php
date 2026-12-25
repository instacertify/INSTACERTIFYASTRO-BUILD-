<?php

namespace App\Filament\Resources\Users;

use App\Filament\Resources\Activities\ActivityResource;
use App\Filament\Resources\Users\Pages\ManageUsers;
use App\Models\User;
use BackedEnum;
use Filament\Actions\Action;
use Filament\Actions\DeleteAction;
use Filament\Actions\EditAction;
use Filament\Forms\Components\Radio;
use Filament\Forms\Components\TextInput;
use Filament\Resources\Resource;
use Filament\Schemas\Components\Utilities\Get;
use Filament\Schemas\Schema;
use Filament\Support\Icons\Heroicon;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Table;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;
use UnitEnum;

class UserResource extends Resource
{
    protected static ?string $model = User::class;

    protected static ?string $modelLabel = 'team member';

    protected static ?string $navigationLabel = 'Team & roles';

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedUsers;

    protected static string|UnitEnum|null $navigationGroup = 'Settings';

    protected static ?int $navigationSort = 2;

    public static function form(Schema $schema): Schema
    {
        return $schema->columns(2)->components([
            TextInput::make('name')->required()->maxLength(255),
            TextInput::make('email')->label('Login email')->email()->required()->maxLength(255)->unique(ignoreRecord: true),
            TextInput::make('password')->password()->revealable()
                ->required(fn (string $operation) => $operation === 'create')
                ->dehydrated(fn (?string $state) => filled($state))
                ->rule(Password::default())
                ->autocomplete('new-password')
                ->helperText(fn (string $operation) => $operation === 'edit' ? 'Leave blank to keep the current password. At least 12 characters, with letters and numbers.' : 'At least 12 characters, with letters and numbers.'),
            TextInput::make('password_confirmation')->label('Confirm password')->password()->revealable()
                ->dehydrated(false)
                ->autocomplete('new-password')
                ->same('password')
                ->required(fn (Get $get, string $operation) => $operation === 'create' || filled($get('password')))
                ->visible(fn (Get $get, string $operation) => $operation === 'create' || filled($get('password'))),
            TextInput::make('currentPassword')->label('Your current password')->password()->revealable()
                ->dehydrated(false)
                ->autocomplete('current-password')
                ->currentPassword()
                ->visible(fn (?User $record, string $operation) => $operation === 'edit' && $record?->is(auth()->user()))
                ->required(fn (Get $get, ?User $record, string $operation) => $operation === 'edit'
                    && $record?->is(auth()->user())
                    && (filled($get('password')) || $get('email') !== $record->email))
                ->helperText('Required to change your own login email or password.'),
            Radio::make('role')->options(User::ROLES)->required()->default('editor')
                ->disabled(fn (?User $record) => $record?->isLastAdmin() ?? false)
                ->dehydrated()
                ->helperText(fn (?User $record) => $record?->isLastAdmin() ? 'The last admin must keep the admin role.' : null)
                ->rules([
                    fn (?User $record) => function (string $attribute, mixed $value, \Closure $fail) use ($record) {
                        if ($record?->isLastAdmin() && $value !== 'admin') {
                            $fail('The last admin cannot be changed to another role.');
                        }
                    },
                ]),
        ]);
    }

    public static function table(Table $table): Table
    {
        return $table->columns([
            TextColumn::make('name')->searchable()->description(fn (User $record) => $record->email),
            TextColumn::make('role')->badge()->color(fn (string $state) => ['admin' => 'danger', 'editor' => 'info', 'sales' => 'success', 'hr' => 'warning'][$state] ?? 'gray'),
            TextColumn::make('created_at')->label('Added')->since(),
        ])->recordActions([
            Action::make('activity')->icon('heroicon-o-clock')->color('gray')
                ->url(fn (User $record) => ActivityResource::getUrl('index', ['filters' => ['causer_id' => ['value' => $record->id]]])),
            EditAction::make()
                ->mutateDataUsing(function (array $data): array {
                    unset($data['currentPassword'], $data['password_confirmation']);

                    return $data;
                })
                ->after(function (User $record): void {
                    if ($record->wasChanged('password')) {
                        $record->forceFill(['remember_token' => Str::random(60)])->save();
                    }
                }),
            DeleteAction::make()->hidden(fn (User $record) => $record->is(auth()->user()) || $record->isLastAdmin()),
        ]);
    }

    public static function getPages(): array
    {
        return ['index' => ManageUsers::route('/')];
    }
}
