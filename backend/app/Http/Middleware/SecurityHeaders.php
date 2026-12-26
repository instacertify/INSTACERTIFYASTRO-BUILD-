<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class SecurityHeaders
{
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        $response->headers->set('X-Content-Type-Options', 'nosniff');
        $response->headers->set('X-Frame-Options', 'SAMEORIGIN');
        $response->headers->set('Referrer-Policy', 'strict-origin-when-cross-origin');
        $response->headers->set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
        $policy = "frame-ancestors 'self'; object-src 'none'; base-uri 'self'";
        // Keep stricter policies set by controllers, for example on downloaded private files.
        $existing = $response->headers->all('Content-Security-Policy');
        if ($existing && ! in_array($policy, $existing, true)) {
            $response->headers->set('Content-Security-Policy', [...$existing, $policy]);
        } elseif (! $existing) {
            $response->headers->set('Content-Security-Policy', $policy);
        }
        $response->headers->remove('X-Powered-By');
        header_remove('X-Powered-By');

        if ($request->secure()) {
            $response->headers->set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
        }

        return $response;
    }
}
