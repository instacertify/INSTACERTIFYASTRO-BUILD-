<?php

namespace Tests\Unit;

use App\Support\WordCopy;
use PHPUnit\Framework\TestCase;

class WordCopyTest extends TestCase
{
    public function test_plain_text_is_wrapped_for_the_editor_and_saved_back_unchanged(): void
    {
        $plain = "First paragraph.\n\nSecond line.";

        $this->assertSame('<p>First paragraph.</p><p>Second line.</p>', WordCopy::forEditor($plain));
        $this->assertSame($plain, WordCopy::forStorage(WordCopy::forEditor($plain)));
        $this->assertSame('Already plain', WordCopy::forStorage('Already plain'));
    }

    public function test_formatted_copy_is_kept_as_html(): void
    {
        $html = '<p>BIS <strong>CRS</strong> registration.</p>';

        $this->assertSame($html, WordCopy::forEditor($html));
        $this->assertSame($html, WordCopy::forStorage($html));
        $this->assertSame('BIS CRS registration.', WordCopy::plain($html));
    }

    public function test_empty_editor_html_is_stored_as_empty(): void
    {
        $this->assertNull(WordCopy::forStorage('<p></p>'));
        $this->assertNull(WordCopy::forStorage(''));
    }

    public function test_tiptap_document_saves_unformatted_copy_as_plain_text(): void
    {
        $doc = [
            'type' => 'doc',
            'content' => [
                ['type' => 'paragraph', 'content' => [['type' => 'text', 'text' => 'Plain answer.']]],
            ],
        ];

        $this->assertSame('Plain answer.', WordCopy::forStorage($doc));
        $this->assertSame('Plain answer.', WordCopy::plain($doc));
    }
}
