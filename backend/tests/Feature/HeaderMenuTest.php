<?php

namespace Tests\Feature;

use App\Filament\Pages\ManageHeaderMenu;
use App\Models\Setting;
use App\Models\User;
use App\Support\HeaderMenu;
use Database\Seeders\ContentSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Livewire\Livewire;
use Tests\TestCase;

class HeaderMenuTest extends TestCase
{
    use RefreshDatabase;

    public function test_api_drops_hidden_and_incomplete_mega_menu_items(): void
    {
        $nav = HeaderMenu::forApi([
            ['id' => 'services', 'label' => 'Services', 'href' => '/services', 'groups' => [
                ['label' => 'Testing', 'href' => '/services/testing', 'description' => ' Labs ', 'icon' => 'flask', 'links' => [
                    ['label' => 'Toys', 'href' => '/services/testing/toys', 'description' => ' Toy checks '],
                    ['label' => 'Hidden', 'href' => '/hidden', 'hidden' => true],
                    ['label' => '', 'href' => '/no-label'],
                ]],
                ['label' => 'Empty', 'href' => '/empty', 'links' => []],
                ['label' => 'Gone', 'href' => '/gone', 'hidden' => true, 'links' => [['label' => 'X', 'href' => '/x']]],
            ]],
            ['id' => 'draft', 'label' => 'Draft', 'href' => '/draft', 'hidden' => true, 'groups' => [
                ['label' => 'One', 'href' => '/one', 'links' => [['label' => 'Two', 'href' => '/two']]],
            ]],
        ]);

        $this->assertSame([[
            'id' => 'services',
            'label' => 'Services',
            'href' => '/services',
            'groups' => [[
                'label' => 'Testing',
                'href' => '/services/testing',
                'description' => 'Labs',
                'icon' => 'flask',
                'links' => [['label' => 'Toys', 'href' => '/services/testing/toys', 'description' => 'Toy checks']],
            ]],
        ], [
            'id' => 'contact',
            'label' => 'Contact Us',
            'href' => '/contact',
            'groups' => [],
        ]], $nav);
    }

    public function test_old_flyout_menu_is_served_as_the_website_mega_menu(): void
    {
        $this->seed(ContentSeeder::class);
        $setting = Setting::where('key', 'site')->first();
        $setting->value = [...$setting->value, 'nav' => [
            ['label' => 'Certifications', 'href' => '/certification', 'children' => [
                ['label' => 'India', 'href' => '/certification/india', 'children' => [['label' => 'BIS CRS', 'href' => '/certification/india/bis-crs-mark-certification']]],
            ]],
        ]];
        $setting->save();

        $nav = $this->getJson('/api/v1/site')->assertOk()->json('data.nav');

        $this->assertSame(['Services', 'Industries', 'Global Compliance', 'Equipment', 'Resources', 'Contact Us'], array_column($nav, 'label'));
        $this->assertSame('Product Certification', $nav[0]['groups'][0]['label']);
        $this->assertContains('BIS CRS Registration', array_column($nav[0]['groups'][0]['links'], 'label'));
        $this->assertSame('/contact', $nav[5]['href']);
        $this->assertSame([], $nav[5]['groups']);
        $this->assertArrayNotHasKey('children', $nav[0]);
    }

    public function test_site_api_serves_a_saved_mega_menu(): void
    {
        $this->seed(ContentSeeder::class);
        $setting = Setting::where('key', 'site')->first();
        $setting->value = [...$setting->value, 'nav' => [
            ['id' => 'about', 'label' => 'Company', 'href' => '/about', 'groups' => [
                ['label' => 'Company', 'href' => '/about', 'icon' => 'building', 'links' => [
                    ['label' => 'Trust Center', 'href' => '/trust'],
                ]],
            ]],
            ['id' => 'old', 'label' => 'Old', 'href' => '/old', 'hidden' => true, 'groups' => [
                ['label' => 'Gone', 'href' => '/gone', 'links' => [['label' => 'X', 'href' => '/x']]],
            ]],
        ]];
        $setting->save();

        $this->getJson('/api/v1/site')
            ->assertOk()
            ->assertJsonCount(1, 'data.nav')
            ->assertJsonPath('data.nav.0.label', 'Contact Us')
            ->assertJsonPath('data.nav.0.href', '/contact');
    }

    public function test_admin_can_edit_the_menu_without_touching_other_settings(): void
    {
        $this->seed(ContentSeeder::class);
        $before = Setting::get('site');
        $this->actingAs(User::factory()->create(['role' => 'admin']));

        $page = Livewire::test(ManageHeaderMenu::class);
        $this->assertSame('Services', array_values($page->get('data.nav'))[0]['label'] ?? null);

        $page
            ->set('data.nav', [
                ['id' => 'services', 'label' => 'Testing', 'href' => '/services/testing', 'hidden' => false, 'groups' => [
                    ['label' => 'Toys', 'href' => '/services/testing/toys', 'hidden' => false, 'links' => [
                        ['label' => 'Toy Testing', 'href' => '/services/testing/toys', 'hidden' => false],
                    ]],
                ]],
            ])
            ->call('save')
            ->assertHasNoErrors();

        $site = Setting::where('key', 'site')->first()->value;
        $this->assertSame('Toy Testing', $site['nav'][0]['groups'][0]['links'][0]['label']);
        $this->assertSame($before['contact'], $site['contact']);
    }

    public function test_links_must_be_site_paths_or_web_addresses(): void
    {
        $this->seed(ContentSeeder::class);
        $this->actingAs(User::factory()->create(['role' => 'admin']));

        Livewire::test(ManageHeaderMenu::class)
            ->set('data.nav', [['id' => 'bad', 'label' => 'Bad', 'href' => 'javascript:alert(1)', 'hidden' => false, 'groups' => []]])
            ->call('save')
            ->assertHasErrors();
    }

    public function test_picker_includes_the_website_menu_pages(): void
    {
        $this->seed(ContentSeeder::class);
        $hubs = HeaderMenu::linkOptions()['Hub pages'];

        $this->assertSame('About Instacertify', $hubs['/about']);
        $this->assertSame('Trust Center', $hubs['/trust']);
        $this->assertSame('FAQ', $hubs['/faq']);
        $this->assertSame('Equipment', $hubs['/equipment']);
    }
}
