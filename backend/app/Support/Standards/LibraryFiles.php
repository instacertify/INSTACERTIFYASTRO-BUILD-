<?php

namespace App\Support\Standards;

use Illuminate\Support\Facades\File;
use InvalidArgumentException;

/**
 * Library files editors can upload: BIS ISI (mandatory and voluntary), CRS, upcoming QCOs, BEE and lab prices.
 * Uploads are stored privately and never overwrite the files in the repository. Apply is a separate admin action.
 */
class LibraryFiles
{
    public const FILES = ['isi', 'crs', 'upcoming', 'bee', 'labs'];

    public static function defaultDir(): string
    {
        return base_path('database/data/standards');
    }

    public static function uploadDir(): string
    {
        return storage_path('app/standards-library');
    }

    public static function usingUploads(): bool
    {
        return self::activeDir() === self::uploadDir();
    }

    public static function activeDir(): string
    {
        $dir = self::uploadDir();
        foreach (self::FILES as $file) {
            if (! is_file("{$dir}/{$file}.json")) {
                return self::defaultDir();
            }
        }

        return $dir;
    }

    /** @return array{kind: string, rows: int} */
    public static function ingest(string $kind, string $contents, string $filename): array
    {
        if (! in_array($kind, self::FILES, true)) {
            throw new InvalidArgumentException('Unknown library file.');
        }

        $contents = preg_replace('/^\xEF\xBB\xBF/', '', $contents) ?? $contents;
        $ext = strtolower(pathinfo($filename, PATHINFO_EXTENSION));
        $rows = match (true) {
            $ext === 'json' || str_starts_with(ltrim($contents), '[') || str_starts_with(ltrim($contents), '{') => self::fromJson($kind, $contents),
            in_array($kind, ['isi', 'crs'], true) => self::fromCsv($kind, $contents),
            default => throw new InvalidArgumentException(strtoupper($kind).' must be a JSON file.'),
        };

        self::seedUploads();
        File::put(self::uploadDir()."/{$kind}.json", json_encode($rows, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)."\n");

        return ['kind' => $kind, 'rows' => is_array($rows) ? count($rows) : 0];
    }

    public static function discardUploads(): void
    {
        File::deleteDirectory(self::uploadDir());
    }

    public static function isiTemplate(): string
    {
        return self::csv([
            ['is', 'title', 'broad', 'hsn', 'hsn4', 'hsn8', 'status', 'order', 'fee_large', 'fee_medium', 'fee_small', 'fee_micro', 'unit'],
            ['IS 302 (Part 2/Sec 9): 2009', 'Grills, toasters and similar portable cooking appliances', 'Electrical Appliances', '85166000', '8516', '85166000', 'Mandatory', 'Electrical Appliances (Quality Control) Order, 2025; since 01-03-2025', '46000', '37000', '23000', '9200', '1 PCS'],
            ['IS 1', 'Specification for The National Flag of India (Cotton Khadi)', 'Textiles', '63062990', '6306', '63062990', 'Voluntary (ISI on request)', 'Not under any QCO as per available records', '46000', '37000', '23000', '9200', '1 FLAG'],
        ]);
    }

    public static function crsTemplate(): string
    {
        return self::csv([
            ['sno', 'product', 'is', 'broad', 'hsn', 'hsn4', 'hsn8', 'status', 'order', 'fee_micro', 'fee_small', 'fee_large', 'remarks'],
            ['1', 'Mobile Phones', 'IS 13252 (Part 1)', 'Electronics & IT Goods', '85171300', '8517', '85171300', 'Mandatory (CRS Registration)', 'CRO Phase-II; effective 2014', '7000', '14500', '27000', 'Registration per model per factory'],
        ]);
    }

    private static function seedUploads(): void
    {
        File::ensureDirectoryExists(self::uploadDir());
        foreach (self::FILES as $file) {
            $target = self::uploadDir()."/{$file}.json";
            if (! is_file($target)) {
                File::copy(self::defaultDir()."/{$file}.json", $target);
            }
        }
    }

    /** @return list<mixed>|array<string, mixed> */
    private static function fromJson(string $kind, string $contents): array
    {
        $data = json_decode($contents, true);
        if (! is_array($data)) {
            throw new InvalidArgumentException('The JSON file could not be read.');
        }
        if ($kind === 'labs') {
            if ($data === [] || array_is_list($data)) {
                throw new InvalidArgumentException('Lab prices must be a JSON object keyed by IS number.');
            }

            return $data;
        }
        if (! array_is_list($data) || $data === []) {
            throw new InvalidArgumentException(strtoupper($kind).' JSON must be a list of rows.');
        }
        if (in_array($kind, ['isi', 'crs'], true)) {
            return array_map(fn ($row) => is_array($row) ? self::normalizeProduct($kind, $row) : throw new InvalidArgumentException('Each row must be an object.'), $data);
        }

        return $data;
    }

    /** @return list<array<string, mixed>> */
    private static function fromCsv(string $kind, string $contents): array
    {
        $lines = preg_split("/\r\n|\n|\r/", trim($contents)) ?: [];
        if (count($lines) < 2) {
            throw new InvalidArgumentException('The CSV needs a header row and at least one product.');
        }
        $delimiter = substr_count($lines[0], ';') > substr_count($lines[0], ',') ? ';' : ',';
        $header = array_map(fn ($h) => self::key((string) $h), str_getcsv(array_shift($lines), $delimiter));
        $rows = [];
        $sno = 1;
        foreach ($lines as $line) {
            if (trim($line) === '') {
                continue;
            }
            $values = str_getcsv($line, $delimiter);
            $row = [];
            foreach ($header as $i => $key) {
                if ($key !== '') {
                    $row[$key] = trim((string) ($values[$i] ?? ''));
                }
            }
            if ($kind === 'crs' && ! filled($row['sno'] ?? null)) {
                $row['sno'] = (string) $sno;
            }
            $rows[] = self::normalizeProduct($kind, $row);
            $sno++;
        }
        if ($rows === []) {
            throw new InvalidArgumentException('The CSV has no product rows.');
        }

        return $rows;
    }

