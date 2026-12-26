type Pager = {
  root: HTMLElement;
  nav: HTMLElement;
  page: number;
  render: () => void;
};

const pagers = new Map<HTMLElement, Pager>();

const paramFor = (root: HTMLElement) => `page-${root.dataset.listPager}`;

function save(root: HTMLElement, page: number) {
  const url = new URL(location.href);
  const key = paramFor(root);
  if (page > 1) url.searchParams.set(key, String(page));
  else url.searchParams.delete(key);
  if (url.href !== location.href) history.replaceState(history.state, '', url);
}

function itemsOf(root: HTMLElement): HTMLElement[] {
  const selector = root.dataset.pagerItems;
  return ([...(selector ? root.querySelectorAll<HTMLElement>(selector) : root.children)] as HTMLElement[])
    .filter((item) => !item.matches('.list-pager'));
}

function create(root: HTMLElement): Pager {
  pagers.forEach((pager, element) => {
    if (!element.isConnected) {
      pager.nav.remove();
      pagers.delete(element);
    }
  });
  const original = root.dataset.listPager;
  let unique = original;
  let suffix = 2;
  while ([...pagers.keys()].some((other) => other.isConnected && other !== root && other.dataset.listPager === unique)) {
    unique = `${original}-${suffix++}`;
  }
  root.dataset.listPager = unique;

  const nav = document.createElement('nav');
  nav.className = 'list-pager';
  nav.setAttribute('aria-label', root.dataset.pagerLabel || 'List pagination');
  nav.hidden = true;

  const anchor = root.dataset.pagerAfter
    ? root.closest<HTMLElement>(root.dataset.pagerAfter) ?? root
    : root;
  if (root.hasAttribute('data-pager-inside')) root.append(nav);
  else anchor.after(nav);

  const initial = Number(new URLSearchParams(location.search).get(paramFor(root)));
  const pager: Pager = {
    root,
    nav,
    page: Number.isInteger(initial) && initial > 0 ? initial : 1,
    render: () => {},
  };

  const go = (next: number) => {
    pager.page = next;
    pager.render();
    save(root, pager.page);
    const target = root.closest<HTMLElement>('[data-pager-scroll]') ?? root;
    const top = target.getBoundingClientRect().top;
    if (top < 0 || top > window.innerHeight * 0.6) {
      target.style.scrollMarginTop = '180px';
      target.scrollIntoView({ block: 'start', behavior: 'instant' });
      target.style.removeProperty('scroll-margin-top');
    }
    const current = nav.querySelector<HTMLButtonElement>('[aria-current="page"]');
    current?.focus({ preventScroll: true });
  };

  pager.render = () => {
    const per = Number(root.dataset.perPage) || 12;
    const items = itemsOf(root);
    const matches = items.filter((item) => !item.hidden);
    const pages = Math.max(1, Math.ceil(matches.length / per));
    // Dynamic lists may still be empty while their results are loading.
    if (items.length > 0) pager.page = Math.min(Math.max(1, pager.page), pages);
    const start = (pager.page - 1) * per;
    const end = Math.min(start + per, matches.length);
    const visible = new Set(matches.slice(start, end));
    items.forEach((item) => item.toggleAttribute('data-page-hidden', !item.hidden && !visible.has(item)));

    if (root.dataset.pagerGroups) {
      root.querySelectorAll<HTMLElement>(root.dataset.pagerGroups).forEach((group) => {
        const hasVisible = items.some((item) => group.contains(item) && visible.has(item));
        group.toggleAttribute('data-page-hidden', !hasVisible);
      });
    }

    nav.hidden = pages <= 1 || root.hidden;
    nav.replaceChildren();
    if (nav.hidden) return;

    const status = document.createElement('span');
    status.className = 'list-pager-status';
    status.setAttribute('aria-live', 'polite');
    status.textContent = `${(start + 1).toLocaleString('en-IN')}–${end.toLocaleString('en-IN')} of ${matches.length.toLocaleString('en-IN')}`;
    nav.append(status);

    const controls = document.createElement('div');
    controls.className = 'list-pager-controls';
    const button = (text: string, target: number, label: string, disabled = false) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = text;
      b.setAttribute('aria-label', label);
      b.disabled = disabled;
      b.addEventListener('click', () => go(target));
      controls.append(b);
      return b;
    };

    button('Previous', pager.page - 1, 'Previous page', pager.page === 1);
    const numbers = [...new Set([1, pager.page - 1, pager.page, pager.page + 1, pages])]
      .filter((n) => n >= 1 && n <= pages)
      .sort((a, b) => a - b);
    numbers.forEach((n, i) => {
      if (i > 0 && n - numbers[i - 1] > 1) {
        const dots = document.createElement('span');
        dots.className = 'list-pager-dots';
        dots.textContent = '…';
        dots.setAttribute('aria-hidden', 'true');
        controls.append(dots);
      }
      const b = button(String(n), n, `Page ${n}`);
      if (n === pager.page) b.setAttribute('aria-current', 'page');
    });
    button('Next', pager.page + 1, 'Next page', pager.page === pages);
    nav.append(controls);
  };

  pagers.set(root, pager);
  return pager;
}

