<?php

namespace Tests\Feature;

use App\Filament\Pages\ManagePageCopy;
use App\Filament\Pages\ManageSite;
use App\Models\Setting;
use App\Models\User;
use App\Support\PageCopy;
use Database\Seeders\ContentSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
use Livewire\Livewire;
use Tests\TestCase;

class PageCopyTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Queue::fake();
        $this->seed(ContentSeeder::class);
    }

    public function test_the_website_gets_the_default_wording_until_it_is_changed(): void
    {
        $this->getJson('/api/v1/site')
            ->assertOk()
            ->assertJsonPath('data.pageCopy.faq.heading', PageCopy::defaults()['faq']['heading'])
            ->assertJsonPath('data.pageCopy.listings.indiaTitle', PageCopy::defaults()['listings']['indiaTitle'])
            ->assertJsonPath('data.pageCopy.chrome.footerDisclaimer', PageCopy::defaults()['chrome']['footerDisclaimer'])
            ->assertJsonPath('data.pageCopy.service.requestQuote', PageCopy::defaults()['service']['requestQuote'])
            ->assertJsonPath('data.pageCopy.standard.getFreeQuote', PageCopy::defaults()['standard']['getFreeQuote'])
            ->assertJsonPath('data.contactBoxes.newsletter.consent', 'I agree to receive this newsletter. I can unsubscribe at any time. Privacy Policy');

        $this->assertArrayNotHasKey('pageCopy', Setting::get('site'));
    }

    public function test_an_editor_can_reword_a_page_without_touching_other_settings(): void
    {
        $before = Setting::get('site');
        $this->actingAs(User::factory()->create(['role' => 'editor']));

        Livewire::test(ManagePageCopy::class)
            ->assertOk()
            ->assertSet('data.pageCopy.faq.heading', null)
            ->set('data.pageCopy.faq.heading', 'Questions about certification')
            ->set('data.pageCopy.faq.intro', '  ')
            ->set('data.pageCopy.chrome.mobileQuote', 'Get a quote')
            ->call('save')
            ->assertHasNoErrors();

        $saved = Setting::get('site');
        $this->assertSame($before['contact'], $saved['contact']);
        $this->assertSame($before['nav'], $saved['nav']);
        $this->assertSame('Questions about certification', $saved['pageCopy']['faq']['heading']);
        $this->assertSame('Get a quote', $saved['pageCopy']['chrome']['mobileQuote']);

        $this->getJson('/api/v1/site')
            ->assertJsonPath('data.pageCopy.faq.heading', 'Questions about certification')
            ->assertJsonPath('data.pageCopy.faq.intro', PageCopy::defaults()['faq']['intro'])
            ->assertJsonPath('data.pageCopy.chrome.mobileQuote', 'Get a quote')
            ->assertJsonPath('data.pageCopy.chrome.footerDisclaimer', PageCopy::defaults()['chrome']['footerDisclaimer']);
    }

    public function test_site_settings_keep_the_page_wording(): void
    {
        $this->actingAs(User::factory()->create(['role' => 'admin']));
        Livewire::test(ManagePageCopy::class)->set('data.pageCopy.notFound.heading', 'This address is gone')->call('save')->assertHasNoErrors();

        Livewire::test(ManageSite::class)->set('data.popup.delay', 40)->call('save')->assertHasNoErrors();

        $this->assertSame('This address is gone', Setting::get('site')['pageCopy']['notFound']['heading']);
        $this->assertEquals(40, Setting::get('site')['popup']['delay']);
    }
}
