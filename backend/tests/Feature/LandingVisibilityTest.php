<?php

namespace Tests\Feature;

use App\Filament\Resources\LandingPages\Pages\CreateLandingPage;
use App\Filament\Resources\LandingPages\Pages\EditLandingPage;
use App\Models\LandingPage;
use App\Models\User;
use App\Support\LandingDuplicate;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Livewire\Livewire;
use Tests\TestCase;

class LandingVisibilityTest extends TestCase
{
    use RefreshDatabase;

    public function test_elements_can_be_hidden_and_restored_on_every_design(): void
    {
        $this->actingAs(User::factory()->create(['role' => 'admin']));
        $catalog = json_decode(file_get_contents(resource_path('landing-editor/elements.json')), true);
        $paths = ['bis-cetifications', 'wpc-certification', 'lp/emi-emc-testing', 'msds-certification',
            'lmpc-certificate', 'lp/ingress-protection-testing', 'lp/lm79-testing', 'lp/un38-3-testing'];

        foreach ($paths as $path) {
            $page = LandingPage::create([
                'title' => 'Test landing', 'path' => $path, 'status' => 'published',
                'content' => ['hero' => ['headline' => 'Saved headline']],
            ]);
            $rows = $catalog['data'][$catalog['pages'][$path]]['landing-hero'];
            $heading = collect($rows)->first(fn ($r) => $r[0] === 'h1');
            $this->assertNotNull($heading, $path);
            $key = 'e'.substr(sha1('landing-hero|'.$heading[0].'|'.$heading[3].'|'.$heading[7]), 0, 16);

            $component = Livewire::test(EditLandingPage::class, ['record' => $page->id])
                ->assertSee('Show / Do not show')
                ->assertSee('Do not show')
                ->call('setLandingElementVisibility', $key, true)
                ->call('setLandingElementVisibility', 'chrome-footer', true)
                ->set('data.content.experience.visibility_section', 'testing-fees')
                ->assertSee('Understanding laboratory testing fees')
                ->call('hideLandingElementText', 'Additional custom wording', 'testing-fees')
                ->call('save')->assertHasNoFormErrors();

            $saved = $page->fresh()->content;
            $this->assertSame('Saved headline', $saved['hero']['headline'], $path);
            $this->assertCount(3, $saved['experience']['hidden_elements'] ?? [], $path);
            $this->assertArrayNotHasKey('visibility_section', $saved['experience']);

            $api = $this->getJson('/api/v1/landing-pages/'.$path)->assertOk()->json('data.content.experience.hidden_elements');
            $this->assertCount(3, $api ?? [], $path);

            $copy = LandingDuplicate::create($page->fresh(), ['category' => 'Copied service', 'design' => 'same']);
            $this->assertCount(3, $copy->content['experience']['hidden_elements'] ?? [], $path);

            Livewire::test(EditLandingPage::class, ['record' => $page->id])
                ->assertSee('Show again')
                ->call('setLandingElementVisibility', $key, false)
                ->call('save')->assertHasNoFormErrors();
            $this->assertCount(2, $page->fresh()->content['experience']['hidden_elements'] ?? [], $path);
        }
    }

    public function test_new_landing_page_has_visibility_controls(): void
    {
        $this->actingAs(User::factory()->create(['role' => 'admin']));
        Livewire::test(CreateLandingPage::class)
            ->set('data.path', 'bis-cetifications')
            ->assertSee('Show / Do not show')
            ->call('setLandingElementVisibility', 'chrome-header-logo', true)
            ->assertSet('data.content.experience.hidden_elements.0.key', 'chrome-header-logo');
    }
}
