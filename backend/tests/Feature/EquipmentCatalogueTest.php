<?php

namespace Tests\Feature;

use App\Filament\Pages\ManageEquipment;
use App\Filament\Resources\EquipmentInstruments\EquipmentInstrumentResource;
use App\Models\EquipmentCategory;
use App\Models\EquipmentEnquiry;
use App\Models\EquipmentInstrument;
use App\Models\Lead;
use App\Models\Setting;
use App\Models\User;
use App\Support\EquipmentCatalogue;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use Livewire\Livewire;
use Tests\TestCase;

class EquipmentCatalogueTest extends TestCase
{
    use RefreshDatabase;

    public function test_the_catalogue_lists_the_sixteen_categories_and_hides_private_fields(): void
    {
        $this->getJson('/api/v1/equipment')
            ->assertOk()
            ->assertJsonPath('data.enabled', true)
            ->assertJsonCount(16, 'data.categories');

        $category = EquipmentCategory::where('slug', 'mechanical-testing')->firstOrFail();
        $instrument = EquipmentInstrument::create([
            'equipment_category_id' => $category->id,
            'name' => 'Universal testing machine',
            'slug' => 'universal-testing-machine',
            'model_number' => 'UTM-100',
            'summary' => 'A tensile and compression machine.',
            'specifications' => [['parameter' => 'Testing Capacity', 'value' => '100 kN']],
            'applications' => ['Tensile testing'],
            'standards' => ['ISO 7500-1'],
            'industries' => ['Manufacturing', 'Testing Laboratories'],
            'industry' => 'Manufacturing',
            'featured' => true,
            'calibration_status' => 'calibrated',
            'calibration_source' => 'National Metrology Institute',
            'calibration_date' => '2026-11-02',
            'calibration_details' => 'Certificate available on request.',
            'status' => 'published',
            'internal' => ['purchase_cost' => '99999', 'supplier_name' => 'Hidden Supplier', 'selling_price' => '120000'],
        ]);

        $list = $this->getJson('/api/v1/equipment')->assertOk();
        $this->assertStringNotContainsString('Hidden Supplier', $list->getContent());
        $this->assertStringNotContainsString('99999', $list->getContent());
        $this->assertStringNotContainsString('selling_price', $list->getContent());
        $this->assertStringNotContainsString('purchase_cost', $list->getContent());

        $this->getJson('/api/v1/equipment')
            ->assertOk()
            ->assertJsonPath('data.instruments.0.applications.0', 'Tensile testing')
            ->assertJsonPath('data.instruments.0.standards.0', 'ISO 7500-1')
            ->assertJsonPath('data.instruments.0.featured', true)
            ->assertJsonPath('data.instruments.0.industries.0', 'Manufacturing')
            ->assertJsonPath('data.instruments.0.industries.1', 'Testing Laboratories')
            ->assertJsonPath('data.instruments.0.calibrationStatus', 'Calibrated')
            ->assertJsonPath('data.instruments.0.calibrationSource', 'National Metrology Institute')
            ->assertJsonPath('data.industries.0', 'Automotive')
            ->assertJsonPath('data.page.heading', 'Precision Testing. Reliable Instruments.')
            ->assertJsonPath('data.page.heroImage', null)
            ->assertJsonPath('data.categories.0.heading', EquipmentCategory::orderBy('sort')->orderBy('name')->value('name'));

        $this->getJson('/api/v1/equipment/mechanical-testing/universal-testing-machine')
            ->assertOk()
            ->assertJsonPath('data.name', 'Universal testing machine')
            ->assertJsonPath('data.modelNumber', 'UTM-100')
            ->assertJsonPath('data.calibrationStatus', 'Calibrated')
            ->assertJsonPath('data.calibrationSource', 'National Metrology Institute')
            ->assertJsonPath('data.calibrationDate', '2026-11-02')
            ->assertJsonPath('data.calibrationDetails', 'Certificate available on request.')
            ->assertJsonMissingPath('data.internal')
            ->assertJsonMissing(['purchase_cost' => '99999']);

        $this->assertSame($instrument->id, EquipmentInstrument::first()->id);

        $split = EquipmentInstrumentResource::splitImages([
            'images' => ['equipment/instruments/main.jpg', 'equipment/instruments/side.jpg'],
        ]);
        $this->assertSame('equipment/instruments/main.jpg', $split['main_image']);
        $this->assertSame(['equipment/instruments/side.jpg'], $split['gallery_images']);
        $joined = EquipmentInstrumentResource::joinImages([], [
            'main_image' => 'equipment/instruments/new-main.jpg',
            'gallery_images' => ['equipment/instruments/side.jpg'],
        ]);
        $this->assertSame(['equipment/instruments/new-main.jpg', 'equipment/instruments/side.jpg'], $joined['images']);

        $instrument->update([
            'calibration_status' => 'not_calibrated',
            'calibration_source' => 'Should not appear',
            'calibration_date' => '2026-11-02',
        ]);

        $this->getJson('/api/v1/equipment/mechanical-testing/universal-testing-machine')
            ->assertOk()
            ->assertJsonPath('data.calibrationStatus', 'Not calibrated')
            ->assertJsonPath('data.calibrationSource', null)
            ->assertJsonPath('data.calibrationDate', null);
    }

