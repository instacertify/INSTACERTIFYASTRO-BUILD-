<?php

namespace App\Filament\Pages;

use App\Models\Industry;
use App\Models\Redirect;
use App\Models\Setting;
use BackedEnum;
use Filament\Pages\Page;
use Filament\Schemas\Components\Section;
use Filament\Schemas\Components\Text;
use Filament\Schemas\Schema;
use Filament\Support\Icons\Heroicon;
use Illuminate\Support\Facades\File;
use UnitEnum;

/** Indexing inventory: duplicate industry URLs, 410s, last audit files, Search Console connection. */
class ManageSeo extends Page
{
    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedMagnifyingGlass;

    protected static string|UnitEnum|null $navigationGroup = 'Website';

    protected static ?string $navigationLabel = 'SEO overview';

    protected static ?string $title = 'SEO overview';

    protected static ?string $slug = 'seo-overview';

    protected static ?int $navigationSort = 9;

    public static function canAccess(): bool
    {
        return auth()->user()?->canManageContent() ?? false;
    }

    public function content(Schema $schema): Schema
    {
        $industries = Industry::published()->orderBy('name')->get(['name', 'slug']);
        $gone = Redirect::where('is_active', true)->where('status_code', Redirect::GONE)->orderBy('from_path')->pluck('from_path');
        $integrations = Setting::get('site', [])['integrations'] ?? [];
        $property = $integrations['searchConsoleProperty'] ?? null;
        $audit = $this->report('seo-audit.json');
        $schemaReport = $this->report('schema-report.json');

        return $schema->components([
            Section::make('Search Console')
                ->schema([
                    Text::make($property
                        ? "Property saved as {$property}. The Search Console API is not connected on this server, so clicks and coverage stay in Google until a service account is added."
                        : 'No Search Console property is saved. Add it under Site settings → Tracking & verification. The API stays disconnected until credentials exist on the server.'),
                ]),
            Section::make('Duplicate industry URLs')
                ->description('Each industry is still served at the old root URL and at /industries/{slug}. The root URL canonicals to /industries/{slug} and is left out of the sitemap. Do not 301 the root URLs until a redirect map is approved.')
                ->schema($industries->isEmpty()
                    ? [Text::make('No published industries.')]
                    : $industries->map(fn (Industry $industry) => Text::make("/{$industry->slug}  →  canonical /industries/{$industry->slug}"))->all()),
            Section::make('Gone URLs (410)')
                ->schema($gone->isEmpty()
                    ? [Text::make('No 410 redirects yet. Add them under Redirects when a URL should leave the index.')]
                    : $gone->map(fn (string $path) => Text::make($path))->all()),
            Section::make('Last build audits')
                ->schema([
                    Text::make($audit ?: 'No seo-audit.json on this server. After a frontend build, run npm run audit:seo -- --json=seo-audit.json and copy the file to storage/app.'),
                    Text::make($schemaReport ?: 'No schema-report.json on this server. After a frontend build, run npm run audit:schema -- --json=schema-report.json and copy the file to storage/app.'),
                ]),
        ]);
    }

    private function report(string $name): ?string
    {
        $path = storage_path('app/'.$name);
        if (! File::exists($path)) {
            return null;
        }
        $data = json_decode(File::get($path), true);
        if (! is_array($data)) {
            return "{$name} could not be read.";
        }
        $errors = is_array($data['errors'] ?? null) ? count($data['errors'], COUNT_RECURSIVE) : 0;

        return "{$name}: last written ".date('j M Y, H:i', File::lastModified($path)).($errors ? "; nested error entries: {$errors}." : '.');
    }
}
