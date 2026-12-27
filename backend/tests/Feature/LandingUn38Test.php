<?php

namespace Tests\Feature;

use App\Filament\Resources\LandingPages\Pages\CreateLandingPage;
use App\Filament\Resources\LandingPages\Pages\EditLandingPage;
use App\Filament\Resources\LandingPages\Pages\ListLandingPages;
use App\Models\LandingPage;
use App\Models\User;
use App\Support\LandingDuplicate;
use Filament\Actions\Testing\TestAction;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Livewire\Livewire;
use Tests\TestCase;

class LandingUn38Test extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs(User::factory()->create(['role' => 'admin']));
    }

    public function test_admin_can_create_and_edit_the_un38_page(): void
    {
        Livewire::test(ListLandingPages::class)->assertSee('Edit UN 38.3 battery page');

        Livewire::withQueryParams(['template' => 'un38'])->test(CreateLandingPage::class)
            ->assertSee('UN 38.3 battery tests')
            ->assertSet('data.path', 'lp/un38-3-testing')
            ->assertSet('data.content.hero.headline', 'UN 38.3 Battery Transport Testing')
            ->call('create')
            ->assertHasNoFormErrors();

        $page = LandingPage::where('path', 'lp/un38-3-testing')->firstOrFail();
        $this->assertSame(['intro', 'trust', 'explorer', 'planner'], array_slice(array_column($page->content['layout'], 'type'), 0, 4));

        $test = Livewire::test(EditLandingPage::class, ['record' => $page->getKey()])
            ->assertSee('UN 38.3 battery tests');
        $test->callAction(TestAction::make('loadUn38Tests')->schemaComponent('content.experience.un38.tests', schema: 'form'))
            ->assertHasNoActionErrors();

        $page->update(['status' => 'published']);
        $test->set('data.status', 'published')
            ->set('data.content.experience.un38.heading', 'Choose your battery tests')
            ->set('data.content.experience.un38.hide_summary', true)
            ->call('save')->assertHasNoFormErrors();

        $content = $this->getJson('/api/v1/landing-pages/lp/un38-3-testing')->assertOk()->json('data.content');
        $this->assertSame('Choose your battery tests', $content['experience']['un38']['heading']);
        $this->assertCount(8, $content['experience']['un38']['tests']);
        $this->assertTrue($content['experience']['un38']['hide_summary']);
    }

    public function test_admin_can_duplicate_the_un38_fallback_page(): void
    {
        $source = LandingDuplicate::fallback('lp/un38-3-testing');
        $this->assertNotNull($source);
        $this->assertTrue(LandingDuplicate::pathTaken('lp/un38-3-testing'));

        $copy = LandingDuplicate::create($source, [
            'category' => 'Power bank transport testing',
            'path' => 'lp/power-bank-transport-testing',
        ]);

        $this->assertSame('lp/un38-3-testing', $copy->content['experience']['duplicate']['source_path']);
        $this->assertNotEmpty($copy->content['faqs']['items']);
        Livewire::test(EditLandingPage::class, ['record' => $copy->getKey()])->assertSee('UN 38.3 battery tests');
    }
}
