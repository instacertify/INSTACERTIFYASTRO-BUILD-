export function openLandingDisclosures(target: Element | null | undefined) {
  if (!target) return;
  let parent: Element | null = target;
  while (parent) {
    if (parent instanceof HTMLDetailsElement && (parent.hasAttribute('data-ls-details') || parent.classList.contains('li-more'))) parent.open = true;
    parent = parent.parentElement;
  }
  const own = target.querySelector<HTMLDetailsElement>(':scope > details[data-ls-details], :scope > .container-page > details.ls-section-details, :scope > .container-page > details.li-more');
  if (own) own.open = true;
}

function fromHash(hash: string): HTMLElement | null {
  if (!hash || hash.length < 2 || !hash.startsWith('#')) return null;
  try { return document.getElementById(decodeURIComponent(hash.slice(1))); }
  catch { return document.getElementById(hash.slice(1)); }
}

document.addEventListener('click', (event) => {
  const link = (event.target as Element | null)?.closest?.<HTMLAnchorElement>('a[href]');
  if (!link) return;
  const href = link.getAttribute('href') ?? '';
  if (href.startsWith('#')) openLandingDisclosures(fromHash(href));
}, true);

const openHash = () => {
  const target = fromHash(window.location.hash);
  if (!target) return;
  openLandingDisclosures(target);
  if (target.matches('.ls-collapsed') || target.closest('[data-ls-details], details.li-more')
    || target.querySelector(':scope > .container-page > details.li-more')) {
    requestAnimationFrame(() => target.scrollIntoView({ block: 'start' }));
  }
};
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', openHash, { once: true });
else openHash();
window.addEventListener('hashchange', openHash);
window.addEventListener('beforeprint', () => {
  document.querySelectorAll<HTMLDetailsElement>('details[data-ls-details], details.li-more').forEach((d) => { d.open = true; });
});

// Optional search added to MSDS and LMPC heroes by the page editor.
document.querySelectorAll<HTMLFormElement>('[data-lc-page-search]').forEach((form) => {
  const input = form.querySelector<HTMLInputElement>('input')!;
  const results = form.querySelector<HTMLElement>('.lc-page-search-results')!;
  const render = () => {
    const terms = input.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
    results.replaceChildren();
    results.hidden = !terms.length;
    if (!terms.length) return;
    const main = document.getElementById('main');
    const matches: { section: HTMLElement; title: string; snippet: string; score: number }[] = [];
    main?.querySelectorAll<HTMLElement>(':scope > section[id], :scope > div[id]').forEach((section) => {
      if (section.contains(form) || section.closest('[data-landing-hidden]') || section.hidden) return;
      const heading = section.querySelector('h2, summary .ls-summary-title');
      const title = heading?.textContent?.replace(/\s+/g, ' ').trim() || '';
      const candidates = [...section.querySelectorAll<HTMLElement>('h2, h3, h4, p, li, dt, dd, summary, button')];
      let best: { title: string; snippet: string; score: number } | null = null;
      for (const candidate of candidates) {
        if (candidate.closest('[data-landing-hidden], [data-ls-hidden], form')) continue;
        const value = candidate.textContent?.replace(/\s+/g, ' ').trim() || '';
        if (!value || value.length > 1200) continue;
        const lower = value.toLowerCase();
        if (!terms.every((term) => lower.includes(term))) continue;
        const isHeading = /^H[2-4]$/.test(candidate.tagName);
        const score = (isHeading ? 10 : 0) + terms.filter((term) => title.toLowerCase().includes(term)).length;
        if (!best || score > best.score) {
          best = {
            title: isHeading ? value : title || value.slice(0, 80),
            snippet: isHeading ? '' : value.length > 150 ? value.slice(0, 147).replace(/\s+\S*$/, '') + '…' : value,
            score,
          };
        }
      }
      if (best) matches.push({ section, ...best });
    });
    matches.sort((a, b) => b.score - a.score);
    const status = document.createElement('p');
    status.textContent = matches.length ? `${matches.length} matching ${matches.length === 1 ? 'section' : 'sections'}` : 'No matching information on this page. Ask our team using the enquiry form.';
    results.append(status);
    if (matches.length) {
      const list = document.createElement('ul');
      for (const match of matches.slice(0, 6)) {
        const item = document.createElement('li');
        const link = document.createElement('a');
        link.href = `#${match.section.id}`;
        const title = document.createElement('strong');
        title.textContent = match.title;
        link.append(title);
        if (match.snippet) {
          const snippet = document.createElement('span');
          snippet.textContent = match.snippet;
          link.append(snippet);
        }
        link.addEventListener('click', () => { results.hidden = true; });
        item.append(link);
        list.append(item);
      }
      results.append(list);
    }
  };
  input.addEventListener('input', render);
  input.addEventListener('focus', () => { if (input.value.trim()) render(); });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    render();
    results.querySelector<HTMLAnchorElement>('a')?.focus();
  });
  form.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      results.hidden = true;
      input.focus();
    }
  });
  document.addEventListener('click', (event) => {
    if (!form.contains(event.target as Node)) results.hidden = true;
  });
  form.querySelectorAll<HTMLButtonElement>('[data-lc-search-term]').forEach((button) => {
    button.addEventListener('click', () => {
      input.value = button.dataset.lcSearchTerm ?? '';
      render();
      input.focus();
    });
  });
});
