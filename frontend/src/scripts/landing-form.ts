type Field = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

export function normalizePhone(value: string): string {
  let phone = value.trim()
    .replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x0966))
    .replace(/[０-９]/g, (d) => String(d.charCodeAt(0) - 0xff10))
    .replace(/[\s().\-\u2010-\u2015\u00a0\u200e\u200f]/g, '');
  if (phone.startsWith('00')) phone = `+${phone.slice(2)}`;
  return phone;
}

const input = (form: HTMLFormElement, name: string) =>
  form.querySelector<HTMLInputElement>(`input[name="${name}"]`);

export function errorSlot(form: HTMLFormElement, field: string): HTMLElement | null {
  return [...form.querySelectorAll<HTMLElement>('[data-error-for]')].find((el) => el.dataset.errorFor === field) ?? null;
}

function describe(field: Field, slot: HTMLElement | null) {
  if (!slot || !field.id) return;
  if (!slot.id) slot.id = `${field.id}-error`;
  const ids = new Set((field.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean));
  ids.add(slot.id);
  field.setAttribute('aria-describedby', [...ids].join(' '));
}

export function clearLandingError(form: HTMLFormElement, field: Field) {
  field.removeAttribute('aria-invalid');
  const slot = errorSlot(form, field.name);
  if (slot) slot.textContent = '';
}

function fieldError(form: HTMLFormElement, field: Field): string {
  if (field.disabled || field.readOnly) return '';
  const value = field.value.trim();
  switch (field.name) {
    case 'name':
      if (!value) return 'Please enter your name.';
      if (value.length < 2) return 'Please enter at least 2 characters for your name.';
      if (value.length > 120) return 'Please keep your name to 120 characters or fewer.';
      return '';
    case 'phone':
      if (!value) return 'Please enter your phone or WhatsApp number.';
      if (!/^\+?\d{8,15}$/.test(normalizePhone(value))) return 'Please enter a valid phone number, for example +91 98765 43210.';
      return '';
    case 'email': {
      const preference = form.querySelector<HTMLSelectElement>('[data-lf-preference]')?.value;
      if (!value) {
        if (field.required) return 'Please enter your email address.';
        if (preference === 'Email') return 'Please enter your email address so we can contact you by email.';
        return '';
      }
      if (value.length > 190 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) || field.validity.typeMismatch) {
        return 'Please enter a valid email address, for example you@company.com.';
      }
      return '';
    }
    case 'company':
      if (field.required && !value) return 'Please enter your company name.';
      if (value.length > 160) return 'Please keep the company name to 160 characters or fewer.';
      return '';
    case 'product':
      return value.length > 190 ? 'Please keep the product description to 190 characters or fewer.' : '';
    case 'consent':
      return field instanceof HTMLInputElement && field.required && !field.checked
        ? 'Please agree to be contacted about your enquiry.' : '';
    case 'scale':
      return form.querySelector('input[name="scale"]:checked') ? '' : 'Please select your type of business.';
    default:
      return field.checkValidity() ? '' : field.validationMessage;
  }
}

export function isEnhancedLandingForm(form: HTMLFormElement): boolean {
  return form.hasAttribute('data-landing-form')
    || (document.body.classList.contains('ad-landing-enhanced') && form.dataset.leadForm === 'fee-finder');
}

export function validateLandingForm(form: HTMLFormElement): boolean {
  const fields = [...form.querySelectorAll<Field>('input[name="name"], input[name="phone"], input[name="email"], input[name="company"], input[name="product"]:not([type="hidden"]), input[name="consent"]')];
  const scale = input(form, 'scale');
  if (scale) fields.unshift(scale);
  let first: Field | null = null;
  for (const field of fields) {
    const message = fieldError(form, field);
    const slot = errorSlot(form, field.name);
    if (slot) slot.textContent = message;
    if (message) {
      field.setAttribute('aria-invalid', 'true');
      describe(field, slot);
      first ??= field;
    } else {
      field.removeAttribute('aria-invalid');
    }
  }
  if (first) {
    first.focus({ preventScroll: true });
    first.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      block: 'center',
    });
    return false;
  }
  return true;
}

function selectedDetails(form: HTMLFormElement): string {
  const values = [...form.querySelectorAll<HTMLInputElement>('input[type="hidden"][name="message"]')]
    .map((el) => el.value.trim()).filter(Boolean);
  return [...new Set(values)].join('\n');
}

