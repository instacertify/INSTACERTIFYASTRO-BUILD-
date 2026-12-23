<?php

namespace App\Filament\Pages;

use App\Support\Standards\LibraryImporter;
use BackedEnum;
use Filament\Actions\Action;
use Filament\Notifications\Notification;
use Filament\Pages\Page;
use Filament\Schemas\Components\Section;
use Filament\Schemas\Components\Text;
use Filament\Schemas\Schema;
use Filament\Support\Icons\Heroicon;
use UnitEnum;

/** Lets editors apply the BIS / CRS / BEE library files, or check what would change first. */
class ManageStandardsLibrary extends Page
{
    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedArrowPath;

    protected static string|UnitEnum|null $navigationGroup = 'Standards library';

    protected static ?string $navigationLabel = 'Update library';

    protected static ?string $title = 'Update standards library';

    protected static ?string $slug = 'update-standards-library';

    protected static ?int $navigationSort = 3;

    /** @var array<string, int> */
    public array $stats = [];

    /** @var list<string> */
    public array $warnings = [];

    public ?string $lastRun = null;

    public static function canAccess(): bool
    {
        return auth()->user()?->canManageContent() ?? false;
    }

    public function getSubheading(): ?string
    {
        return 'Use this after a product moves from voluntary to mandatory, a QCO date changes, or BIS / lab prices are updated in the library files. Pages you have already edited keep your status and fees.';
    }

    protected function getHeaderActions(): array
    {
        return [
            Action::make('preview')
                ->label('Preview changes')
                ->icon(Heroicon::OutlinedEye)
                ->action(fn () => $this->runImport(dryRun: true)),
            Action::make('apply')
                ->label('Apply library updates')
                ->icon(Heroicon::OutlinedArrowPath)
                ->requiresConfirmation()
                ->modalHeading('Apply the standards library?')
                ->modalDescription('Status, dates, fees and testing prices from the library files are written onto pages you have not edited. A page that becomes mandatory moves to the mandatory section, and the old URL keeps working. Then publish the website.')
                ->action(fn () => $this->runImport(dryRun: false)),
        ];
    }

    public function content(Schema $schema): Schema
    {
        return $schema->components([
            Section::make('Change one product yourself')
                ->icon(Heroicon::OutlinedPencilSquare)
                ->schema([
                    Text::make('Open the standard, change the product row status, dates or BIS fees, and save. A voluntary page that becomes mandatory moves to Mandatory BIS Standard. The old address redirects to the new one. Your status and fees stay in place the next time the library is applied.'),
                    Text::make('To let a later library update overwrite that page again, turn off “Keep my status and fees” on the standard and save.'),
                ]),
            Section::make('Apply the library files')
                ->icon(Heroicon::OutlinedCircleStack)
                ->schema([
                    Text::make('Preview changes first. Apply writes the latest BIS, CRS, BEE and lab prices from the library files. Editorial titles and copy stay as they are. Rebuild the website afterwards so visitors see the new section and prices.'),
                    ...($this->lastRun ? [Text::make($this->lastRun)] : []),
                    ...collect($this->stats)->map(fn (int $count, string $stat) => Text::make("{$count} {$stat}"))->all(),
                    ...array_map(fn (string $warning) => Text::make($warning), $this->warnings),
                ]),
        ]);
    }

    private function runImport(bool $dryRun): void
    {
        $importer = LibraryImporter::inTransaction(base_path('database/data/standards'), false, $dryRun);
        $this->stats = $importer->stats;
        $this->warnings = $importer->warnings;
        $this->lastRun = $dryRun
            ? 'Preview only. Nothing was saved.'
            : 'Library updates applied. Publish the website to put them live.';

        if (! $dryRun) {
            activity()->log('Imported the standards library: '.collect($importer->stats)->map(fn ($c, $s) => "{$c} {$s}")->implode(', '));
        }

        Notification::make()
            ->title($dryRun ? 'Preview ready' : 'Standards library updated')
            ->body($this->lastRun)
            ->success()
            ->send();
    }
}