    public function test_catalogue_and_category_images_and_copy_are_returned_by_the_api(): void
    {
        Storage::fake(config('instacertify.media_disk'));
        $hero = 'equipment/catalogue/hero.webp';
        $categoryImage = 'equipment/categories/mechanical.webp';
        Storage::disk(config('instacertify.media_disk'))->put($hero, 'hero');
        Storage::disk(config('instacertify.media_disk'))->put($categoryImage, 'category');

        EquipmentCatalogue::saveAdmin([
            'page' => [
                ...EquipmentCatalogue::page(),
                'heroImage' => $hero,
                'heroImageAlt' => 'Catalogue hero',
                'exploreButton' => 'See instruments',
                'categoryInstrumentsHeading' => '{name} catalogue',
            ],
            'lists' => [],
        ]);

        $this->getJson('/api/v1/equipment')
            ->assertOk()
            ->assertJsonPath('data.page.heroImage', Storage::disk(config('instacertify.media_disk'))->url($hero))
            ->assertJsonPath('data.page.heroImageAlt', 'Catalogue hero')
            ->assertJsonPath('data.page.exploreButton', 'See instruments')
            ->assertJsonPath('data.page.categoryInstrumentsHeading', '{name} catalogue');

        $category = EquipmentCategory::where('slug', 'mechanical-testing')->firstOrFail();
        $category->update([
            'heading' => 'Mechanical testing instruments',
            'intro' => 'Updated mechanical introduction.',
            'image' => $categoryImage,
            'image_alt' => 'Mechanical lab',
        ]);

        $this->getJson('/api/v1/equipment/categories/mechanical-testing')
            ->assertOk()
            ->assertJsonPath('data.heading', 'Mechanical testing instruments')
            ->assertJsonPath('data.intro', 'Updated mechanical introduction.')
            ->assertJsonPath('data.image', Storage::disk(config('instacertify.media_disk'))->url($categoryImage))
            ->assertJsonPath('data.imageAlt', 'Mechanical lab');
    }

    public function test_the_catalogue_can_be_turned_off(): void
    {
        Setting::updateOrCreate(['key' => 'site'], ['value' => ['equipment' => ['enabled' => false]]]);

        $this->getJson('/api/v1/equipment')->assertNotFound();
        $this->postJson('/api/v1/equipment/enquiries', [
            'name' => 'Asha Rao',
            'email' => 'asha@example.com',
            'consent' => true,
        ])->assertNotFound();
    }

