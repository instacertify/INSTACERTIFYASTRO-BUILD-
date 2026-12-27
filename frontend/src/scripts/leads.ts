import { type ContactKind, conversionContext, hasConsent, prefStorage, trackLead } from './consent';
import { trackingPosition } from './trackingPosition';
import { UTM_KEYS, attribution } from './attribution';
import { errorSlot, initLandingForm, isEnhancedLandingForm, landingMessage, normalizePhone, showLandingFallback, validateLandingForm } from './landing-form';

const API_URL = (import.meta.env.PUBLIC_API_URL ?? 'http://localhost:8000').replace(/\/$/, '');
declare global {
  interface Window {
    _paq?: unknown[][];
    dataLayer?: Record<string, unknown>[];
  }
}

export { attribution } from './attribution';

export function track(action: string, label?: string) {
  if (!hasConsent('analytics') && !hasConsent('marketing')) return;
  window._paq?.push(['trackEvent', 'Lead', action, label]);
  window.dataLayer?.push({ event: `lead_${action}`, label });
}

let activeLandingForm: HTMLFormElement | null = null;

function landingServerErrors(form: HTMLFormElement, errors: unknown) {
  const general = form.querySelector<HTMLElement>('[data-form-error]')!;
  const entries = errors && typeof errors === 'object' ? Object.entries(errors as Record<string, unknown>) : [];
  let first: HTMLElement | null = null;
  const unmatched: string[] = [];
  for (const [field, value] of entries) {
    const message = Array.isArray(value) ? String(value[0] ?? '') : typeof value === 'string' ? value : '';
    if (!message) continue;
    const slot = errorSlot(form, field);
    const control = form.querySelector<HTMLElement>(`[name="${CSS.escape(field)}"]`);
    if (slot) {
      slot.textContent = message;
      if (control && !(control instanceof HTMLInputElement && control.type === 'hidden')) {
        control.setAttribute('aria-invalid', 'true');
        first ??= control;
      }
    } else if (field === 'timeline') {
      const details = form.querySelector<HTMLDetailsElement>('[data-lf-more]');
      if (details) details.open = true;
      unmatched.push(message);
    } else {
      unmatched.push(message);
    }
  }
  if (unmatched.length) general.textContent = unmatched.join(' ');
  else if (!first) general.textContent = 'We could not accept your enquiry. Please check your details and try again.';
  if (first) first.focus();
}

function setErrors(form: HTMLFormElement, errors: Record<string, string[]>) {
  form.querySelectorAll('[data-error-for]').forEach((el) => (el.textContent = ''));
  form.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));

  let firstInvalid: HTMLElement | null = null;
  for (const [field, messages] of Object.entries(errors)) {
    const input = form.elements.namedItem(field) as HTMLElement | null;
    const slot = form.querySelector(`[data-error-for="${field}"]`);
    if (input) {
      input.setAttribute('aria-invalid', 'true');
      firstInvalid ??= input;
    }
    if (slot) slot.textContent = messages[0];
    else form.querySelector('[data-form-error]')!.textContent = messages[0];
  }

    const contactDetails = firstInvalid?.closest<HTMLDetailsElement>('details.contact-more');
    if (contactDetails) contactDetails.open = true;
    const step = firstInvalid?.closest<HTMLElement>('[data-step]');
  if (step) showStep(form, Number(step.dataset.step));
  firstInvalid?.focus();
}

function showStep(form: HTMLFormElement, index: number) {
  form.querySelectorAll<HTMLElement>('[data-step]').forEach((step) => {
    step.hidden = Number(step.dataset.step) !== index;
  });
  form.querySelectorAll<HTMLElement>('[data-step-indicator]').forEach((dot) => {
    dot.dataset.active = String(Number(dot.dataset.stepIndicator) <= index);
  });
}

