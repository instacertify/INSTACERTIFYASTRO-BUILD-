<?php

namespace Tests\Unit;

use App\Support\Standards\LibraryFiles;
use Illuminate\Support\Facades\File;
use Tests\TestCase;

class LibraryFilesTest extends TestCase
{
    protected function tearDown(): void
    {
        LibraryFiles::discardUploads();
        parent::tearDown();
    }

    public function test_isi_csv_keeps_mandatory_voluntary_and_hsn(): void
    {
        $csv = LibraryFiles::isiTemplate();
        $result = LibraryFiles::ingest('isi', $csv, 'bis-isi-library.csv');

        $this->assertSame(['kind' => 'isi', 'rows' => 2], $result);
        $this->assertTrue(LibraryFiles::usingUploads());

        $rows = json_decode(File::get(LibraryFiles::uploadDir().'/isi.json'), true);
        $this->assertSame(['Mandatory', '85166000'], [$rows[0]['status'], $rows[0]['hsn8']]);
        $this->assertSame(['Voluntary (ISI on request)', '63062990'], [$rows[1]['status'], $rows[1]['hsn8']]);
        $this->assertFileExists(LibraryFiles::uploadDir().'/crs.json');
    }

    public function test_crs_csv_reads_hsn_from_a_single_column(): void
    {
        $csv = "product,is,status,hsn\nSmart Rings,IS/IEC 62368-1:2023,Mandatory (CRS Registration),8517\n";
        LibraryFiles::ingest('crs', $csv, 'crs.csv');

        $rows = json_decode(File::get(LibraryFiles::uploadDir().'/crs.json'), true);
        $this->assertSame(['Smart Rings', '8517', '8517'], [$rows[0]['product'], $rows[0]['hsn4'], $rows[0]['hsn8'] === '' ? $rows[0]['hsn4'] : $rows[0]['hsn8']]);
    }
}
