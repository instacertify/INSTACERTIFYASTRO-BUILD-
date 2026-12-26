/** Describes where a control sits on the page without reading any visitor-entered content. */
export function trackingPosition(el: Element | null | undefined): string {
  if (!el) return 'content';
  const explicit = el.closest<HTMLElement>('[data-track-position]')?.dataset.trackPosition;
  if (explicit) return explicit;
  if (el.closest('#lead-dialog, dialog')) return 'popup';
  if (el.closest('header')) return 'header';
  if (el.closest('footer')) return 'footer';
  const form = el.closest<HTMLElement>('form');
  const formId = form?.dataset.leadForm ?? '';
  if (formId.startsWith('svc-hero-') || formId.startsWith('landing-')) return 'hero';
  if (formId === 'cta') return 'bottom';
  if (el.closest('[data-tech-hero], .page-hero, .ref-hero')) return 'hero';
  if (el.closest('aside')) return 'sidebar';
  if (el.closest('.fixed')) return 'floating';
  if (el.closest('.panel-map')) return 'bottom';
  return 'content';
}

/** Initial visit data stays in memory until the visitor allows analytics storage. */
export const initialVisit = {
  landing: typeof location !== 'undefined' ? location.pathname : '',
  referrer: typeof document !== 'undefined' ? document.referrer : '',
  search: typeof location !== 'undefined' ? location.search : '',
};
