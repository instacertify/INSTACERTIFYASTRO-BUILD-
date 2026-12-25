<?php

namespace App\Filament\Pages;

use App\Support\Standards\LibraryFiles;
use App\Support\Standards\LibraryImporter;
use BackedEnum;
use Filament\Actions\Action;
use Filament\Forms\Components\FileUpload;
use Filament\Notifications\Notification;
use Filament\Pages\Page;
use Filament\Schemas\Components\Section;
use Filament\Schemas\Components\Text;
use Filament\Schemas\Schema;
use Filament\Support\Icons\Heroicon;
use Illuminate\Support\HtmlString;
use InvalidArgumentException;
use Livewire\Features\SupportFileUploads\TemporaryUploadedFile;
use Symfony\Component\HttpFoundation\StreamedResponse;
use UnitEnum;

/** Lets editors upload BIS library files and apply mandatory, voluntary and HSN updates. */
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
        return 'Upload mandatory and voluntary BIS rows, including HSN codes, then preview and apply. Pages you have already edited keep your status and fees.';
    }

    protected function getHeaderActions(): array
    {
        return [
            Action::make('upload')
                ->label('Upload library files')
                ->icon(Heroicon::OutlinedArrowUpTray)
                ->schema([
                    self::uploadField('isi', 'BIS ISI sheet (mandatory and voluntary)', 'CSV or JSON. Include status and HSN for each product.'),
                    self::uploadField('crs', 'BIS CRS sheet', 'CSV or JSON. Include status and HSN for each product.'),
                    self::uploadField('upcoming', 'Upcoming QCO dates', 'JSON, same shape as the current upcoming file.', jsonOnly: true),
                    self::uploadField('bee', 'BEE star labelling', 'JSON, same shape as the current BEE file.', jsonOnly: true),
                    self::uploadField('labs', 'Lab testing prices', 'JSON object keyed by IS number.', jsonOnly: true),
                ])
                ->action(fn (array $data) => $this->storeUploads($data)),
            Action::make('isiTemplate')
                ->label('ISI CSV template')
                ->icon(Heroicon::OutlinedDocumentArrowDown)
                ->color('gray')
                ->action(fn (): StreamedResponse => response()->streamDownload(fn () => print LibraryFiles::isiTemplate(), 'bis-isi-library.csv')),
            Action::make('crsTemplate')
                ->label('CRS CSV template')
                ->icon(Heroicon::OutlinedDocumentArrowDown)
                ->color('gray')
                ->action(fn (): StreamedResponse => response()->streamDownload(fn () => print LibraryFiles::crsTemplate(), 'bis-crs-library.csv')),
            Action::make('preview')
                ->label('Preview changes')
                ->icon(Heroicon::OutlinedEye)
                ->action(fn () => $this->runImport(dryRun: true)),
            Action::make('apply')
                ->label('Apply library updates')
                ->icon(Heroicon::OutlinedArrowPath)
                ->requiresConfirmation()
                ->modalHeading('Apply the standards library?')
                ->modalDescription('Status, dates, fees, HSN codes and testing prices from the library files are written onto pages you have not edited. A page that becomes mandatory moves to the mandatory section, and the old URL keeps working. Then publish the website.')
                ->action(fn () => $this->runImport(dryRun: false)),
            Action::make('discard')
                ->label('Use built-in files')
                ->icon(Heroicon::OutlinedTrash)
                ->color('gray')
                ->visible(fn () => LibraryFiles::usingUploads())
                ->requiresConfirmation()
                ->modalHeading('Discard uploaded library files?')
                ->modalDescription('Preview and Apply will go back to the library files shipped with the website. Pages already updated stay as they are until you apply again.')
                ->action(function () {
                    LibraryFiles::discardUploads();
                    Notification::make()->title('Uploaded files discarded')->success()->send();
                }),
        ];
    }

    public function content(Schema $schema): Schema
    {
        $source = LibraryFiles::usingUploads()
            ? 'Preview and Apply currently use the files uploaded on this page.'
            : 'Preview and Apply currently use the library files shipped with the website. Upload a new ISI or CRS sheet to replace them.';

        return $schema->components([
            Section::make('Upload mandatory, voluntary and HSN rows')
                ->icon(Heroicon::OutlinedArrowUpTray)
                ->schema([
                    Text::make('Upload a CSV or JSON sheet for BIS ISI products. Each row can be Mandatory or Voluntary, and should include the HSN code. CRS sheets work the same way. Excel users can Save As CSV. Uploading stores the files; it does not change the website until you Apply.'),
                    Text::make($source),
                    Text::make(new HtmlString('Download the <strong>ISI CSV template</strong> or <strong>CRS CSV template</strong> from the buttons above. Keep the header row.')),
                ]),
            Section::make('Change one product yourself')
                ->icon(Heroicon::OutlinedPencilSquare)
                ->schema([
                    Text::make('Open the standard, change the product row status, dates, HSN or BIS fees, and save. A voluntary page that becomes mandatory moves to Mandatory BIS Standard. The old address redirects to the new one. Your status and fees stay in place the next time the library is applied.'),
                    Text::make('To let a later library update overwrite that page again, turn off “Keep my status and fees” on the standard and save.'),
                ]),
            Section::make('Apply the library files')
                ->icon(Heroicon::OutlinedCircleStack)
                ->schema([
                    Text::make('Preview changes first. Apply writes the latest BIS, CRS, BEE and lab prices from the active library files. Editorial titles and copy stay as they are. Rebuild the website afterwards so visitors see the new section, HSN codes and prices.'),
                    ...($this->lastRun ? [Text::make($this->lastRun)] : []),
                    ...collect($this->stats)->map(fn (int $count, string $stat) => Text::make("{$count} {$stat}"))->all(),
                    ...array_map(fn (string $warning) => Text::make($warning), $this->warnings),
                ]),
        ]);
    }

    private static function uploadField(string $name, string $label, string $help, bool $jsonOnly = false): FileUpload
    {
        return FileUpload::make($name)
            ->label($label)
            ->storeFiles(false)
            ->acceptedFileTypes($jsonOnly
                ? ['application/json', 'text/json', 'text/plain']
                : ['application/json', 'text/json', 'text/csv', 'text/plain', 'application/csv', 'application/vnd.ms-excel'])
            ->maxSize(20 * 1024)
            ->helperText($help);
    }

    /** @param  array<string, mixed>  $data */
    private function storeUploads(array $data): void
    {
        $saved = [];
        try {
            foreach (LibraryFiles::FILES as $kind) {
                $file = $data[$kind] ?? null;
                if (is_array($file)) {
                    $file = reset($file) ?: null;
                }
                if (! $file instanceof TemporaryUploadedFile) {
                    continue;
                }
                $result = LibraryFiles::ingest($kind, $file->get(), $file->getClientOriginalName());
                $saved[] = strtoupper($result['kind']).' ('.$result['rows'].' rows)';
            }
        } catch (InvalidArgumentException $e) {
            Notification::make()->title('Library file not saved')->body($e->getMessage())->danger()->send();

            return;
        }

        if ($saved === []) {
            Notification::make()->title('Choose at least one file')->danger()->send();

            return;
        }

        activity()->log('Uploaded standards library files: '.implode(', ', $saved));
        Notification::make()
            ->title('Library files uploaded')
            ->body('Preview changes, then Apply. The website is unchanged until you publish.')
            ->success()
            ->send();
    }

    private function runImport(bool $dryRun): void
    {
        $importer = LibraryImporter::inTransaction(LibraryFiles::activeDir(), false, $dryRun);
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
