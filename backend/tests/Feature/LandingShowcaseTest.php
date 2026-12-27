<?php

namespace Tests\Feature;

use App\Filament\Resources\LandingPages\Pages\EditLandingPage;
use App\Models\LandingPage;
use App\Models\User;
use App\Support\LandingLayout;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Livewire\Livewire;
use Tests\TestCase;

class LandingShowcaseTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs(User::factory()->create(['role' => 'admin']));
    }

    private function page(string $path, array $content = []): LandingPage
    {
        return LandingPage::create([
            'title' => 'Test landing '.$path, 'path' => $path, 'status' => 'published',
            'content' => array_replace_recursive(['hero' => ['headline' => 'Test landing']], $content),
        ]);
    }

    public function test_every_landing_page_can_choose_related_services_and_additional_products(): void
    {
        $catalog = json_decode(file_get_contents(resource_path('landing-editor/catalog.json')), true);
        $pages = [];
        foreach (array_keys($catalog) as $path) {
            $pages[$path] = $this->page((string) $path);
        }

        foreach ($pages as $path => $page) {
            $target = $path === 'iso-certification' ? '/bis-cetifications' : '/iso-certification';
            Livewire::test(EditLandingPage::class, ['record' => $page->id])
                ->assertSee('Articles & related services')
                ->assertSee('Services to showcase')
                ->assertSee('13. Products & keywords')
                ->set('data.content.experience.directory.mode', 'selected')
                ->set('data.content.experience.directory.heading', 'Help with your next step')
                ->set('data.content.experience.directory.intro', 'Choose a service to learn more.')
                ->set('data.content.experience.directory.items', [
                    'one' => ['href' => $target, 'title' => 'Chosen service', 'text' => 'Details for this service.'],
                    'two' => ['href' => '/wpc-certification' === '/'.$path ? '/epr-registration' : '/wpc-certification', 'title' => null, 'text' => null],
                ])
                ->set('data.content.experience.directory.hide_resources', true)
                ->set('data.content.related.additional_mode', 'custom')
                ->set('data.content.related.additional_products', [
                    'one' => ['text' => 'Additional product', 'href' => '/services'],
                ])
                ->call('save')->assertHasNoFormErrors();

            $content = $this->getJson('/api/v1/landing-pages/'.$path)->assertOk()->json('data.content');
            $directory = $content['experience']['directory'];
            $this->assertSame('selected', $directory['mode'], (string) $path);
            $this->assertSame('Help with your next step', $directory['heading'], (string) $path);
            $this->assertSame($target, $directory['items'][0]['href'], (string) $path);
            $this->assertSame('Chosen service', $directory['items'][0]['title'], (string) $path);
            $this->assertCount(2, $directory['items'], (string) $path);
            $this->assertTrue($directory['hide_resources'], (string) $path);
            $this->assertSame('Additional product', $content['related']['additional_products'][0]['text'], (string) $path);
            $this->assertContains('related', $content['experience']['edited_fields'] ?? [], (string) $path);
        }
    }

    public function test_bis_defaults_are_shown_in_the_editor_without_changing_saved_products(): void
    {
        $products = ['LED lights & drivers', 'Power banks'];
        $page = $this->page('bis-cetifications', ['related' => ['keywords' => $products]]);

        Livewire::test(EditLandingPage::class, ['record' => $page->id])
            ->assertSee('Solar photovoltaic modules')
            ->assertSee('Automatically shown on this page:')
            ->call('save')->assertHasNoFormErrors();

        $saved = $page->fresh()->content;
        $this->assertSame(['LED lights & drivers', 'Power banks'], array_column($saved['related']['keywords'], 'text'));
        $this->assertNotContains('related', $saved['experience']['edited_fields'] ?? []);
    }

    public function test_switching_modes_keeps_chosen_services_and_unsafe_links_are_removed(): void
    {
        $page = $this->page('iso-certification', [
            'experience' => ['directory' => [
                'mode' => 'selected',
                'items' => [['href' => '/bis-cetifications', 'title' => 'BIS']],
            ]],
        ]);

        Livewire::test(EditLandingPage::class, ['record' => $page->id])
            ->set('data.content.experience.directory.mode', 'all')
            ->call('save')->assertHasNoFormErrors();

        $directory = $page->fresh()->content['experience']['directory'];
        $this->assertSame('all', $directory['mode']);
        $this->assertSame('/bis-cetifications', $directory['items'][0]['href']);

        $clean = LandingLayout::normalize([
            'related' => ['additional_products' => [['text' => 'Product', 'href' => 'javascript:alert(1)']]],
            'experience' => ['directory' => ['items' => [
                ['href' => '//example.com'],
                ['href' => 'javascript:alert(1)'],
                ['href' => '/wpc-certification'],
            ]]],
        ]);
        $this->assertArrayNotHasKey('href', $clean['related']['additional_products'][0]);
        $this->assertSame([['href' => '/wpc-certification']], $clean['experience']['directory']['items']);

        $frontend = json_decode(file_get_contents(base_path('../frontend/src/lib/landingShowcaseDefaults.json')), true);
        $backend = json_decode(file_get_contents(resource_path('landing-editor/showcase-defaults.json')), true);
        $this->assertSame($frontend, $backend);
    }
}
