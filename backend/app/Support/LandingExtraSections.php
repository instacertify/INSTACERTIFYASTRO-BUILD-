<?php

namespace App\Support;

use Illuminate\Support\Str;

/** Stable anchors for additional sections, independent of their position or design. */
class LandingExtraSections
{
    public static function newId(): string
    {
        return 'x'.Str::lower(Str::random(10));
    }

    public static function validId(mixed $id): bool
    {
        return is_string($id) && (bool) preg_match('/^x[a-z0-9]+$/', $id);
    }

    public static function anchor(array $extra): ?string
    {
        return self::validId($extra['id'] ?? null) ? 'landing-extra-'.$extra['id'] : null;
    }

    public static function position(array $extra): string
    {
        return ($extra['position'] ?? '') === 'top' ? 'top' : (($extra['position'] ?? '') === 'bottom' ? 'bottom' : 'middle');
    }

    public static function hasContent(array $extra): bool
    {
        return filled($extra['heading'] ?? null) || filled($extra['text'] ?? null) || filled($extra['image'] ?? null);
    }

    /** Legacy positional anchors, in the same order as the additional sections. */
    public static function legacy(array $extras): array
    {
        $counts = ['top' => 0, 'middle' => 0, 'bottom' => 0];
        $out = [];
        foreach (array_values($extras) as $i => $extra) {
            $dedicated = 'landing-extra-'.($i + 1);
            $shared = null;
            if (is_array($extra) && self::hasContent($extra)) {
                $position = self::position($extra);
                $shared = 'extra-'.$position.'-'.$counts[$position]++;
            }
            $out[] = ['dedicated' => $dedicated, 'shared' => $shared];
        }

        return $out;
    }

    public static function isMigrated(array $content): bool
    {
        $e = is_array($content['experience'] ?? null) ? $content['experience'] : [];
        if (! empty($e['stable_extra_sections'])) {
            return true;
        }
        foreach ((array) ($e['extra_sections'] ?? []) as $extra) {
            if (is_array($extra) && self::validId($extra['id'] ?? null)) {
                return true;
            }
        }

        return false;
    }

    /** Give legacy additional sections stable ids and move every reference to those ids. */
    public static function migrate(array $content, ?string $path): array
    {
        if (! isset($content['experience']) || ! is_array($content['experience'])) {
            return $content;
        }
        $extras = $content['experience']['extra_sections'] ?? [];
        if (! is_array($extras) || $extras === []) {
            return $content;
        }
        if (self::isMigrated($content)) {
            return self::ensure($content);
        }

        $map = self::mapping($content, $path);
        $legacy = self::legacy($extras);
        $i = 0;
        foreach ($extras as $key => $extra) {
            if (is_array($extra)) {
                $content['experience']['extra_sections'][$key]['id'] = self::legacyStableId($i);
                $content['experience']['extra_sections'][$key]['legacy_anchors'] = array_values(array_filter([
                    $legacy[$i]['dedicated'] ?? null,
                    $legacy[$i]['shared'] ?? null,
                ]));
            }
            $i++;
        }
        $content = self::rewrite($content, $map);
        $content['experience']['stable_extra_sections'] = true;

        return $content;
    }

    private static function legacyStableId(int $i): string
    {
        return 'xlegacy'.($i + 1);
    }

    private static function mapping(array $original, ?string $path): array
    {
        $extras = array_values((array) ($original['experience']['extra_sections'] ?? []));
        $dedicated = LandingEditor::isDedicated($path, $original)
            || ($original['experience']['template'] ?? 'auto') === 'previous';
        $map = [];
        foreach (self::legacy($extras) as $i => $ids) {
            if (! is_array($extras[$i] ?? null)) {
                continue;
            }
            $stable = 'landing-extra-'.self::legacyStableId($i);
            $active = $dedicated ? $ids['dedicated'] : $ids['shared'];
            if ($active) {
                $map[$active] = $stable;
            }
            // A reference left over from another design still belongs to the same section.
            $other = $dedicated ? $ids['shared'] : $ids['dedicated'];
            if ($other && ! isset($map[$other])) {
                $map[$other] = $stable;
            }
        }

        return $map;
    }

    /** Migrate submitted editor data, including data submitted before the form assigned ids. */
    public static function prepare(array $content, array $original, string $path): array
    {
        $content = self::prepareIds($content, $original, $path);
        $anchors = [];
        if (! self::isMigrated($original)) {
            foreach (self::legacy((array) ($original['experience']['extra_sections'] ?? [])) as $i => $ids) {
                $anchors[self::legacyStableId($i)] = array_values(array_filter([$ids['dedicated'], $ids['shared']]));
            }
        } else {
            foreach ((array) ($original['experience']['extra_sections'] ?? []) as $extra) {
                if (is_array($extra) && self::validId($extra['id'] ?? null) && ! empty($extra['legacy_anchors'])) {
                    $anchors[$extra['id']] = array_values((array) $extra['legacy_anchors']);
                }
            }
        }
        foreach ((array) ($content['experience']['extra_sections'] ?? []) as $key => $extra) {
            if (! is_array($extra)) {
                continue;
            }
            unset($content['experience']['extra_sections'][$key]['legacy_anchors']);
            $id = $extra['id'] ?? null;
            if (is_string($id) && isset($anchors[$id])) {
                $content['experience']['extra_sections'][$key]['legacy_anchors'] = $anchors[$id];
            }
        }

        return $content;
    }

