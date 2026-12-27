const selectors = [
  '.li-grid',
  '.lq-grid',
  '.lv-article-grid',
  '#reviews .snap-x',
  '.li-doc-list',
  '.ms-checklists',
  '.wr-bands', '.wp-help-list',
  '.lc-grid', '.lc-doc-groups', '.lc-stats',
  '.ul-grid', '.ul-services', '.ul-benefits', '.ul-steps', '.ul-related', '.ul-stats',
  '.ul-hero-points', '.ul-two-checks', '.showcase-grid', '.lx-grid',
  '#reviews [data-reviews-list]',
  '.ip-tests', '.ip-rating-buttons', '.ip-env-list',
  'fieldset.wp-documents',
  '.ec-prepare > ul',
  ...['ec', 'ms', 'lm', 'wp'].flatMap((p) =>
    ['benefits', 'stats', 'steps', 'services', 'cases', 'tests', 'directory', 'product-buttons',
      'plan-tests', 'checklists', 'custom-grid', 'custom-items', 'result-list', 'sds-grid']
      .map((name) => `.${p}-${name}`)),
  '.ms-offices ul', '.lm-offices ul', '.wp-offices ul',
  '.lm-doc-grid', '.lm-roles', '.wp-device-grid', '.wp-approvals', '.wp-journey ol',
].join(',');

const gcd = (a: number, b: number): number => b ? gcd(b, a % b) : a;
const lcm = (a: number, b: number) => a * b / gcd(a, b);

function start() {
  const body = document.body;
  if (!body.matches('.unified-landing, .emc-landing, .msds-landing, .lmpc-landing, .wpc-landing, .previous-landing')) return;
  const main = document.getElementById('main');
  if (!main) return;
  let visibility: typeof import('./landing-visibility') | undefined;

  const modified = new Map<HTMLElement, { value: string; priority: string; columns?: string }>();

  const remember = (el: HTMLElement, property: 'grid-column' | 'grid-template-columns') => {
    if (!modified.has(el)) {
      modified.set(el, {
        value: el.style.getPropertyValue(property),
        priority: el.style.getPropertyPriority(property),
        columns: property,
      });
    }
  };

  const reset = () => {
    for (const [el, original] of modified) {
      const property = original.columns!;
      if (original.value) el.style.setProperty(property, original.value, original.priority);
      else el.style.removeProperty(property);
      el.removeAttribute('data-landing-fill');
    }
    modified.clear();
  };

  const update = () => {
    visibility?.resetVisibilityAlignment();
    reset();
    const grids = [...main.querySelectorAll<HTMLElement>(selectors)];
    if (body.matches('.previous-landing')) {
      for (const grid of main.querySelectorAll<HTMLElement>('section .container-page :is(ul.grid, ol.grid, div.grid), .lx-process-list')) {
        if (grids.includes(grid) || grid.closest('form, dl') || grid.matches('dl')) continue;
        const children = [...grid.children];
        if (children.length < 2) continue;
        if (grid.matches('ul, ol, .lx-process-list') || children.every((child) => child.matches('article, figure, a, li'))) {
          grids.push(grid);
        }
      }
    }
    const plans: { grid: HTMLElement; items: HTMLElement[]; cols: number; rem: number }[] = [];

    for (const grid of grids) {
      const style = getComputedStyle(grid);
      if (style.display !== 'grid' || style.gridAutoFlow.includes('column')) continue;
      const template = style.gridTemplateColumns.trim();
      if (!template || template === 'none' || template.includes('repeat(')) continue;
      const tracks = template.split(/\s+/).map(parseFloat);
      if (tracks.some((n) => !Number.isFinite(n))) continue;
      const active = tracks.filter((n) => n > 0);
      const cols = active.length;
      if (cols < 2 || cols > 8) continue;
      if (active.some((n) => Math.abs(n - active[0]) > 2)) continue;

      const items = [...grid.children].filter((child): child is HTMLElement => {
        if (!(child instanceof HTMLElement) || child.tagName === 'LEGEND') return false;
        const s = getComputedStyle(child);
        return s.display !== 'none' && s.position !== 'absolute' && s.position !== 'fixed';
      });
      if (!items.length) continue;
      if (items.some((item) => {
        const s = getComputedStyle(item);
        return s.gridColumnStart !== 'auto' || s.gridColumnEnd !== 'auto' ||
          s.gridRowStart !== 'auto' || s.gridRowEnd !== 'auto';
      })) continue;

      const rem = items.length % cols;
      if (!rem) continue;
      plans.push({ grid, items, cols, rem });
    }

    for (const { grid, items, cols, rem } of plans) {
      const total = lcm(cols, rem);
      remember(grid, 'grid-template-columns');
      grid.style.setProperty('grid-template-columns', `repeat(${total}, minmax(0, 1fr))`);
      items.forEach((item, index) => {
        const last = index >= items.length - rem;
        remember(item, 'grid-column');
        item.style.setProperty('grid-column', `span ${total / (last ? rem : cols)} / span ${total / (last ? rem : cols)}`);
        if (last) item.setAttribute('data-landing-fill', '');
      });
    }
    visibility?.alignHiddenLandingElements(main);
  };

  if (main.querySelector('[data-visibility-changed]')) {
    void import('./landing-visibility').then((module) => {
      visibility = module;
      update();
    });
  }

  let frame = 0;
  const schedule = () => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      update();
    });
  };

  const informative = body.classList.contains('landing-informative');
  if (informative) {
    const initial = () => {
      if ('requestIdleCallback' in window) window.requestIdleCallback(() => update(), { timeout: 1500 });
      else window.setTimeout(update, 100);
    };
    if (document.readyState === 'complete') initial();
    else window.addEventListener('load', initial, { once: true });
  } else update();
  window.addEventListener('resize', schedule);
  const observer = new MutationObserver((records) => {
    if (records.some((record) => record.type === 'childList' || record.type === 'attributes')) schedule();
  });
  observer.observe(main, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['hidden', 'open'],
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
else start();
