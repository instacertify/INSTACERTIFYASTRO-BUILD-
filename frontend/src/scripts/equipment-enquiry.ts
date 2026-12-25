const API_URL = (import.meta.env.PUBLIC_API_URL ?? 'http://localhost:8000').replace(/\/$/, '');

document.querySelectorAll<HTMLFormElement>('[data-equipment-form]').forEach((form) => {
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const error = form.querySelector<HTMLElement>('[data-equipment-error]');
    const success = form.querySelector<HTMLElement>('[data-equipment-success]');
    if (error) {
      error.hidden = true;
      error.textContent = '';
    }
    const data = new FormData(form);
    data.set('source_page', location.pathname);
    if (!data.get('consent')) data.delete('consent');
    else data.set('consent', '1');
    if (!data.get('category_slug')) data.delete('category_slug');
    if (!data.get('instrument_slug')) data.delete('instrument_slug');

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
      form.querySelectorAll('input, textarea, button').forEach((el) => {
        if (el instanceof HTMLButtonElement) el.disabled = true;
      });
      if (success) {
        success.hidden = false;
        success.textContent = `${payload.data?.message ?? 'Thanks. Your enquiry has been received.'} Enquiry ID: ${payload.data?.id ?? ''}`;
      }
    } catch (err) {
      if (error) {
        error.hidden = false;
        error.textContent = err instanceof Error ? err.message : 'Unable to send the enquiry.';
      }
    }
  });
});
