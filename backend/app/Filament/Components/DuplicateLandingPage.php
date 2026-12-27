<?php

namespace App\Filament\Components;

use App\Filament\Resources\LandingPages\LandingPageResource;
use App\Models\LandingPage;
use App\Models\Service;
use App\Support\LandingDuplicate;
use Closure;
use Filament\Actions\Action;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\Textarea;
use Filament\Forms\Components\TextInput;
use Filament\Notifications\Notification;
use Filament\Schemas\Components\Section;
use Filament\Schemas\Components\Utilities\Get;
use Filament\Schemas\Components\Utilities\Set;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class DuplicateLandingPage
{
    public static function make(bool $chooseSource = false): Action
    {
        $resolve = function (Action $action, ?array $data = null) use ($chooseSource): ?LandingPage {
            if ($chooseSource) {
                $selected = (string) ($data['source'] ?? '');
                if (str_starts_with($selected, 'builtin:')) {
                    return LandingDuplicate::fallback(substr($selected, 8));
                }

                return ctype_digit($selected) ? LandingPage::find((int) $selected) : null;
            }
            $record = $action->getRecord();

            return $record instanceof LandingPage ? $record : null;
        };

        $safe = function (): Closure {
            return function (string $attribute, mixed $value, Closure $fail): void {
                if (! is_string($value)) {
                    return;
                }
                if (preg_match('/\bFMCS\b|foreign manufacturers? certification scheme/i', $value)) {
                    $fail('Use another description for this category.');
                }
                if (preg_match('/(?:₹|\bRs\.?|\bINR|\$|€|£)\s*\d|\b\d[\d,.]*\s*(?:rupees|INR)\b/iu', $value)) {
                    $fail('Remove the price. Consulting prices are not shown on landing pages.');
                }
            };
        };

        $fields = [];
        if ($chooseSource) {
            $fields[] = Select::make('source')->label('Landing page to copy')->required()->searchable()->live()
                ->options(function (): array {
                    $options = LandingPage::orderBy('title')->get()->mapWithKeys(
                        fn (LandingPage $page) => [(string) $page->id => $page->title.' — /'.$page->path]
                    )->all();
                    foreach (['wpc-certification' => 'WPC certification', 'lp/lm79-testing' => 'LM-79 lighting testing', 'lp/un38-3-testing' => 'UN 38.3 battery testing'] as $path => $label) {
                        if (! LandingPage::where('path', $path)->exists()) {
                            $options['builtin:'.$path] = $label.' — /'.$path;
                        }
                    }

                    return $options;
                })
                ->afterStateUpdated(function ($state, Set $set): void {
                    $state = (string) $state;
                    $page = str_starts_with($state, 'builtin:')
                        ? LandingDuplicate::fallback(substr($state, 8))
                        : (ctype_digit($state) ? LandingPage::find((int) $state) : null);
                    $service = $page?->service_path;
                    $set('service_path', $service && Service::where('path', $service)->exists() ? $service : null);
                })
                ->columnSpanFull();
        }

        $fields = [
            ...$fields,
            TextInput::make('category')->label('New category or product')->required()->maxLength(80)
                ->placeholder('Medical device testing')->live(onBlur: true)->rule($safe)
                ->helperText('The new page is saved as a draft. You can edit every section before publishing it.')
                ->afterStateUpdated(function ($state, $old, Get $get, Set $set): void {
                    $category = trim((string) $state);
                    $old = trim((string) $old);
                    $path = (string) $get('path');
                    $previousSlug = $old !== '' ? 'lp/'.trim(substr(Str::slug($old), 0, 100), '-') : '';
                    if ($path === '' || ($previousSlug !== '' && ($path === $previousSlug || preg_match('/^'.preg_quote($previousSlug, '/').'-\d+$/', $path)))) {
                        $set('path', $category !== '' ? LandingDuplicate::suggestPath($category) : '');
                    }
                    if (blank($get('headline')) || $get('headline') === $old) {
                        $set('headline', $category);
                    }
                })->columnSpanFull(),
            TextInput::make('path')->label('New URL')->maxLength(120)->prefix('instacertify.com/')
                ->placeholder('lp/medical-device-testing')
                ->regex('/^[a-z0-9]+(?:[-\/][a-z0-9]+)*$/')
                ->validationMessages(['regex' => 'Use lowercase letters, numbers, hyphens and slashes only.'])
                ->rule(fn (): Closure => function (string $attribute, mixed $value, Closure $fail): void {
                    if (filled($value) && LandingDuplicate::pathTaken((string) $value)) {
                        $fail('Another page already uses this URL.');
                    }
                })
                ->helperText('Leave empty to create a URL from the category name.')->columnSpanFull(),
            TextInput::make('headline')->label('Headline (H1)')->maxLength(80)->rule($safe)
                ->helperText('Leave empty to use the category name.')->columnSpanFull(),
            Textarea::make('subheadline')->label('Introduction')->rows(2)->maxLength(240)->rule($safe)
                ->helperText('Leave empty to keep the introduction from the copied page.')->columnSpanFull(),
            Select::make('service_path')->label('Service for leads')->searchable()
                ->options(fn () => Service::orderBy('title')->pluck('title', 'path'))
                ->helperText('Enquiries from the new page are tagged with this service.')->columnSpanFull(),
            Select::make('design')->label('Design')->required()->default('same')->selectablePlaceholder(false)
                ->options([
                    'same' => 'Keep the design and interactive tools of the copied page',
                    'unified' => 'Use the shared interactive design',
                ])->columnSpanFull(),
            Section::make('Replace wording across the new page')->compact()->columns(2)->collapsed()->columnSpanFull()
                ->description('Optional. Replace the original product or service name throughout the copied page, including its interactive sections.')
                ->schema([
                    TextInput::make('find')->label('Wording to find')->maxLength(120)->placeholder('EMI/EMC'),
                    TextInput::make('replace')->label('Replace with')->maxLength(120)->rule($safe)
                        ->helperText('Leave empty to use the new category name.'),
                ]),
        ];

        return Action::make($chooseSource ? 'duplicateAny' : 'duplicate')
            ->label($chooseSource ? 'Duplicate a landing page' : 'Duplicate')
            ->icon('heroicon-o-document-duplicate')
            ->color('gray')
            ->authorize(fn (): bool => LandingPageResource::canCreate())
            ->modalHeading(function (Action $action) use ($chooseSource): string {
                $record = $chooseSource ? null : $action->getRecord();

                return $record instanceof LandingPage ? 'Duplicate '.$record->title : 'Duplicate a landing page';
            })
            ->modalDescription('Create a separate draft for a new category from the last saved version. The original page stays as it is.')
            ->modalSubmitActionLabel('Create draft and edit')
            ->modalWidth('2xl')
            ->fillForm(function (Action $action) use ($chooseSource): array {
                $record = $chooseSource ? null : $action->getRecord();
                $service = $record instanceof LandingPage ? $record->service_path : null;

                return [
                    'category' => '',
                    'path' => '',
                    'headline' => '',
                    'design' => 'same',
                    'service_path' => $service && Service::where('path', $service)->exists() ? $service : null,
                ];
            })
            ->schema($fields)
            ->action(function (array $data, Action $action, \Filament\Schemas\Schema $schema) use ($resolve): void {
                abort_unless(LandingPageResource::canCreate(), 403);
                $source = $resolve($action, $data);
                abort_unless($source instanceof LandingPage, 404);
                try {
                    $copy = LandingDuplicate::create($source, $data);
                } catch (ValidationException $exception) {
                    $errors = [];
                    foreach ($exception->errors() as $key => $messages) {
                        $errors[$schema->getStatePath().'.'.$key] = $messages;
                    }
                    throw ValidationException::withMessages($errors);
                }
                Notification::make()->title('Draft created')->body('Edit the new category page, then publish it when it is ready.')->success()->send();
                $action->redirect(LandingPageResource::getUrl('edit', ['record' => $copy]));
            });
    }
}
