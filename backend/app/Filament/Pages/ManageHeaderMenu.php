<?php

namespace App\Filament\Pages;

use App\Filament\Concerns\PicksSiteLinks;
use App\Models\Setting;
use App\Support\HeaderMenu;
use BackedEnum;
use Filament\Actions\Action;
use Filament\Forms\Components\Repeater;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\TextInput;
use Filament\Forms\Components\Toggle;
use Filament\Notifications\Notification;
use Filament\Pages\Page;
use Filament\Schemas\Components\Actions;
use Filament\Schemas\Components\EmbeddedSchema;
use Filament\Schemas\Components\Form;
use Filament\Schemas\Schema;
use Filament\Support\Icons\Heroicon;
use UnitEnum;

/**
 * @property-read Schema $form
 */
class ManageHeaderMenu extends Page
{
    use PicksSiteLinks;

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedBars3;

    protected static string|UnitEnum|null $navigationGroup = 'Website';

    protected static ?string $navigationLabel = 'Header menu';

    protected static ?string $title = 'Header menu';

    protected static ?string $slug = 'header-menu';

    protected static ?int $navigationSort = -9;

    /** @var array<string, mixed> */
    public ?array $data = [];

    public static function canAccess(): bool
    {
        return auth()->user()?->canManageContent() ?? false;
    }

    public function getSubheading(): ?string
    {
        return 'This is the website menu: top bar items, then the groups in the panel, then the links under each group. Drag the ↕ handle or use the arrows to reorder. Hide an item to take it off the website after the next build.';
    }

    public function mount(): void
    {
        $this->form->fill(['nav' => HeaderMenu::editorItems()]);
    }

    public function form(Schema $schema): Schema
    {
        return $schema->statePath('data')->components([self::topBar()]);
    }

    public function content(Schema $schema): Schema
    {
        return $schema->components([
            Form::make([EmbeddedSchema::make('form')])
                ->id('form')
                ->livewireSubmitHandler('save')
                ->footer([
                    Actions::make([
                        Action::make('save')->label('Save menu')->submit('save')->keyBindings(['mod+s']),
                    ])->sticky(),
                ]),
        ]);
    }

    public function save(): void
    {
        $setting = Setting::firstOrNew(['key' => 'site']);
        $setting->value = [...($setting->value ?? []), 'nav' => array_values($this->form->getState()['nav'] ?? [])];
        $setting->save();

        Notification::make()->success()->title('Header menu saved')->body('The website shows the changes after its next build.')->send();
    }

    private static function topBar(): Repeater
    {
        return Repeater::make('nav')
            ->label('Top bar')
            ->helperText('Keep it to 5–7 items so the bar fits on laptops.')
            ->schema([
                TextInput::make('id')->hidden()->dehydrated(),
                ...self::linkFields(),
                Toggle::make('hidden')->label('Hide from the website')->columnSpanFull(),
                self::groups()->columnSpanFull(),
            ])
            ->columns(2)
            ->collapsed()
            ->cloneable()
            ->reorderableWithButtons()
            ->defaultItems(0)
            ->maxItems(8)
            ->addActionLabel('Add top bar item')
            ->itemLabel(function (array $state) {
                $count = count(array_filter($state['groups'] ?? [], fn ($group) => empty($group['hidden'])));
                $label = ($state['label'] ?? null) ?: 'New top bar item';

                return $label.($count ? " · {$count} groups" : '').(empty($state['hidden']) ? '' : ' (hidden)');
            });
    }

    private static function groups(): Repeater
    {
        return Repeater::make('groups')
            ->label('Menu groups')
            ->helperText('Each group is a heading in the menu panel, with its links listed underneath.')
            ->schema([
                ...self::linkFields(),
                TextInput::make('description')->label('Short note under the heading')->maxLength(140)
                    ->helperText('Shown in small grey text under this heading in the menu panel.')
                    ->columnSpanFull(),
                Select::make('icon')->label('Icon')->options(HeaderMenu::ICONS)->placeholder('No icon'),
                Toggle::make('hidden')->label('Hide from the website')->columnSpanFull(),
                self::links()->columnSpanFull(),
            ])
            ->columns(2)
            ->collapsed()
            ->cloneable()
            ->reorderableWithButtons()
            ->defaultItems(0)
            ->maxItems(8)
            ->addActionLabel('Add menu group')
            ->itemLabel(function (array $state) {
                $count = count(array_filter($state['links'] ?? [], fn ($link) => empty($link['hidden'])));
                $label = ($state['label'] ?? null) ?: 'New menu group';

                return $label.($count ? " · {$count} links" : '').(empty($state['hidden']) ? '' : ' (hidden)');
            });
    }

    private static function links(): Repeater
    {
        return Repeater::make('links')
            ->label('Links')
            ->helperText('Listed under the group heading. Lists of more than 15 links continue in the next column.')
            ->schema([
                ...self::linkFields(),
                TextInput::make('description')->label('Short note')->maxLength(140)->columnSpanFull(),
                Toggle::make('hidden')->label('Hide from the website')->columnSpanFull(),
            ])
            ->columns(2)
            ->collapsed()
            ->cloneable()
            ->reorderableWithButtons()
            ->defaultItems(0)
            ->maxItems(30)
            ->addActionLabel('Add link')
            ->itemLabel(fn (array $state) => (($state['label'] ?? null) ?: 'New link').(empty($state['hidden']) ? '' : ' (hidden)'));
    }
}