export function initListPagers() {
  // Long reference tables and link lists embedded in CMS content.
  if (!/^\/(privacy-policy|terms-of-service|cookie-policy|refund-policy|data-protection)\/?$/.test(location.pathname)) {
    let index = 0;
    document.querySelectorAll<HTMLElement>('main :is(.prose-body, .eq-rich) tbody, main :is(.prose-body, .eq-rich) ul, main :is(.prose-body, .eq-rich) ol').forEach((root) => {
      if (root.closest('[data-list-pager], nav, aside, form')) return;
      const children = [...root.children] as HTMLElement[];
      if (root.tagName === 'TBODY') {
        if (children.length <= 12) return;
        // Keep tables with cells spanning multiple rows together.
        if (children.some((row) => [...row.children].some((cell) => Number(cell.getAttribute('rowspan') || 1) > 1))) return;
        const table = root.closest('table');
        if (!table) return;
        const parent = table.parentElement;
        const wrapper = parent && parent.children.length === 1 && parent.tagName === 'DIV' && !parent.classList.contains('prose-body') ? parent : table;
        const id = `content-table-${++index}`;
        wrapper.dataset.pagerContainer = id;
        root.dataset.pagerAfter = `[data-pager-container="${id}"]`;
        root.dataset.listPager = id;
        root.dataset.perPage = '12';
        root.dataset.pagerLabel = 'Table pages';
      } else if (children.length > 12 && !root.parentElement?.closest('li') && children.every((li) => li.tagName === 'LI')) {
        if (root.tagName === 'OL') {
          const list = root as HTMLOListElement;
          const step = list.reversed ? -1 : 1;
          let number = list.reversed && !list.hasAttribute('start') ? children.length : list.start;
          children.forEach((li) => {
            if (li.hasAttribute('value')) number = Number(li.getAttribute('value'));
            li.setAttribute('value', String(number));
            number += step;
          });
        }
        root.dataset.listPager = `content-links-${++index}`;
        root.dataset.perPage = '12';
        root.dataset.pagerLabel = 'Content list pages';
      }
    });
  }

  document.querySelectorAll<HTMLElement>('[data-list-pager]').forEach((root) => {
    if (!pagers.has(root)) create(root).render();
  });
}

/** Refresh pagination after a list is filtered, sorted or replaced. */
export function refreshListPager(root: Element | null, reset = true) {
  if (!(root instanceof HTMLElement)) return;
  const pager = pagers.get(root) ?? create(root);
  if (reset) {
    pager.page = 1;
    save(root, 1);
  }
  pager.render();
}

export function refreshListPagers(reset = true, container: ParentNode = document) {
  container.querySelectorAll<HTMLElement>('[data-list-pager]').forEach((root) => refreshListPager(root, reset));
}

function revealHash() {
  if (!location.hash) return;
  let id = '';
  try {
    id = decodeURIComponent(location.hash.slice(1));
  } catch {
    return;
  }
  const target = document.getElementById(id);
  if (!target) return;
  pagers.forEach((pager) => {
    const items = itemsOf(pager.root);
    const indexItem = items.find((item) => item === target || item.contains(target));
    if (!indexItem || indexItem.hidden) return;
    const matches = items.filter((item) => !item.hidden);
    const per = Number(pager.root.dataset.perPage) || 12;
    const page = Math.floor(matches.indexOf(indexItem) / per) + 1;
    if (page !== pager.page) {
      pager.page = page;
      pager.render();
      save(pager.root, page);
      target.scrollIntoView({ block: 'start' });
    }
  });
}

export function startListPagers() {
  initListPagers();
  revealHash();
  window.addEventListener('hashchange', revealHash);
  window.addEventListener('popstate', () => {
    pagers.forEach((pager) => {
      const value = Number(new URLSearchParams(location.search).get(paramFor(pager.root)));
      pager.page = Number.isInteger(value) && value > 0 ? value : 1;
      pager.render();
    });
  });
}