    private static function prepareIds(array $content, array $original, string $path): array
    {
        $originalExtras = (array) ($original['experience']['extra_sections'] ?? []);
        if (! self::isMigrated($original) && $originalExtras !== []) {
            if (self::isMigrated($content)) {
                return self::ensure($content);
            }
            if (! isset($content['experience']) || ! is_array($content['experience'])
                || ! array_key_exists('extra_sections', $content['experience'])) {
                return self::ensure($content);
            }

            $remaining = [];
            foreach (array_values($originalExtras) as $i => $extra) {
                if (is_array($extra)) {
                    $remaining[$i] = $extra;
                }
            }
            $submitted = is_array($content['experience']['extra_sections']) ? $content['experience']['extra_sections'] : [];
            $matched = [];

            // Prefer identical sections, then sections whose heading identifies them after an edit.
            foreach ([true, false] as $exact) {
                foreach ($submitted as $key => $extra) {
                    if (! is_array($extra) || isset($matched[$key])) {
                        continue;
                    }
                    foreach ($remaining as $i => $old) {
                        $same = $exact
                            ? self::comparable($extra) == self::comparable($old)
                            : filled($extra['heading'] ?? null) && ($extra['heading'] ?? null) === ($old['heading'] ?? null);
                        if ($same) {
                            $matched[$key] = $i;
                            unset($remaining[$i]);
                            break;
                        }
                    }
                }
            }
            // If the number of sections is unchanged, an edited section keeps its position.
            if (count($submitted) === count($originalExtras)) {
                $position = 0;
                foreach ($submitted as $key => $extra) {
                    if (is_array($extra) && ! isset($matched[$key]) && isset($remaining[$position])) {
                        $matched[$key] = $position;
                        unset($remaining[$position]);
                    }
                    $position++;
                }
            }
            foreach ($submitted as $key => $extra) {
                if (is_array($extra)) {
                    $content['experience']['extra_sections'][$key]['id'] = isset($matched[$key])
                        ? self::legacyStableId($matched[$key])
                        : self::newId();
                }
            }
            $content = self::rewrite($content, self::mapping($original, $path));
            $content['experience']['stable_extra_sections'] = true;
        }

        return self::ensure($content);
    }

    private static function comparable(array $extra): array
    {
        unset($extra['id']);
        $extra = array_filter($extra, fn ($v) => $v !== null && $v !== '' && $v !== []);
        $extra['position'] = self::position($extra);
        ksort($extra);

        return $extra;
    }

    /** Assign ids to new sections and to copies of existing sections. */
    public static function ensure(array $content): array
    {
        $extras = $content['experience']['extra_sections'] ?? null;
        if (! is_array($extras) || $extras === []) {
            return $content;
        }
        $seen = [];
        foreach ($extras as $key => $extra) {
            if (! is_array($extra)) {
                continue;
            }
            $id = $extra['id'] ?? null;
            if (! self::validId($id) || isset($seen[$id])) {
                do {
                    $id = self::newId();
                } while (isset($seen[$id]));
            }
            $seen[$id] = true;
            $content['experience']['extra_sections'][$key]['id'] = $id;
        }
        $content['experience']['stable_extra_sections'] = true;

        return $content;
    }

    private static function rewrite(array $content, array $map): array
    {
        if (! $map) {
            return $content;
        }
        $e = &$content['experience'];
        foreach (['hidden_sections', 'expanded_sections'] as $field) {
            if (isset($e[$field]) && is_array($e[$field])) {
                $values = [];
                foreach ($e[$field] as $id) {
                    $values[] = is_string($id) ? ($map[$id] ?? $id) : $id;
                }
                $e[$field] = array_values(array_unique($values, SORT_REGULAR));
            }
        }
        foreach ([['section_order', 'section'], ['corrections', 'scope']] as [$field, $key]) {
            if (isset($e[$field]) && is_array($e[$field])) {
                foreach ($e[$field] as $i => $row) {
                    if (is_array($row) && isset($row[$key]) && is_string($row[$key]) && isset($map[$row[$key]])) {
                        $e[$field][$i][$key] = $map[$row[$key]];
                    }
                }
            }
        }
        unset($e);

        $walk = function ($value, string $key = '') use (&$walk, $map) {
            if (is_array($value)) {
                foreach ($value as $k => $child) {
                    $value[$k] = $walk($child, is_string($k) ? $k : $key);
                }

                return $value;
            }
            if (is_string($value) && in_array($key, ['href', 'link', 'original'], true) && str_contains($value, '#')) {
                $at = strrpos($value, '#');
                $fragment = substr($value, $at + 1);
                $prefix = substr($value, 0, $at);
                if (isset($map[$fragment]) && ($prefix === '' || str_starts_with($prefix, '/') || preg_match('#^https?://#', $prefix))) {
                    return $prefix.'#'.$map[$fragment];
                }
            }

            return $value;
        };

        return $walk($content);
    }
}