    public function test_an_unpublished_instrument_page_is_hidden(): void
    {
        $category = EquipmentCategory::where('slug', 'mechanical-testing')->firstOrFail();
        $instrument = EquipmentInstrument::create([
            'equipment_category_id' => $category->id,
            'name' => 'Universal testing machine',
            'slug' => 'universal-testing-machine',
            'status' => 'published',
        ]);

        $this->getJson('/api/v1/equipment/mechanical-testing/universal-testing-machine')->assertOk();

        $instrument->update(['status' => 'draft']);

        $this->getJson('/api/v1/equipment/mechanical-testing/universal-testing-machine')->assertNotFound();
        $this->getJson('/api/v1/equipment')->assertOk()->assertJsonCount(0, 'data.instruments');
    }

    public function test_the_section_can_be_unpublished_from_the_catalogue_setting(): void
    {
        EquipmentCatalogue::setEnabled(false);

        $this->assertFalse(EquipmentCatalogue::enabled());
        $this->getJson('/api/v1/equipment')->assertNotFound();
        $this->getJson('/api/v1/site')->assertOk()->assertJsonPath('data.equipment.enabled', false);

        EquipmentCatalogue::setEnabled(true);

        $this->getJson('/api/v1/equipment')->assertOk();
    }

    public function test_a_category_equipment_enquiry_keeps_its_published_category(): void
    {
        Notification::fake();
        $category = EquipmentCategory::where('slug', 'laboratory-equipment')->firstOrFail();
        $payload = [
            'name' => 'Asha Rao',
            'email' => 'asha@example.com',
            'category_slug' => $category->slug,
            'consent' => true,
        ];

        $this->postJson('/api/v1/equipment/enquiries', $payload)->assertCreated();
        $this->assertSame($category->id, EquipmentEnquiry::latest('id')->first()->equipment_category_id);
        $this->assertStringContainsString('Category: '.$category->name, Lead::latest('id')->first()->message);

        $this->postJson('/api/v1/equipment/enquiries', [...$payload, 'category_slug' => 'unknown-category'])->assertCreated();
        $this->assertNull(EquipmentEnquiry::latest('id')->first()->equipment_category_id);
    }

    public function test_an_equipment_enquiry_is_saved_with_an_id(): void
    {
        Notification::fake();
        $category = EquipmentCategory::where('slug', 'laboratory-equipment')->firstOrFail();
        EquipmentInstrument::create([
            'equipment_category_id' => $category->id,
            'name' => 'Analytical balance',
            'slug' => 'analytical-balance',
            'model_number' => 'AB-220',
            'status' => 'published',
        ]);

        $this->post('/api/v1/equipment/enquiries', [
            'name' => 'Asha Rao',
            'email' => 'asha@example.com',
            'company' => 'North Lab',
            'quantity' => '2',
            'instrument_slug' => 'analytical-balance',
            'category_slug' => 'laboratory-equipment',
            'consent' => '1',
            'attachment' => UploadedFile::fake()->create('spec.pdf', 120, 'application/pdf'),
        ], ['Accept' => 'application/json'])->assertCreated()->assertJsonPath('data.message', 'Thanks. Your equipment enquiry has been received. A specialist will contact you with a quotation.');

        $enquiry = EquipmentEnquiry::first();
        $this->assertNotNull($enquiry?->uuid);
        $this->assertSame('Analytical balance', $enquiry->product_name);
        $this->assertSame('AB-220', $enquiry->model_number);
        $this->assertNotNull($enquiry->attachment_path);

        $lead = Lead::first();
        $this->assertNotNull($lead);
        $this->assertSame('quote', $lead->type);
        $this->assertSame('Asha Rao', $lead->name);
        $this->assertSame('Analytical balance', $lead->product);
        $this->assertSame('testing', $lead->requirement);
        $this->assertSame('India', $enquiry->country);
        $this->assertSame('India', $lead->country);
    }

