import { openLandingDisclosures } from './landing-disclosures';

export function normalizeIpSearch(value: string): string {
  return value
    .replace(/\b(ip|ik|lm|cispr|tm)\s+(?=\d|x\d)/g, '$1')
    .replace(/\bjs\s*55555\b/g, 'jss 55555')
    .replace(/\bjss\s*55555\b/g, 'jss 55555');
}

function initIp() {
  if (document.querySelector('[data-landing-informative]')) return;
  const root = document.querySelector<HTMLElement>('.ip-section');
  if (!root || document.body.dataset.ipReady) return;
  document.body.dataset.ipReady = 'true';

  const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s);
  const $$ = <T extends HTMLElement = HTMLElement>(s: string) => [...document.querySelectorAll<T>(s)];
  const selected = new Map<string, string>();
  const picks = $$<HTMLButtonElement>('[data-ip-pick]');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  const labelFor = (button: HTMLButtonElement) => {
    const id = button.dataset.ipPick || '';
    if (button.hasAttribute('data-lm-pick')) {
      const panel = button.closest<HTMLElement>('[data-ip-panel]');
      const title = panel?.querySelector('h3')?.textContent?.trim();
      const standard = panel?.querySelector('.ip-standard')?.textContent?.trim();
      if (title) return `${title}${standard ? ` (${standard})` : ''}`;
    }
    if (id.startsWith('rating-')) {
      const panel = button.closest<HTMLElement>('[data-ip-panel]');
      const code = panel?.querySelector('.ip-code')?.textContent?.trim();
      const standard = panel?.querySelector('.ip-standard')?.textContent?.trim();
      if (code) return `${code} testing${standard ? ` (${standard})` : ''}`;
    } else {
      const card = button.closest<HTMLElement>('[data-ip-test]');
      const title = card?.querySelector('h3')?.textContent?.trim();
      const standard = card?.querySelector('.ip-test-standard')?.textContent?.trim();
      if (title) return `${title}${standard ? ` — ${standard}` : ''}`;
    }
    return button.dataset.label || '';
  };

  function render() {
    const values = [...selected.values()];
    picks.forEach((b) => {
      const active = selected.has(b.dataset.ipPick || '');
      b.setAttribute('aria-pressed', String(active));
      const label = b.querySelector('[data-ip-pick-label]');
      if (label) label.textContent = active
        ? (b.dataset.ipPick === 'custom-lm79' ? 'LM-79 added — remove' : 'Added — remove')
        : (b.dataset.ipPick === 'custom-lm79' ? 'Add complete LM-79 test' : 'Add to my test plan');
    });
    $$('[data-ip-basket]').forEach((b) => { b.hidden = values.length === 0; });
    $$('[data-ip-basket-count]').forEach((b) => { b.textContent = `${values.length} ${values.length === 1 ? 'test' : 'tests'} in your test plan`; });
    $$('[data-ip-basket-text]').forEach((b) => { b.textContent = values.join(' · '); });
    const list = $('[data-ip-final-list]');
    if (list) {
      list.replaceChildren(...[...selected.entries()].map(([id, value]) => {
        const li = document.createElement('li');
        const span = document.createElement('span');
        span.textContent = value;
        const remove = document.createElement('button');
        remove.type = 'button';
        remove.textContent = 'Remove';
        remove.setAttribute('aria-label', `Remove ${value}`);
        remove.addEventListener('click', () => { selected.delete(id); render(); });
        li.append(span, remove);
        return li;
      }));
    }
    const empty = $('[data-ip-final-empty]');
    if (empty) empty.hidden = values.length > 0;
    document.dispatchEvent(new CustomEvent('ip-selection', { detail: values }));
  }

  function add(id: string, value?: string): boolean {
    if (selected.has(id)) return true;
    const button = picks.find((b) => b.dataset.ipPick === id);
    const label = value || (button ? labelFor(button) : '')
      || (id === 'custom-lm79' ? 'Complete LM-79 lighting test (ANSI/IES LM-79)' : '');
    if (!label) return false;
    const length = [...selected.values(), label].join('; ').length;
    const limit = $('[data-ip-limit]');
    if (length > 1800) {
      if (limit) {
        limit.hidden = false;
        limit.textContent = 'Your test plan is full. Send this enquiry or remove a test to add another.';
      }
      return false;
    }
    if (limit) { limit.hidden = true; limit.textContent = ''; }
    selected.set(id, label);
    return true;
  }

  picks.forEach((b) => b.addEventListener('click', () => {
    const id = b.dataset.ipPick || '';
    if (selected.has(id)) selected.delete(id);
    else add(id);
    render();
  }));
  $$('[data-ip-clear]').forEach((b) => b.addEventListener('click', () => {
    selected.clear();
    const limit = $('[data-ip-limit]');
    if (limit) limit.hidden = true;
    render();
  }));
  $$('[data-ip-enquire]').forEach((b) => b.addEventListener('click', () => {
    document.dispatchEvent(new CustomEvent('ip-enquire'));
  }));
  $('[data-ip-download]')?.addEventListener('click', () => {
    const lighting = !!document.querySelector('[data-lm-section]');
    const text = [
      lighting ? 'Instacertify — LM-79 and lighting test plan' : 'Instacertify — IP and environmental test plan', '',
      ...([...selected.values()].length ? [...selected.values()].map((v) => `- ${v}`) : ['No tests selected.']), '',
      'Initial guidance only. Instacertify will confirm the standards, samples and partner laboratory.',
    ].join('\n');
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = lighting ? 'instacertify-lighting-test-plan.txt' : 'instacertify-ip-test-plan.txt';
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  const ratingButtons = $$<HTMLButtonElement>('[data-ip-rating]');
  const panels = $$<HTMLElement>('[data-ip-panel]');
  const scene = document.querySelector<SVGElement>('[data-ip-scene]');

  function filterRatings(category: string) {
    $$('[data-ip-filter]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.ipFilter === category)));
    ratingButtons.forEach((b) => { b.hidden = category !== 'all' && b.dataset.category !== category; });
  }
  function showRating(index: number) {
    const panel = panels.find((p) => Number(p.dataset.ipPanel) === index);
    if (!panel) return;
    panels.forEach((p) => { p.hidden = p !== panel; });
    ratingButtons.forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.ipRating) === index)));
    if (scene) scene.dataset.mode = panel.dataset.visual || 'none';
    const code = scene?.querySelector('[data-ip-scene-code]');
    if (code) {
      const value = panel.querySelector('.ip-code')?.textContent?.trim() || '';
      code.textContent = value;
      code.setAttribute('font-size', value.length > 5 ? '17' : '23');
    }
  }
  $$('[data-ip-filter]').forEach((b) => b.addEventListener('click', () => {
    filterRatings(b.dataset.ipFilter || 'all');
    const visible = ratingButtons.filter((r) => !r.hidden);
    if (visible.length && !visible.some((r) => r.getAttribute('aria-pressed') === 'true')) {
      showRating(Number(visible[0].dataset.ipRating));
    }
  }));
  ratingButtons.forEach((b) => b.addEventListener('click', () => showRating(Number(b.dataset.ipRating))));

  const scrollTo = (el: HTMLElement | null) => {
    openLandingDisclosures(el);
    el?.scrollIntoView({ behavior: reduced.matches ? 'instant' : 'smooth', block: 'start' });
  };
  $$('[data-ip-open]').forEach((b) => b.addEventListener('click', () => {
    filterRatings('all');
    showRating(Number(b.dataset.ipOpen));
    scrollTo($('#service-explorer'));
  }));

  const motion = $<HTMLButtonElement>('[data-ip-motion]');
  motion?.addEventListener('click', () => {
    const paused = motion.getAttribute('aria-pressed') !== 'true';
    motion.setAttribute('aria-pressed', String(paused));
    motion.textContent = paused ? 'Play animation' : 'Pause animation';
    scene?.classList.toggle('ip-paused', paused);
  });

  const comparisons = $$<HTMLInputElement>('[data-ip-compare]');
  function renderComparison() {
    const chosen = comparisons.filter((c) => c.checked).flatMap((c) => {
      const panel = panels.find((p) => p.dataset.ipPanel === c.dataset.ipCompare);
      return panel ? [panel] : [];
    });
    const box = $('[data-ip-compare-box]');
    if (box) box.hidden = chosen.length === 0;
    const head = $('[data-ip-compare-head]');
    const body = $('[data-ip-compare-body]');
    if (!head || !body) return;
    const row = (values: string[], header = false) => {
      const tr = document.createElement('tr');
      values.forEach((v, i) => {
        const cell = document.createElement(header || i === 0 ? 'th' : 'td');
        if (header || i === 0) cell.setAttribute('scope', header ? 'col' : 'row');
        cell.textContent = v;
        tr.append(cell);
      });
      return tr;
    };
    const text = (p: HTMLElement, s: string) => p.querySelector(s)?.textContent?.trim() || '—';
    const lighting = !!document.querySelector('[data-lm-section]');
    head.replaceChildren(row([lighting ? 'Measurement' : 'Rating', ...chosen.map((p) => text(p, '.ip-code'))], true));
    body.replaceChildren(
      row(['Standard', ...chosen.map((p) => text(p, '.ip-standard'))]),
      row([lighting ? 'What it tells you' : 'Solid objects and dust', ...chosen.map((p) => text(p, '.ip-digits > div:nth-child(1) dd'))]),
      row([lighting ? 'How it is measured' : 'Water', ...chosen.map((p) => text(p, '.ip-digits > div:nth-child(2) dd'))]),
      row(['Typical products', ...chosen.map((p) => text(p, '.ip-applications > span'))]),
    );
    const status = $('[data-ip-compare-status]');
    if (status) status.textContent = chosen.length
      ? `${chosen.length} of 3 ${lighting ? 'measurements' : 'ratings'} selected for comparison.`
      : `Select up to three ${lighting ? 'measurements' : 'ratings'} to compare them side by side.`;
  }
  comparisons.forEach((c) => c.addEventListener('change', () => {
    if (comparisons.filter((x) => x.checked).length > 3) {
      c.checked = false;
      const status = $('[data-ip-compare-status]');
      if (status) status.textContent = `You can compare up to three ${document.querySelector('[data-lm-section]') ? 'measurements' : 'ratings'}. Remove one before adding another.`;
      return;
    }
    renderComparison();
  }));
  $('[data-ip-compare-clear]')?.addEventListener('click', () => {
    comparisons.forEach((c) => { c.checked = false; });
    renderComparison();
  });

  const solid = $<HTMLSelectElement>('[data-ip-custom-solid]');
  const water = $<HTMLSelectElement>('[data-ip-custom-water]');
  const customAdd = $<HTMLButtonElement>('[data-ip-custom-add]');
  const customCode = () => `IP${solid?.value ?? 'X'}${water?.value ?? 'X'}`;
  const updateCustom = () => {
    const code = customCode();
    $$('[data-ip-custom-code]').forEach((el) => { el.textContent = code; });
    if (customAdd) customAdd.disabled = code === 'IPXX';
  };
  solid?.addEventListener('change', updateCustom);
  water?.addEventListener('change', updateCustom);
  customAdd?.addEventListener('click', () => {
    const code = customCode();
    if (code === 'IPXX') return;
    const index = panels.findIndex((p) => p.dataset.code === code);
    if (index >= 0) add(`rating-${panels[index].dataset.ipPanel}`);
    else add(`custom-${code}`, `${code} testing (IEC 60529)`);
    render();
  });

  $$('[data-ip-env]').forEach((b) => b.addEventListener('click', () => {
    $$('[data-ip-env]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    $$('[data-ip-env-panel]').forEach((p) => { p.hidden = p.dataset.ipEnvPanel !== b.dataset.ipEnv; });
  }));
  $$('[data-ip-bundle]').forEach((b) => b.addEventListener('click', () => {
    (b.dataset.ipBundle || '').split(',').filter(Boolean).forEach((id) => add(id));
    render();
  }));

  let category = 'all';
  let expanded = false;
  const search = $<HTMLInputElement>('[data-ip-test-search]');
  const cards = $$<HTMLElement>('[data-ip-test]');
  const norm = (s: string) => normalizeIpSearch(s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, ' ').trim());
  function renderTests() {
    const query = norm(search?.value || '');
    const terms = query.split(' ').filter(Boolean);
    let count = 0;
    cards.forEach((card) => {
      const haystack = norm(`${card.textContent || ''} ${card.dataset.keywords || ''}`);
      const match = (category === 'all' || card.dataset.category === category)
        && terms.every((t) => haystack.includes(t) || haystack.replace(/ /g, '').includes(t));
      if (match) count++;
      card.hidden = !match || (!expanded && !query && category === 'all' && count > 6);
    });
    const status = $('[data-ip-test-status]');
    if (status) status.textContent = `${count} ${count === 1 ? 'test' : 'tests'} found`;
    const empty = $('[data-ip-test-empty]');
    if (empty) empty.hidden = count > 0;
    const more = $<HTMLButtonElement>('[data-ip-more]');
    if (more) {
      more.hidden = !!query || category !== 'all' || cards.length <= 6;
      more.textContent = expanded ? 'Show fewer tests' : `Show all ${cards.length} tests`;
      more.setAttribute('aria-expanded', String(expanded));
    }
  }
  search?.addEventListener('input', renderTests);
  $$('[data-ip-test-filter]').forEach((b) => b.addEventListener('click', () => {
    category = b.dataset.ipTestFilter || 'all';
    $$('[data-ip-test-filter]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    renderTests();
  }));
  $('[data-ip-more]')?.addEventListener('click', () => {
    expanded = !expanded;
    renderTests();
    if (!expanded) scrollTo(search);
  });

  document.addEventListener('ip-search-open', (event) => {
    const detail = (event as CustomEvent<{ ipRating?: number; ipTest?: number }>).detail;
    if (detail.ipRating !== undefined) {
      filterRatings('all');
      showRating(detail.ipRating);
    }
    if (detail.ipTest !== undefined) {
      category = 'all';
      expanded = true;
      if (search) search.value = '';
      $$('[data-ip-test-filter]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.ipTestFilter === 'all')));
      renderTests();
    }
  });
  document.addEventListener('lm-add-specification', (event) => {
    const detail = (event as CustomEvent<{ value: string }>).detail;
    if (!detail?.value) return;
    selected.delete('custom-lm-specification');
    const ok = add('custom-lm-specification', detail.value);
    render();
    event.preventDefault();
    if (!ok) document.dispatchEvent(new Event('lm-specification-failed'));
  });
  document.addEventListener('ip-request-selection', render);
  renderTests();
}

initIp();
document.addEventListener('astro:page-load', initIp);
