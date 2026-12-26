<?php

namespace Tests\Feature;

use App\Filament\Resources\Services\Pages\EditService;
use App\Models\Service;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Livewire\Livewire;
use Tests\TestCase;

class HeroStepsIconsTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_change_hero_step_link_and_duration_icons(): void
    {
        Storage::fake(config('instacertify.media_disk'));
        $this->actingAs(User::factory()->create(['role' => 'admin']));
        $path = 'certification/india/bis-crs-mark-certification';
        $service = Service::create([
            'path' => $path,
            'slug' => 'bis-crs-mark-certification',
            'title' => 'BIS CRS',
            'summary' => 'BIS CRS registration.',
            'kind' => 'certification',
            'is_published' => true,
            'detail' => ['steps' => [['title' => 'Check Eligibility', 'duration' => '1–2 days', 'text' => 'Check.']]],
        ]);

        $page = Livewire::test(EditService::class, ['record' => $service->getRouteKey()]);
        $key = array_key_first($page->get('data.detail.steps'));
        $page->set("data.detail.steps.{$key}.icon", 'science')
            ->set('data.detail.heroStepsLinkIcon', 'verified')
            ->set('data.detail.heroStepsDurationIcon', 'timer')
            ->set('data.detail.heroStepsLinkIconImage', UploadedFile::fake()->image('link.png', 64, 64))
            ->call('save')
            ->assertHasNoFormErrors();

        $detail = $this->getJson('/api/v1/services/'.$path)->assertOk()->json('data.detail');
        $this->assertSame('science', $detail['steps'][0]['icon']);
        $this->assertSame('verified', $detail['heroStepsLinkIcon']);
        $this->assertSame('timer', $detail['heroStepsDurationIcon']);
        $this->assertNotEmpty($detail['heroStepsLinkIconImage']);
        $this->assertSame(\App\Support\Images::url($service->fresh()->detail['heroStepsLinkIconImage']), $detail['heroStepsLinkIconImage']);
        $this->assertStringContainsString('/storage/icons/services/', $detail['heroStepsLinkIconImage']);

        $page->set('data.detail.heroStepsLinkIcon', null)
            ->set('data.detail.heroStepsLinkIconImage', null)
            ->set('data.detail.heroStepsDurationIcon', null)
            ->call('save')
            ->assertHasNoFormErrors();

        $detail = $this->getJson('/api/v1/services/'.$path)->assertOk()->json('data.detail');
        $this->assertEmpty($detail['heroStepsLinkIcon'] ?? null);
        $this->assertEmpty($detail['heroStepsLinkIconImage'] ?? null);
        $this->assertEmpty($detail['heroStepsDurationIcon'] ?? null);
    }
}
