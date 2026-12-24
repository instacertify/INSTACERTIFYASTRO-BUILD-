@if (request()->routeIs('filament.admin.auth.*'))
    @php
        $site = \App\Models\Setting::get('site', []);
        $siteUrl = $site['url'] ?? null;
        $loginHue = \App\Support\ThemeColors::overlayInk($site['loginHue'] ?? $site['heroWatermarkHue'] ?? '#075477');
        $loginHueSoft = \App\Support\ThemeColors::mixHex($loginHue, '#ffffff', 0.16);
    @endphp
    <style>
        .ic-login-brand {
            background:
                linear-gradient(165deg, {{ \App\Support\ThemeColors::rgba($loginHue, 0.88) }} 0%, {{ \App\Support\ThemeColors::rgba($loginHue, 0.72) }} 48%, {{ \App\Support\ThemeColors::rgba($loginHueSoft, 0.55) }} 100%),
                url('/images/admin/login-hero.jpg') center / cover no-repeat;
        }
    </style>
    <aside class="ic-login-brand" aria-label="Instacertify website admin">
        <div class="ic-login-brand-inner">
            <img src="{{ asset('images/brand/logo-white.png') }}" alt="" class="ic-login-brand-logo" width="211" height="36">
            <p class="ic-login-kicker">Website admin</p>
            <h2>Taking products further.</h2>
            <p class="ic-login-lead">A calm workspace for the team that keeps pages, enquiries and articles accurate, current and ready for clients.</p>
            <ul class="ic-login-points">
                <li>Update website content with care</li>
                <li>Follow every new enquiry</li>
                <li>Publish only when the page is ready</li>
            </ul>
            @if (filled($siteUrl))
                <a href="{{ $siteUrl }}" class="ic-login-site">View the website</a>
            @endif
        </div>
    </aside>
@endif
