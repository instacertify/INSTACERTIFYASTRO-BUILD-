<?php

namespace App\Filament\Resources\Pages;

use App\Filament\Components\ClientLogosToggle;
use App\Filament\Components\IconAlign;
use App\Filament\Components\IconPicker;
use App\Filament\Components\ImageUpload;
use App\Filament\Components\SeoSection;
use App\Filament\Components\WordEditor;
use App\Filament\Resources\Pages\Pages\CreatePage;
use App\Filament\Resources\Pages\Pages\EditPage;
use App\Filament\Resources\Pages\Pages\ListPages;
use App\Models\Page;
use BackedEnum;
use Filament\Actions\EditAction;
use Filament\Forms\Components\CodeEditor;
use Filament\Forms\Components\CodeEditor\Enums\Language;
use Filament\Forms\Components\Repeater;
use Filament\Forms\Components\RichEditor;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\Textarea;
use Filament\Forms\Components\TextInput;
use Filament\Forms\Components\ToggleButtons;
use Filament\Resources\Resource;
use Filament\Schemas\Components\Fieldset;
use Filament\Schemas\Components\Section;
use Filament\Schemas\Components\Utilities\Get;
use Filament\Schemas\Schema;
use Filament\Support\Icons\Heroicon;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Filters\SelectFilter;
use Filament\Tables\Table;
use UnitEnum;

class PageResource extends Resource
{
    protected static ?string $model = Page::class;

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedDocument;

    protected static string|UnitEnum|null $navigationGroup = 'Website';

    protected static ?int $navigationSort = 3;

    protected static ?string $recordTitleAttribute = 'title';

    public static function form(Schema $schema): Schema
    {
        return $schema
            ->columns(3)
            ->components([
                Section::make()->columnSpan(2)->schema([
                    TextInput::make('title')->required(),
                    TextInput::make('path')->required()->unique(ignoreRecord: true)->prefix('instacertify.com/')
                        ->rule(fn (?Page $record) => function (string $attribute, mixed $value, \Closure $fail) use ($record) {
                            if (\App\Models\LandingPage::websitePathTaken((string) $value, $record?->path)) {
                                $fail('This URL is already used by the website.');
                            }
                        }),
                    Textarea::make('excerpt')->rows(2)
                        ->helperText(fn (Get $get) => $get('template') === 'about' ? 'The introduction under the page title.' : null),
                    WordEditor::article(ImageUpload::inEditor(RichEditor::make('content'), 'pages/inline'), media: true)
                        ->label(fn (Get $get) => $get('template') === 'about' ? 'Our story' : 'Content'),
                ]),
                Section::make('Publishing')->columnSpan(1)->schema([
                    Select::make('template')->options(Page::TEMPLATES)->required()->default('default')->live(),
                    ToggleButtons::make('status')->options(Page::STATUSES)->inline()->default('published')->required()
                        ->colors(['draft' => 'gray', 'published' => 'success']),
                    ImageUpload::make('image', 'pages'),
                    ClientLogosToggle::make(),
                ]),
                self::aboutSections(),
                \App\Filament\Components\ServiceSummaryFields::make()
                    ->visible(fn (Get $get) => $get('template') === 'landing'),
                Section::make('Structured blocks')
                    ->description('Imported landing/hub sections. Edit with care.')
                    ->columnSpanFull()
                    ->collapsed()
                    ->visible(fn (?Page $record, Get $get) => $get('template') !== 'about' && filled($record?->data))
                    ->schema([
                        CodeEditor::make('data')->hiddenLabel()->language(Language::Json)
                            ->formatStateUsing(fn ($state) => $state ? json_encode($state, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) : null)
                            ->dehydrateStateUsing(fn (?string $state) => filled($state) ? json_decode($state, true) : null)
                            ->rule('nullable')->rule('json'),
                    ]),
                SeoSection::make(),
            ]);
    }

    /** The About fields edit "about" rather than "data" so they never share form state with the raw JSON editor. */
    public static function aboutBlocksForForm(array $data): array
    {
        if (($data['template'] ?? null) === 'about') {
            $data['about'] = $data['data'] ?? [];
        }
        if (($data['template'] ?? null) === 'landing') {
            $data['summaryDetails'] = is_array($data['data']['summaryDetails'] ?? null) ? $data['data']['summaryDetails'] : [];
        }

        return $data;
    }

    public static function aboutBlocksForSave(array $data, ?Page $record = null): array
    {
        if (($data['template'] ?? null) === 'about') {
            $data['data'] = $data['about'] ?? null;
        }
        unset($data['about']);

        if (($data['template'] ?? null) === 'landing' && is_array($data['summaryDetails'] ?? null)) {
            $summary = array_filter($data['summaryDetails'], fn ($value) => is_string($value) && trim($value) !== '');
            $blocks = array_key_exists('data', $data) ? $data['data'] : $record?->data;
            $blocks = is_array($blocks) ? $blocks : [];
            if ($summary !== [] || array_key_exists('summaryDetails', $blocks)) {
                if ($summary !== []) {
                    $blocks['summaryDetails'] = $summary;
                } else {
                    unset($blocks['summaryDetails']);
                }
                $data['data'] = $blocks;
            }
        }
        unset($data['summaryDetails']);

        return $data;
    }

