<?php

namespace Tests\Unit;

use App\Support\ThemeColors;
use PHPUnit\Framework\TestCase;

class ThemeColorsTest extends TestCase
{
    public function test_default_text_colours_meet_wcag_aa_on_white(): void
    {
        foreach (['heading', 'body'] as $key) {
            $this->assertGreaterThanOrEqual(4.5, ThemeColors::contrast(ThemeColors::DEFAULTS[$key], '#ffffff'));
        }
        $this->assertGreaterThanOrEqual(4.5, ThemeColors::contrast(ThemeColors::DEFAULTS['brand'], '#ffffff'));
        $this->assertGreaterThanOrEqual(4.5, ThemeColors::contrast('#ffffff', ThemeColors::DEFAULTS['brand']));
        $this->assertGreaterThanOrEqual(4.5, ThemeColors::contrast('#ffffff', ThemeColors::DEFAULTS['cta']));
        $this->assertGreaterThanOrEqual(4.5, ThemeColors::contrast('#ffffff', ThemeColors::DEFAULTS['accent']));
    }

    public function test_hex_accepts_short_and_bare_values(): void
    {
        $this->assertSame('#225175', ThemeColors::hex('225175'));
        $this->assertSame('#aabbcc', ThemeColors::hex('#abc'));
        $this->assertNull(ThemeColors::hex('navy'));
    }

    public function test_light_text_is_darkened_until_it_can_be_read(): void
    {
        $safe = ThemeColors::readableOnWhite('#f6d7a8');
        $this->assertGreaterThanOrEqual(4.5, ThemeColors::contrast($safe, '#ffffff'));
    }

    public function test_default_tokens_keep_the_current_brand_palette(): void
    {
        $tokens = ThemeColors::tokens(ThemeColors::DEFAULTS);
        $this->assertSame('#225175', $tokens['--color-brand-700']);
        $this->assertSame('#c8490f', $tokens['--color-accent-600']);
        $this->assertSame('#334155', $tokens['--color-body']);
        $this->assertGreaterThanOrEqual(4.5, ThemeColors::contrast($tokens['--color-muted'], '#ffffff'));
    }
}
