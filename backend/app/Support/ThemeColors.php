<?php

namespace App\Support;

use App\Models\Setting;

/**
 * Website colours (Site settings → Branding). Defaults match the current navy / orange scheme.
 * Heading, body and muted text always stay dark enough to read on a white page (WCAG AA, 4.5:1).
 */
class ThemeColors
{
    public const DEFAULTS = [
        'brand' => '#225175',
        'accent' => '#c8490f',
        'cta' => '#bf5519',
        'heading' => '#225175',
        'body' => '#334155',
    ];

    /** Hand-tuned palette used while the default brand and accent colours are unchanged. */
    private const DEFAULT_BRAND = [
        '50' => '#eef7fb',
        '100' => '#d5ebf5',
        '200' => '#acd6ea',
        '300' => '#77b9d8',
        '400' => '#3e94bf',
        '500' => '#1c76a3',
        '700' => '#225175',
        '800' => '#1b415e',
    ];

    private const DEFAULT_ACCENT = [
        '50' => '#fff4ed',
        '100' => '#ffe5d3',
        '200' => '#fec6a5',
        '400' => '#f68a4e',
        '500' => '#ef6a24',
        '600' => '#c8490f',
        '700' => '#a63b0b',
    ];

    /** @return array{brand: string, accent: string, cta: string, heading: string, body: string} */
    public static function settings(): array
    {
        return self::normalize(Setting::get('site', [])['colors'] ?? []);
    }

    /**
     * @param  array<string, mixed>  $input
     * @return array{brand: string, accent: string, cta: string, heading: string, body: string}
     */
    public static function normalize(array $input): array
    {
        $brand = self::hex($input['brand'] ?? null) ?? self::DEFAULTS['brand'];
        $accent = self::hex($input['accent'] ?? null) ?? self::DEFAULTS['accent'];
        $cta = self::hex($input['cta'] ?? null) ?? self::DEFAULTS['cta'];
        $heading = self::hex($input['heading'] ?? null) ?? $brand;
        $body = self::hex($input['body'] ?? null) ?? self::DEFAULTS['body'];

        return compact('brand', 'accent', 'cta', 'heading', 'body');
    }

    /** @return array{brand: string, accent: string, cta: string, heading: string, body: string, tokens: array<string, string>} */
    public static function forApi(): array
    {
        $colors = self::settings();

        return [...$colors, 'tokens' => self::tokens($colors)];
    }

    /**
     * CSS custom properties the website applies on every page.
     *
     * @param  array{brand: string, accent: string, cta: string, heading: string, body: string}  $colors
     * @return array<string, string>
     */
    public static function tokens(array $colors): array
    {
        $colors = self::normalize($colors);
        $brand = $colors['brand'] === self::DEFAULTS['brand']
            ? self::DEFAULT_BRAND
            : self::brandScale($colors['brand']);
        $accent = $colors['accent'] === self::DEFAULTS['accent']
            ? self::DEFAULT_ACCENT
            : self::accentScale($colors['accent']);
        $muted = $colors['body'] === self::DEFAULTS['body']
            ? '#475569'
            : self::readableOnWhite(self::mix($colors['body'], '#ffffff', 0.18));
        $tokens = [
            '--color-heading' => $colors['heading'],
            '--color-body' => $colors['body'],
            '--color-muted' => $muted,
            '--color-cta' => $colors['cta'],
            '--color-cta-hover' => self::mix($colors['cta'], '#000000', 0.14),
            '--color-slate-400' => '#64748b',
            '--color-slate-500' => $muted,
            '--color-slate-600' => $muted,
            '--color-slate-700' => $colors['body'],
            '--color-slate-800' => self::mix($colors['body'], '#000000', 0.22),
        ];
        foreach ($brand as $step => $hex) {
            $tokens["--color-brand-{$step}"] = $hex;
        }
        foreach ($accent as $step => $hex) {
            $tokens["--color-accent-{$step}"] = $hex;
        }

        return $tokens;
    }

