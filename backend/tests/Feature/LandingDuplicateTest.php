<?php

namespace Tests\Feature;

use App\Filament\Resources\LandingPages\LandingPageResource;
use App\Filament\Resources\LandingPages\Pages\EditLandingPage;
use App\Filament\Resources\LandingPages\Pages\ListLandingPages;
use App\Models\LandingPage;
use App\Models\Redirect;
use App\Models\User;
use App\Support\LandingDuplicate;
use Filament\Actions\Testing\TestAction;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Livewire\Livewire;
use Tests\TestCase;

class LandingDuplicateTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs(User::factory()->create(['role' => 'admin']));
    }

    private function source(string $path = 'lp/emi-emc-testing'): LandingPage
    {
        return LandingPage::create([
            'title' => 'EMI/EMC testing',
            'path' => $path,
            'status' => 'published',
            'indexable' => true,
            'content' => [
                'hero' => ['headline' => 'Original headline', 'subheadline' => 'Help with EMI/EMC testing.'],
                'steps' => ['heading' => 'Original steps', 'items' => [['title' => 'One', 'text' => 'First']]],
                'faqs' => ['heading' => 'Original FAQ', 'items' => [['question' => 'What is EMI/EMC?', 'answer' => 'We arrange EMI/EMC testing.']]],
            ],
            'seo' => ['title' => 'Original SEO', 'canonical' => 'https://instacertify.com/'.$path, 'schema' => '{"@context":"https://schema.org","@type":"Service","name":"Original"}'],
        ]);
    }

    public function test_admin_duplicates_a_page_from_the_list_and_edits_the_copy(): void
    {
        $source = $this->source();
        $before = $source->fresh()->getAttributes();

        $list = Livewire::test(ListLandingPages::class);
        $action = TestAction::make('duplicate')->table($source);
        $list->mountAction($action)
            ->setActionData(['category' => 'Medical device testing', 'find' => 'EMI/EMC', 'replace' => 'medical device'])
            ->callMountedAction()
            ->assertHasNoActionErrors();

        $copy = LandingPage::where('path', 'lp/medical-device-testing')->firstOrFail();
        $list->assertRedirect(LandingPageResource::getUrl('edit', ['record' => $copy]));
        $this->assertSame('draft', $copy->status);
        $this->assertFalse((bool) $copy->indexable);
        $this->assertNull($copy->published_at);
        $this->assertSame('Medical device testing', $copy->content['hero']['headline']);
        $this->assertSame('lp/emi-emc-testing', $copy->content['experience']['duplicate']['source_path']);
        $this->assertSame('Help with medical device testing.', $copy->content['hero']['subheadline']);
        $this->assertArrayNotHasKey('canonical', $copy->seo);
        $this->assertArrayNotHasKey('schema', $copy->seo);
        $this->assertSame('Medical device testing | Instacertify', $copy->seo['title']);
        $this->getJson('/api/v1/landing-pages/lp/medical-device-testing')->assertNotFound();

        Livewire::test(EditLandingPage::class, ['record' => $copy->id])
            ->assertSee('Category & page content')
            ->set('data.content.experience.duplicate.category', 'Medical equipment testing')
            ->set('data.content.hero.headline', 'Testing for medical equipment')
            ->set('data.content.steps.heading', 'How medical testing works')
            ->set('data.status', 'published')
            ->call('save')->assertHasNoFormErrors();

        $content = $this->getJson('/api/v1/landing-pages/lp/medical-device-testing')->assertOk()->json('data.content');
        $this->assertSame('Testing for medical equipment', $content['hero']['headline']);
        $this->assertSame('How medical testing works', $content['steps']['heading']);
        $this->assertSame('Medical equipment testing', $content['experience']['duplicate']['category']);
        $this->assertSame('lp/emi-emc-testing', $content['experience']['duplicate']['source_path']);
        $this->assertContains('steps.heading', $content['experience']['edited_fields']);
        $steps = collect($content['layout'])->firstWhere('type', 'steps');
        $this->assertSame('How medical testing works', $steps['heading']);
        $this->assertSame($before, $source->fresh()->getAttributes());

        $second = LandingDuplicate::create($copy->fresh(), ['category' => 'Medical device testing']);
        $this->assertSame('lp/medical-device-testing-2', $second->path);
        $this->assertSame('lp/emi-emc-testing', $second->content['experience']['duplicate']['source_path']);
    }

    public function test_admin_duplicates_from_the_edit_page_into_the_shared_design(): void
    {
        $source = $this->source('lp/ingress-protection-testing');
        Livewire::test(EditLandingPage::class, ['record' => $source->id])
            ->callAction('duplicate', data: [
                'category' => 'Outdoor lighting',
                'path' => 'lp/outdoor-lighting',
                'headline' => 'Outdoor lighting tests',
                'subheadline' => 'Choose the tests for your outdoor lights.',
                'design' => 'unified',
            ])
            ->assertHasNoActionErrors();

        $copy = LandingPage::where('path', 'lp/outdoor-lighting')->firstOrFail();
        $this->assertSame('unified', $copy->content['experience']['template']);
        $this->assertSame('Outdoor lighting tests', $copy->content['hero']['headline']);
        $this->assertSame('Choose the tests for your outdoor lights.', $copy->content['hero']['subheadline']);
    }

    public function test_admin_duplicates_built_in_pages_and_keeps_their_editor_tabs(): void
    {
        foreach (['wpc-certification' => 'Wireless accessories', 'lp/lm79-testing' => 'Street light testing'] as $path => $category) {
            Livewire::test(ListLandingPages::class)
                ->callAction('duplicateAny', data: ['source' => 'builtin:'.$path, 'category' => $category, 'design' => 'same'])
                ->assertHasNoActionErrors();
            $copy = LandingPage::where('title', $category)->firstOrFail();
            $this->assertSame($path, $copy->content['experience']['duplicate']['source_path']);
            $this->assertNull(LandingPage::where('path', $path)->first());
            $edit = Livewire::test(EditLandingPage::class, ['record' => $copy->id]);
            if ($path === 'lp/lm79-testing') {
                $edit->assertSee('LM-79 & lighting tests');
            }
            $edit->call('save')->assertHasNoFormErrors();
            $this->assertSame($path, $copy->fresh()->content['experience']['duplicate']['source_path']);
        }
    }

    public function test_duplicate_urls_must_be_available(): void
    {
        $source = $this->source();
        Redirect::create(['from_path' => '/lp/old-page', 'to_path' => '/lp/emi-emc-testing', 'status_code' => 301, 'is_active' => true]);

        $count = LandingPage::count();
        foreach (['lp/emi-emc-testing', 'contact', 'lp/old-page', 'Invalid URL'] as $path) {
            Livewire::test(EditLandingPage::class, ['record' => $source->id])
                ->callAction('duplicate', data: ['category' => 'New category', 'path' => $path, 'design' => 'same'])
                ->assertHasActionErrors(['path']);
            $this->assertSame($count, LandingPage::count(), $path);
        }
    }

    public function test_saving_without_changes_keeps_dedicated_defaults_and_edits_can_be_reverted(): void
    {
        foreach (['iso-certification', 'lp/emi-emc-testing', 'msds-certification', 'lmpc-certificate', 'wpc-certification'] as $path) {
            $page = $this->source($path);
            Livewire::test(EditLandingPage::class, ['record' => $page->id])->call('save')->assertHasNoFormErrors();
            $content = $page->fresh()->content;
            $this->assertSame([], array_values($content['experience']['edited_fields'] ?? []), $path);
            $this->assertTrue($content['header']['show_phone']);
            $this->assertTrue($content['closing']['show_call']);
        }

        $page = LandingPage::where('path', 'lp/emi-emc-testing')->firstOrFail();
        $edit = Livewire::test(EditLandingPage::class, ['record' => $page->id]);
        $layout = $edit->get('data.content.layout');
        $faqKey = collect($layout)->search(fn ($row) => ($row['type'] ?? '') === 'faqs');
        $edit->set("data.content.layout.{$faqKey}.heading", 'Questions from the section list')
            ->set("data.content.layout.{$faqKey}.menu", 'Answers')
            ->set("data.content.layout.{$faqKey}.enabled", false)
            ->call('save')->assertHasNoFormErrors();

        $content = $page->fresh()->content;
        $this->assertSame('Questions from the section list', $content['faqs']['heading']);
        foreach (['faqs.heading', 'layout.menu', 'layout.visibility'] as $field) {
            $this->assertContains($field, $content['experience']['edited_fields']);
        }
        $this->assertSame(['faqs'], $content['experience']['menu_changes']);

        Livewire::test(EditLandingPage::class, ['record' => $page->id])
            ->set('data.content.experience.edited_fields', ['faqs.heading'])
            ->call('save')->assertHasNoFormErrors();
        $this->assertSame(['faqs.heading'], array_values($page->fresh()->content['experience']['edited_fields']));
    }

    public function test_changing_a_page_url_keeps_its_design(): void
    {
        $page = $this->source();
        Livewire::test(EditLandingPage::class, ['record' => $page->id])
            ->set('data.path', 'lp/new-emc-address')
            ->call('save')->assertHasNoFormErrors();
        $this->assertSame('lp/emi-emc-testing', $page->fresh()->content['experience']['duplicate']['source_path']);
    }
}
