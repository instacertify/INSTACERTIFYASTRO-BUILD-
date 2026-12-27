function start() {
  if (!document.body.classList.contains('ad-landing-enhanced')) return;
  const main = document.getElementById('main');
  if (!main) return;

  const forms = [...main.querySelectorAll<HTMLFormElement>('form[data-lead-form]')];
  type Field = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
  const copied = new WeakMap<Field, string>();
  const previous = new WeakMap<Field, string>();
  const manual = new WeakSet<Field>();

  // Carry contact details between the enquiry forms on this page only.
  for (const form of forms) {
    const selectorFor = (input: Field): string => {
      if (input instanceof HTMLInputElement && ['name', 'phone', 'email', 'company'].includes(input.name)) {
        return `input[name="${input.name}"]`;
      }
      if (form.hasAttribute('data-landing-form')) {
        if (input.name === 'product' && input instanceof HTMLInputElement && input.type !== 'hidden') return 'input[name="product"]';
        if (input.hasAttribute('data-lf-preference')) return '[data-lf-preference]';
        if (input.hasAttribute('data-lf-timeline')) return '[data-lf-timeline]';
        if (input.hasAttribute('data-lf-additional')) return '[data-lf-additional]';
      }
      return '';
    };
    const remember = (event: Event) => {
      const input = event.target;
      if ((input instanceof HTMLInputElement || input instanceof HTMLTextAreaElement || input instanceof HTMLSelectElement) && selectorFor(input)) {
        previous.set(input, input.value);
      }
    };
    form.addEventListener('focusin', remember);
    form.addEventListener('beforeinput', remember);

    const sync = (event: Event) => {
      const input = event.target;
      if (!(input instanceof HTMLInputElement || input instanceof HTMLTextAreaElement || input instanceof HTMLSelectElement)) return;
      let selector = '';
      if (input instanceof HTMLInputElement && ['name', 'phone', 'email', 'company'].includes(input.name)) {
        selector = `input[name="${input.name}"]`;
      } else if (form.hasAttribute('data-landing-form')) {
        if (input.name === 'product' && input instanceof HTMLInputElement && input.type !== 'hidden') selector = 'input[name="product"]';
        else if (input.hasAttribute('data-lf-preference')) selector = '[data-lf-preference]';
        else if (input.hasAttribute('data-lf-timeline')) selector = '[data-lf-timeline]';
        else if (input.hasAttribute('data-lf-additional')) selector = '[data-lf-additional]';
      }
      if (!selector) return;
      const before = previous.get(input);
      for (const other of forms) {
        if (other === form || other.hidden) continue;
        const target = other.querySelector<Field>(selector);
        if (!target || (!(target instanceof HTMLSelectElement) && target.readOnly)) continue;
        if (target instanceof HTMLInputElement && target.type === 'hidden') continue;
        const shared = before !== undefined && target.value === before;
        const automaticProduct = input.name === 'product' && !manual.has(target)
          && !!target.closest('form')?.querySelector('.ul-form-note:not([hidden])');
        if (!target.value || copied.get(target) === target.value || shared || automaticProduct) {
          target.value = input.value;
          copied.set(target, input.value);
          if (input.name === 'product') manual.add(target);
          if (target.getAttribute('aria-invalid') === 'true') {
            target.removeAttribute('aria-invalid');
            const error = [...other.querySelectorAll<HTMLElement>('[data-error-for]')].find((el) => el.dataset.errorFor === target.name);
            if (error) error.textContent = '';
          }
          const details = target.closest<HTMLDetailsElement>('[data-lf-more]');
          if (details && target.value) details.open = true;
        }
      }
      previous.set(input, input.value);
    };
    form.addEventListener('input', sync);
    form.addEventListener('change', sync);
    form.addEventListener('input', (event) => {
      const input = event.target;
      if ((input instanceof HTMLInputElement || input instanceof HTMLTextAreaElement || input instanceof HTMLSelectElement) && event.isTrusted) {
        copied.delete(input);
        manual.add(input);
      }
    }, true);
  }

  const unavailable = (id: string) => {
    const target = document.getElementById(id);
    return !target || !!target.closest('[data-landing-hidden]');
  };

  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = (event.target as Element | null)?.closest<HTMLAnchorElement>('a[href^="#"]');
    if (!link) return;
    const href = link.getAttribute('href') ?? '';
    if (href.length < 2) return;
    let id = href.slice(1);
    try { id = decodeURIComponent(id); } catch { /* Keep the original fragment. */ }

    if (unavailable(id)) {
      if (id === 'quote' || unavailable('quote')) return;
      event.preventDefault();
      id = 'quote';
    } else if (id !== 'quote' && id !== 'emc-enquiry' && id !== 'closing') {
      const target = document.getElementById(id);
      if (target instanceof HTMLDetailsElement) target.open = true;
      return;
    }

    const target = document.getElementById(id);
    if (!target) return;
    const form = target.matches('form') ? target as HTMLFormElement : target.querySelector<HTMLFormElement>('form[data-lead-form]');
    if (event.defaultPrevented) {
      target.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
        block: 'start',
      });
    }
    // Move keyboard focus to the form on desktop; avoid opening the on-screen keyboard on touch devices.
    if (form && !form.hidden && window.matchMedia('(pointer: fine)').matches) {
      const fields = [...form.querySelectorAll<HTMLInputElement>('input[name="name"], input[name="phone"], input[name="email"], input[name="product"]')];
      const field = fields.find((f) => !f.value && !f.disabled && f.getClientRects().length) ?? fields[0];
      window.setTimeout(() => field?.focus({ preventScroll: true }), 50);
    }
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
else start();
