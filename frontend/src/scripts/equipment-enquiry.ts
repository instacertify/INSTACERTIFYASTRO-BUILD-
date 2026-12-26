import { UTM_KEYS, attribution } from './attribution';
import { trackEquipmentLead } from './consent';
import { trackingPosition } from './trackingPosition';

const API_URL = (import.meta.env.PUBLIC_API_URL ?? 'http://localhost:8000').replace(/\/$/, '');

document.querySelectorAll<HTMLFormElement>('[data-equipment-form]').forEach((form) => {
  let busy = false;
  let sent = false;
  let restore: (() => void) | null = null;

  form.addEventListener('equipment:reset', () => {
    if (!sent) return;
    sent = false;
    busy = false;
    restore?.();
    restore = null;
    const success = form.querySelector<HTMLElement>('[data-equipment-success]');
    if (success) {
      success.hidden = true;
      success.textContent = '';
    }
    for (const name of ['quantity', 'requirements']) {
      const field = form.elements.namedItem(name) as HTMLInputElement | HTMLTextAreaElement | null;
      if (field) field.value = '';
    }
    const consent = form.querySelector<HTMLInputElement>('[name="consent"]');
    if (consent) consent.checked = false;
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (busy) return;
    const error = form.querySelector<HTMLElement>('[data-equipment-error]');
    const success = form.querySelector<HTMLElement>('[data-equipment-success]');
    if (error) {
      error.hidden = true;
      error.textContent = '';
    }
    const data = new FormData(form);
    data.set('source_page', location.pathname);
    for (const [field, key] of [['landing_page', 'ic_landing_page'], ['referrer', 'first_referrer'], ...UTM_KEYS.map((k) => [k, k])]) {
      const value = attribution(key);
      if (value) data.set(field, value);
    }
    if (!data.get('consent')) data.delete('consent');
    else data.set('consent', '1');
    if (!data.get('category_slug')) data.delete('category_slug');
    if (!data.get('instrument_slug')) data.delete('instrument_slug');

    busy = true;
    const buttons = [...form.querySelectorAll<HTMLButtonElement>('button')];
    const previous = buttons.map((button) => button.disabled);
    buttons.forEach((button) => (button.disabled = true));
    form.setAttribute('aria-busy', 'true');
    restore = () => buttons.forEach((button, i) => (button.disabled = previous[i]));

    try {
      const response = await fetch(`${API_URL}/api/v1/equipment/enquiries`, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: data,
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        const first = payload?.errors ? Object.values(payload.errors).flat()[0] : payload?.message;
        throw new Error(typeof first === 'string' ? first : 'Unable to send the enquiry.');
      }
      sent = true;
      try { trackEquipmentLead(trackingPosition(form)); } catch { /* The enquiry is already saved. */ }
      if (success) {
        success.hidden = false;
        success.textContent = `${payload.data?.message ?? 'Thanks. Your enquiry has been received.'} Enquiry ID: ${payload.data?.id ?? ''}`;
      }
    } catch (err) {
      if (error) {
        error.hidden = false;
        error.textContent = err instanceof Error && !(err instanceof TypeError) ? err.message : 'Unable to send the enquiry. Please check your connection and try again.';
      }
    } finally {
      form.removeAttribute('aria-busy');
      if (!sent) {
        busy = false;
        buttons.forEach((button, i) => (button.disabled = previous[i]));
      }
    }
  });
});