    private static function aboutSections(): Section
    {
        $points = fn (string $name, string $label, int $max) => Repeater::make($name)->hiddenLabel()->schema([
            TextInput::make('title')->required()->maxLength(60),
            IconPicker::make(),
            ImageUpload::icon('iconImage', 'icons/pages')->columnSpanFull(),
            Textarea::make('text')->required()->rows(2)->maxLength(240)->columnSpanFull(),
        ])->columns(2)->maxItems($max)->reorderableWithDragAndDrop()->collapsed()->addActionLabel("Add {$label}")
            ->itemLabel(fn (array $state) => $state['title'] ?? null);

        return Section::make('About page sections')
            ->description('Each section is hidden when it has no items.')
            ->columnSpanFull()
            ->visible(fn (Get $get) => $get('template') === 'about')
            ->statePath('about')
            ->schema([
                Fieldset::make('Timeline beside the story')->columns(1)->schema([
                    Repeater::make('milestones')->hiddenLabel()->schema([
                        TextInput::make('year')->required()->maxLength(12)->placeholder('2015'),
                        TextInput::make('text')->required()->maxLength(120),
                    ])->columns(['default' => 1, 'sm' => 4])->maxItems(6)->reorderableWithDragAndDrop()->addActionLabel('Add milestone')
                        ->itemLabel(fn (array $state) => $state['year'] ?? null),
                ]),
                Fieldset::make('Quality certification')->columns(2)->schema([
                    TextInput::make('quality_standard')->label('Standard')->maxLength(40)->placeholder('ISO 9001:2015')
                        ->helperText('Also shown as a badge under the page title. Leave empty to hide this section.'),
                    TextInput::make('quality_heading')->label('Heading')->maxLength(100),
                    WordEditor::body('quality_text', 500)->label('Text')->columnSpanFull(),
                    Repeater::make('quality_points')->label('Points')->simple(TextInput::make('text')->required()->maxLength(120))
                        ->maxItems(6)->reorderableWithDragAndDrop()->addActionLabel('Add point')->columnSpanFull(),
                    TextInput::make('quality_certificate_no')->label('Certificate number')->maxLength(60),
                    TextInput::make('quality_certified_by')->label('Certified by')->maxLength(100),
                    ImageUpload::make('quality_image', 'pages/quality', maxWidth: 800)->label('Certificate or badge image')->columnSpanFull()
                        ->helperText('Optional: your certificate or the certification body\'s mark. Do not use the ISO logo; ISO does not allow certified companies to use it.'),
                ]),
                Fieldset::make('Numbers')->columns(1)->schema([
                    TextInput::make('stats_heading')->label('Heading')->maxLength(80),
                    Repeater::make('stats')->hiddenLabel()->schema([
                        TextInput::make('value')->required()->maxLength(10)->placeholder('3000+'),
                        TextInput::make('label')->required()->maxLength(40),
                    ])->columns(2)->grid(2)->maxItems(8)->reorderableWithDragAndDrop()->addActionLabel('Add number')
                        ->itemLabel(fn (array $state) => trim(($state['value'] ?? '').' '.($state['label'] ?? '')) ?: null),
                ]),
                Fieldset::make('Mission & values')->columns(1)->schema([
                    TextInput::make('values_heading')->label('Heading')->maxLength(80),
                    WordEditor::body('values_intro', 240)->label('Introduction'),
                    IconAlign::make('values_icon_align'),
                    $points('values', 'value', 6),
                ]),
                Fieldset::make('Why choose us')->columns(1)->schema([
                    TextInput::make('reasons_heading')->label('Heading')->maxLength(80),
                    WordEditor::body('reasons_intro', 240)->label('Introduction'),
                    IconAlign::make('reasons_icon_align'),
                    $points('reasons', 'reason', 8),
                ]),
            ]);
    }

    public static function table(Table $table): Table
    {
        return $table
            ->defaultSort('path')
            ->columns([
                TextColumn::make('title')->searchable(['title', 'path'])->description(fn (Page $record) => $record->url())->wrap(),
                TextColumn::make('template')->badge()->formatStateUsing(fn (string $state) => Page::TEMPLATES[$state] ?? $state),
                TextColumn::make('status')->badge()->color(fn (string $state) => $state === 'published' ? 'success' : 'gray'),
                TextColumn::make('updated_at')->since()->sortable(),
            ])
            ->filters([SelectFilter::make('template')->options(Page::TEMPLATES)])
            ->recordActions([EditAction::make()]);
    }

    public static function getPages(): array
    {
        return [
            'index' => ListPages::route('/'),
            'create' => CreatePage::route('/create'),
            'edit' => EditPage::route('/{record}/edit'),
        ];
    }
}
