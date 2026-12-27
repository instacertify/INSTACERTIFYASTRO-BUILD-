<?php

namespace Tests\Feature;

use App\Filament\Resources\LandingPages\Pages\EditLandingPage;
use App\Models\LandingPage;
use App\Models\Post;
use App\Models\User;
use App\Support\LandingEditor;
use App\Support\LandingLayout;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Livewire\Livewire;
use Tests\TestCase;

class LandingSharedExperienceTest extends TestCase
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

    private function sections(string $path, array $content): array
    {
        $livewire = new class extends \Livewire\Component
        {
            public array $data = [];

            public function render(): string
            {
                return '<div></div>';
            }
        };
        $livewire->data = ['path' => $path, 'content' => $content];

        return array_keys(LandingEditor::sections($livewire));
    }

    public function test_every_landing_page_has_the_same_section_order_in_the_editor_and_on_the_website(): void
    {
        $catalog = json_decode(file_get_contents(resource_path('landing-editor/catalog.json')), true);
        foreach ($catalog as $path => $entry) {
            $frontend = array_values(array_diff(array_column($entry['sections'], 'id'), ['landing-hero']));
            $content = ['layout' => LandingLayout::forForm([], $path)];
            $backend = array_values(array_filter($this->sections($path, $content), fn ($id) => in_array($id, $frontend, true)));
            $this->assertSame($frontend, $backend, $path);

            $image = array_search('image-showcase', $frontend, true);
            $steps = array_search('how-it-works', $frontend, true);
            $documents = array_search('documents', $frontend, true);
            $this->assertLessThan($steps, $image, $path);
            $this->assertLessThan($documents, $steps, $path);
        }
    }

    public function test_shared_articles_photos_and_directory_settings_are_saved_for_every_design(): void
    {
        $post = Post::create([
            'type' => 'blog', 'title' => 'Preparing a product for testing',
            'slug' => 'preparing-a-product-for-testing', 'status' => 'published',
        ]);

        foreach (['iso-certification', 'wpc-certification', 'lp/emi-emc-testing', 'msds-certification', 'lmpc-certificate', 'lp/ingress-protection-testing'] as $path) {
            $page = $this->page($path);
            $expanded = [
                'wpc-certification' => 'wpc-help',
                'lp/emi-emc-testing' => 'emc-standards',
                'msds-certification' => 'sds-sections',
                'lmpc-certificate' => 'lmpc-channels',
            ][$path] ?? 'knowledge-library';
            $test = Livewire::test(EditLandingPage::class, ['record' => $page->id])
                ->assertSee('Articles & related services')
                ->set('data.content.experience.articles.heading', 'Read before you apply')
                ->set('data.content.experience.articles.intro', 'Useful guides for your product.')
                ->set('data.content.experience.articles.items', [$post->url()])
                ->set('data.content.experience.articles.mode', 'selected')
                ->set('data.content.experience.directory.heading', 'Explore all our services')
                ->set('data.content.experience.directory.hidden_pages', ['/wpc-certification'])
                ->set('data.content.experience.expanded_sections', [$expanded])
                ->set('data.content.showcase.position', 'bottom')
                ->set('data.content.showcase.points', [
                    'one' => ['title' => 'Send your details', 'text' => 'Tell us about your product.'],
                ])
                ->set('data.content.showcase.button', 'Talk to our team')
                ->call('save')->assertHasNoFormErrors();

            $content = $this->getJson('/api/v1/landing-pages/'.$path)->assertOk()->json('data.content');
            $this->assertSame('Read before you apply', $content['experience']['articles']['heading'], $path);
            $this->assertSame([$post->url()], $content['experience']['articles']['items'], $path);
            $this->assertSame('selected', $content['experience']['articles']['mode'], $path);
            $this->assertSame(['/wpc-certification'], $content['experience']['directory']['hidden_pages'], $path);
            $this->assertSame([$expanded], $content['experience']['expanded_sections'], $path);
            $this->assertSame('Send your details', $content['showcase']['points'][0]['title'], $path);
            $this->assertSame('Talk to our team', $content['showcase']['button'], $path);
            $this->assertNotContains('layout.order', $content['experience']['edited_fields'] ?? [], $path);

            $sections = $this->sections($path, $page->fresh()->content);
            $this->assertLessThan(array_search('image-showcase', $sections, true), array_search('documents', $sections, true), $path);
        }
    }

    public function test_custom_order_remains_available_in_the_editor(): void
    {
        $content = [
            'layout' => LandingLayout::forForm([], 'iso-certification'),
            'experience' => [
                'section_order' => [['section' => 'faq'], ['section' => 'how-it-works']],
            ],
        ];
        $sections = $this->sections('iso-certification', $content);
        $this->assertLessThan(array_search('how-it-works', $sections, true), array_search('faq', $sections, true));
    }
}
