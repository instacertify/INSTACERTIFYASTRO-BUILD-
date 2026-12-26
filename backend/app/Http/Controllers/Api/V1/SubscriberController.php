<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Subscriber;
use App\Notifications\ConfirmSubscription;
use App\Support\Privacy;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\RateLimiter;

class SubscriberController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'website' => ['prohibited'],
            'email' => ['required', 'email:rfc', 'max:190'],
            'source_page' => ['nullable', 'string', 'max:255'],
            'consent' => ['accepted'],
        ], [
            'consent.accepted' => 'Please agree to receive the newsletter and to the Privacy Policy.',
        ]);

        $subscriber = Subscriber::firstOrNew(['email' => strtolower(trim($validated['email']))]);

        $limitKey = 'newsletter-confirmation:'.hash('sha256', $subscriber->email);
        if ($subscriber->status !== 'active' && ! RateLimiter::tooManyAttempts($limitKey, 3)) {
            RateLimiter::hit($limitKey, 3600);
            // Repeated requests for the same pending subscription keep earlier confirmation emails valid.
            $consentedAt = $subscriber->status === 'pending' && $subscriber->consented_at ? $subscriber->consented_at : now();
            if ($subscriber->status !== 'pending' && $subscriber->consented_at
                && $consentedAt->getTimestamp() <= $subscriber->consented_at->getTimestamp()) {
                // Give every new subscription a distinct value, even when it happens within the same second.
                $consentedAt = $subscriber->consented_at->copy()->addSecond();
            }
            $subscriber->fill([
                'status' => 'pending',
                'source_page' => $validated['source_page'] ?? null,
                'ip' => $request->ip(),
                'consent_version' => Privacy::version(),
                'consented_at' => $consentedAt,
                'unsubscribed_at' => null,
            ])->save();

            Notification::route('mail', $subscriber->email)->notify(new ConfirmSubscription($subscriber));
        }

        return response()->json([
            'data' => ['message' => 'Almost done — please confirm from the email we just sent you.'],
        ], 201);
    }

    public function confirm(Request $request, Subscriber $subscriber): RedirectResponse
    {
        $front = rtrim(config('instacertify.frontend_url'), '/');

        return DB::transaction(function () use ($request, $subscriber, $front) {
            $subscriber = Subscriber::whereKey($subscriber->getKey())->lockForUpdate()->firstOrFail();
            // An earlier confirmation email must not restore a subscription the person has cancelled.
            $stale = $request->has('consent')
                && (string) $request->query('consent') !== (string) ($subscriber->consented_at?->getTimestamp() ?? 0);
            if ($subscriber->status === 'unsubscribed' || $stale) {
                return redirect()->away($front.($subscriber->status === 'unsubscribed' ? '/?unsubscribed=1' : '/'));
            }
            if ($subscriber->status !== 'active') {
                $subscriber->update(['status' => 'active', 'confirmed_at' => $subscriber->confirmed_at ?? now(), 'ip' => null]);
            }

            return redirect()->away($front.'/?subscribed=1');
        });
    }

    public function unsubscribe(Subscriber $subscriber): RedirectResponse
    {
        $subscriber->update(['status' => 'unsubscribed', 'unsubscribed_at' => now(), 'ip' => null]);

        return redirect()->away(rtrim(config('instacertify.frontend_url'), '/').'/?unsubscribed=1');
    }
}