    /** @param  array<string, mixed>  $row */
    private static function normalizeProduct(string $kind, array $row): array
    {
        $row = self::alias($row);
        $hsn = preg_replace('/\D+/', '', (string) ($row['hsn'] ?? '')) ?? '';
        $hsn4 = preg_replace('/\D+/', '', (string) ($row['hsn4'] ?? '')) ?? '';
        $hsn8 = preg_replace('/\D+/', '', (string) ($row['hsn8'] ?? '')) ?? '';
        if ($hsn !== '') {
            $hsn4 = $hsn4 !== '' ? $hsn4 : substr($hsn, 0, 4);
            $hsn8 = $hsn8 !== '' ? $hsn8 : (strlen($hsn) >= 8 ? substr($hsn, 0, 8) : $hsn8);
        }

        if ($kind === 'isi') {
            $is = trim((string) ($row['is'] ?? ''));
            $title = trim((string) ($row['title'] ?? ''));
            if ($is === '' || $title === '') {
                throw new InvalidArgumentException('Each ISI row needs an IS number and a product title.');
            }

            return [
                'is' => $is,
                'title' => $title,
                'broad' => trim((string) ($row['broad'] ?? '')),
                'hsn4' => $hsn4,
                'hsn8' => $hsn8,
                'status' => trim((string) ($row['status'] ?? 'Voluntary (ISI on request)')),
                'order' => trim((string) ($row['order'] ?? '')),
                'fees' => [
                    'large' => self::money($row['fee_large'] ?? $row['fees']['large'] ?? null),
                    'medium' => self::money($row['fee_medium'] ?? $row['fees']['medium'] ?? null),
                    'small' => self::money($row['fee_small'] ?? $row['fees']['small'] ?? null),
                    'micro' => self::money($row['fee_micro'] ?? $row['fees']['micro'] ?? null),
                ],
                'unit' => trim((string) ($row['unit'] ?? '')),
                'slabs' => is_array($row['slabs'] ?? null) ? $row['slabs'] : [],
            ];
        }

        $product = trim((string) ($row['product'] ?? $row['title'] ?? ''));
        $is = trim((string) ($row['is'] ?? ''));
        if ($product === '' || $is === '') {
            throw new InvalidArgumentException('Each CRS row needs a product name and an IS number.');
        }

        return [
            'sno' => (int) ($row['sno'] ?? 0),
            'product' => $product,
            'is' => $is,
            'replaces' => trim((string) ($row['replaces'] ?? '')),
            'broad' => trim((string) ($row['broad'] ?? '')),
            'hsn4' => $hsn4,
            'hsn8' => $hsn8,
            'status' => trim((string) ($row['status'] ?? 'Mandatory (CRS Registration)')),
            'order' => trim((string) ($row['order'] ?? '')),
            'fees' => [
                'micro' => self::money($row['fee_micro'] ?? $row['fees']['micro'] ?? null),
                'small' => self::money($row['fee_small'] ?? $row['fees']['small'] ?? null),
                'large' => self::money($row['fee_large'] ?? $row['fees']['large'] ?? null),
            ],
            'remarks' => trim((string) ($row['remarks'] ?? '')),
        ];
    }

    /** @param  array<string, mixed>  $row */
    private static function alias(array $row): array
    {
        $mapped = [];
        foreach ($row as $key => $value) {
            $mapped[is_string($key) ? self::key($key) : $key] = $value;
        }
        $aliases = [
            'is_number' => 'is', 'isnumber' => 'is', 'standard' => 'is',
            'name' => 'title', 'product_name' => 'product',
            'sector' => 'broad', 'category' => 'broad',
            'hsn_code' => 'hsn', 'hsncode' => 'hsn', 'hsn_4' => 'hsn4', 'hsn_8' => 'hsn8',
            'qco' => 'order', 'large' => 'fee_large', 'medium' => 'fee_medium', 'small' => 'fee_small', 'micro' => 'fee_micro',
        ];
        foreach ($aliases as $from => $to) {
            if (! filled($mapped[$to] ?? null) && filled($mapped[$from] ?? null)) {
                $mapped[$to] = $mapped[$from];
            }
        }
        if (! filled($mapped['product'] ?? null) && filled($mapped['title'] ?? null)) {
            $mapped['product'] = $mapped['title'];
        }
        if (! filled($mapped['title'] ?? null) && filled($mapped['product'] ?? null)) {
            $mapped['title'] = $mapped['product'];
        }

        return $mapped;
    }

    private static function key(string $header): string
    {
        return strtolower(trim(preg_replace('/[^a-z0-9]+/i', '_', $header) ?? $header, '_'));
    }

    private static function money(mixed $value): ?int
    {
        if ($value === null || $value === '') {
            return null;
        }
        if (is_array($value)) {
            return null;
        }
        $digits = preg_replace('/[^\d]/', '', (string) $value);

        return $digits === '' ? null : (int) $digits;
    }

    /** @param  list<list<string>>  $rows */
    private static function csv(array $rows): string
    {
        $out = fopen('php://temp', 'r+');
        foreach ($rows as $row) {
            fputcsv($out, $row);
        }
        rewind($out);

        return stream_get_contents($out) ?: '';
    }
}
