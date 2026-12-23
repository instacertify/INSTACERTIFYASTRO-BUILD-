<?php

namespace App\Support;

use Tiptap\Editor;

/** Plain CMS copy, and the HTML a Word-style editor uses for the same words. */
class WordCopy
{
    public static function looksLikeHtml(mixed $value): bool
    {
        return is_string($value) && (bool) preg_match('/<[a-z][\s\S]*>/i', $value);
    }

    /** TipTap stores a document array in the form; the website stores HTML or plain text. */
    public static function html(mixed $value): string
    {
        if (is_array($value)) {
            return (new Editor)->setContent($value)->getHTML();
        }

        return is_string($value) ? $value : '';
    }

    /** Wrap stored plain text so the editor can show paragraphs and line breaks. */
    public static function forEditor(mixed $value): mixed
    {
        if (! is_string($value) || trim($value) === '' || self::looksLikeHtml($value)) {
            return $value;
        }

        $parts = preg_split("/\n\s*\n/", $value) ?: [$value];

        return collect($parts)
            ->map(fn (string $part) => '<p>'.nl2br(e($part), false).'</p>')
            ->implode('');
    }

    /**
     * Keep unformatted editor HTML as the original plain text, so a save does not
     * rewrite fields that nobody formatted.
     */
    public static function forStorage(mixed $value): mixed
    {
        if ($value === null) {
            return null;
        }

        $html = trim(self::html($value));
        if ($html === '' || $html === '<p></p>' || $html === '<p><br></p>' || $html === '<p><br/></p>') {
            return null;
        }

        if (! self::looksLikeHtml($html) || self::isUnformatted($html)) {
            $plain = self::plain($html);

            return $plain === '' ? null : $plain;
        }

        return $html;
    }

    public static function plain(mixed $value): string
    {
        $text = self::html($value);
        $text = preg_replace('/<\s*br\s*\/?\s*>/i', "\n", $text) ?? $text;
        $text = preg_replace('/<\/p>\s*<p\b[^>]*>/i', "\n\n", $text) ?? $text;
        $text = html_entity_decode(strip_tags($text), ENT_QUOTES | ENT_HTML5, 'UTF-8');

        return trim(preg_replace("/[ \t]+\n/", "\n", $text) ?? $text);
    }

    /** True when the HTML is only paragraphs and line breaks, with no formatting. */
    public static function isUnformatted(string $html): bool
    {
        $stripped = preg_replace('/<\/?(?:p|br)\b[^>]*>/i', '', $html) ?? $html;

        return ! self::looksLikeHtml($stripped) && ! preg_match('/\s(?:style|class|id)=/i', $html);
    }
}
