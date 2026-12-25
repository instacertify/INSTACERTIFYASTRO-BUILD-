<?php

namespace Tests\Feature;

use App\Filament\Pages\ManageContactPage;
use App\Models\Setting;
use App\Models\User;
use App\Support\ContactBoxes;
use Database\Seeders\ContentSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Livewire\Livewire;
use Tests\TestCase;

class ContactPageTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(ContentSeeder::class);
    }

    public function test_the_editor_opens_with_the_wording_currently_on_the_contact_page(): void
    {
        $this->actingAs(User::factory()->create(['role' => 'editor']));
        $page = ContactBoxes::settings()['contactPage'];
        $contact = Setting::get('site')['contact'];

        Livewire::test(ManageContactPage::class)
            ->assertOk()
            ->assertSet('data.contactPage.heading', $page['heading'])
            ->assertSet('data.contactPage.intro', $page['intro'])
            ->assertSet('data.contactPage.formHeading', $page['formHeading'])
            ->assertSet('data.contactPage.officesHeading', $page['officesHeading'])
            ->assertSet('data.contactPage.internationalHeading', $page['internationalHeading'])
            ->assertSet('data.contactPage.note', $contact['responseTime'])
            ->assertSet('data.contact.phone', $contact['phone'])
            ->assertSet('data.leadForm.contactTitle', 'Free Expert Assessment')
            ->assertSee('Contact Us page')
            ->assertSee('Save Contact Us page');
    }

    public function test_an_editor_can_change_the_contact_page_without_touching_other_settings(): void
    {
        $site = Setting::find('site');
        $site->value = [...$site->value, 'popup' => ['enabled' => true, 'delay' => 30], 'nav' => $site->value['nav'] ?? []];
        $site->save();
        $before = Setting::get('site');
        $this->actingAs(User::factory()->create(['role' => 'editor']));

        Livewire::test(ManageContactPage::class)
            ->set('data.contactPage.heading', 'Talk to a certification specialist')
            ->set('data.contactPage.note', 'We reply the same day')
            ->set('data.contactPage.points', ['item-1' => ['text' => 'Standards for your product']])
            ->set('data.leadForm.contactButton', 'Send my requirement')
            ->set('data.contact.hours', 'Mon–Fri, 10:00 AM – 6:00 PM IST')
            ->call('save')
            ->assertHasNoErrors();

        $saved = Setting::get('site');
        $this->assertSame($before['popup'], $saved['popup']);
        $this->assertSame($before['nav'], $saved['nav']);
        $this->assertSame('Mon–Fri, 10:00 AM – 6:00 PM IST', $saved['contact']['hours']);
        $this->assertSame($before['contact']['email'], $saved['contact']['email']);

        $this->getJson('/api/v1/site')
            ->assertOk()
            ->assertJsonPath('data.contactBoxes.contactPage.heading', 'Talk to a certification specialist')
            ->assertJsonPath('data.contactBoxes.contactPage.note', 'We reply the same day')
            ->assertJsonPath('data.contactBoxes.contactPage.points', ['Standards for your product'])
            ->assertJsonPath('data.contactBoxes.contactPage.intro', ContactBoxes::defaults()['contactPage']['intro'])
            ->assertJsonPath('data.leadForm.contactButton', 'Send my requirement')
            ->assertJsonPath('data.contact.hours', 'Mon–Fri, 10:00 AM – 6:00 PM IST');
    }

    public function test_consent_text_must_keep_the_privacy_policy_link(): void
    {
        $this->actingAs(User::factory()->create(['role' => 'admin']));

        Livewire::test(ManageContactPage::class)
            ->set('data.contactPage.consent', 'I agree to be contacted.')
            ->call('save')
            ->assertHasErrors(['data.contactPage.consent']);
    }
}
