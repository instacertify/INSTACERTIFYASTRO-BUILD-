<?php

namespace Tests\Feature;

use App\Filament\Pages\ManageHeroDesign;
use App\Filament\Pages\ManageSampleCertificates;
use App\Filament\Resources\LandingPages\Pages\EditLandingPage;
use App\Filament\Resources\Services\Pages\EditService;
use App\Models\LandingPage;
use App\Models\Service;
use App\Models\Setting;
use App\Models\StandardCategory;
use App\Models\User;
use App\Support\HeroDesign;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Livewire\Livewire;
use Tests\TestCase;

class HeroDesignTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake(config('instacertify.media_disk'));
        $this->actingAs(User::factory()->create(['role' => 'editor']));
    }

    private function service(string $path = 'certification/india/example-service', array $detail = []): Service
    {
        return Service::create([
            'path' => $path,
            'slug' => basename($path),
            'title' => 'Example service',
            'summary' => 'An example service.',
            'kind' => 'certification',
            'is_published' => true,
            'detail' => $detail ?: [
                'steps' => [['title' => 'Check', 'duration' => '1 day', 'text' => 'Check the product.']],
                'tip' => ['title' => 'Keep this tip', 'text' => 'Existing tip content.'],
                'table' => ['title' => 'Products', 'columns' => ['Product'], 'rows' => [['Router']]],
            ],
        ]);
    }

    public function test_editor_can_save_shared_hero_settings(): void
    {
        $this->getJson('/api/v1/site')->assertOk()
            ->assertJsonPath('data.heroDesign.background', 'waves')
            ->assertJsonPath('data.heroDesign.landingPhoto', 'auto');
        $this->assertNull(Setting::get(HeroDesign::KEY));

        $this->get('/admin/hero-design')->assertOk()->assertSee('Background across the website');

        Livewire::test(ManageHeroDesign::class)
            ->set('data.background', 'waves-only')
            ->set('data.landingPhoto', 'inline')
            ->set('data.linkLabel', 'See the process')
            ->set('data.linkIcon', 'verified')
            ->set('data.durationIconImage', UploadedFile::fake()->image('clock.png', 64, 64))
            ->set('data.productsLimit', 4)
            ->set('data.productsMoreLabel', 'View more')
            ->set('data.summary.products.label', 'Listed products')
            ->set('data.summary.products.icon', 'inventory_2')
            ->set('data.summary.products.iconImage', UploadedFile::fake()->image('products.png', 64, 64))
            ->call('save')
            ->assertHasNoErrors();

        $design = $this->getJson('/api/v1/site')->assertOk()->json('data.heroDesign');
        $this->assertSame('waves-only', $design['background']);
        $this->assertSame('inline', $design['landingPhoto']);
        $this->assertSame('See the process', $design['linkLabel']);
        $this->assertSame(4, $design['productsLimit']);
        $this->assertStringContainsString('/storage/icons/services/', $design['durationIconImage']);
        $this->assertSame('Listed products', $design['summary']['products']['label']);
        $this->assertStringContainsString('/storage/icons/standards/', $design['summary']['products']['iconImage']);

        Livewire::test(ManageHeroDesign::class)
            ->set('data.productsLimit', 0)
            ->call('save')
            ->assertHasErrors(['data.productsLimit']);
    }

    public function test_service_editor_saves_page_specific_settings_and_preserves_content(): void
    {
        StandardCategory::create([
            'title' => 'Mandatory CRS standards',
            'slug' => 'mandatory-crs-standards',
            'group' => 'mandatory',
            'is_published' => true,
        ]);
        $service = $this->service();

        Livewire::test(EditService::class, ['record' => $service->getRouteKey()])
            ->assertSee('Hero steps')
            ->assertSet('data.detail.heroStepsVisible', true)
            ->assertSet('data.detail.tipVisible', true)
            ->set('data.detail.heroBackground', 'plain')
            ->set('data.detail.heroStepsLinkLabel', 'Read the process')
            ->set('data.detail.productsLimit', 3)
            ->set('data.detail.productsMoreMode', 'standards')
            ->set('data.detail.productsMoreCategory', 'mandatory-crs-standards')
            ->set('data.detail.productsMoreLabel', 'All products')
            ->set('data.detail.sectionTabLabels.documents', 'Paperwork')
            ->set('data.detail.hiddenSectionTabs.cost', true)
            ->set('data.detail.tipVisible', false)
            ->call('save')
            ->assertHasNoFormErrors();

        $detail = $this->getJson('/api/v1/services/'.$service->path)->assertOk()->json('data.detail');
        $this->assertSame('plain', $detail['heroBackground']);
        $this->assertSame('Read the process', $detail['heroStepsLinkLabel']);
        $this->assertEquals(3, $detail['productsLimit']);
        $this->assertSame('mandatory-crs-standards', $detail['productsMoreCategory']);
        $this->assertSame('Paperwork', $detail['sectionTabLabels']['documents']);
        $this->assertTrue($detail['hiddenSectionTabs']['cost']);
        $this->assertFalse($detail['tipVisible']);
        $this->assertSame('Keep this tip', $detail['tip']['title']);
        $this->assertSame([['Router']], $detail['table']['rows']);
        $this->assertSame('Check', $detail['steps'][0]['title']);

        $crs = $this->service('certification/india/bis-crs-mark-certification');
        Livewire::test(EditService::class, ['record' => $crs->getRouteKey()])
            ->assertSet('data.detail.tipVisible', false)
            ->set('data.detail.tipVisible', true)
            ->call('save')
            ->assertHasNoFormErrors();
        $this->assertTrue($crs->fresh()->detail['tipVisible']);
    }

    public function test_service_editor_and_shared_certificate_editor_use_the_same_certificate(): void
    {
        $service = $this->service();

        Livewire::test(EditService::class, ['record' => $service->getRouteKey()])
            ->callAction('sampleCertificate', data: [
                'enabled' => true,
                'heading' => 'Example certificate',
                'description' => 'Example description',
            ])
            ->assertHasNoActionErrors();

        $items = $this->getJson('/api/v1/site')->json('data.sampleCertificates');
        $this->assertSame(['certification/india/bis-crs-mark-certification', $service->path], array_column($items, 'path'));

        Livewire::test(EditService::class, ['record' => $service->getRouteKey()])
            ->mountAction('sampleCertificate')
            ->assertActionDataSet(['enabled' => true, 'heading' => 'Example certificate'])
            ->setActionData(['enabled' => false])
            ->callMountedAction()
            ->assertHasNoActionErrors();

        $this->assertCount(1, $this->getJson('/api/v1/site')->json('data.sampleCertificates'));
        $saved = collect(Setting::get('sample_certificates')['items'])->firstWhere('path', $service->path);
        $this->assertSame('Example certificate', $saved['heading']);
        Livewire::test(ManageSampleCertificates::class)->assertSee($service->path);
    }

    public function test_saving_a_service_without_optional_content_keeps_optional_sections_empty(): void
    {
        $service = $this->service('services/testing/example-test', ['headline' => 'Simple service']);

        Livewire::test(EditService::class, ['record' => $service->getRouteKey()])
            ->call('save')
            ->assertHasNoFormErrors();

        $detail = $service->fresh()->detail;
        $this->assertEmpty(array_filter((array) ($detail['tip'] ?? [])));
        $this->assertSame('Simple service', $detail['headline']);

        Livewire::test(\App\Filament\Resources\Services\Pages\CreateService::class)
            ->assertSee('Hero steps')
            ->assertSet('data.detail.heroStepsVisible', true);
    }

    public function test_landing_page_can_choose_its_background_and_photo_display(): void
    {
        $page = LandingPage::create([
            'title' => 'Example landing',
            'path' => 'lp/example-landing',
            'status' => 'published',
            'content' => ['hero' => ['headline' => 'Example landing', 'hue' => '#075477']],
        ]);

        Livewire::test(EditLandingPage::class, ['record' => $page->getRouteKey()])
            ->set('data.content.hero.background_style', 'plain')
            ->set('data.content.hero.photo_display', 'inline')
            ->call('save')
            ->assertHasNoFormErrors();

        $hero = $this->getJson('/api/v1/landing-pages/lp/example-landing')->assertOk()->json('data.content.hero');
        $this->assertSame('plain', $hero['background_style']);
        $this->assertSame('inline', $hero['photo_display']);
        $this->assertSame('#075477', $page->fresh()->content['hero']['hue']);
    }
}
