<?php

namespace Tests\Feature;

use App\Filament\Resources\LandingPages\Pages\EditLandingPage;
use App\Models\LandingPage;
use App\Models\User;
use App\Support\LandingDuplicate;
use App\Support\LandingLayout;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Livewire\Livewire;
use Tests\TestCase;

class LandingInformativeEditorTest extends TestCase
{
    use RefreshDatabase;

    public function test_testing_fees_can_be_edited_on_every_design_and_existing_content_is_preserved(): void
    {
        $this->actingAs(User::factory()->create(['role' => 'admin']));
        $paths = ['bis-cetifications', 'wpc-certification', 'lp/emi-emc-testing', 'msds-certification',
            'lmpc-certificate', 'lp/ingress-protection-testing', 'lp/lm79-testing', 'lp/un38-3-testing'];

        foreach ($paths as $path) {
            $page = LandingPage::create([
                'title' => 'Test landing', 'path' => $path, 'status' => 'published',
                'content' => [
                    'hero' => ['headline' => 'Saved headline'],
                    'experience' => ['search_label' => 'Previously saved search label', 'hide_waves' => true],
                    'options' => ['price_label' => 'Consulting', 'show_price' => true],
                ],
            ]);

            Livewire::test(EditLandingPage::class, ['record' => $page->id])
                ->assertSee('Testing fees')
                ->assertSee('Service information')
                ->set('data.content.experience.testing_fees.heading', 'Your testing costs explained')
                ->set('data.content.experience.testing_fees.lab_text', 'Charges from the partner laboratory.')
                ->set('data.content.experience.testing_fees.quote_text', 'A written quote for the agreed tests.')
                ->set('data.content.experience.section_order', [
                    'fees' => ['section' => 'testing-fees'],
                    'process' => ['section' => 'how-it-works'],
                ])
                ->call('save')->assertHasNoFormErrors();

            $content = $this->getJson('/api/v1/landing-pages/'.$path)->assertOk()->json('data.content');
            $this->assertSame('Your testing costs explained', $content['experience']['testing_fees']['heading'] ?? null, $path);
            $this->assertSame('Charges from the partner laboratory.', $content['experience']['testing_fees']['lab_text'] ?? null, $path);
            $this->assertSame('testing-fees', $content['experience']['section_order'][0]['section'] ?? null, $path);
            $this->assertSame('Previously saved search label', $content['experience']['search_label'] ?? null, $path);
            $this->assertSame('Consulting', $content['options']['price_label'] ?? null, $path);

            $copy = LandingDuplicate::create($page->fresh(), ['category' => 'Copied service', 'design' => 'same']);
            $this->assertSame('Your testing costs explained', $copy->content['experience']['testing_fees']['heading'] ?? null, $path);

            Livewire::test(EditLandingPage::class, ['record' => $page->id])
                ->set('data.content.experience.testing_fees.quote_text', 'Our fee is ₹5,000')
                ->call('save')->assertHasFormErrors(['content.experience.testing_fees.quote_text']);

            Livewire::test(EditLandingPage::class, ['record' => $page->id])
                ->set('data.content.experience.testing_fees.hidden', true)
                ->call('save')->assertHasNoFormErrors();
            $this->assertTrue((bool) ($page->fresh()->content['experience']['testing_fees']['hidden'] ?? false), $path);

            $catalog = json_decode(file_get_contents(resource_path('landing-editor/catalog.json')), true);
            $this->assertContains('testing-fees', array_column($catalog[$path]['sections'], 'id'), $path);
        }
    }

    public function test_default_section_list_starts_with_the_service_introduction(): void
    {
        foreach (['bis-cetifications', 'lp/ingress-protection-testing', 'wpc-certification'] as $path) {
            $old = array_map(fn ($type) => ['type' => $type], LandingLayout::UNIFIED_ORDER);
            $content = ['layout' => $old, 'interactive_layout' => true];
            $this->assertFalse(LandingLayout::hasCustomOrder($content, $path), $path);
            $form = LandingLayout::forForm($content, $path);
            $this->assertSame('intro', $form[0]['type'], $path);
            $this->assertFalse(LandingLayout::hasCustomOrder(['layout' => $form], $path), $path);

            $custom = array_map(fn ($type) => ['type' => $type], ['faqs', 'trust', 'intro', 'steps']);
            $content = ['layout' => $custom, 'interactive_layout' => true, 'experience' => ['custom_order' => true, 'edited_fields' => ['layout.order']]];
            $this->assertSame(['faqs', 'trust', 'intro', 'steps'], array_column(LandingLayout::forForm($content, $path), 'type'), $path);
        }
    }
}
