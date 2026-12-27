<?php

namespace Tests\Feature;

use App\Filament\Resources\LandingPages\Pages\CreateLandingPage;
use App\Filament\Resources\LandingPages\Pages\EditLandingPage;
use App\Models\LandingPage;
use App\Models\User;
use App\Support\LandingDuplicate;
use Filament\Actions\Testing\TestAction;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Livewire\Livewire;
use Tests\TestCase;

class LandingEditorAlignmentTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs(User::factory()->create(['role' => 'admin']));
    }

    private function page(string $path): LandingPage
    {
        return LandingPage::create([
            'title' => 'Test landing', 'path' => $path, 'status' => 'published',
            'content' => ['hero' => ['headline' => 'Older saved headline']],
        ]);
    }

    public function test_each_dedicated_design_can_load_and_save_its_interactive_content(): void
    {
        $pages = [
            'wpc-certification' => ['wpc', 'WPC declaration & RF reports'],
            'lp/emi-emc-testing' => ['emc', 'EMI/EMC tests & products'],
            'msds-certification' => ['msds', 'MSDS products & safety data'],
            'lmpc-certificate' => ['lmpc', 'LMPC roles, products & labels'],
        ];
        $defaults = json_decode(file_get_contents(resource_path('landing-editor/dedicated-defaults.json')), true);

        foreach ($pages as $path => [$design, $tab]) {
            $page = $this->page($path);
            $test = Livewire::test(EditLandingPage::class, ['record' => $page->id])->assertSee($tab);
            foreach ($pages as [$other, $otherTab]) {
                if ($other !== $design) {
                    $test->assertDontSee($otherTab);
                }
            }
            foreach ($defaults[$design] as $group => $items) {
                $test->callAction(TestAction::make('loadDedicated'.Str::studly($design.$group))
                    ->schemaComponent("content.experience.interactive.$design.$group", schema: 'form'))
                    ->assertHasNoActionErrors();
            }
            $test->call('save')->assertHasNoFormErrors();

            $saved = $this->getJson('/api/v1/landing-pages/'.$path)->assertOk()->json('data.content.experience.interactive.'.$design);
            foreach ($defaults[$design] as $group => $items) {
                $this->assertCount(count($items), $saved[$group] ?? [], "$design.$group");
                foreach ($items[0] as $key => $value) {
                    if ($design === 'wpc' && $group === 'products' && $key === 'item_id') {
                        continue;
                    }
                    $this->assertEquals($value, $saved[$group][0][$key] ?? null, "$design.$group.$key");
                }
            }

            $copy = LandingDuplicate::create($page->fresh(), ['category' => 'New '.$design, 'design' => 'same']);
            $this->assertEquals($page->fresh()->content['experience']['interactive'], $copy->content['experience']['interactive']);
            Livewire::test(EditLandingPage::class, ['record' => $copy->id])->assertSee($tab);
        }
    }

    public function test_admin_can_load_displayed_content_without_changing_data_before_saving(): void
    {
        $catalog = json_decode(file_get_contents(resource_path('landing-editor/catalog.json')), true);
        foreach ($catalog as $path => $entry) {
            $this->assertContains('landing-related', array_column($entry['sections'], 'id'), $path);
            $this->assertNotEmpty($entry['current']['hero']['headline'] ?? null, $path);
        }

        foreach (['wpc-certification', 'lp/emi-emc-testing', 'msds-certification', 'lmpc-certificate'] as $path) {
            $page = $this->page($path);
            $test = Livewire::test(EditLandingPage::class, ['record' => $page->id])
                ->assertSee('Content shown on this design');
            foreach (['hero' => 'hero', 'steps' => 'steps', 'checklist' => 'checklist', 'faqs' => 'faqs', 'other' => null] as $section => $state) {
                $action = TestAction::make('loadDisplayed'.Str::studly($section))->schemaComponent(
                    $state ? 'content.'.$state : 'content',
                    schema: 'form'
                );
                $test->callAction($action)->assertHasNoActionErrors();
            }
            $this->assertSame('Older saved headline', $page->fresh()->content['hero']['headline']);
            $test->call('save')->assertHasNoFormErrors();

            $content = $page->fresh()->content;
            $current = $catalog[$path]['current'];
            // WPC already displayed its saved headline before edit tracking was introduced.
            $expectedHeadline = $path === 'wpc-certification' ? 'Older saved headline' : $current['hero']['headline'];
            $this->assertSame($expectedHeadline, $content['hero']['headline']);
            $this->assertSame($current['hero']['points'], $content['hero']['points']);
            $this->assertCount(count($current['faqs']['items']), $content['faqs']['items']);
            $this->assertCount(count($current['checklist']['groups']), $content['checklist']['groups']);
            if ($path === 'wpc-certification') {
                $this->assertContains('hero.headline', $content['experience']['legacy_fields']);
            } else {
                $this->assertContains('hero.headline', $content['experience']['edited_fields']);
            }
            foreach (['faqs.items', 'steps.items', 'checklist.groups'] as $field) {
                $this->assertContains($field, $content['experience']['edited_fields']);
            }
        }
    }

    public function test_switching_design_preserves_dedicated_content_and_new_fields_are_tracked(): void
    {
        $page = $this->page('wpc-certification');
        $test = Livewire::test(EditLandingPage::class, ['record' => $page->id])
            ->set('data.content.experience.interactive.wpc.bands', [
                'band' => ['item_id' => 'b24', 'label' => 'Updated wireless band', 'gsr' => 'GSR 45(E)'],
            ])
            ->set('data.content.hero.price_note', 'Government fees at actuals')
            ->set('data.content.offices.intro', 'Visit our team')
            ->set('data.content.faqs.help_title', 'Ask our team')
            ->set('data.content.experience.hidden_sections', ['landing-related'])
            ->call('save')->assertHasNoFormErrors();

        $content = $page->fresh()->content;
        foreach (['hero.price_note', 'offices.intro', 'faqs.help'] as $field) {
            $this->assertContains($field, $content['experience']['edited_fields']);
        }

        Livewire::test(EditLandingPage::class, ['record' => $page->id])
            ->set('data.content.experience.template', 'unified')
            ->call('save')->assertHasNoFormErrors();
        $this->assertSame('Updated wireless band', $page->fresh()->content['experience']['interactive']['wpc']['bands'][0]['label']);

        Livewire::test(EditLandingPage::class, ['record' => $page->id])
            ->set('data.content.experience.template', 'auto')
            ->set('data.content.experience.interactive.wpc.approvals', [
                'bad' => ['item_id' => 'wpc', 'title' => 'WPC', 'href' => 'javascript:alert(1)'],
            ])
            ->call('save')->assertHasFormErrors();
    }

    public function test_content_entered_when_creating_a_dedicated_page_is_applied(): void
    {
        Livewire::test(CreateLandingPage::class)
            ->set('data.title', 'New WPC page')
            ->set('data.path', 'wpc-certification')
            ->set('data.content.hero.headline', 'Declare your wireless products')
            ->set('data.content.faqs.heading', 'Questions about your declaration')
            ->call('create')->assertHasNoFormErrors();

        $edited = LandingPage::where('path', 'wpc-certification')->firstOrFail()->content['experience']['edited_fields'] ?? [];
        $this->assertContains('hero.headline', $edited);
        $this->assertContains('faqs.heading', $edited);
        $this->assertNotContains('layout.order', $edited);
    }
}
