<?php

namespace Tests\Feature;

use App\Filament\Resources\LandingPages\Pages\CreateLandingPage;
use App\Filament\Resources\LandingPages\Pages\EditLandingPage;
use App\Models\LandingPage;
use App\Models\User;
use App\Support\LandingDuplicate;
use App\Support\LandingEditor;
use App\Support\LandingEdits;
use App\Support\LandingLayout;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Livewire\Livewire;
use Tests\TestCase;

class LandingBackendAuditTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->assertSame('sqlite', DB::connection()->getDriverName());
        $this->assertSame(':memory:', DB::connection()->getDatabaseName());
        $this->actingAs(User::factory()->create(['role' => 'admin']));
    }

    private function page(string $path, array $content = []): LandingPage
    {
        return LandingPage::create([
            'title' => 'Test landing',
            'path' => $path,
            'status' => 'published',
            'content' => array_replace(['hero' => ['headline' => 'Test landing']], $content),
        ]);
    }

    private function form(LandingPage $page): array
    {
        $content = LandingEdits::fillDefaults($page->fresh()->content ?? []);
        $content['layout'] = LandingLayout::forForm($content, $page->path);

        return $content;
    }

    private function save(LandingPage $page, array $content): array
    {
        $saved = LandingEdits::prepare($content, $page->fresh());
        $page->update(['content' => $saved]);

        return $saved;
    }

    private function api(LandingPage $page): array
    {
        return $this->getJson('/api/v1/landing-pages/'.$page->path)->assertOk()->json('data.content');
    }

    private function sections(LandingPage $page): array
    {
        $livewire = new class extends \Livewire\Component
        {
            public array $data = [];

            public ?LandingPage $record = null;

            public function render(): string
            {
                return '<div></div>';
            }
        };
        $livewire->record = $page->fresh();
        $livewire->data = ['path' => $page->path, 'content' => $page->fresh()->content];

        return LandingEditor::sections($livewire);
    }

    public function test_adding_and_deleting_sections_tracks_only_the_affected_visibility(): void
    {
        $page = $this->page('lmpc-certificate', [
            'layout' => [['type' => 'trust'], ['type' => 'steps'], ['type' => 'checklist'], ['type' => 'faqs'], ['type' => 'closing']],
            'interactive_layout' => true,
        ]);

        $content = $this->form($page);
        $content['layout'][] = ['type' => 'gallery', 'id' => 'gallery1', 'heading' => 'Photos'];
        $saved = $this->save($page, $content);
        $edited = $saved['experience']['edited_fields'] ?? [];
        $this->assertNotContains('layout.order', $edited);
        $this->assertNotContains('layout.visibility', $edited);
        $this->assertNotContains('layout.menu', $edited);
        $this->assertFalse($saved['experience']['custom_order']);

        $content = $this->form($page);
        $content['layout'] = array_values(array_filter($content['layout'], fn ($r) => $r['type'] !== 'gallery'));
        $saved = $this->save($page, $content);
        $this->assertNotContains('layout.order', $saved['experience']['edited_fields'] ?? []);
        $this->assertNotContains('layout.visibility', $saved['experience']['edited_fields'] ?? []);

        $content = $this->form($page);
        foreach ($content['layout'] as $i => $row) {
            if ($row['type'] === 'faqs') {
                $content['layout'][$i]['enabled'] = false;
            }
        }
        $content['layout'] = array_values(array_filter($content['layout'], fn ($r) => $r['type'] !== 'steps'));
        $this->save($page, $content);
        $api = $this->api($page);
        $this->assertContains('layout.visibility', $api['experience']['edited_fields']);
        $this->assertEqualsCanonicalizing(['faqs', 'steps'], $api['experience']['visibility_changes']);

        $content = $this->form($page);
        $content['experience']['edited_fields'] = [];
        $saved = $this->save($page, $content);
        $this->assertArrayNotHasKey('visibility_changes', $saved['experience']);
    }

    public function test_existing_global_visibility_tracking_is_preserved(): void
    {
        $page = $this->page('lp/emi-emc-testing', [
            'layout' => [['type' => 'steps'], ['type' => 'faqs', 'enabled' => false]],
            'experience' => ['edited_fields' => ['layout.visibility']],
        ]);
        $content = $this->form($page);
        $content['layout'][0]['enabled'] = false;
        $saved = $this->save($page, $content);

        $this->assertContains('layout.visibility', $saved['experience']['edited_fields']);
        $this->assertArrayNotHasKey('visibility_changes', $saved['experience']);
    }

    public function test_switching_from_previous_design_adds_interactive_sections(): void
    {
        $page = $this->page('iso-certification', [
            'layout' => [['type' => 'trust'], ['type' => 'intro', 'enabled' => false], ['type' => 'faqs'], ['type' => 'closing']],
            'experience' => ['template' => 'previous'],
        ]);

        $test = Livewire::test(EditLandingPage::class, ['record' => $page->id])
            ->set('data.content.experience.template', 'unified');
        $types = array_column($test->get('data.content.layout'), 'type');
        foreach (['planner', 'explorer', 'library'] as $type) {
            $this->assertContains($type, $types);
        }

        // A section deleted after switching, before saving, stays deleted.
        $layout = $test->get('data.content.layout');
        foreach ($layout as $key => $row) {
            if ($row['type'] === 'library') {
                unset($layout[$key]);
            }
        }
        $test->set('data.content.layout', $layout)->call('save')->assertHasNoFormErrors();
        $saved = $page->fresh()->content;
        $this->assertContains('planner', array_column($saved['layout'], 'type'));
        $this->assertContains('explorer', array_column($saved['layout'], 'type'));
        $this->assertNotContains('library', array_column($saved['layout'], 'type'));
        $this->assertTrue($saved['interactive_layout']);
        $this->assertFalse(collect($saved['layout'])->firstWhere('type', 'intro')['enabled']);

        $direct = $this->page('lp/direct-switch', [
            'layout' => [['type' => 'trust'], ['type' => 'faqs']],
            'experience' => ['template' => 'previous'],
        ]);
        $content = $this->form($direct);
        $content['experience']['template'] = 'auto';
        $saved = $this->save($direct, $content);
        foreach (['planner', 'explorer', 'library'] as $type) {
            $this->assertContains($type, array_column($saved['layout'], 'type'));
        }

        $deleted = $this->page('lp/previously-deleted', [
            'layout' => [['type' => 'trust'], ['type' => 'faqs']],
            'interactive_layout' => true,
            'experience' => ['template' => 'previous'],
        ]);
        $content = $this->form($deleted);
        $content['experience']['template'] = 'unified';
        $saved = $this->save($deleted, $content);
        $this->assertNotContains('planner', array_column($saved['layout'], 'type'));
    }

    public function test_additional_sections_keep_stable_ids_and_references(): void
    {
        $page = $this->page('iso-certification', [
            'experience' => [
                'extra_sections' => [
                    ['heading' => 'First section', 'position' => 'before-faq', 'style' => 'light'],
                    ['heading' => 'Second section', 'position' => 'before-faq', 'style' => 'light'],
                    ['heading' => 'Third section', 'position' => 'top', 'style' => 'light'],
                ],
                'hidden_sections' => ['extra-middle-0'],
                'expanded_sections' => ['knowledge-library'],
                'section_order' => [['section' => 'extra-middle-1']],
                'corrections' => [['original' => 'Second section', 'replacement' => 'Changed second', 'mode' => 'exact', 'scope' => 'extra-middle-1']],
                'link_replacements' => [['original' => '#closing', 'href' => '#extra-middle-1']],
            ],
        ]);

        $test = Livewire::test(EditLandingPage::class, ['record' => $page->id]);
        $extras = $test->get('data.content.experience.extra_sections');
        $values = array_values($extras);
        $this->assertNotEmpty($values[1]['id'] ?? null);
        $second = 'landing-extra-'.$values[1]['id'];

        unset($extras[array_key_first($extras)]);
        $test->set('data.content.experience.extra_sections', $extras)->call('save')->assertHasNoFormErrors();

        $e = $this->api($page)['experience'];
        $this->assertSame('Second section', $e['extra_sections'][0]['heading']);
        $this->assertNotContains($second, $e['hidden_sections']);
        $this->assertSame(['knowledge-library'], $e['expanded_sections']);
        $this->assertSame(['landing-extra-2', 'extra-middle-1'], $e['extra_sections'][0]['legacy_anchors']);
        $this->assertSame($second, $e['section_order'][0]['section']);
        $this->assertSame($second, $e['corrections'][0]['scope']);
        $this->assertSame('#'.$second, $e['link_replacements'][0]['href']);
        $this->assertSame('Second section', $this->sections($page)[$second]);

        $content = $this->form($page);
        $content['experience']['extra_sections'][0]['position'] = 'bottom';
        $content['experience']['hidden_sections'] = [$second];
        $content['experience']['template'] = 'previous';
        $this->save($page, $content);
        $this->assertSame('Second section', $this->sections($page)[$second]);
        $this->assertSame([$second], $this->api($page)['experience']['hidden_sections']);

        $copy = LandingDuplicate::create($page->fresh(), ['category' => 'Copied service', 'design' => 'unified']);
        $this->assertSame('Second section', $this->sections($copy)[$second]);
    }

    public function test_direct_save_migrates_legacy_additional_sections_before_changing_them(): void
    {
        $page = $this->page('wpc-certification', [
            'experience' => [
                'extra_sections' => [['heading' => 'First'], ['heading' => 'Second']],
                'hidden_sections' => ['landing-extra-2'],
            ],
        ]);
        $content = $this->form($page);
        array_shift($content['experience']['extra_sections']);
        $saved = $this->save($page, $content);

        $this->assertSame(
            ['landing-extra-'.$saved['experience']['extra_sections'][0]['id']],
            $saved['experience']['hidden_sections'],
        );
        $this->assertSame('Second', $saved['experience']['extra_sections'][0]['heading']);
    }

    public function test_converting_dedicated_pages_copies_displayed_content_and_keeps_edits(): void
    {
        $builtin = LandingDuplicate::create(LandingDuplicate::fallback('wpc-certification'), [
            'category' => 'Wireless accessories',
            'design' => 'unified',
        ]);
        $catalog = LandingEditor::catalog('wpc-certification')['current'];
        $this->assertSame($catalog['steps']['items'], $builtin->content['steps']['items']);
        $this->assertSame($catalog['faqs']['items'], $builtin->content['faqs']['items']);
        $this->assertSame('Wireless accessories', $builtin->content['hero']['headline']);

        $page = $this->page('lp/emi-emc-testing', [
            'hero' => ['headline' => 'Legacy headline', 'subheadline' => 'Legacy introduction'],
            'steps' => ['heading' => 'Legacy steps', 'items' => [['title' => 'Legacy step', 'text' => 'Old']]],
            'faqs' => ['heading' => 'My questions', 'items' => [['question' => 'My question?', 'answer' => 'My answer.']]],
            'intro' => ['text' => 'Legacy about text that visitors did not see.'],
            'experience' => ['edited_fields' => ['faqs.items', 'faqs.heading']],
        ]);

        Livewire::test(EditLandingPage::class, ['record' => $page->id])
            ->set('data.content.experience.template', 'unified')
            ->set('data.content.checklist.heading', 'Edited during conversion')
            ->call('save')->assertHasNoFormErrors();

        $emc = LandingEditor::catalog('lp/emi-emc-testing')['current'];
        $saved = $this->api($page);
        $this->assertSame($emc['hero']['headline'], $saved['hero']['headline']);
        $this->assertSame($emc['steps']['items'], $saved['steps']['items']);
        $this->assertSame('My question?', $saved['faqs']['items'][0]['question']);
        $this->assertSame('Edited during conversion', $saved['checklist']['heading']);
        $this->assertArrayNotHasKey('intro', $saved);
        $steps = collect($saved['layout'])->firstWhere('type', 'steps');
        $this->assertSame($emc['steps']['heading'], $steps['heading']);

        $lmpc = $this->page('lmpc-certificate', [
            'steps' => ['items' => [['title' => 'Visible LMPC step', 'text' => 'Visible text']]],
        ]);
        $copy = LandingDuplicate::create($lmpc, ['category' => 'Packaging support', 'design' => 'unified']);
        $this->assertSame('Visible LMPC step', $copy->content['steps']['items'][0]['title']);
    }

    public function test_switching_designs_uses_default_order_unless_editor_reordered_sections(): void
    {
        foreach ([
            ['iso-certification', 'previous', 'unified'],
            ['lp/lm79-testing', 'auto', 'unified'],
            ['lp/un38-3-testing', 'unified', 'auto'],
        ] as [$path, $from, $to]) {
            $initial = ['experience' => ['template' => $from]];
            $page = $this->page($path, [
                'layout' => LandingLayout::forForm($initial, $path),
                'interactive_layout' => $from !== 'previous',
                'experience' => ['template' => $from],
            ]);
            Livewire::test(EditLandingPage::class, ['record' => $page->id])
                ->set('data.content.experience.template', $to)
                ->call('save')->assertHasNoFormErrors();

            $api = $this->api($page);
            $this->assertFalse($api['experience']['custom_order'], $path);
            $this->assertNotContains('layout.order', $api['experience']['edited_fields'] ?? [], $path);
            $actual = array_values(array_filter(array_column($api['layout'], 'type'), fn ($t) => ! LandingLayout::isRepeatable($t)));
            $expected = LandingLayout::defaultOrder($path, $to);
            $expected = ['intro', ...array_values(array_diff($expected, ['intro']))];
            $this->assertSame($expected, $actual, $path);
        }

        $page = LandingPage::where('path', 'iso-certification')->firstOrFail();
        $content = $this->form($page);
        $first = array_shift($content['layout']);
        $content['layout'][] = $first;
        $saved = $this->save($page, $content);
        $this->assertTrue($saved['experience']['custom_order']);

        $content = $this->form($page);
        $order = array_column($content['layout'], 'type');
        $content['experience']['template'] = 'previous';
        $saved = $this->save($page, $content);
        $this->assertTrue($saved['experience']['custom_order']);
        $this->assertSame($order, array_column($saved['layout'], 'type'));

        $copy = LandingDuplicate::create($page->fresh(), ['category' => 'Ordered copy', 'design' => 'unified']);
        $this->assertTrue($copy->content['experience']['custom_order']);
    }

    public function test_existing_visible_wpc_and_lmpc_content_remains_until_editor_restores_defaults(): void
    {
        $wpc = $this->page('wpc-certification', [
            'hero' => ['headline' => 'Existing WPC headline', 'subheadline' => 'Existing WPC introduction'],
            'faqs' => ['items' => [['question' => 'Existing question?', 'answer' => 'Existing answer.']]],
        ]);
        $before = $wpc->fresh()->getAttributes();
        $api = $this->api($wpc);
        $this->assertTrue($api['experience']['dedicated_tracking']);
        $this->assertEqualsCanonicalizing(
            ['hero.headline', 'hero.subheadline', 'faqs.items'],
            $api['experience']['legacy_fields'],
        );
        $this->assertSame($before, $wpc->fresh()->getAttributes());

        $test = Livewire::test(EditLandingPage::class, ['record' => $wpc->id]);
        $this->assertContains('hero.headline', $test->get('data.content.experience.edited_fields'));
        $test->call('save')->assertHasNoFormErrors();
        $this->assertContains('hero.headline', $this->api($wpc)['experience']['legacy_fields']);

        Livewire::test(EditLandingPage::class, ['record' => $wpc->id])
            ->set('data.content.experience.edited_fields', ['hero.subheadline', 'faqs.items'])
            ->call('save')->assertHasNoFormErrors();
        $api = $this->api($wpc);
        $this->assertNotContains('hero.headline', $api['experience']['legacy_fields']);
        $this->assertNotContains('hero.headline', $api['experience']['edited_fields'] ?? []);
        $this->assertContains('faqs.items', $api['experience']['legacy_fields']);

        $lmpc = $this->page('lmpc-certificate', [
            'steps' => ['heading' => 'Existing process', 'items' => [['title' => 'Existing step', 'text' => 'Text']]],
            'checklist' => ['groups' => [['title' => 'Importer', 'items' => ['Existing document']]]],
            'faqs' => ['items' => [['question' => 'Existing LMPC question?', 'answer' => 'Answer.']]],
        ]);
        Livewire::test(EditLandingPage::class, ['record' => $lmpc->id])->call('save')->assertHasNoFormErrors();
        $legacy = $this->api($lmpc)['experience']['legacy_fields'];
        foreach (['steps.heading', 'steps.items', 'checklist.groups', 'faqs.items'] as $field) {
            $this->assertContains($field, $legacy);
        }

        $copy = LandingDuplicate::create($lmpc->fresh(), ['category' => 'Packaging copy']);
        $this->assertContains('steps.items', $copy->content['experience']['legacy_fields']);
    }

    public function test_sections_added_to_dedicated_pages_are_available_for_corrections(): void
    {
        $page = $this->page('lp/emi-emc-testing', [
            'intro' => ['heading' => 'About our testing', 'text' => 'Testing details.'],
            'scope' => ['items' => [['title' => 'Scope item', 'text' => 'Details']]],
            'options' => ['items' => [['title' => 'Option item']]],
            'compare' => ['good' => ['Clear support']],
            'benefits' => ['items' => [['title' => 'Benefit']]],
            'related' => ['keywords' => [['text' => 'Related product']]],
            'finder' => ['enabled' => true],
            'video' => ['url' => 'https://www.youtube.com/watch?v=abcdefghijk'],
            'experience' => ['edited_fields' => ['intro', 'scope', 'options', 'compare', 'benefits', 'related', 'finder']],
        ]);
        $sections = $this->sections($page);
        foreach (['about', 'scope', 'options', 'compare', 'why-us', 'products', 'bis-fees', 'video'] as $id) {
            $this->assertArrayHasKey($id, $sections);
        }
        $this->assertSame('About our testing', $sections['about']);

        $legacy = $this->page('wpc-certification', ['intro' => ['text' => 'Old content that is not displayed.']]);
        $this->assertArrayNotHasKey('about', $this->sections($legacy));
    }

    public function test_creating_dedicated_page_records_only_changed_menu_entries(): void
    {
        $layout = LandingLayout::forForm([], 'wpc-certification');
        foreach ($layout as $i => $row) {
            if ($row['type'] === 'faqs') {
                $layout[$i]['menu'] = 'Questions';
            }
        }
        $layout[] = ['type' => 'block', 'id' => 'custom1', 'heading' => 'More information', 'menu' => 'More'];

        Livewire::withQueryParams(['template' => 'wpc'])->test(CreateLandingPage::class)
            ->set('data.content.layout', LandingEditor::repeaterState($layout))
            ->call('create')->assertHasNoFormErrors();

        $page = LandingPage::where('path', 'wpc-certification')->firstOrFail();
        $e = $page->content['experience'];
        $this->assertContains('layout.menu', $e['edited_fields']);
        $this->assertEqualsCanonicalizing(['faqs', 'block-custom1'], $e['menu_changes']);
        $this->assertNotContains('layout.order', $e['edited_fields']);
    }

    public function test_specialized_testing_headings_are_independent_of_additional_topics(): void
    {
        foreach ([
            'lp/ingress-protection-testing' => 'experience.ip.ratings_heading',
            'lp/lm79-testing' => 'experience.lm79.ratings_heading',
            'lp/un38-3-testing' => 'experience.un38.heading',
        ] as $path => $field) {
            $page = $this->page($path);
            $test = Livewire::test(EditLandingPage::class, ['record' => $page->id])
                ->set('data.content.'.$field, 'Main testing heading')
                ->set('data.content.experience.explorer.heading', 'More topics heading')
                ->call('save')->assertHasNoFormErrors();

            $saved = $page->fresh()->content;
            $this->assertSame('Main testing heading', data_get($saved, $field), $path);
            $this->assertSame('Main testing heading', collect($saved['layout'])->firstWhere('type', 'explorer')['heading'], $path);
            $this->assertSame('More topics heading', $saved['experience']['explorer']['heading'], $path);

            $content = $this->form($page);
            foreach ($content['layout'] as $i => $row) {
                if ($row['type'] === 'explorer') {
                    $content['layout'][$i]['heading'] = 'Heading from section list';
                }
            }
            $saved = $this->save($page, $content);
            $this->assertSame('Heading from section list', data_get($saved, $field));
            $this->assertSame('More topics heading', $saved['experience']['explorer']['heading']);

            $content = $this->form($page);
            data_set($content, $field, '');
            $saved = $this->save($page, $content);
            $this->assertEmpty(collect($saved['layout'])->firstWhere('type', 'explorer')['heading'] ?? null);
        }
    }

    public function test_existing_visible_specialized_heading_is_preserved_on_save(): void
    {
        $page = $this->page('lp/ingress-protection-testing', [
            'layout' => [['type' => 'trust'], ['type' => 'explorer', 'heading' => 'Previously displayed heading']],
            'interactive_layout' => true,
            'experience' => ['explorer' => ['heading' => 'Previously displayed heading']],
        ]);
        $this->assertSame('Previously displayed heading', $this->api($page)['experience']['ip']['ratings_heading']);
        Livewire::test(EditLandingPage::class, ['record' => $page->id])->call('save')->assertHasNoFormErrors();
        $this->assertSame('Previously displayed heading', $page->fresh()->content['experience']['ip']['ratings_heading']);
    }

    public function test_duplicate_preserves_explicit_introduction(): void
    {
        $source = $this->page('lp/emi-emc-testing');
        $copy = LandingDuplicate::create($source, [
            'category' => 'Medical devices',
            'subheadline' => 'Medical devices and EMI/EMC support written for this page.',
            'find' => 'EMI/EMC',
            'replace' => 'medical',
        ]);
        $copy->update(['status' => 'published']);
        $expected = 'Medical devices and EMI/EMC support written for this page.';
        $this->assertSame($expected, $this->api($copy)['experience']['duplicate']['subheadline']);

        Livewire::test(EditLandingPage::class, ['record' => $copy->id])->call('save')->assertHasNoFormErrors();
        $this->assertSame($expected, $copy->fresh()->content['experience']['duplicate']['subheadline']);

        $plain = LandingDuplicate::create($source, ['category' => 'Another service']);
        $this->assertArrayNotHasKey('subheadline', $plain->content['experience']['duplicate']);
    }

    public function test_admin_shows_only_supported_design_controls_and_preserves_hidden_settings(): void
    {
        $previous = $this->page('iso-certification', [
            'experience' => ['template' => 'previous'],
            'images' => ['size' => 'small'],
            'hero' => ['headline' => 'Test landing', 'photo_display' => 'background', 'backdrop' => 'landing/hero/back.webp'],
        ]);
        $test = Livewire::test(EditLandingPage::class, ['record' => $previous->id])
            ->assertFormFieldVisible('content.images.size')
            ->assertFormFieldVisible('content.hero.backdrop')
            ->assertFormFieldHidden('content.experience.search_label');

        $test->set('data.content.experience.template', 'unified')
            ->assertFormFieldHidden('content.images.size')
            ->assertFormFieldHidden('content.hero.backdrop')
            ->assertFormFieldHidden('content.experience.search_label')
            ->assertFormFieldVisible('content.experience.whatsapp')
            ->assertFormFieldVisible('content.experience.testing_fees.heading')
            ->call('save')->assertHasNoFormErrors();

        $saved = $previous->fresh()->content;
        $this->assertSame('small', $saved['images']['size']);
        $this->assertSame('landing/hero/back.webp', $saved['hero']['backdrop']);
        $this->assertSame('background', $saved['hero']['photo_display']);

        foreach (['msds-certification', 'lmpc-certificate'] as $path) {
            $page = $this->page($path, ['experience' => ['search_label' => 'Saved search label']]);
            Livewire::test(EditLandingPage::class, ['record' => $page->id])
                ->assertFormFieldHidden('content.experience.hide_hero_search')
                ->assertFormFieldHidden('content.experience.search_label')
                ->assertFormFieldHidden('content.experience.popular')
                ->call('save')->assertHasNoFormErrors();
            $this->assertSame('Saved search label', $page->fresh()->content['experience']['search_label']);
        }
    }
}