    public function test_related_instruments_are_marked_and_shown_on_the_instrument_page(): void
    {
        $mechanical = EquipmentCategory::where('slug', 'mechanical-testing')->firstOrFail();
        $electrical = EquipmentCategory::where('slug', 'electrical-testing')->firstOrFail();

        $primary = EquipmentInstrument::create([
            'equipment_category_id' => $mechanical->id,
            'name' => 'Compression tester',
            'slug' => 'compression-tester',
            'status' => 'published',
        ]);
        $sameCategory = EquipmentInstrument::create([
            'equipment_category_id' => $mechanical->id,
            'name' => 'Tensile tester',
            'slug' => 'tensile-tester',
            'featured' => true,
            'status' => 'published',
        ]);
        $marked = EquipmentInstrument::create([
            'equipment_category_id' => $electrical->id,
            'name' => 'Insulation tester',
            'slug' => 'insulation-tester',
            'status' => 'published',
        ]);
        $hidden = EquipmentInstrument::create([
            'equipment_category_id' => $electrical->id,
            'name' => 'Draft meter',
            'slug' => 'draft-meter',
            'status' => 'draft',
        ]);

        $fallback = $this->getJson('/api/v1/equipment/mechanical-testing/compression-tester')->assertOk();
        $this->assertSame(['tensile-tester'], collect($fallback->json('data.related'))->pluck('slug')->all());

        $primary->update(['related_ids' => [$marked->id, $hidden->id, $primary->id]]);

        $this->getJson('/api/v1/equipment/mechanical-testing/compression-tester')
            ->assertOk()
            ->assertJsonPath('data.related.0.slug', 'insulation-tester')
            ->assertJsonPath('data.related.0.name', 'Insulation tester')
            ->assertJsonCount(1, 'data.related')
            ->assertJsonMissing(['slug' => 'draft-meter']);

        $this->assertSame($sameCategory->id, EquipmentInstrument::where('slug', 'tensile-tester')->value('id'));

        $joined = EquipmentInstrumentResource::joinImages([], [
            'related_ids' => ['12', '12', '0', '8'],
        ]);
        $this->assertSame([12, 8], $joined['related_ids']);
    }

    public function test_enquiry_attachments_stay_private_and_open_only_for_lead_managers(): void
    {
        Storage::fake('local');
        Notification::fake();

        $this->post('/api/v1/equipment/enquiries', [
            'name' => 'Asha Rao',
            'email' => 'asha@example.com',
            'consent' => '1',
            'attachment' => UploadedFile::fake()->create('spec.pdf', 120, 'application/pdf'),
        ], ['Accept' => 'application/json'])->assertCreated();

        $enquiry = EquipmentEnquiry::firstOrFail();
        Storage::disk('local')->assertExists($enquiry->attachment_path);
        $this->get('/storage/'.$enquiry->attachment_path)->assertNotFound();

        $this->get("/admin/equipment-enquiries/{$enquiry->id}/attachment")->assertRedirect('/admin/login');

        $this->actingAs(User::factory()->create(['role' => 'editor']));
        $this->get("/admin/equipment-enquiries/{$enquiry->id}/attachment")->assertForbidden();

        $this->actingAs(User::factory()->create(['role' => 'sales']));
        $this->get("/admin/equipment-enquiries/{$enquiry->id}/attachment")
            ->assertOk()
            ->assertHeader('X-Content-Type-Options', 'nosniff')
            ->assertHeader('Cache-Control', 'no-store, private');
    }

    public function test_catalogue_page_wording_can_be_saved_from_admin(): void
    {
        $this->actingAs(User::factory()->create(['role' => 'admin']));
        $form = EquipmentCatalogue::forForm();
        $form['page']['heading'] = 'Edited equipment heading';
        $form['page']['heroImageAlt'] = 'Edited hero description';

        Livewire::test(ManageEquipment::class)
            ->fillForm($form)
            ->call('save')
            ->assertHasNoErrors();

        $this->getJson('/api/v1/equipment')
            ->assertOk()
            ->assertJsonPath('data.page.heading', 'Edited equipment heading')
            ->assertJsonPath('data.page.heroImageAlt', 'Edited hero description')
            ->assertJsonPath('data.page.heroImage', null);
    }
}
