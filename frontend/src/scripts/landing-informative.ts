import { openLandingDisclosures } from './landing-disclosures';

function init() {
  const body = document.body;
  if (!body.classList.contains('landing-informative') || body.dataset.landingInformativeReady) return;
  body.dataset.landingInformativeReady = 'true';

  document.addEventListener('click', (event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = (event.target as Element | null)?.closest<HTMLAnchorElement>('a[data-li-enquire]');
    if (!link) return;
    const href = link.getAttribute('href') ?? '';
    if (!href.startsWith('#')) return;
    const target = document.getElementById(href.slice(1));
    const available = (f: HTMLFormElement) => !f.hidden && !f.closest('[data-landing-hidden]');
    const form = target?.matches('form') ? target as HTMLFormElement
      : [...(target?.querySelectorAll<HTMLFormElement>('form[data-lead-form]') ?? [])].find(available);
    if (!target || !form || !available(form)) return;

    event.preventDefault();
    const topic = link.dataset.liEnquire || '';
    let message = form.querySelector<HTMLInputElement>('input[data-li-message]');
    if (!message) {
      message = document.createElement('input');
      message.type = 'hidden';
      message.name = 'message';
      message.dataset.liMessage = '';
      form.appendChild(message);
    }
    message.value = `Enquiry about: ${topic}`.slice(0, 1000);
    let note = form.querySelector<HTMLElement>('[data-li-note]');
    if (!note) {
      note = document.createElement('p');
      note.className = 'ul-form-note li-enquiry-note';
      note.dataset.liNote = '';
      note.setAttribute('role', 'status');
      const product = form.querySelector<HTMLInputElement>('input[name="product"]');
      if (product) product.insertAdjacentElement('afterend', note);
      else form.prepend(note);
    }
    note.hidden = false;
    note.textContent = `Your enquiry will include: ${topic}`;

    openLandingDisclosures(target);
    target.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      block: 'start',
    });
    if (window.matchMedia('(pointer: fine)').matches) {
      form.querySelector<HTMLInputElement>('input[name="name"]')?.focus({ preventScroll: true });
    }
  });

  const more = document.querySelector<HTMLButtonElement>('[data-ul-related-more]');
  if (more) {
    const moreLabel = more.textContent?.trim() || more.dataset.moreLabel || 'Show more products';
    const lessLabel = more.dataset.lessLabel || 'Show fewer products';
    const related = [...document.querySelectorAll<HTMLElement>('[data-ul-related]')].filter((item) => !item.hasAttribute('data-landing-hidden'));
    related.forEach((item) => { item.hidden = true; });
    more.addEventListener('click', () => {
      const expanded = more.getAttribute('aria-expanded') !== 'true';
      more.setAttribute('aria-expanded', String(expanded));
      related.forEach((item) => { item.hidden = !expanded; });
      more.textContent = expanded ? lessLabel : moreLabel;
    });
  }

  const strip = document.querySelector<HTMLElement>('[data-ul-work-strip]');
  document.querySelectorAll<HTMLButtonElement>('[data-ul-work]').forEach((button) => {
    button.addEventListener('click', () => {
      if (strip) strip.scrollBy({
        left: Number(button.dataset.ulWork) * strip.clientWidth * .8,
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      });
    });
  });

  document.querySelectorAll<HTMLFormElement>('form[data-lead-form]').forEach((form) => {
    form.addEventListener('reset', () => {
      form.querySelectorAll('[data-li-message], [data-li-note]').forEach((el) => el.remove());
    });
  });
}

init();
document.addEventListener('astro:page-load', init);
