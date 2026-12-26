import { hasConsent, onConsent } from './consent';
import { initialVisit } from './trackingPosition';

export const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'gclid'] as const;

function cleanReferrer(value: string): string {
  try {
    const url = new URL(value);
    if (url.origin === location.origin) return '';
    // Keep only the referring site and path; query strings can contain personal information.
    return (url.origin + url.pathname).slice(0, 255);
  } catch {
    return '';
  }
}

export function rememberAttribution() {
  if (!hasConsent('analytics')) return;
  try {
    if (!sessionStorage.getItem('ic_landing_page')) sessionStorage.setItem('ic_landing_page', initialVisit.landing.slice(0, 255));
    const params = new URLSearchParams(location.search);
    const first = new URLSearchParams(initialVisit.search);
    for (const key of UTM_KEYS) {
      const value = params.get(key) || (!sessionStorage.getItem(key) ? first.get(key) : null);
      if (value) sessionStorage.setItem(key, value);
    }
    const referrer = cleanReferrer(initialVisit.referrer);
    if (!sessionStorage.getItem('first_referrer') && referrer) sessionStorage.setItem('first_referrer', referrer);
  } catch { /* Attribution is optional when the browser blocks storage. */ }
}

export function attribution(key: string): string | undefined {
  if (!hasConsent('analytics')) return undefined;
  try {
    return sessionStorage.getItem(key) ?? undefined;
  } catch {
    return undefined;
  }
}

onConsent(() => rememberAttribution());