function initForm(form: HTMLFormElement) {
  const preselect = new URLSearchParams(location.search).get('service');
  const known: Record<string, string> = JSON.parse(form.dataset.serviceRequirements ?? '{}');
  if (preselect && known[preselect]) {
    const service = form.querySelector<HTMLInputElement>('input[name="service_path"]');
    const requirement = form.querySelector<HTMLSelectElement | HTMLInputElement>('select[name="requirement"], input[type="hidden"][name="requirement"]');
    if (service) service.value = preselect;
    if (requirement) requirement.value = known[preselect];
  }

  const landing = isEnhancedLandingForm(form);
  initLandingForm(form);
  let started = false;
  form.addEventListener('focusin', () => {
    if (!started) track('form_start', form.dataset.leadForm);
    started = true;
  });

  form.querySelectorAll<HTMLButtonElement>('[data-next]').forEach((btn) =>
    btn.addEventListener('click', () => {
      const current = btn.closest<HTMLElement>('[data-step]')!;
      const fields = current.querySelectorAll<HTMLInputElement>('input, select, textarea');
      for (const f of fields) if (!f.reportValidity()) return;
      showStep(form, Number(current.dataset.step) + 1);
      track('form_step', `${form.dataset.leadForm}:${Number(current.dataset.step) + 1}`);
      (form.querySelector(`[data-step="${Number(current.dataset.step) + 1}"] input`) as HTMLInputElement | null)?.focus();
    }),
  );
  form.querySelectorAll<HTMLButtonElement>('[data-back]').forEach((btn) =>
    btn.addEventListener('click', () => {
      const current = btn.closest<HTMLElement>('[data-step]')!;
      showStep(form, Number(current.dataset.step) - 1);
    }),
  );

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const submit = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    if (submit.disabled) return;
    const errorBox = form.querySelector<HTMLElement>('[data-form-error]')!;
    errorBox.textContent = '';
    delete errorBox.dataset.success;
    if (landing) showLandingFallback(form, false);
    if (landing && activeLandingForm && activeLandingForm !== form) {
      errorBox.textContent = 'Another enquiry on this page is being sent. Please wait a moment.';
      return;
    }
    setErrors(form, {});
    if (landing && !validateLandingForm(form)) return;

    const formData = new FormData(form);
    const data: Record<string, unknown> = Object.fromEntries(formData);
    const messages = formData.getAll('message').filter((value): value is string => typeof value === 'string').map((value) => value.trim()).filter(Boolean);
    const certification = form.dataset.certificationMessage?.trim();
    if (certification && !messages.some((message) => message.includes(certification))) messages.unshift(certification);
    if (messages.length > 1 || certification) {
      const unique = [...new Set(messages)];
      data.message = unique.filter((message) => !unique.some((other) => other !== message && other.includes(message))).join('\n').slice(0, 3000);
    }
    if (landing) {
      for (const key of ['name', 'email', 'company', 'product']) {
        if (typeof data[key] === 'string') data[key] = (data[key] as string).trim();
      }
      if (typeof data.phone === 'string') data.phone = normalizePhone(data.phone);
      if (form.hasAttribute('data-landing-form')) Object.assign(data, landingMessage(form, formData));
    }
    const consent = form.querySelector<HTMLInputElement>('[name="consent"]');
    data.consent = consent?.type === 'checkbox' ? consent.checked : consent?.value === '1';
    const marketing = form.querySelector<HTMLInputElement>('[name="marketing_opt_in"]');
    if (marketing) data.marketing_opt_in = marketing.checked;
    data.source_page = location.pathname;
    data.referrer = attribution('first_referrer');
    data.landing_page = attribution('ic_landing_page');
    for (const key of UTM_KEYS) data[key] = attribution(key);
    for (const key of Object.keys(data)) if (data[key] === '') delete data[key];
    const eventId = typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) => {
          const n = Number(c);
          return (n ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (n / 4)))).toString(16);
        });
    const position = trackingPosition(form);
    try {
      data.tracking = conversionContext(eventId, position);
    } catch {
      // Tracking must not prevent a visitor from sending an enquiry.
    }

    submit.disabled = true;
    if (landing) activeLandingForm = form;
    const originalLabel = submit.innerHTML;
    submit.textContent = 'Sending…';
    let leaving = false;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 30000);
    form.setAttribute('aria-busy', 'true');

    try {
      const res = await fetch(`${API_URL}/api/v1/${form.dataset.endpoint ?? 'leads'}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(data),
        signal: controller.signal,
      });
      const parsed = await res.json().catch(() => ({}));
      const body = parsed && typeof parsed === 'object' ? parsed : {};

      if (res.status === 422) {
        if (landing) landingServerErrors(form, body.errors);
        else setErrors(form, body.errors ?? {});
        return;
      }
      if (res.status === 429) {
        errorBox.textContent = 'Too many attempts. Please call or WhatsApp us instead.';
        if (landing) showLandingFallback(form, true);
        return;
      }
      if (!res.ok) throw new Error(String(res.status));
      // A captive portal or proxy can return an HTML page with a successful status.
      if (!body.data) throw new Error('Unconfirmed enquiry');

      // The enquiry is already saved; tracking or storage errors must not report a failed submission.
      for (const record of [
        () => track('form_submit', form.dataset.leadForm),
        () => trackLead(form.dataset.leadForm, eventId, position),
        () => prefStorage().setItem('ic_lead_sent', String(Date.now())),
        () => form.dispatchEvent(new CustomEvent('lead:sent')),
      ]) {
        try { record(); } catch { /* Continue showing the successful submission. */ }
      }
      if (form.dataset.redirect) {
        const next = new URL(form.dataset.redirect, location.origin);
        next.searchParams.set('from', location.pathname);
        if (landing) {
          const confirmation = form.parentElement?.querySelector<HTMLElement>('[data-form-success]');
          if (confirmation) {
            form.hidden = true;
            confirmation.hidden = false;
            confirmation.focus({ preventScroll: true });
          }
        }
        // Gives the conversion tags a moment to send before the page unloads.
        setTimeout(() => location.assign(next), 400);
        leaving = true;
        const restore = (event: PageTransitionEvent) => {
          if (!event.persisted) return;
          window.removeEventListener('pageshow', restore);
          form.reset();
          submit.disabled = false;
          submit.innerHTML = originalLabel;
          if (landing) {
            form.hidden = false;
            const confirmation = form.parentElement?.querySelector<HTMLElement>('[data-form-success]');
            if (confirmation) confirmation.hidden = true;
            if (activeLandingForm === form) activeLandingForm = null;
          }
          const firstStep = form.querySelector<HTMLElement>('[data-step]');
          if (firstStep) showStep(form, Number(firstStep.dataset.step));
        };
        window.addEventListener('pageshow', restore);
        return;
      }
      const success = form.parentElement?.querySelector<HTMLElement>('[data-form-success]');
      if (success) {
        form.hidden = true;
        success.hidden = false;
        success.focus();
      } else {
        form.reset();
        errorBox.dataset.success = 'true';
        errorBox.textContent = body.data?.message ?? 'Thank you!';
      }
    } catch {
      errorBox.textContent = controller.signal.aborted
        ? 'We could not confirm your enquiry because the connection took too long. Your details are still in the form. Please try again or contact us by phone or WhatsApp.'
        : 'We could not send your enquiry. Your details are still in the form. Please try again or contact us by phone or WhatsApp.';
      if (landing) showLandingFallback(form, true);
    } finally {
      window.clearTimeout(timeout);
      form.removeAttribute('aria-busy');
      if (!leaving) {
        if (activeLandingForm === form) activeLandingForm = null;
        submit.disabled = false;
        submit.innerHTML = originalLabel;
      }
    }
  });
}

function contactKind(href: string): ContactKind | null {
  if (/^tel:/i.test(href)) return 'call';
  if (/^mailto:/i.test(href)) return 'email';
  if (/^https?:\/\/(?:wa\.me|api\.whatsapp\.com|(?:www\.)?whatsapp\.com\/send)/i.test(href)) return 'whatsapp';
  return null;
}

document.querySelectorAll<HTMLFormElement>('form[data-lead-form]').forEach(initForm);
// One listener for the whole page, so call / WhatsApp / email links inside article text count too.
document.addEventListener('click', (event) => {
  const el = (event.target as Element | null)?.closest?.<HTMLElement>('[data-track], a[href]');
  if (!el) return;
  const link = (event.target as Element | null)?.closest?.<HTMLAnchorElement>('a[href]');
  const kind = link ? contactKind(link.href) : null;
  const label = el.dataset.track ?? kind;
  if (label) track(`click_${label}`, location.pathname);
});
