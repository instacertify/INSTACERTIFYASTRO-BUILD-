<?php

namespace Tests\Feature;

use App\Filament\Pages\ManageSampleCertificates;
use App\Models\Service;
use App\Models\Setting;
use App\Models\User;
use App\Support\SampleCertificates;
use Database\Seeders\ContentSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Livewire\Livewire;
use Tests\TestCase;

class SampleCertificatesTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(ContentSeeder::class);
        Storage::fake(config('instacertify.media_disk'));
        $this->actingAs(User::factory()->create(['role' => 'admin']));
    }

    public function test_only_bis_crs_shows_a_sample_certificate_by_default(): void
    {
        $items = $this->getJson('/api/v1/site')->assertOk()->json('data.sampleCertificates');
        $this->assertSame([SampleCertificates::CRS_PATH], array_column($items, 'path'));
        $this->assertNull(Setting::get(SampleCertificates::KEY));

        $this->get('/admin/sample-certificates')->assertOk()->assertSee('Show sample certificate');
        $service = Service::where('path', SampleCertificates::CRS_PATH)->sole();
        $this->get("/admin/services/{$service->id}/edit")->assertOk()->assertSee('Website → Sample certificates');

        $options = collect(SampleCertificates::pageOptions())->flatMap(fn ($group) => array_keys($group))->all();
        $this->assertContains(SampleCertificates::CRS_PATH, $options);
        $this->assertContains('services/testing', $options);
        $this->assertContains('services/indian-registration-compliances', $options);
        $this->assertContains('services/testing/electronics-electricals-testing', $options);
    }

    public function test_admin_can_disable_enable_and_upload_sample_certificates(): void
    {
        $page = Livewire::test(ManageSampleCertificates::class);
        $first = array_key_first($page->get('data.items'));

        $page->set("data.items.{$first}.enabled", false)
            ->call('save')
            ->assertHasNoErrors();

        $this->getJson('/api/v1/site')->assertJsonPath('data.sampleCertificates', []);

        $testing = 'services/testing/electronics-electricals-testing';
        $page = Livewire::test(ManageSampleCertificates::class);
        $first = array_key_first($page->get('data.items'));
        $items = $page->get('data.items');
        $items['testing'] = [
            'path' => $testing,
            'enabled' => true,
            'heading' => 'Sample test report',
            'description' => 'An example report.',
            'image' => null,
            'imageAlt' => 'Example test report',
        ];
        $page->set('data.items', $items)
            ->set('data.items.testing.image', [UploadedFile::fake()->image('report.png', 1200, 1600)])
            ->call('save')
            ->assertHasNoErrors();

        $saved = Setting::get(SampleCertificates::KEY)['items'];
        $this->assertFalse($saved[0]['enabled']);
        $this->assertStringStartsWith('sample-certificates/', $saved[1]['image']);
        $this->getJson('/api/v1/site')
            ->assertJsonCount(1, 'data.sampleCertificates')
            ->assertJsonPath('data.sampleCertificates.0.path', $testing)
            ->assertJsonPath('data.sampleCertificates.0.heading', 'Sample test report')
            ->assertJsonPath('data.sampleCertificates.0.image', Storage::disk(config('instacertify.media_disk'))->url($saved[1]['image']));

        $reloaded = Livewire::test(ManageSampleCertificates::class);
        $first = array_key_first($reloaded->get('data.items'));
        $reloaded
            ->set("data.items.{$first}.enabled", true)
            ->call('save')
            ->assertHasNoErrors();

        $this->getJson('/api/v1/site')->assertJsonCount(2, 'data.sampleCertificates');

        Livewire::test(ManageSampleCertificates::class)
            ->set('data.items', [])
            ->call('save')
            ->assertHasNoErrors();

        $this->getJson('/api/v1/site')->assertJsonPath('data.sampleCertificates', []);
    }

    public function test_showcase_follows_a_changed_service_url(): void
    {
        $service = Service::where('path', SampleCertificates::CRS_PATH)->sole();
        $service->update(['path' => 'certification/india/bis-crs-new']);

        $this->getJson('/api/v1/site')
            ->assertJsonPath('data.sampleCertificates.0.path', 'certification/india/bis-crs-new');
    }
}
