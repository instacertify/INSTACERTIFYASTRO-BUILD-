import type { LandingChoice, LandingExploreItem, LandingRoute } from '../lib/unifiedLanding';
import { normalizeIpSearch } from './ip-landing';
import { openLandingDisclosures } from './landing-disclosures';

type SearchItem = { title: string; text: string; group: string; href: string; route?: number; explore?: number; ipRating?: number; ipTest?: number; unTest?: number };

function init() {
  const root = document.body;
  const source = document.getElementById('ul-data');
  if (!source || !root.classList.contains('unified-landing') || source.dataset.ready) return;
  source.dataset.ready = 'true';

  const data = JSON.parse(source.textContent || '{}') as {
    name: string;
    routes: LandingRoute[];
    roles: LandingChoice[];
    stages: LandingChoice[];
    explorer: LandingExploreItem[];
    search: SearchItem[];
    library: boolean;
    enquiryTarget: string;
  };
  const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s);
  const $$ = <T extends HTMLElement = HTMLElement>(s: string) => [...document.querySelectorAll<T>(s)];
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const setText = (s: string, value: string) => { const el = $(s); if (el) el.textContent = value; };
  const show = (s: string, visible: boolean) => { const el = $(s); if (el) el.hidden = !visible; };

  function go(target: string, focus?: string) {
    let el: HTMLElement | null = null;
    try { el = document.querySelector<HTMLElement>(target); } catch { return; }
    if (!el || el.closest('[data-landing-hidden]')) {
      if (target === data.enquiryTarget || focus) {
        el = document.querySelector<HTMLElement>('#quote');
        focus = 'input[name="name"]';
      } else return;
    }
    if (!el || el.closest('[data-landing-hidden]')) return;
    openLandingDisclosures(el);
    if (el instanceof HTMLDetailsElement) el.open = true;
    el.scrollIntoView({ behavior: reduced.matches ? 'instant' : 'smooth', block: 'start' });
    if (focus) el.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
  }

  function download(name: string, text: string) {
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const forms = $$<HTMLFormElement>('form[data-lead-form="landing-quote"], form[data-lead-form="landing-closing"]').flatMap((form) => {
    const field = form.querySelector<HTMLInputElement>('input[name="product"]');
    if (!field) return [];
    let message = form.querySelector<HTMLInputElement>('input[name="message"]');
    if (!message) {
      message = document.createElement('input');
      message.type = 'hidden';
      message.name = 'message';
      form.appendChild(message);
    }
    const note = document.createElement('p');
    note.className = 'ul-form-note';
    note.hidden = true;
    note.id = `${form.dataset.leadForm}-ul-note`;
    field.insertAdjacentElement('afterend', note);
    field.setAttribute('aria-describedby', [field.getAttribute('aria-describedby'), note.id].filter(Boolean).join(' '));
    return [{ form, field, message, note, last: '' }];
  });

  const routeInputs = $$<HTMLInputElement>('[data-ul-route]');
  const role = $<HTMLSelectElement>('[data-ul-role]');
  const stage = $<HTMLSelectElement>('[data-ul-stage]');
  const product = $<HTMLInputElement>('[data-ul-product]');
  const selected = new Set<number>();
  const docs = $$<HTMLInputElement>('[data-ul-doc]');
  let direct = '';
  let ip = '';
  let ipTests: string[] = [];
  let docsTouched = false;
  let un38: { product: string; lines: string[] } = { product: '', lines: [] };

  const chosenRoute = () => {
    const checked = routeInputs.find((r) => r.checked);
    return checked ? data.routes[Number(checked.value)] : undefined;
  };

  function selectionLines() {
    return [...selected].sort((a, b) => a - b).flatMap((i) => {
      const x = data.explorer[i];
      if (!x) return [];
      const quantity = $<HTMLInputElement>(`[data-ul-epr="${i}"]`)?.value;
      return [`${x.title}${quantity ? ` (${quantity} kg/year)` : ''}`];
    });
  }

  function documentLines() {
    const ready = docs.filter((d) => d.checked).map((d) => d.value);
    const missing = docs.filter((d) => !d.checked).map((d) => d.value);
    return [
      ready.length ? `Documents ready: ${ready.join('; ')}` : '',
      missing.length ? `Documents still needed: ${missing.join('; ')}` : '',
    ].filter(Boolean);
  }

  function summary() {
    const r = chosenRoute();
    const lines: string[] = [];
    if (un38.lines.length) lines.push(...un38.lines);
    if (ipTests.length) lines.push(`Requested tests: ${ipTests.join('; ')}`);
    if (r) {
      lines.push(`Requirement: ${r.title}`);
      if (role) lines.push(`Business: ${data.roles[Number(role.value)]?.label ?? ''}`);
      if (stage) lines.push(`Starting point: ${data.stages[Number(stage.value)]?.label ?? ''}`);
    }
    if (product?.value.trim()) lines.push(`Product: ${product.value.trim()}`);
    const selections = selectionLines();
    if (selections.length) lines.push(`Selected items: ${selections.join('; ')}`);
    if (ip) lines.push(`IP rating: ${ip}`);
    const shipping = $<HTMLInputElement>('[data-ul-shipping]')?.value;
    if (shipping) lines.push(`Planned shipping date: ${shipping}`);
    if (direct) lines.push(`Enquiry: ${direct}`);
    if (docsTouched) lines.push(...documentLines());
    return lines;
  }

  function sync() {
    const lines = summary();
    const message = lines.length ? [`${data.name} enquiry`, ...lines].join('\n').slice(0, 3000) : '';
    const r = chosenRoute();
    const name = product?.value.trim();
    const firstSelection = selectionLines()[0];
    let value = '';
    if (direct) value = name ? `${name} — ${direct}` : direct;
    else if (un38.product) value = name ? `${name} — ${un38.product}` : un38.product;
    else if (ipTests.length) {
      const requested = ipTests.map((v) => v.match(/^(IP[0-9XK]+)\s+testing/i)?.[1] || v.split(' — ')[0]).join(', ');
      value = name ? `${name} — ${requested}` : requested;
    }
    else if (r) value = name ? `${name} — ${r.title}` : r.title;
    else if (ip) value = `${data.name} — ${ip}`;
    else if (firstSelection) value = `${data.name} — ${firstSelection}`;
    else if (name) value = `${name} — ${data.name}`;
    else if (lines.length) value = data.name;
    if (value.length > 190 && document.querySelector('[data-lm-section]')) {
      value = name ? `${name} — LM-79 lighting testing`.slice(0, 190) : 'LM-79 and combined lighting tests';
    }
    value = value.slice(0, 190);

    forms.forEach((f) => {
      if (!f.field.value || f.field.value === f.last) {
        f.field.value = value;
        f.last = value;
      }
      f.message.value = message;
      f.note.hidden = !message;
      f.note.textContent = message ? 'Your selections will be sent with this enquiry.' : '';
    });
    show('[data-ul-summary]', lines.length > 0);
    setText('[data-ul-summary-text]', lines.join('\n'));
    const wa = $<HTMLAnchorElement>('[data-ul-whatsapp]');
    if (wa) {
      const url = new URL(wa.href);
      url.searchParams.set('text', `Hi Instacertify, I need help with ${data.name}.${message ? `\n${message}` : ''}`.slice(0, 1800));
      wa.href = url.toString();
    }
  }

  function enquire() {
    sync();
    const target = data.enquiryTarget;
    go(target, 'input[name="name"]');
  }

  function renderPlan() {
    const r = chosenRoute();
    show('[data-ul-plan-initial]', !r);
    show('[data-ul-plan-content]', !!r);
    show('[data-ul-plan-reset]', !!r || !!product?.value.trim());
    setText('[data-ul-plan-title]', r?.title || 'Choose where to start');
    if (r) {
      setText('[data-ul-plan-description]', r.description || '');
      const tags = $('[data-ul-plan-tags]');
      if (tags) {
        const values = [
          ...(r.standards ? r.standards.split(',').map((s) => s.trim()) : []),
          ...(r.timeline ? [`Timeline: ${r.timeline}`] : []),
        ].filter(Boolean);
        tags.replaceChildren(...values.map((v) => {
          const li = document.createElement('li');
          li.textContent = v;
          return li;
        }));
        tags.hidden = !values.length;
      }
      const points = $('[data-ul-plan-points]');
      const values = r.points?.length ? r.points : ['Review your product details', 'Confirm the applicable requirements', 'Prepare the required documents'];
      points?.replaceChildren(...values.map((v) => {
        const li = document.createElement('li');
        li.textContent = v;
        return li;
      }));
      const a = data.roles[Number(role?.value ?? 0)];
      const b = data.stages[Number(stage?.value ?? 0)];
      setText('[data-ul-role-title]', a?.label ?? '');
      setText('[data-ul-role-text]', a?.text ?? '');
      setText('[data-ul-stage-title]', b?.label ?? '');
      setText('[data-ul-stage-text]', b?.text ?? '');
      const link = $<HTMLAnchorElement>('[data-ul-plan-link]');
      if (link) {
        link.hidden = !r.link;
        if (r.link) link.href = r.link;
        else link.removeAttribute('href');
      }
    }
    sync();
  }

  document.addEventListener('ip-selection', (event) => {
    ipTests = (event as CustomEvent<string[]>).detail;
    direct = '';
    sync();
  });
  document.addEventListener('un38-selection', (event) => {
    const detail = (event as CustomEvent<{ product: string; lines: string[]; enquire?: boolean }>).detail;
    un38 = { product: detail.product, lines: detail.lines };
    direct = '';
    if (detail.enquire) enquire();
    else sync();
  });
  document.addEventListener('ip-enquire', () => {
    direct = '';
    enquire();
  });
  if (document.querySelector('.ip-section')) queueMicrotask(() => document.dispatchEvent(new Event('ip-request-selection')));

  routeInputs.forEach((input) => input.addEventListener('change', () => { direct = ''; renderPlan(); }));
  role?.addEventListener('change', renderPlan);
  stage?.addEventListener('change', renderPlan);
  product?.addEventListener('input', renderPlan);
  $('[data-ul-plan-reset]')?.addEventListener('click', () => {
    routeInputs.forEach((r) => { r.checked = false; });
    if (role) role.selectedIndex = 0;
    if (stage) stage.selectedIndex = 0;
    if (product) product.value = '';
    direct = '';
    renderPlan();
  });
  $('[data-ul-plan-quote]')?.addEventListener('click', enquire);
  $('[data-ul-download]')?.addEventListener('click', () => {
    const r = chosenRoute();
    if (!r) return;
    const a = data.roles[Number(role?.value ?? 0)];
    const b = data.stages[Number(stage?.value ?? 0)];
    download('instacertify-initial-plan.txt', [
      `Instacertify — ${data.name}`, '', ...summary(), '',
      r.description || '', ...(r.points ?? []).map((p) => `- ${p}`), '',
      a?.text || '', b?.text || '', '',
      'Initial guidance only. Instacertify will confirm the requirements for your product.',
    ].join('\n'));
  });

  function explore(index: number) {
    if (!data.explorer[index]) return;
    $$('[data-ul-explore]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.ulExplore) === index)));
    $$('[data-ul-explore-panel]').forEach((p) => {
      // Additional topics on testing pages are displayed together.
      p.hidden = !p.closest('#ip-custom-explorer') && Number(p.dataset.ulExplorePanel) !== index;
    });
  }
  $$('[data-ul-explore]').forEach((b) => b.addEventListener('click', () => explore(Number(b.dataset.ulExplore))));

  function renderSelection() {
    $$('[data-ul-explore-select]').forEach((el) => {
      const input = el as HTMLInputElement;
      input.checked = selected.has(Number(input.dataset.ulExploreSelect));
    });
    const lines = selectionLines();
    const all = [...lines, ...(ip ? [ip] : [])];
    show('[data-ul-selection]', all.length > 0);
    setText('[data-ul-selection-count]', `${all.length} ${all.length === 1 ? 'item' : 'items'} selected`);
    setText('[data-ul-selection-text]', all.join(' · '));

    let total = 0;
    let hasQuantity = false;
    $$('[data-ul-epr-field]').forEach((field) => {
      const i = Number(field.dataset.ulEprField);
      field.hidden = !selected.has(i);
      const input = field.querySelector<HTMLInputElement>('input');
      if (selected.has(i) && input?.value) {
        const n = Number(input.value);
        if (Number.isFinite(n) && n >= 0) { total += n; hasQuantity = true; }
      }
    });
    setText('[data-ul-epr-total]', hasQuantity
      ? `Total for selected categories: ${total.toLocaleString('en-IN', { maximumFractionDigits: 2 })} kg/year`
      : selected.size ? 'Enter quantities if you know them.' : 'Select one or more categories to add quantities.');
    sync();
  }

  $$<HTMLInputElement>('[data-ul-explore-select]').forEach((input) => input.addEventListener('change', () => {
    const i = Number(input.dataset.ulExploreSelect);
    if (input.checked) selected.add(i); else selected.delete(i);
    renderSelection();
  }));
  $$<HTMLInputElement>('[data-ul-epr]').forEach((input) => input.addEventListener('input', renderSelection));
  $('[data-ul-selection-clear]')?.addEventListener('click', () => {
    selected.clear();
    ip = '';
    $$<HTMLInputElement>('[data-ul-epr]').forEach((i) => { i.value = ''; });
    renderSelection();
  });
  $('[data-ul-selection-quote]')?.addEventListener('click', enquire);

  const solid = $<HTMLSelectElement>('[data-ul-ip-solid]');
  const liquid = $<HTMLSelectElement>('[data-ul-ip-liquid]');
  const ipCode = () => `IP${solid?.value ?? ''}${liquid?.value ?? ''}`;
  const renderIp = () => {
    setText('[data-ul-ip-code]', ipCode());
    const label = (s: HTMLSelectElement | null) => s?.selectedOptions[0]?.text.split(' — ')[1] ?? '';
    setText('[data-ul-ip-summary]', `${label(solid)} · ${label(liquid)}`);
    if (ip) { ip = ipCode(); renderSelection(); }
  };
  solid?.addEventListener('change', renderIp);
  liquid?.addEventListener('change', renderIp);
  $('[data-ul-ip-add]')?.addEventListener('click', () => {
    ip = ipCode();
    renderSelection();
    enquire();
  });

  const imei = $<HTMLInputElement>('[data-ul-imei]');
  const example = ['12345678', '901234'];
  const luhn = (first14: string) => {
    let sum = 0;
    for (let i = 0; i < first14.length; i++) {
      let n = Number(first14[i]);
      if (i % 2 === 1) { n *= 2; if (n > 9) n -= 9; }
      sum += n;
    }
    return String((10 - (sum % 10)) % 10);
  };
  const renderImei = () => {
    const raw = imei?.value.trim() ?? '';
    const digits = raw.replace(/[\s-]/g, '');
    const display = raw ? digits : example.join('') + luhn(example.join(''));
    setText('[data-ul-imei-tac]', display.slice(0, 8) || '—');
    setText('[data-ul-imei-serial]', display.slice(8, 14) || '—');
    setText('[data-ul-imei-check]', display.slice(14) || '—');
    let status = 'The example below shows how an IMEI is structured.';
    if (raw) {
      if (!/^\d+$/.test(digits)) status = 'Enter numbers only.';
      else if (digits.length !== 15) status = `${digits.length} of 15 digits entered.`;
      else status = luhn(digits.slice(0, 14)) === digits[14]
        ? 'The IMEI format and check digit are valid. This does not confirm ICDR registration.'
        : 'The check digit does not match. Check the number on your device.';
    }
    setText('[data-ul-imei-status]', status);
  };
  imei?.addEventListener('input', renderImei);
  if (imei) renderImei();

  const nutrient = $<HTMLInputElement>('[data-ul-nutrient]');
  const serving = $<HTMLInputElement>('[data-ul-serving]');
  const renderNutrition = () => {
    const a = Number(nutrient?.value);
    const b = Number(serving?.value);
    const valid = !!nutrient?.value && !!serving?.value && Number.isFinite(a) && Number.isFinite(b) && a >= 0 && b >= 0;
    setText('[data-ul-serving-result]', valid ? (a * b / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 }) : '—');
  };
  nutrient?.addEventListener('input', renderNutrition);
  serving?.addEventListener('input', renderNutrition);

  const shipping = $<HTMLInputElement>('[data-ul-shipping]');
  shipping?.addEventListener('change', () => {
    let status = '';
    if (shipping.value) {
      const now = new Date();
      const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
      const [y, m, d] = shipping.value.split('-').map(Number);
      const days = Math.round((Date.UTC(y, m - 1, d) - today) / 86400000);
      status = days < 0 ? 'This date has passed. Choose your next shipping date.'
        : days === 0 ? 'Shipping today. Contact our team to discuss your documents.'
        : `${days} ${days === 1 ? 'day' : 'days'} until your planned shipping date.`;
    }
    setText('[data-ul-shipping-status]', status);
    sync();
  });

  $$('[data-ul-options-view]').forEach((b) => b.addEventListener('click', () => {
    const compare = b.dataset.ulOptionsView === 'compare';
    $$('[data-ul-options-view]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    show('[data-ul-options-cards]', !compare);
    show('[data-ul-options-compare]', compare);
  }));

  $$<HTMLAnchorElement>('[data-ul-enquire]').forEach((a) => a.addEventListener('click', (event) => {
    event.preventDefault();
    direct = a.dataset.ulEnquire || '';
    enquire();
  }));

  function renderDocs() {
    const ready = docs.filter((d) => d.checked).length;
    const percent = docs.length ? Math.round(ready / docs.length * 100) : 0;
    setText('[data-ul-doc-status]', `${ready} of ${docs.length} documents ready`);
    setText('[data-ul-doc-percent]', `${percent}%`);
    const progress = $<HTMLProgressElement>('[data-ul-doc-progress]');
    if (progress) progress.value = percent;
  }
  docs.forEach((d) => d.addEventListener('change', () => { docsTouched = true; renderDocs(); sync(); }));
  $('[data-ul-doc-reset]')?.addEventListener('click', () => {
    docs.forEach((d) => { d.checked = false; });
    docsTouched = false;
    renderDocs();
    sync();
  });
  $('[data-ul-doc-quote]')?.addEventListener('click', () => { docsTouched = true; enquire(); });
  $('[data-ul-doc-download]')?.addEventListener('click', () => {
    const lines = [`Instacertify — ${data.name}`, 'Document checklist', ''];
    $$('.ul-doc-group').forEach((g) => {
      lines.push(g.querySelector('legend')?.textContent || 'Documents');
      g.querySelectorAll<HTMLInputElement>('[data-ul-doc]').forEach((d) => lines.push(`[${d.checked ? 'x' : ' '}] ${d.value}`));
      lines.push('');
    });
    download('instacertify-document-checklist.txt', lines.join('\n'));
  });
  if (docs.length) renderDocs();

  const searchForm = $<HTMLFormElement>('[data-ul-hero-search]');
  const search = $<HTMLInputElement>('[data-ul-search]');
  const results = $('[data-ul-search-results]');
  const list = $('[data-ul-search-list]');
  const normalize = (s: string) => {
    const value = s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, ' ').trim().replace(/\b(?:smartphones?|cell phones?|mobile phones?)\b/g, 'mobile phone');
    return document.querySelector('.ip-section') ? normalizeIpSearch(value) : value;
  };
  const stop = new Set(['for', 'the', 'and', 'of', 'in', 'a', 'to']);

  const availableSearch = (item: SearchItem) => {
    if (!item.href?.startsWith('#')) return true;
    let id = item.href.slice(1);
    try { id = decodeURIComponent(id); } catch { /* Use the original fragment. */ }
    const target = document.getElementById(id);
    return !!target && !target.closest('[data-landing-hidden]');
  };
  function find(query: string) {
    const terms = normalize(query).split(' ').filter((t) => t && !stop.has(t));
    if (!terms.length) return [];
    return data.search.filter(availableSearch).map((item) => {
      const title = normalize(item.title);
      const text = `${title} ${normalize(item.text)}`;
      let score = 0;
      for (const term of terms) {
        const singular = term.length > 3 && term.endsWith('s') ? term.slice(0, -1) : term;
        if (title.includes(term) || title.includes(singular)) score += 4;
        else if (text.includes(term) || text.includes(singular)) score += 1;
        else if (term.length >= 3 && text.replace(/ /g, '').includes(term)) score += 1;
        else return { item, score: 0 };
      }
      if (document.querySelector('[data-lm-section]')) {
        const whole = normalize(query);
        const compact = whole.replace(/ /g, '');
        const words = text.split(' ');
        const exactWord = terms.every((term) => words.some((word) => word === term || word === `${term}s`));
        if (exactWord) score += 6;
        if (item.ipRating !== undefined || item.ipTest !== undefined) {
          score += 2;
          const tokens = normalize(item.text).split(' ');
          if (item.ipRating !== undefined && tokens[0] === compact) score += 40;
        }
        if (compact === 'lm79') {
          if (item.route === 0) score += 40;
          else if (item.ipRating === 0) score += 35;
        }
      }
      if (document.querySelector('.ip-section')) {
        const whole = normalize(query);
        if (title === whole || title.startsWith(`${whole} `)) score += 20;
        if (item.ipRating !== undefined && title.startsWith(`${whole} `)) score += 30;
      }
      return { item, score };
    }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score).map((x) => x.item);
  }

  function closeSearch() {
    if (results) results.hidden = true;
    search?.setAttribute('aria-expanded', 'false');
  }

  function openResult(item: SearchItem) {
    closeSearch();
    if (item.route !== undefined) {
      const input = routeInputs.find((r) => Number(r.value) === item.route);
      if (input) { input.checked = true; direct = ''; renderPlan(); }
    }
    if (item.explore !== undefined) explore(item.explore);
    if (item.unTest !== undefined) document.dispatchEvent(new CustomEvent('un38-search-open', { detail: item.unTest }));
    if (item.ipRating !== undefined || item.ipTest !== undefined) {
      document.dispatchEvent(new CustomEvent('ip-search-open', { detail: { ipRating: item.ipRating, ipTest: item.ipTest } }));
    }
    go(item.href);
  }

  function renderSearch() {
    if (!search || !results || !list) return;
    const query = search.value.trim();
    if (!query) { closeSearch(); return; }
    const matches = find(query);
    const unique = matches.filter((m, i) => matches.findIndex((x) => x.title === m.title && x.group === m.group) === i);
    list.replaceChildren(...unique.slice(0, 6).map((item) => {
      const li = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      const group = document.createElement('small');
      group.textContent = item.group;
      const title = document.createElement('strong');
      title.textContent = item.title;
      button.append(group, title);
      button.addEventListener('click', () => openResult(item));
      li.appendChild(button);
      return li;
    }));
    const more = document.createElement('li');
    const action = document.createElement('button');
    action.type = 'button';
    action.className = 'ul-search-more';
    if (data.library) {
      action.textContent = `Search the knowledge library for “${query}”`;
      action.addEventListener('click', () => {
        closeSearch();
        const library = $<HTMLInputElement>('[data-lib-search]');
        if (library) {
          library.value = query;
          library.dispatchEvent(new Event('input', { bubbles: true }));
        }
        go('#knowledge-library');
      });
    } else {
      action.textContent = `Ask our team about “${query}”`;
      action.addEventListener('click', () => { closeSearch(); direct = query; enquire(); });
    }
    more.appendChild(action);
    list.appendChild(more);
    setText('[data-ul-search-status]', unique.length
      ? `${unique.length} ${unique.length === 1 ? 'result' : 'results'} on this page`
      : 'No matching results on this page. Try another term.');
    results.hidden = false;
    search.setAttribute('aria-expanded', 'true');
  }

  search?.addEventListener('input', renderSearch);
  search?.addEventListener('focus', () => { if (search.value.trim()) renderSearch(); });
  searchForm?.addEventListener('submit', (event) => {
    event.preventDefault();
    renderSearch();
    list?.querySelector<HTMLButtonElement>('button')?.focus();
  });
  $$('[data-ul-popular]').forEach((b) => b.addEventListener('click', () => {
    if (search) { search.value = b.dataset.ulPopular || ''; renderSearch(); search.focus(); }
  }));
  document.addEventListener('click', (event) => {
    if (!(event.target as Element).closest('.ul-hero-search-wrap')) closeSearch();
  });
  $('.ul-hero-search-wrap')?.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') { closeSearch(); search?.focus(); }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      const buttons = [search, ...$$<HTMLButtonElement>('[data-ul-search-list] button')].filter(Boolean) as HTMLElement[];
      const at = buttons.indexOf(document.activeElement as HTMLElement);
      if (at < 0) return;
      event.preventDefault();
      const next = event.key === 'ArrowDown' ? Math.min(buttons.length - 1, at + 1) : Math.max(0, at - 1);
      buttons[next]?.focus();
    }
  });

  const faqSearch = $<HTMLInputElement>('[data-ul-faq-search]');
  faqSearch?.addEventListener('input', () => {
    const terms = normalize(faqSearch.value).split(' ').filter(Boolean);
    let count = 0;
    $$<HTMLDetailsElement>('[data-ul-faq]').forEach((d, i) => {
      const match = terms.every((t) => normalize(d.textContent || '').includes(t));
      d.hidden = !match;
      if (match) count++;
      if (terms.length && match) d.open = true;
      else if (!terms.length) d.open = i === 0;
    });
    show('[data-ul-faq-empty]', count === 0);
  });

  const more = $<HTMLButtonElement>('[data-ul-related-more]');
  const related = $$('[data-ul-related]').filter((item) => !item.hasAttribute('data-landing-hidden'));
  if (more) {
    const moreLabel = more.textContent?.trim() || more.dataset.moreLabel || 'Show more products';
    const lessLabel = more.dataset.lessLabel || 'Show fewer products';
    related.forEach((r) => { r.hidden = true; });
    more.addEventListener('click', () => {
      const expanded = more.getAttribute('aria-expanded') !== 'true';
      more.setAttribute('aria-expanded', String(expanded));
      related.forEach((r) => { r.hidden = !expanded; });
      more.textContent = expanded ? lessLabel : moreLabel;
    });
  }

  const strip = $('[data-ul-work-strip]');
  $$('[data-ul-work]').forEach((b) => b.addEventListener('click', () => {
    if (strip) strip.scrollBy({ left: Number(b.dataset.ulWork) * strip.clientWidth * .8, behavior: reduced.matches ? 'instant' : 'smooth' });
  }));

  const logoToggle = $<HTMLButtonElement>('[data-ul-logo-toggle]');
  logoToggle?.addEventListener('click', () => {
    const paused = logoToggle.getAttribute('aria-pressed') !== 'true';
    logoToggle.setAttribute('aria-pressed', String(paused));
    logoToggle.textContent = paused ? 'Play moving logos' : 'Pause moving logos';
    $('[data-ul-logos]')?.classList.toggle('ul-logos-paused', paused);
  });
}

init();
document.addEventListener('astro:page-load', init);
