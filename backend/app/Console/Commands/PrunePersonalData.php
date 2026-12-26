<?php

namespace App\Console\Commands;

use App\Models\ConsentLog;
use App\Models\EquipmentEnquiry;
use App\Models\JobApplication;
use App\Models\Lead;
use App\Models\Subscriber;
use App\Support\Privacy;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Database\Eloquent\Builder;
use Spatie\Activitylog\Models\Activity;

#[Signature('privacy:prune {--dry-run : Report what would change without changing anything}')]
#[Description('Apply the retention periods from Site settings → Privacy & cookies (DPDP Act s. 8(7), GDPR Art. 5(1)(e))')]
class PrunePersonalData extends Command
{
    public function handle(): int
    {
        $settings = Privacy::settings();
        $dry = (bool) $this->option('dry-run');

        $consents = ConsentLog::where('created_at', '<', now()->subMonths((int) $settings['consentLogMonths']));
        $ips = Lead::whereNotNull('ip')->where('created_at', '<', now()->subDays((int) $settings['ipDays']));
        $closed = Lead::whereNull('anonymised_at')->whereNotIn('status', Lead::OPEN_STATUSES)
            ->where('updated_at', '<', now()->subMonths((int) $settings['leadMonths']));
        $unconfirmed = Subscriber::whereNull('confirmed_at')->whereNull('unsubscribed_at')->where('created_at', '<', now()->subDays(30));
        $subscriberIps = Subscriber::whereNotNull('ip')->whereRaw('COALESCE(consented_at, created_at) < ?', [now()->subDays((int) $settings['ipDays'])]);
        $applications = JobApplication::whereNull('anonymised_at')
            ->where('updated_at', '<', now()->subMonths((int) $settings['applicationMonths']));
        $enquiryIps = EquipmentEnquiry::whereNotNull('ip')->where('created_at', '<', now()->subDays((int) $settings['ipDays']));
        $closedEnquiries = EquipmentEnquiry::where('status', 'closed')->where('name', '!=', 'Anonymised')
            ->where('updated_at', '<', now()->subMonths((int) $settings['leadMonths']));
        $linkedEnquiryUuids = $this->enquiryUuidsFromLeads($closed);
        $linkedEnquiries = EquipmentEnquiry::whereIn('uuid', $linkedEnquiryUuids)->where('name', '!=', 'Anonymised');

        $this->table(['Data', 'Rule', 'Records'], [
            ['Cookie consent records', "older than {$settings['consentLogMonths']} months → deleted", $consents->count()],
            ['Lead IP address & browser', "older than {$settings['ipDays']} days → removed", $ips->count()],
            ['Closed leads (won/lost)', "untouched for {$settings['leadMonths']} months → anonymised", $closed->count()],
            ['Unconfirmed newsletter sign-ups', 'older than 30 days → deleted', $unconfirmed->count()],
            ['Newsletter IP addresses', "older than {$settings['ipDays']} days → removed", $subscriberIps->count()],
            ['Job applications & CVs', "untouched for {$settings['applicationMonths']} months → CV deleted, anonymised", $applications->count()],
            ['Equipment enquiry IP address & browser', "older than {$settings['ipDays']} days → removed", $enquiryIps->count()],
            ['Closed equipment enquiries', "untouched for {$settings['leadMonths']} months → attachment deleted, anonymised", $closedEnquiries->count()],
            ['Equipment enquiries linked to closed leads', "lead untouched for {$settings['leadMonths']} months → attachment deleted, anonymised", $linkedEnquiries->count()],
        ]);

        if ($dry) {
            return self::SUCCESS;
        }

        $consents->delete();
        // Bypass Eloquent timestamps: bumping updated_at would postpone the anonymisation rule below.
        $ips->toBase()->update(['ip' => null, 'user_agent' => null]);
        $unconfirmed->delete();
        $subscriberIps->toBase()->update(['ip' => null]);
        $enquiryIps->toBase()->update(['ip' => null, 'user_agent' => null]);

        $closed->chunkById(200, function ($leads) {
            $this->anonymiseEnquiries(
                EquipmentEnquiry::whereIn('uuid', $this->enquiryUuidsFromLeadRows($leads))->where('name', '!=', 'Anonymised')
            );
            Activity::where('subject_type', (new Lead)->getMorphClass())->whereIn('subject_id', $leads->modelKeys())->delete();
            Lead::whereKey($leads->modelKeys())->update([
                'name' => 'Anonymised',
                'email' => null,
                'phone' => null,
                'company' => null,
                'message' => null,
                'notes' => null,
                'referrer' => null,
                'landing_page' => null,
                'ip' => null,
                'user_agent' => null,
                'anonymised_at' => now(),
            ]);
        });

        $applications->chunkById(100, function ($batch) {
            $batch->each->deleteCv();
            JobApplication::whereKey($batch->modelKeys())->toBase()->update([
                'name' => 'Anonymised',
                'email' => null,
                'phone' => null,
                'city' => null,
                'linkedin_url' => null,
                'current_ctc' => null,
                'expected_ctc' => null,
                'cover_letter' => null,
                'notes' => null,
                'cv_path' => null,
                'cv_name' => null,
                'ip' => null,
                'user_agent' => null,
                'anonymised_at' => now(),
            ]);
        });

        $this->anonymiseEnquiries($closedEnquiries);

        $this->info('Retention rules applied.');

        return self::SUCCESS;
    }

    /** @param  Builder<Lead>  $leads */
    private function enquiryUuidsFromLeads($leads): array
    {
        $uuids = [];
        $leads->clone()->where('message', 'like', '%Equipment enquiry %')->orderBy('id')
            ->chunkById(200, function ($batch) use (&$uuids) {
                $uuids = [...$uuids, ...$this->enquiryUuidsFromLeadRows($batch)];
            });

        return array_values(array_unique($uuids));
    }

    /** @param  iterable<Lead>  $leads */
    private function enquiryUuidsFromLeadRows(iterable $leads): array
    {
        $uuids = [];
        foreach ($leads as $lead) {
            if (preg_match('/Equipment enquiry ([0-9a-fA-F-]{36})/', (string) $lead->message, $match)) {
                $uuids[] = $match[1];
            }
        }

        return $uuids;
    }

    /** @param  Builder<EquipmentEnquiry>  $enquiries */
    private function anonymiseEnquiries($enquiries): void
    {
        $enquiries->chunkById(100, function ($batch) {
            $batch->each->deleteAttachment();
            EquipmentEnquiry::whereKey($batch->modelKeys())->toBase()->update([
                'name' => 'Anonymised',
                'email' => null,
                'phone' => null,
                'company' => null,
                'delivery_location' => null,
                'requirements' => null,
                'notes' => null,
                'attachment_path' => null,
                'attachment_name' => null,
                'ip' => null,
                'user_agent' => null,
                'status' => 'closed',
            ]);
        });
    }
}