export function landingMessage(form: HTMLFormElement, formData: FormData): Record<string, string> {
  const result: Record<string, string> = {};
  const base = formData.getAll('message')
    .filter((v): v is string => typeof v === 'string')
    .map((v) => v.trim()).filter(Boolean);
  const certification = form.dataset.certificationMessage?.trim();
  if (certification && !base.some((m) => m.includes(certification))) base.unshift(certification);

  const preference = form.querySelector<HTMLSelectElement>('[data-lf-preference]')?.value ?? '';
  const timeline = form.querySelector<HTMLSelectElement>('[data-lf-timeline]')?.value ?? '';
  const additional = form.querySelector<HTMLTextAreaElement>('[data-lf-additional]')?.value.trim() ?? '';
  const extra = [
    preference && `Preferred contact method: ${preference}`,
    additional && `Additional information: ${additional}`,
  ].filter(Boolean).join('\n');

  const unique = [...new Set(base)];
  const selections = unique.filter((m) => !unique.some((other) => other !== m && other.includes(m))).join('\n');
  if (extra) {
    // Keep the visitor's own message intact if the selected plan is very long.
    const available = Math.max(0, 3000 - extra.length - 1);
    result.message = [selections.slice(0, available), extra].filter(Boolean).join('\n');
  } else if (selections) {
    result.message = selections.slice(0, 3000);
  }
  if (timeline) result.timeline = timeline;
  return result;
}

export function showLandingFallback(form: HTMLFormElement, show: boolean) {
  const fallback = form.querySelector<HTMLElement>('[data-lf-fallback]');
  if (!fallback) return;
  fallback.hidden = !show;
  if (!show) return;
  const wa = fallback.querySelector<HTMLAnchorElement>('[data-lf-whatsapp]');
  if (wa) {
    const url = new URL(wa.href);
    const heading = document.querySelector('main h1')?.textContent?.trim();
    const product = input(form, 'product')?.value.trim();
    const additional = form.querySelector<HTMLTextAreaElement>('[data-lf-additional]')?.value.trim();
    const lines = [
      heading ? `Hi Instacertify, I need help with ${heading}.` : 'Hi Instacertify, I need help with my product.',
      product && `Product: ${product}`,
      selectedDetails(form),
      additional,
    ].filter(Boolean);
    url.searchParams.set('text', lines.join('\n\n').slice(0, 1800));
    wa.href = url.toString();
  }
}

export function initLandingForm(form: HTMLFormElement) {
  if (!isEnhancedLandingForm(form)) return;
  form.noValidate = true;

  const fields = [...form.querySelectorAll<Field>('input[name="name"], input[name="phone"], input[name="email"], input[name="company"], input[name="product"], input[name="consent"]')]
    .filter((f) => f.type !== 'hidden');
  for (const field of fields) describe(field, errorSlot(form, field.name));

  const update = (event: Event) => {
    const field = event.target;
    if (!(field instanceof HTMLInputElement)) return;
    if (field.getAttribute('aria-invalid') === 'true' && fields.includes(field)) {
      const message = fieldError(form, field);
      const slot = errorSlot(form, field.name);
      if (!message) clearLandingError(form, field);
      else if (slot) slot.textContent = message;
    }
  };
  form.addEventListener('input', update);
  form.addEventListener('change', update);

  const preference = form.querySelector<HTMLSelectElement>('[data-lf-preference]');
  preference?.addEventListener('change', () => {
    const email = input(form, 'email');
    if (email && email.getAttribute('aria-invalid') === 'true' && !fieldError(form, email)) clearLandingError(form, email);
  });

  // Preserve the visitor's unfinished enquiry when they read the privacy policy.
  form.querySelectorAll<HTMLAnchorElement>('a[href="/privacy-policy"]').forEach((link) => {
    link.target = '_blank';
    link.rel = 'noopener';
  });

  const scale = input(form, 'scale');
  if (scale) {
    form.querySelectorAll<HTMLInputElement>('input[name="scale"]').forEach((radio) => {
      radio.addEventListener('change', () => {
        form.querySelectorAll('input[name="scale"]').forEach((r) => r.removeAttribute('aria-invalid'));
        const slot = errorSlot(form, 'scale');
        if (slot) slot.textContent = '';
      });
    });
  }

  const selections = form.querySelector<HTMLDetailsElement>('[data-lf-selections]');
  if (selections) {
    const text = selections.querySelector<HTMLElement>('[data-lf-selection-text]')!;
    const sync = () => {
      const notes = [...form.querySelectorAll<HTMLElement>('.ul-form-note, .ec-form-note, .ms-selection-note, .lm-selection-note, .emc-form-summary')];
      const active = notes.some((note) => !note.hidden);
      const details = active ? selectedDetails(form) : '';
      if (selections.hidden !== !details) selections.hidden = !details;
      if (text.textContent !== details) text.textContent = details;
      if (!details) selections.open = false;
    };
    const observer = new MutationObserver(sync);
    observer.observe(form, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
    // Planner controls update hidden input values without necessarily changing the DOM.
    document.addEventListener('input', () => queueMicrotask(sync));
    document.addEventListener('change', () => queueMicrotask(sync));
    document.addEventListener('click', () => queueMicrotask(sync));
    document.addEventListener('ip-selection', () => queueMicrotask(sync));
    form.addEventListener('focusin', sync);
    form.addEventListener('submit', sync);
    queueMicrotask(sync);
  }

  form.addEventListener('reset', () => {
    window.setTimeout(() => {
      form.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
      form.querySelectorAll('[data-error-for]').forEach((el) => { el.textContent = ''; });
      showLandingFallback(form, false);
      const more = form.querySelector<HTMLDetailsElement>('[data-lf-more]');
      if (more) more.open = false;
    }, 0);
  });
}
