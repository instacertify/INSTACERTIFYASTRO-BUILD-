<?php

namespace Tests\Feature;

use App\Filament\Pages\ManageSite;
use App\Models\Setting;
use App\Models\User;
use App\Support\ThemeColors;
use Database\Seeders\ContentSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Livewire\Livewire;
use Tests\TestCase;

class ThemeColorsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(ContentSeeder::class);
        $this->actingAs(User::factory()->create(['role' => 'admin']));
    }

    public function test_site_api_exposes_the_default_professional_colours(): void
    {
        $this->getJson('/api/v1/site')
            ->assertOk()
            ->assertJsonPath('data.colors.brand', ThemeColors::DEFAULTS['brand'])
            ->assertJsonPath('data.colors.heading', ThemeColors::DEFAULTS['heading'])
            ->assertJsonPath('data.colors.body', ThemeColors::DEFAULTS['body'])
            ->assertJsonPath('data.colors.tokens.--color-brand-700', '#225175')
            ->assertJsonPath('data.colors.tokens.--color-heading', '#225175');
    }

    public function test_admin_can_save_readable_website_colours(): void
    {
        Livewire::test(ManageSite::class)
            ->fillForm([
                'colors' => [
                    'brand' => '#1b415e',
                    'accent' => '#a63b0b',
                    'cta' => '#a3470f',
                    'heading' => '#1b415e',
                    'body' => '#1e293b',
                ],
            ])
            ->call('save')
            ->assertHasNoErrors();

        $this->assertSame('#1b415e', Setting::get('site')['colors']['brand']);
        $this->getJson('/api/v1/site')
            ->assertJsonPath('data.colors.brand', '#1b415e')
            ->assertJsonPath('data.colors.tokens.--color-brand-700', '#1b415e')
            ->assertJsonPath('data.colors.tokens.--color-heading', '#1b415e');
    }

    public function test_light_heading_and_button_colours_are_rejected(): void
    {
        Livewire::test(ManageSite::class)
            ->fillForm(['colors' => ['heading' => '#f6d7a8', 'cta' => '#f6d7a8']])
            ->call('save')
            ->assertHasErrors(['data.colors.heading', 'data.colors.cta']);
    }
}
