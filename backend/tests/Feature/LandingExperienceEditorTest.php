<?php

namespace Tests\Feature;

use App\Filament\Resources\LandingPages\Pages\CreateLandingPage;
use App\Filament\Resources\LandingPages\Pages\EditLandingPage;
use App\Filament\Resources\LandingPages\Pages\ListLandingPages;
use App\Models\LandingPage;
use App\Models\User;
use App\Support\LandingLayout;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Livewire\Livewire;
use Tests\TestCase;

class LandingExperienceEditorTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs(User::factory()->create(['role' => 'admin']));
    }

    private function page(string $path = 'iso-certification'): LandingPage
    {
        return LandingPage::create([
            'title' => 'Test landing', 'path' => $path, 'status' => 'published',
            'content' => ['hero' => ['headline' => 'Test landing']],
        ]);
    }

    public function test_admin_can_save_interactive_content_and_corrections(): void
    {
        $page = $this->page();
        $test = Livewire::test(EditLandingPage::class, ['record' => $page->getKey()])
            ->assertSee('Interactive design')
            ->assertSee('Fix text, images & links');

        $test->set('data.content.experience.hero_eyebrow', 'ISO support')
            ->set('data.content.experience.planner.heading', 'Choose your ISO plan')
            ->set('data.content.experience.corrections', [
                'one' => ['original' => 'Common questions', 'replacement' => 'Questions about ISO', 'mode' => 'exact', 'scope' => 'faq'],
                'two' => ['original' => 'Still have a question?', 'remove' => true, 'mode' => 'exact'],
            ])
            ->set('data.content.experience.hidden_sections', ['offices'])
            ->set('data.content.experience.link_replacements', [
                'link' => ['original' => '#closing', 'href' => '#quote'],
            ])
            ->set('data.content.experience.extra_sections', [
                'extra' => ['heading' => 'Need help?', 'text' => 'Talk to our team.', 'position' => 'top', 'style' => 'blue'],
            ])
            ->call('save')
            ->assertHasNoFormErrors();

        $content = $this->getJson('/api/v1/landing-pages/iso-certification')->assertOk()->json('data.content');
        $this->assertSame('ISO support', $content['experience']['hero_eyebrow']);
        $this->assertSame('Choose your ISO plan', $content['experience']['planner']['heading']);
        $this->assertSame('Questions about ISO', $content['experience']['corrections'][0]['replacement']);
        $this->assertTrue($content['experience']['corrections'][1]['remove']);
        $this->assertSame(['offices'], $content['experience']['hidden_sections']);
        $this->assertSame('#quote', $content['experience']['link_replacements'][0]['href']);
        $this->assertSame('Need help?', $content['experience']['extra_sections'][0]['heading']);
        $this->assertSame(LandingLayout::UNIFIED_ORDER, array_column($content['layout'], 'type'));
        $this->assertTrue($content['interactive_layout']);
    }

    public function test_admin_can_load_default_interactive_content(): void
    {
        $page = $this->page();
        $test = Livewire::test(EditLandingPage::class, ['record' => $page->getKey()]);
        $test->callAction(\Filament\Actions\Testing\TestAction::make('loadExplorer')->schemaComponent('content.experience.explorer.items', schema: 'form'))->assertHasNoActionErrors();
        $test->callAction(\Filament\Actions\Testing\TestAction::make('loadRoutes')->schemaComponent('content.experience.planner.routes', schema: 'form'))->assertHasNoActionErrors();
        $test->callAction(\Filament\Actions\Testing\TestAction::make('loadPopular')->schemaComponent('content.experience.popular', schema: 'form'))->assertHasNoActionErrors();
        $test->callAction(\Filament\Actions\Testing\TestAction::make('loadSectionOrder')->schemaComponent('content.experience.section_order', schema: 'form'))->assertHasNoActionErrors();
        $test->set('data.content.experience.corrections', ['pick' => ['mode' => 'exact', 'replacement' => 'Changed']])
            ->set('data.content.experience.corrections.pick.pick_text', 'Common questions')
            ->assertSet('data.content.experience.corrections.pick.original', 'Common questions');

        $items = $test->get('data.content.experience.explorer.items');
        $this->assertNotEmpty($items);
        $test->call('save')->assertHasNoFormErrors();
        $saved = $page->fresh()->content['experience']['explorer']['items'];
        $this->assertSame('Improve quality', $saved[0]['title']);
        $this->assertSame('ISO 9001', $saved[0]['points'][0]);
        $experience = $page->fresh()->content['experience'];
        $this->assertNotEmpty($experience['planner']['routes']);
        $this->assertContains('ISO 9001', $experience['popular']);
        $this->assertNotEmpty($experience['section_order']);
        $this->assertArrayNotHasKey('pick_text', $experience['corrections'][0]);
    }

    public function test_existing_layouts_receive_interactive_sections_and_deleted_sections_stay_deleted(): void
    {
        $content = ['layout' => [['type' => 'trust'], ['type' => 'faqs'], ['type' => 'closing']]];
        $rows = LandingLayout::forForm($content, 'iso-certification');
        $this->assertSame(['trust', 'planner', 'explorer', 'library', 'faqs', 'closing'], array_column($rows, 'type'));

        $saved = LandingLayout::normalize(['layout' => [['type' => 'trust'], ['type' => 'faqs']]]);
        $this->assertSame(['trust', 'faqs'], array_column(LandingLayout::forForm($saved), 'type'));
    }

    public function test_admin_can_open_the_wpc_page_for_editing(): void
    {
        Livewire::test(ListLandingPages::class)->assertSee('Edit WPC certification page');

        Livewire::withQueryParams(['template' => 'wpc'])->test(CreateLandingPage::class)
            ->assertSet('data.path', 'wpc-certification')
            ->assertSet('data.content.hero.headline', 'One WPC Declaration, Based on the Right RF Report')
            ->call('create')
            ->assertHasNoFormErrors();

        $this->assertSame('draft', LandingPage::where('path', 'wpc-certification')->value('status'));
    }

    public function test_admin_can_edit_ingress_protection_and_environmental_tests(): void
    {
        $page = $this->page('lp/ingress-protection-testing');
        $test = Livewire::test(EditLandingPage::class, ['record' => $page->getKey()])
            ->assertSee('IP & environmental tests');

        foreach ([
            'loadIpRatings' => 'content.experience.ip.ratings',
            'loadIpTests' => 'content.experience.ip.other_tests',
            'loadIpEnvironments' => 'content.experience.ip.environments',
        ] as $action => $field) {
            $test->callAction(\Filament\Actions\Testing\TestAction::make($action)->schemaComponent($field, schema: 'form'))
                ->assertHasNoActionErrors();
        }

        $test->set('data.content.experience.ip.ratings_heading', 'Choose your IP test')
            ->set('data.content.experience.hidden_sections', ['environmental-tests'])
            ->call('save')->assertHasNoFormErrors();

        $content = $this->getJson('/api/v1/landing-pages/lp/ingress-protection-testing')->assertOk()->json('data.content');
        $this->assertSame('Choose your IP test', $content['experience']['ip']['ratings_heading']);
        $this->assertSame('IP20', $content['experience']['ip']['ratings'][0]['code']);
        $this->assertNotEmpty($content['experience']['ip']['ratings'][0]['conditions']);
        $this->assertContains('JSS 55555', array_column($content['experience']['ip']['other_tests'], 'standard'));
        $this->assertSame('Electrical safety testing', $content['experience']['ip']['environments'][0]['tests'][0]);
        $this->assertSame(['environmental-tests'], $content['experience']['hidden_sections']);
    }

    public function test_admin_can_create_and_edit_the_lm79_lighting_page(): void
    {
        Livewire::test(ListLandingPages::class)->assertSee('Edit LM-79 lighting page');

        Livewire::withQueryParams(['template' => 'lm79'])->test(CreateLandingPage::class)
            ->assertSee('LM-79 & lighting tests')
            ->assertSet('data.path', 'lp/lm79-testing')
            ->assertSet('data.content.hero.headline', 'LM-79 Lighting Testing for LED Lamps and Luminaires')
            ->call('create')
            ->assertHasNoFormErrors();

        $page = LandingPage::where('path', 'lp/lm79-testing')->firstOrFail();
        $this->assertSame(['trust', 'explorer', 'planner'], array_slice(array_column($page->content['layout'], 'type'), 0, 3));
        $this->assertSame('LED bulbs', $page->content['related']['keywords'][0]['text']);

        $test = Livewire::test(EditLandingPage::class, ['record' => $page->getKey()])
            ->assertSee('LM-79 & lighting tests');
        foreach ([
            'loadLm79Measurements' => 'content.experience.lm79.ratings',
            'loadLm79Tests' => 'content.experience.lm79.other_tests',
            'loadLm79Products' => 'content.experience.lm79.environments',
        ] as $action => $field) {
            $test->callAction(\Filament\Actions\Testing\TestAction::make($action)->schemaComponent($field, schema: 'form'))
                ->assertHasNoActionErrors();
        }

        $page->update(['status' => 'published']);
        $test->set('data.status', 'published')
            ->set('data.content.experience.lm79.ratings_heading', 'Choose your lighting measurements')
            ->set('data.content.experience.lm79.hide_calculator', true)
            ->set('data.content.experience.hidden_sections', ['environmental-tests'])
            ->call('save')->assertHasNoFormErrors();

        $content = $this->getJson('/api/v1/landing-pages/lp/lm79-testing')->assertOk()->json('data.content');
        $lighting = $content['experience']['lm79'];
        $this->assertSame('Choose your lighting measurements', $lighting['ratings_heading']);
        $this->assertSame('Total luminous flux', $lighting['ratings'][0]['title']);
        $this->assertContains('CISPR 15, EN 55015', array_column($lighting['other_tests'], 'standard'));
        $this->assertSame('LED lamp safety testing', $lighting['environments'][0]['tests'][0]);
        $this->assertTrue($lighting['hide_calculator']);
        $this->assertSame(['environmental-tests'], $content['experience']['hidden_sections']);
    }

    public function test_dedicated_pages_can_be_saved_and_unsafe_links_are_rejected(): void
    {
        foreach (['lp/emi-emc-testing', 'msds-certification', 'lmpc-certificate', 'wpc-certification'] as $path) {
            $page = $this->page($path);
            Livewire::test(EditLandingPage::class, ['record' => $page->getKey()])
                ->set('data.content.experience.hidden_sections', ['trust'])
                ->call('save')->assertHasNoFormErrors();
        }

        $page = LandingPage::where('path', 'wpc-certification')->firstOrFail();
        Livewire::test(EditLandingPage::class, ['record' => $page->getKey()])
            ->set('data.content.experience.link_replacements', [
                'bad' => ['original' => '#quote', 'href' => 'javascript:alert(1)'],
            ])
            ->call('save')->assertHasFormErrors();
    }
}