    public static function hex(mixed $value): ?string
    {
        $value = strtolower(trim((string) $value));
        if ($value === '') {
            return null;
        }
        if ($value[0] !== '#') {
            $value = '#'.$value;
        }
        if (preg_match('/^#([0-9a-f]{3})$/', $value, $m)) {
            $value = '#'.$m[1][0].$m[1][0].$m[1][1].$m[1][1].$m[1][2].$m[1][2];
        }

        return preg_match('/^#[0-9a-f]{6}$/', $value) ? $value : null;
    }

    public static function contrast(string $a, string $b): float
    {
        $l1 = self::luminance($a);
        $l2 = self::luminance($b);
        $light = max($l1, $l2);
        $dark = min($l1, $l2);

        return ($light + 0.05) / ($dark + 0.05);
    }

    public static function readableOnWhite(string $hex, float $min = 4.5): string
    {
        $hex = self::hex($hex) ?? '#334155';
        for ($i = 0; $i < 16 && self::contrast($hex, '#ffffff') < $min; $i++) {
            $hex = self::mix($hex, '#000000', 0.12);
        }

        return $hex;
    }

    /** Darken a hue until white text on it meets WCAG AA. */
    public static function overlayInk(mixed $hex, float $min = 4.5): string
    {
        return self::readableOnWhite(self::hex($hex) ?? '#075477', $min);
    }

    public static function rgba(string $hex, float $alpha): string
    {
        [$r, $g, $b] = self::rgb(self::hex($hex) ?? '#075477');

        return sprintf('rgb(%d %d %d / %s)', $r, $g, $b, rtrim(rtrim(number_format($alpha, 2, '.', ''), '0'), '.'));
    }

    public static function mixHex(string $from, string $to, float $amount): string
    {
        return self::mix(self::hex($from) ?? '#075477', self::hex($to) ?? '#ffffff', $amount);
    }

    /** @return array<string, string> */
    private static function brandScale(string $brand): array
    {
        $brand = self::readableOnWhite($brand);

        return [
            '50' => self::mix($brand, '#ffffff', 0.92),
            '100' => self::mix($brand, '#ffffff', 0.82),
            '200' => self::mix($brand, '#ffffff', 0.64),
            '300' => self::mix($brand, '#ffffff', 0.42),
            '400' => self::mix($brand, '#ffffff', 0.22),
            '500' => self::mix($brand, '#ffffff', 0.08),
            '700' => $brand,
            '800' => self::mix($brand, '#000000', 0.18),
        ];
    }

    /** @return array<string, string> */
    private static function accentScale(string $accent): array
    {
        $accent = self::readableOnWhite($accent);

        return [
            '50' => self::mix($accent, '#ffffff', 0.92),
            '100' => self::mix($accent, '#ffffff', 0.82),
            '200' => self::mix($accent, '#ffffff', 0.62),
            '400' => self::mix($accent, '#ffffff', 0.28),
            '500' => self::mix($accent, '#ffffff', 0.12),
            '600' => $accent,
            '700' => self::mix($accent, '#000000', 0.16),
        ];
    }

    private static function mix(string $from, string $to, float $amount): string
    {
        [$r1, $g1, $b1] = self::rgb($from);
        [$r2, $g2, $b2] = self::rgb($to);
        $mix = fn (int $a, int $b) => (int) round($a + ($b - $a) * $amount);

        return sprintf('#%02x%02x%02x', $mix($r1, $r2), $mix($g1, $g2), $mix($b1, $b2));
    }

    /** @return array{0: int, 1: int, 2: int} */
    private static function rgb(string $hex): array
    {
        $hex = ltrim(self::hex($hex) ?? '#000000', '#');

        return [hexdec(substr($hex, 0, 2)), hexdec(substr($hex, 2, 2)), hexdec(substr($hex, 4, 2))];
    }

    private static function luminance(string $hex): float
    {
        $channel = function (int $value): float {
            $c = $value / 255;

            return $c <= 0.04045 ? $c / 12.92 : (($c + 0.055) / 1.055) ** 2.4;
        };
        [$r, $g, $b] = self::rgb($hex);

        return 0.2126 * $channel($r) + 0.7152 * $channel($g) + 0.0722 * $channel($b);
    }
}
