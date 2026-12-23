<?php

namespace App\Filament\Components;

use App\Support\WordCopy;
use Closure;
use Filament\Forms\Components\RichEditor;

/** Word-style editing on fields that already exist, without changing how they are stored. */
class WordEditor
{
    /** Longer body copy: emphasis, lists and links. Headings stay on the page layout. */
    public const BODY = [
        ['bold', 'italic', 'underline', 'strike', 'link'],
        ['bulletList', 'orderedList'],
        ['undo', 'redo'],
    ];

    /** Article fields that already store HTML. */
    public const ARTICLE = [
        ['bold', 'italic', 'underline', 'strike', 'link'],
        ['h2', 'h3'],
        ['alignStart', 'alignCenter', 'alignEnd'],
        ['bulletList', 'orderedList', 'blockquote'],
        ['undo', 'redo'],
    ];

    public const ARTICLE_MEDIA = [
        ['bold', 'italic', 'underline', 'strike', 'link'],
        ['h2', 'h3'],
        ['alignStart', 'alignCenter', 'alignEnd'],
        ['bulletList', 'orderedList', 'blockquote'],
        ['table', 'attachFiles', 'customBlocks'],
        ['undo', 'redo'],
    ];

    public static function body(string $name, ?int $maxLength = null): WordBodyEditor
    {
        $editor = WordBodyEditor::make($name)
            ->toolbarButtons(self::BODY)
            ->fileAttachments(false)
            ->minHeight('8rem')
            ->helperText('Bold, italic, underline, lists and links. Existing plain text stays as it is until you add formatting.')
            ->dehydrateStateUsing(fn (mixed $state) => WordCopy::forStorage($state));

        if ($maxLength) {
            $editor->rule(self::plainMax($maxLength));
        }

        return $editor;
    }

    public static function article(RichEditor $editor, bool $media = false): RichEditor
    {
        return $editor->toolbarButtons($media ? self::ARTICLE_MEDIA : self::ARTICLE);
    }

    private static function plainMax(int $max): Closure
    {
        return function () use ($max) {
            return function (string $attribute, mixed $value, Closure $fail) use ($max): void {
                if (mb_strlen(WordCopy::plain($value)) > $max) {
                    $fail("This text may not be longer than {$max} characters.");
                }
            };
        };
    }
}
