<?php

namespace Tests\Feature;

use App\Models\JobApplication;
use App\Models\Lead;
use App\Models\Payment;
use App\Models\Setting;
use App\Models\Subscriber;
use App\Models\User;
use App\Models\Vacancy;
use App\Notifications\ConfirmSubscription;
use App\Support\CsvExport;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use Tests\TestCase;

class PublicFormRegressionTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Notification::fake();
        Http::preventStrayRequests();
    }

    public function test_public_forms_return_validation_errors_for_unexpected_field_types(): void
    {
        Setting::updateOrCreate(['key' => 'payments'], ['value' => [
            'enabled' => true, 'gateway' => 'razorpay', 'currency' => 'INR',
            'razorpay' => ['keyId' => 'rzp_test_example', 'keySecret' => Crypt::encryptString('test-secret')],
        ]]);

        foreach (['/api/v1/leads', '/api/v1/applications', '/api/v1/equipment/enquiries', '/api/v1/payments'] as $url) {
            $response = $this->postJson($url, [
                'name' => 'Test Visitor',
                'email' => ['unexpected'],
                'phone' => ['unexpected'],
                'country' => ['unexpected'],
                'source_page' => ['unexpected'],
                'invoice_number' => ['unexpected'],
                'vacancy' => ['unexpected'],
                'consent' => true,
            ]);
            $response->assertStatus(422);
        }
    }

    public function test_old_newsletter_confirmation_does_not_restore_a_cancelled_subscription(): void
    {
        $this->travelTo(now()->startOfSecond());
        $this->postJson('/api/v1/subscribers', ['email' => 'reader@example.com', 'consent' => true])->assertCreated();
        $subscriber = Subscriber::sole();

        $link = null;
        Notification::assertSentOnDemand(ConfirmSubscription::class, function ($notification) use (&$link) {
            $link = (string) $notification->toMail(new \stdClass)->actionUrl;

            return true;
        });

        $this->get($link)->assertRedirect();
        $this->assertSame('active', $subscriber->fresh()->status);

        $this->get(URL::signedRoute('api.subscribers.unsubscribe', $subscriber))->assertRedirect();
        $this->get($link)->assertRedirect();
        $this->assertSame('unsubscribed', $subscriber->fresh()->status);

        $this->travel(2)->seconds();
        $this->postJson('/api/v1/subscribers', ['email' => 'reader@example.com', 'consent' => true])->assertCreated();
        $this->get($link)->assertRedirect();
        $this->assertSame('pending', $subscriber->fresh()->status);

        $fresh = Subscriber::findOrFail($subscriber->id);
        $newLink = (string) (new ConfirmSubscription($fresh))->toMail(new \stdClass)->actionUrl;
        $this->get($newLink)->assertRedirect();
        $this->assertSame('active', $subscriber->fresh()->status);
    }

    public function test_saved_job_application_succeeds_when_notification_fails(): void
    {
        Storage::fake(JobApplication::cvDisk());
        $vacancy = Vacancy::create([
            'title' => 'Certification Executive', 'slug' => 'certification-executive',
            'department' => 'Certification', 'summary' => 'Handle certifications.',
            'description' => '<p>Details</p>', 'status' => 'open',
        ]);
        $manager = User::factory()->create(['role' => 'editor']);
        $vacancy->hiringTeam()->attach($manager);

        Notification::shouldReceive('send')->andThrow(new \RuntimeException('Mail unavailable'));
        Notification::shouldReceive('route')->andThrow(new \RuntimeException('Mail unavailable'));

        $this->post('/api/v1/applications', [
            'vacancy' => $vacancy->slug, 'name' => 'Riya Kapoor', 'email' => 'riya@example.com',
            'phone' => '+919876543210', 'consent' => '1',
            'cv' => UploadedFile::fake()->create('cv.pdf', 100, 'application/pdf'),
        ], ['Accept' => 'application/json'])->assertCreated();

        $this->assertSame(1, JobApplication::count());
    }

    public function test_csv_exports_neutralize_spreadsheet_formulas(): void
    {
        $this->actingAs(User::factory()->create(['role' => 'admin']));
        Lead::create([
            'type' => 'quote', 'status' => 'new', 'name' => '=1+1', 'email' => 'buyer@example.com',
            'company' => 'Normal Company', 'consent' => true,
        ]);

        ob_start();
        CsvExport::download('leads', Lead::query(), ['name' => 'Name', 'company' => 'Company'])->sendContent();
        $csv = (string) ob_get_clean();

        $this->assertStringContainsString("'=1+1", $csv);
        $this->assertStringContainsString('Normal Company', $csv);
    }

    public function test_payment_amounts_reject_negative_or_malformed_values(): void
    {
        Setting::updateOrCreate(['key' => 'payments'], ['value' => [
            'enabled' => true, 'gateway' => 'razorpay', 'currency' => 'INR',
            'razorpay' => ['keyId' => 'rzp_test_example', 'keySecret' => Crypt::encryptString('test-secret')],
        ]]);
        $payer = [
            'name' => 'Asha Verma', 'email' => 'asha@example.com', 'invoice_number' => 'IC-1', 'consent' => true,
        ];

        foreach (['-1500', '1500abc', ['1500']] as $amount) {
            $this->postJson('/api/v1/payments', [...$payer, 'amount' => $amount])->assertStatus(422);
        }
        $this->assertSame(0, Payment::count());

        Http::fake(['api.razorpay.com/v1/orders' => Http::response(['id' => 'order_example', 'status' => 'created'])]);
        $this->postJson('/api/v1/payments', [...$payer, 'amount' => '₹ 1,50,000.50'])->assertCreated();
        $this->assertSame(15000050, Payment::sole()->amount);
    }
}
