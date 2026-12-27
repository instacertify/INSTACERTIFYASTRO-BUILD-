import { parse, renderSync } from 'ultrahtml';
import { decodeHTML } from 'entities';
import type { LandingPageRecord } from './types';
import { responsive } from './images';
import { safeHref } from './safeHref';
import { landingProducts, productNote } from './landingProducts';
import { richHtml } from './richCopy';
import { displayText, plainText } from './unifiedLanding';

type N = { type: number; name?: string; value?: string; attributes: Record<string, string>; children?: N[]; parent?: N };

const esc = (s: unknown) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const dec = (s?: string) => decodeHTML(s ?? '');
const classes = (n: N) => (n.attributes?.class ?? '').split(/\s+/);
const has = (n: N, c: string) => classes(n).includes(c);
const elements = (n?: N | null) => (n?.children ?? []).filter((c) => c.type === 1);

function find(n: N | null | undefined, test: (n: N) => boolean): N | null {
  if (!n) return null;
  if (n.type === 1 && test(n)) return n;
  for (const c of n.children ?? []) {
    const found = find(c, test);
    if (found) return found;
  }
  return null;
}
function all(n: N | null | undefined, test: (n: N) => boolean, out: N[] = []): N[] {
  if (!n) return out;
  if (n.type === 1 && test(n)) out.push(n);
  for (const c of n.children ?? []) all(c, test, out);
  return out;
}
function fragment(html: string, parent?: N): N[] {
  const nodes = ((parse(html) as N).children ?? []);
  if (parent) nodes.forEach((n) => { n.parent = parent; });
  return nodes;
}
function setHtml(n: N | null | undefined, html: string) {
  if (n) n.children = fragment(html, n);
}
function append(n: N | null | undefined, html: string) {
  if (!n) return;
  n.children ??= [];
  n.children.push(...fragment(html, n));
}
function prepend(n: N | null | undefined, html: string) {
  if (!n) return;
  n.children = [...fragment(html, n), ...(n.children ?? [])];
}
function after(n: N, html: string) {
  const p = n.parent;
  if (!p?.children) return;
  const i = p.children.indexOf(n);
  if (i >= 0) p.children.splice(i + 1, 0, ...fragment(html, p));
}
function before(n: N, html: string) {
  const p = n.parent;
  if (!p?.children) return;
  const i = p.children.indexOf(n);
  if (i >= 0) p.children.splice(i, 0, ...fragment(html, p));
}
function remove(n: N | null | undefined) {
  if (n?.parent?.children) n.parent.children = n.parent.children.filter((c) => c !== n);
}
function hide(n: N | null | undefined) {
  if (!n) return;
  n.attributes.hidden = '';
  n.attributes.style = `${n.attributes.style ?? ''};display:none!important`;
  n.attributes['data-landing-hidden'] = '';
}
function clone(n: N, parent?: N): N {
  const out: N = { ...n, attributes: { ...(n.attributes ?? {}) }, parent };
  if (n.children) out.children = n.children.map((c) => clone(c, out));
  return out;
}
function text(n: N): string {
  if (n.type === 2) return dec(n.value);
  if (n.name === 'svg') return '';
  return (n.children ?? []).map(text).join('');
}
const byClass = (n: N | null | undefined, c: string) => find(n, (x) => has(x, c));
const byId = (n: N, id: string) => find(n, (x) => x.attributes?.id === id);
const tag = (n: N | null | undefined, name: string) => find(n, (x) => x.name === name);

async function imageHtml(src?: string | null, alt = '', cls = 'lc-image'): Promise<string> {
  if (!src) return '';
  const image = await responsive(src, [480, 760, 1140]);
  if (!image) return '';
  return `<img class="${cls}" src="${esc(image.src)}" ${image.srcset ? `srcset="${esc(image.srcset)}"` : ''} sizes="(min-width: 1024px) 36rem, 100vw" ${image.width ? `width="${image.width}"` : ''} ${image.height ? `height="${image.height}"` : ''} alt="${esc(alt)}" loading="lazy" decoding="async">`;
}

const regexEscape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function categoryReplacer(page: LandingPageRecord): ((value: string) => string) | null {
  const rules = (page.content?.experience?.duplicate?.replacements ?? []).filter((r) => r?.original && r?.replacement);
  if (!rules.length) return null;
  const compiled = rules.map((r) => {
    const original = r.original!;
    const replacement = r.replacement!;
    const start = /^[\p{L}\p{N}_]/u.test(original) ? '(?<![\\p{L}\\p{N}_])' : '';
    const end = /[\p{L}\p{N}_]$/u.test(original) ? '(?![\\p{L}\\p{N}_])' : '';
    const protectedText = replacement.toLocaleLowerCase().includes(original.toLocaleLowerCase());
    const pattern = `${start}${regexEscape(original)}${end}`;
    return {
      replacement,
      protectedText,
      regex: new RegExp(protectedText ? `(?<keep>${regexEscape(replacement)})|(?:${pattern})` : pattern, 'giu'),
    };
  });
  return (value: string) => {
    let out = value;
    for (const rule of compiled) {
      out = out.replace(rule.regex, (...args: any[]) => {
        const match = args[0] as string;
        const groups = args[args.length - 1];
        return rule.protectedText && groups && typeof groups === 'object' && groups.keep !== undefined ? match : rule.replacement;
      });
    }
    return out;
  };
}

export function replaceCategoryHtml(html: string, page: LandingPageRecord): string {
  const category = page.content?.experience?.duplicate?.category;
  const replacer = categoryReplacer(page);
  if (!replacer && !category) return html;
  const replace = replacer ?? ((value: string) => value);
  const root = parse(html) as N;
  const skipKeys = new Set(['id', 'key', 'href', 'url', 'link', 'image', 'icon', 'iconImage', 'type', 'category', 'source', 'u', 'slug', 'path', 'value']);
  const data = (v: unknown, key = ''): unknown => {
    if (skipKeys.has(key)) return v;
    if (typeof v === 'string') return /^(https?:\/\/|\/|mailto:|tel:|#)/i.test(v) ? v : replace(v);
    if (Array.isArray(v)) return v.map((x) => data(x, key));
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, data(x, k)]));
    return v;
  };
  const visit = (n: N) => {
    if (n.type === 2) {
      const beforeText = dec(n.value);
      const next = replace(beforeText);
      if (next !== beforeText) n.value = esc(next);
      return;
    }
    if (n.type === 1) {
      if (n.name === 'script') {
        if (n.attributes?.type === 'application/json') {
          const raw = (n.children ?? []).map((c) => c.value ?? '').join('');
          try {
            const next = JSON.stringify(data(JSON.parse(raw))).replace(/</g, '\\u003c');
            if (n.children?.length) {
              n.children[0].value = next;
              n.children = n.children.slice(0, 1);
            }
          } catch { /* Leave unreadable data unchanged. */ }
        }
        return;
      }
      if (['style', 'svg', 'textarea', 'code', 'pre'].includes(n.name ?? '')) return;
      // The headline is entered separately for the new category.
      if (n.name === 'h1') return;
      // Preserve an introduction written specifically for this duplicate.
      const subheadline = page.content?.hero?.subheadline;
      if (subheadline && (page.content?.experience?.duplicate?.subheadline === subheadline
        || page.content?.experience?.edited_fields?.includes('hero.subheadline'))
        && ['p', 'div'].includes(n.name ?? '') && plainText(text(n)).trim() === plainText(displayText(subheadline)).trim()) {
        let parent = n.parent;
        while (parent) {
          if (parent.type === 1 && classes(parent).some((c) => /(?:^|-)hero$/.test(c))) return;
          parent = parent.parent;
        }
      }
      for (const attr of ['placeholder', 'aria-label', 'alt', 'title', 'data-ul-enquire', 'data-lm-service-quote', 'data-label', 'data-title', 'data-description', 'data-search', 'data-ms-search', 'data-certification-message']) {
        if (n.attributes?.[attr] !== undefined) n.attributes[attr] = esc(replace(dec(n.attributes[attr])));
      }
      const href = n.attributes?.href ? dec(n.attributes.href) : '';
      if (n.name === 'a' && /^https:\/\/(wa\.me|api\.whatsapp\.com)\//i.test(href)) {
        try {
          const url = new URL(href);
          const message = url.searchParams.get('text');
          if (message) {
            url.searchParams.set('text', category ? `Hi Instacertify, I need help with ${category}.` : replace(message));
            n.attributes.href = esc(url.toString());
          }
        } catch { /* Keep the original link. */ }
      }
    }
    (n.children ?? []).forEach(visit);
  };
  visit(root);
  return renderSync(root);
}

export const dedicatedAnchors: Record<string, string> = {
  trust: 'trust', finder: 'bis-fees', intro: 'about', scope: 'scope', options: 'options', compare: 'compare',
  steps: 'how-it-works', work: 'work', video: 'video', reviews: 'reviews', benefits: 'why-us',
  checklist: 'documents', related: 'products', faqs: 'faq', offices: 'offices', closing: 'closing',
};

export function dedicatedAnchor(row: { type: string; id?: string }, emc = false): string {
  if (['block', 'tiles', 'gallery', 'features', 'cta'].includes(row.type)) return `${row.type}-${row.id ?? ''}`;
  if (emc && row.type === 'closing') return 'emc-enquiry';
  return dedicatedAnchors[row.type] ?? '';
}

/** Apply changes saved in the standard content tabs while preserving each dedicated design's defaults. */
export async function applyDedicatedEdits(html: string, page: LandingPageRecord): Promise<string> {
  const c = page.content ?? {};
  const e = c.experience ?? {};
  const edited = new Set(e.edited_fields ?? []);
  const hasCustom = (c.layout ?? []).some((r) => r.enabled !== false && ['block', 'tiles', 'gallery', 'features', 'cta'].includes(r.type));
  if (!edited.size && !hasCustom && !c.video?.url) return html;

  const root = parse(html) as N;
  const hero = find(root, (n) => n.name === 'section' && classes(n).some((x) => /^(ec|ms|lm|wp)-hero$/.test(x)));
  if (!hero) return html;
  const prefix = classes(hero).find((x) => /^(ec|ms|lm|wp)-hero$/.test(x))!.slice(0, 2);
  const emc = prefix === 'ec';
  const heroCopy = byClass(hero, `${prefix}-hero-copy`);
  const heroForm = byId(root, 'quote');
  const closing = byId(root, emc ? 'emc-enquiry' : 'closing');
  const enquiry = closing ? `#${closing.attributes.id}` : '#quote';
  const h = c.hero ?? {};
  const clean = (v?: string | null) => displayText(v ?? '');
  const rich = (v?: string | null) => {
    const value = clean(v);
    return value ? `<div class="lc-rich">${richHtml(value)}</div>` : '';
  };
  const section = (id: string) => byId(root, id);
  const heading = (id: string) => tag(section(id), 'h2');
  const setHeading = (id: string, value?: string | null) => {
    if (value?.trim()) setHtml(heading(id), esc(clean(value)));
  };
  const introAfterHeading = (id: string, value?: string | null) => {
    const h2 = heading(id);
    if (!h2) return;
    const siblings = h2.parent?.children ?? [];
    const next = siblings.slice(siblings.indexOf(h2) + 1).find((n) => n.type === 1);
    if (!value?.trim()) return;
    if (next && (next.name === 'p' || has(next, 'lc-rich')) && !next.attributes?.id) setHtml(next, richHtml(clean(value)));
    else after(h2, rich(value));
  };

  if (edited.has('hero.headline') && h.headline) setHtml(tag(hero, 'h1'), esc(clean(h.headline)));
  if (edited.has('hero.subheadline') && h.subheadline) setHtml(byClass(hero, `${prefix}-lead`), esc(plainText(clean(h.subheadline))));
  if (edited.has('experience.hero_eyebrow') && e.hero_eyebrow) {
    const eyebrow = byClass(heroCopy, `${prefix}-eyebrow`);
    if (eyebrow) {
      const icon = elements(eyebrow).find((n) => n.name === 'svg' || has(n, 'wp-signal-dot'));
      eyebrow.children = [...(icon ? [icon] : []), ...fragment(esc(clean(e.hero_eyebrow)), eyebrow)];
    } else {
      prepend(heroCopy, `<p class="lc-eyebrow">${esc(clean(e.hero_eyebrow))}</p>`);
    }
  }
  if (edited.has('hero.points') && h.points?.length) {
    const list = byClass(heroCopy, `${prefix}-benefits`) ?? byClass(heroCopy, `${prefix}-hero-points`);
    const points = h.points.map((p) => {
      const value = clean(p);
      const colon = value.indexOf(':');
      return colon > 0 && colon < 45
        ? { title: value.slice(0, colon).trim(), text: value.slice(colon + 1).trim() }
        : { title: value, text: '' };
    });
    if (list) {
      const template = elements(list)[0];
      list.children = points.map((p, i) => {
        const source = elements(list)[i] ?? template;
        const item = source ? clone(source, list) : fragment('<li><div></div></li>', list)[0];
        const body = elements(item).find((n) => n.name === 'div');
        if (body) setHtml(body, `<strong>${esc(p.title)}</strong>${p.text ? `<small>${esc(p.text)}</small>` : ''}`);
        else {
          const icon = elements(item).find((n) => n.name === 'svg');
          item.children = [...(icon ? [icon] : []), ...fragment(` ${esc(p.title)}${p.text ? ` <small>${esc(p.text)}</small>` : ''}`, item)];
        }
        return item;
      });
    } else {
      const lead = byClass(heroCopy, `${prefix}-lead`);
      if (lead) after(lead, `<ul class="lc-hero-points">${points.map((p) => `<li><strong>${esc(p.title)}</strong>${p.text ? `<small>${esc(p.text)}</small>` : ''}</li>`).join('')}</ul>`);
    }
  }
  if (edited.has('hero.image')) {
    if (h.image && h.photo_display === 'inline') {
      append(heroCopy, await imageHtml(h.image, h.image_alt || h.headline || '', 'lc-image lc-hero-image'));
    }
  }
  if (edited.has('hero.reply_note') && h.reply_note) {
    const reply = byClass(heroCopy, `${prefix}-reply`);
    if (reply) setHtml(reply, esc(clean(h.reply_note)));
    else append(heroCopy, `<p class="lc-note">${esc(clean(h.reply_note))}</p>`);
  }
  if (edited.has('hero.form_note') && h.form_note) {
    const note = byClass(heroForm, `${prefix}-form-note`);
    if (note) setHtml(note, esc(clean(h.form_note)));
    else {
      const card = find(heroForm, (n) => has(n, 'card'));
      if (card) after(card, `<p class="lc-note">${esc(clean(h.form_note))}</p>`);
    }
  }
  if (edited.has('hero.price_note') && h.price_note) {
    const note = displayText(h.price_note, /government fees?|official fees?/i.test(h.price_note));
    if (note) {
      const points = byClass(heroCopy, `${prefix}-benefits`) ?? byClass(heroCopy, `${prefix}-hero-points`) ?? byClass(heroCopy, `${prefix}-lead`);
      if (points) after(points, `<p class="lc-note"><strong>${esc(note)}</strong></p>`);
    }
  }
  if (edited.has('hero.cta') && h.cta) {
    const primary = find(heroCopy, (n) => n.name === 'a' && dec(n.attributes.href) === '#quote');
    if (primary) {
      const icons = elements(primary).filter((n) => n.name === 'svg');
      primary.children = [...fragment(esc(clean(h.cta)) + ' ', primary), ...icons];
    } else {
      append(heroCopy, `<div class="lc-actions"><a class="lc-button" href="#quote">${esc(clean(h.cta))}</a></div>`);
    }
  }
  if ((prefix === 'ms' || prefix === 'lm') && !e.hide_hero_search
    && ((edited.has('experience.hero_search') && (e.search_label || e.search_placeholder || e.search_button))
      || (edited.has('experience.popular') && e.popular?.length))) {
    const popular = edited.has('experience.popular') ? (e.popular ?? []).map((p) => clean(p)).filter(Boolean) : [];
    const markup = `<form class="lc-page-search" role="search" aria-label="Search this page" data-lc-page-search><label for="lc-page-search-input">${esc(clean(e.search_label) || 'Search by product, requirement or document')}</label><div class="lc-page-search-box"><input id="lc-page-search-input" type="search" placeholder="${esc(clean(e.search_placeholder) || 'Search this page…')}" autocomplete="off" aria-controls="lc-page-search-results"><button type="submit">${esc(clean(e.search_button) || 'Search')}</button></div>${popular.length ? `<div class="lc-page-popular"><span>${esc(clean(e.popular_label) || 'Popular:')}</span>${popular.map((p) => `<button type="button" data-lc-search-term="${esc(p)}">${esc(p)}</button>`).join('')}</div>` : ''}<div id="lc-page-search-results" class="lc-page-search-results" aria-live="polite" hidden></div></form>`;
    const lead = byClass(heroCopy, `${prefix}-lead`) ?? tag(heroCopy, 'h1');
    if (lead) after(lead, markup);
    else append(heroCopy, markup);
  }
  if (edited.has('experience.hero_search')) {
    const search = find(hero, (n) => n.name === 'form' && n.attributes?.role === 'search');
    if (search) {
      if (e.hide_hero_search) hide(search);
      if (e.search_label) setHtml(tag(search, 'label'), esc(clean(e.search_label)));
      const input = find(search, (n) => n.name === 'input');
      if (input && e.search_placeholder) input.attributes.placeholder = esc(clean(e.search_placeholder));
      const button = find(search, (n) => n.name === 'button');
      if (button && e.search_button) setHtml(button, esc(clean(e.search_button)));
    }
  }
  if (edited.has('experience.popular')) {
    const popular = (e.popular ?? []).map((p) => clean(p)).filter(Boolean);
    if (prefix === 'ec') {
      const quick = byClass(hero, 'ec-quick');
      if (quick) {
        const label = elements(quick).find((n) => n.name === 'span');
        if (label && e.popular_label) setHtml(label, esc(clean(e.popular_label)));
        if (popular.length) {
          setHtml(quick, `<span>${esc(clean(e.popular_label) || 'Popular:')}</span>${popular.map((p) => `<a href="#emc-standards" data-search-term="${esc(p)}">${esc(p)}</a>`).join('')}`);
        }
      }
    } else if (prefix === 'wp' && popular.length) {
      const search = find(hero, (n) => n.name === 'form' && n.attributes?.role === 'search');
      if (search) append(search, `<div class="lc-popular"><span>${esc(clean(e.popular_label) || 'Popular:')}</span>${popular.map((p) => `<button type="button" data-lc-popular="${esc(p)}">${esc(p)}</button>`).join('')}</div>`);
    }
  }
  if (edited.has('experience.whatsapp')) {
    for (const link of all(root, (n) => n.name === 'a' && /^https:\/\/(wa\.me|api\.whatsapp\.com)/i.test(dec(n.attributes?.href)))) {
      if (e.hide_whatsapp) hide(link);
      else if (e.whatsapp && classes(link).some((x) => x.endsWith('-whatsapp'))) {
        const icons = elements(link).filter((n) => n.name === 'svg');
        link.children = [...icons, ...fragment(esc(clean(e.whatsapp)), link)];
      }
    }
  }

  // Trust strip
  if (edited.has('stats') || edited.has('trust.heading')) {
    let trust = section('trust');
    if (!trust && ((edited.has('stats') && c.stats?.length) || c.trust?.heading)) {
      after(hero, `<section id="trust" class="${prefix}-trust lc-section"><div class="container-page"></div></section>`);
      trust = section('trust');
    }
    if (trust) {
      if (edited.has('stats')) {
        const existing = byClass(trust, `${prefix}-stats`);
        const stats = (c.stats ?? []).filter((s) => s && !/₹|\bRs\.?\s*\d|\bINR\s*\d/i.test(`${s.value} ${s.label}`));
        const markup = stats.length ? `<dl class="${prefix}-stats lc-stats">${stats.map((s) => `<div><dt>${esc(clean(s.label))}</dt><dd>${esc(clean(s.value))}</dd></div>`).join('')}</dl>` : '';
        if (existing) {
          if (stats.length) setHtml(existing, stats.map((s) => `<div><dt>${esc(clean(s.label))}</dt><dd>${esc(clean(s.value))}</dd></div>`).join(''));
          else remove(existing);
        } else if (markup) prepend(trust, `<div class="container-page">${markup}</div>`);
      }
      if (edited.has('trust.heading') && c.trust?.heading) {
        prepend(trust, `<div class="container-page lc-heading"><h2>${esc(clean(c.trust.heading))}</h2></div>`);
      }
    }
  }

  // Process
  if (edited.has('steps.heading')) setHeading('how-it-works', c.steps?.heading);
  if (edited.has('steps.items') && c.steps?.items?.length) {
    const steps = c.steps.items.filter((s) => s?.title);
    const process = section('how-it-works');
    if (process) {
      if (prefix === 'wp') {
        const tabs = byClass(process, 'wp-process-tabs');
        const panels = all(process, (n) => has(n, 'wp-process-panel'));
        const template = panels[0];
        if (tabs && template) {
          const parent = template.parent!;
          setHtml(tabs, steps.map((s, i) => `<button type="button" role="tab" id="wp-step-tab-${i}" aria-controls="wp-step-panel-${i}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}"><span>${i + 1}</span><span>${esc(clean(s.title))}</span></button>`).join(''));
          const usedPanels = new Set<N>();
          const nextPanels = steps.map((s, i) => {
            const title = clean(s.title).trim().toLowerCase();
            const matched = panels.find((p) => {
              const h3 = tag(p, 'h3');
              return !usedPanels.has(p) && !!h3 && text(h3).trim().toLowerCase() === title;
            });
            if (matched) usedPanels.add(matched);
            const panel = clone(matched ?? panels[i] ?? template, parent);
            panel.attributes.id = `wp-step-panel-${i}`;
            panel.attributes['aria-labelledby'] = `wp-step-tab-${i}`;
            if (i === 0) delete panel.attributes.hidden;
            else panel.attributes.hidden = '';
            setHtml(byClass(panel, 'wp-reference'), `Step ${i + 1} of ${steps.length}`);
            setHtml(tag(panel, 'h3'), esc(clean(s.title)));
            const first = elements(panel)[0];
            const p = elements(first).find((n) => n.name === 'p' && !has(n, 'wp-reference'));
            if (p) setHtml(p, esc(plainText(clean(s.text))));
            if (!matched) {
              const dl = tag(panel, 'dl');
              if (dl) hide(dl);
            }
            const nav = byClass(panel, 'wp-process-nav');
            setHtml(nav, `<button type="button" class="wp-link" data-wp-step-go="${i - 1}" ${i === 0 ? 'disabled' : ''}>Previous step</button>${i < steps.length - 1 ? `<button type="button" class="wp-secondary" data-wp-step-go="${i + 1}">Next step</button>` : '<a class="wp-primary" href="#quote">Start my application</a>'}`);
            return panel;
          });
          const at = parent.children!.indexOf(panels[0]);
          parent.children = parent.children!.filter((n) => !panels.includes(n));
          parent.children.splice(at, 0, ...nextPanels);
        }
      } else {
        const list = byClass(process, `${prefix}-steps`);
        setHtml(list, steps.map((s, i) => `<li><span>${i + 1}</span><h3>${esc(clean(s.title))}</h3><p>${esc(plainText(clean(s.text)))}</p></li>`).join(''));
      }
    }
  }

  // Documents
  if (edited.has('checklist.heading')) setHeading('documents', c.checklist?.heading);
  if (edited.has('checklist.intro')) introAfterHeading('documents', c.checklist?.intro);
  const documents = section('documents');
  if (edited.has('checklist.groups') && c.checklist?.groups?.length && documents) {
    const groups = c.checklist.groups.filter((g) => g.items?.length);
    if (prefix === 'ms') {
      setHtml(byClass(documents, 'ms-checklists'), groups.map((g, i) => `<fieldset><legend>${esc(clean(g.title) || `Checklist ${i + 1}`)}</legend>${(g.items ?? []).map((d) => `<label><input type="checkbox" data-ms-document> <span>${esc(clean(d))}</span></label>`).join('')}</fieldset>`).join(''));
      const count = groups.reduce((sum, g) => sum + (g.items?.length ?? 0), 0);
      const progress = byId(documents, 'ms-progress');
      if (progress) progress.attributes.max = String(count);
      setHtml(find(documents, (n) => n.attributes?.['data-ms-progress-label'] !== undefined), `0 of ${count} items ready`);
    } else if (prefix === 'ec') {
      const container = byClass(documents, 'ec-prepare');
      const list = elements(container).find((n) => n.name === 'ul');
      if (list) {
        const markup = `<div class="lc-doc-groups">${groups.map((g, i) => `<div class="lc-card"><h3>${esc(clean(g.title) || `Checklist ${i + 1}`)}</h3><ul>${(g.items ?? []).map((d) => `<li>${esc(clean(d))}</li>`).join('')}</ul></div>`).join('')}</div>`;
        before(list, markup);
        remove(list);
      }
    } else if (prefix === 'wp') {
      const fieldset = byClass(documents, 'wp-documents');
      if (fieldset) {
        let index = 0;
        const items = groups.flatMap((g) => (g.items ?? []).map((d) => ({ d, title: g.title })));
        setHtml(fieldset, `<legend>${esc(clean(groups.length === 1 ? groups[0].title : '') || 'Information to prepare')}</legend>${items.map(({ d, title }) => `<label><input type="checkbox" data-wp-doc="custom-${index++}" value="${esc(plainText(clean(d)))}"><span><strong>${esc(plainText(clean(d)))}</strong>${groups.length > 1 && title ? `<small>${esc(clean(title))}</small>` : ''}</span></label>`).join('')}`);
      }
    } else if (prefix === 'lm') {
      const lists = byClass(documents, 'lm-checklists');
      if (lists) {
        {

          append(lists, `<div class="lc-doc-groups" data-lm-custom-docs>${groups.map((g, i) => `<div class="lc-card"><h3>${esc(clean(g.title) || `Checklist ${i + 1}`)}</h3><ul>${(g.items ?? []).map((d) => `<li><label class="lc-document"><input type="checkbox" data-lm-document value="${esc(plainText(clean(d)))}"><span>${esc(clean(d))}</span></label></li>`).join('')}</ul></div>`).join('')}</div>`);
          // Show the edited lists in place of the role-specific checklist.
          for (const child of elements(lists)) if (child.attributes['data-lm-doc-panel'] !== undefined) hide(child);
          hide(byClass(documents, 'lm-doc-roles'));
        }
      }
    }
  }
  if (edited.has('checklist.note') && c.checklist?.note && documents) {
    const existing = prefix === 'lm' ? byClass(documents, 'lm-nda') : null;
    if (existing) setHtml(existing, esc(clean(c.checklist.note)));
    else {
      const copy = heading('documents')?.parent ?? elements(elements(documents)[0])[0];
      append(copy, `<p class="lc-note">${esc(clean(c.checklist.note))}</p>`);
    }
  }
  if (edited.has('checklist.photo') && c.checklist?.image && documents) {
    const img = await imageHtml(c.checklist.image, c.checklist.image_alt || c.checklist.heading || 'Documents');
    const container = byClass(documents, 'container-page');
    if (img && container) append(container, `<figure class="lc-figure">${img}${c.checklist.image_caption ? `<figcaption>${esc(clean(c.checklist.image_caption))}</figcaption>` : ''}</figure>`);
  }

  if (edited.has('reviews.heading')) setHeading('reviews', c.reviews?.heading);
  if (edited.has('offices.heading')) setHeading('offices', c.offices?.heading);
  if (edited.has('offices.intro') && c.offices?.intro) introAfterHeading('offices', c.offices.intro);
  if (edited.has('offices.directions') && c.offices?.directions) {
    const offices = section('offices');
    for (const link of all(offices, (n) => n.name === 'a' && /^https?:/i.test(dec(n.attributes.href)))) {
      const icons = elements(link).filter((n) => n.name === 'svg');
      link.children = [...fragment(esc(clean(c.offices.directions)), link), ...icons];
    }
  }
  if (edited.has('work.intro') && c.work?.intro) introAfterHeading('work', c.work.intro);
  if (edited.has('video.text') && c.video?.text && section('video')) introAfterHeading('video', c.video.text);
  if (edited.has('work.heading')) setHeading('work', c.work?.heading);
  if (edited.has('work.photos') && c.work?.photos?.length) {
    const photos = (await Promise.all(c.work.photos.map(async (p) => {
      const img = await imageHtml(p.image, p.alt || p.caption || '');
      return img ? `<figure class="lc-card lc-photo">${img}${p.caption ? `<figcaption>${esc(clean(p.caption))}</figcaption>` : ''}</figure>` : '';
    }))).filter(Boolean).join('');
    if (photos) {
      const work = section('work');
      const cases = byClass(work, `${prefix}-cases`);
      if (cases) prepend(cases, photos);
      else insert(`<section id="work" class="lc-section"><div class="container-page"><div class="lc-heading"><h2>${esc(clean(c.work.heading) || 'Recent work by our team')}</h2></div><div class="lc-grid">${photos}</div></div></section>`, 'work');
    }
  }

  // FAQs
  if (edited.has('faqs.heading')) setHeading('faq', c.faqs?.heading);
  if (edited.has('faqs.intro') && c.faqs?.intro) {
    const h2 = heading('faq');
    if (h2) after(h2, rich(c.faqs.intro));
  }
  if (edited.has('faqs.help') && (c.faqs?.help_title || c.faqs?.help_text)) {
    const copy = heading('faq')?.parent;
    if (copy) append(copy, `<div class="lc-rich">${c.faqs.help_title ? `<h3>${esc(clean(c.faqs.help_title))}</h3>` : ''}${c.faqs.help_text ? `<p>${esc(clean(c.faqs.help_text))}</p>` : ''}</div>`);
  }
  if (edited.has('faqs.items') && c.faqs?.items?.length) {
    const list = byClass(section('faq'), `${prefix}-faqs`);
    const first = list ? elements(list).find((n) => n.name === 'details') : null;
    const icon = first ? elements(tag(first, 'summary')).find((n) => n.name === 'svg') : null;
    const iconHtml = icon ? renderSync(icon) : '';
    if (list) {
      setHtml(list, c.faqs.items.filter((f) => f.question && f.answer).map((f, i) =>
        `<details${i === 0 ? ' open' : ''}><summary>${esc(clean(f.question))}${iconHtml}</summary>${rich(f.answer)}</details>`
      ).join(''));
    }
  }

  // Closing
  if (closing) {
    const copy = byClass(closing, `${prefix}-closing-copy`);
    if (edited.has('closing.heading') && c.closing?.heading) setHtml(tag(closing, 'h2'), esc(clean(c.closing.heading)));
    if (edited.has('closing.text') && c.closing?.text) {
      const h2 = tag(copy, 'h2');
      const p = h2 ? elements(copy).slice(elements(copy).indexOf(h2) + 1).find((n) => n.name === 'p') : null;
      if (p) setHtml(p, esc(plainText(clean(c.closing.text))));
      else if (h2) after(h2, rich(c.closing.text));
    }
    if (edited.has('closing.call')) {
      const call = find(byClass(closing, `${prefix}-contact`), (n) => n.name === 'a' && dec(n.attributes?.href).startsWith('tel:'));
      if (call) {
        if (c.closing?.show_call === false) hide(call);
        else if (c.closing?.call_label) {
          const icons = elements(call).filter((n) => n.name === 'svg');
          call.children = [...icons, ...fragment(esc(clean(c.closing.call_label)), call)];
        }
      }
    }
  }

  // Sections that the dedicated designs do not include by default.
  const layout = c.layout ?? [];
  const rowFor = (type: string) => layout.find((r) => r.type === type);
  const enabled = (type: string) => {
    const row = rowFor(type);
    return layout.length ? !!row && row.enabled !== false : true;
  };

  function insert(markup: string, type: string, row?: typeof layout[number]) {
    const children = root.children ?? [];
    root.children = children;
    const at = row ? layout.indexOf(row) : layout.findIndex((r) => r.type === type);
    // A template may use the same identifier as an anchor inside another section.
    const id = (parse(markup) as N).children?.find((n) => n.type === 1)?.attributes?.id;
    if (id) {
      const previous = byId(root, id);
      if (previous) {
        if (previous.name === 'span' && classes(previous).some((c) => c.endsWith('-anchor'))) remove(previous);
        else previous.attributes.id = `${id}-original`;
      }
    }
    let target = -1;
    if (at >= 0) {
      for (const next of layout.slice(at + 1)) {
        const id = dedicatedAnchor(next, emc);
        if (!id) continue;
        target = children.findIndex((n) => n.type === 1 && n.attributes?.id === id);
        if (target >= 0) break;
      }
    }
    if (target < 0) target = children.findIndex((n) => n.type === 1 && (n.attributes?.id === 'faq' || n.attributes?.id === 'closing' || n.attributes?.id === 'emc-enquiry'));
    if (target < 0) target = children.findIndex((n) => n.type === 1 && classes(n).some((x) => x.endsWith('-declaration')));
    if (target < 0) target = children.length;
    children.splice(target, 0, ...fragment(markup, root));
  }

  const wrap = (id: string, title: string, body: string, intro?: string | null) =>
    `<section id="${esc(id)}" class="lc-section"><div class="container-page"><div class="lc-heading"><h2>${esc(clean(title))}</h2>${rich(intro)}</div>${body}</div></section>`;

  if (edited.has('intro') && enabled('intro') && c.intro && (c.intro.text || c.intro.why || c.intro.products || c.intro.authority)) {
    const intro = c.intro;
    const img = await imageHtml(intro.image, intro.image_alt || intro.heading || '');
    const details = [
      [intro.why_label || 'Why it is required', intro.why],
      [intro.products_label || 'Which products are covered', intro.products],
      [intro.authority_label || 'Who regulates it', intro.authority],
    ].filter(([, v]) => v).map(([label, v]) => `<div><h3>${esc(clean(label))}</h3>${rich(v)}</div>`).join('');
    const body = `<div class="${img ? 'lc-split' : ''}"><div class="lc-copy"><h2>${esc(clean(intro.heading) || 'About the service')}</h2>${rich(intro.text)}${details ? `<div class="lc-details">${details}</div>` : ''}${intro.points?.length ? `<ul class="lc-checks">${intro.points.map((p) => `<li>${esc(clean(p))}</li>`).join('')}</ul>` : ''}</div>${img ? `<figure class="lc-figure">${img}${intro.image_caption ? `<figcaption>${esc(clean(intro.image_caption))}</figcaption>` : ''}</figure>` : ''}</div>`;
    insert(`<section id="about" class="lc-section"><div class="container-page">${body}</div></section>`, 'intro');
  }
  if (edited.has('scope') && enabled('scope') && c.scope?.items?.length) {
    insert(wrap('scope', c.scope.heading || 'What we handle', `<div class="lc-grid">${c.scope.items.map((s) => `<article class="lc-card"><h3>${esc(clean(s.title))}</h3>${rich(s.text)}</article>`).join('')}</div>`, c.scope.intro), 'scope');
  }
  if (edited.has('options') && enabled('options') && c.options?.items?.length) {
    const cards = await Promise.all(c.options.items.map(async (o) => {
      const img = await imageHtml(o.image, o.image_alt || o.title);
      const link = safeHref(o.link);
      return `<article class="lc-card">${img}<h3>${esc(clean(o.title))}</h3>${o.audience ? `<p>${esc(clean(o.audience))}</p>` : ''}${o.timeline ? `<p><strong>${esc(o.timeline)}</strong></p>` : ''}${o.points?.length ? `<ul class="lc-checks">${o.points.map((p) => `<li>${esc(clean(p))}</li>`).join('')}</ul>` : ''}<div class="lc-actions"><a class="lc-link" href="${enquiry}">${esc(clean(o.button) || `Ask about ${o.title}`)}</a>${link ? `<a class="lc-link" href="${esc(link)}">${esc(clean(o.link_label) || 'Read more')}</a>` : ''}</div></article>`;
    }));
    insert(wrap('options', c.options.heading || 'Which option do you need?', `<div class="lc-grid">${cards.join('')}</div>`, c.options.intro), 'options');
  }
  if (edited.has('compare') && enabled('compare') && c.compare?.good?.length) {
    const cmp = c.compare;
    insert(wrap('compare', cmp.heading || 'What we do differently', `<div class="lc-grid"><div class="lc-card">${cmp.bad?.length ? `<h3>${esc(clean(cmp.bad_title) || 'How it usually goes')}</h3><ul class="lc-checks">${cmp.bad.map((x) => `<li>${esc(clean(x))}</li>`).join('')}</ul>` : ''}</div><div class="lc-card lc-dark"><h3>${esc(clean(cmp.good_title) || 'How we do it')}</h3><ul class="lc-checks">${cmp.good!.map((x) => `<li>${esc(clean(x))}</li>`).join('')}</ul></div></div>`.replace('<div class="lc-card"></div>', ''), cmp.intro), 'compare');
  }
  if (edited.has('benefits') && enabled('benefits') && c.benefits?.items?.length) {
    const b = c.benefits;
    const img = await imageHtml(b.image, b.image_alt || b.heading || '');
    const cards = `<div class="lc-grid">${b.items!.map((x) => `<article class="lc-card"><h3>${esc(clean(x.title))}</h3>${rich(x.text)}</article>`).join('')}</div>`;
    insert(wrap('why-us', b.heading || 'Why choose Instacertify', img ? `<div class="lc-split">${cards}<figure class="lc-figure">${img}</figure></div>` : cards), 'benefits');
  }
  const products = edited.has('related') && enabled('related') ? landingProducts(page, c.related) : [];
  if (products.length) {
    const links = products.map((item) => `<li><a href="${esc(item.href || enquiry)}">${esc(clean(item.text))}</a></li>`);
    const note = productNote(page, c.related);
    const ask = c.related?.ask || c.related?.ask_prefix
      ? `<p>${esc(clean(c.related.ask_prefix || 'Product not listed?'))} <a href="${esc(enquiry)}">${esc(clean(c.related.ask || 'Ask us – the check is free'))}</a></p>`
      : '';
    insert(wrap('products', c.related?.heading || 'Related products', `<ul class="lc-grid lc-related">${links.join('')}</ul>${note ? `<p>${esc(clean(note))}</p>` : ''}${ask}`, c.related?.intro), 'related');
  }

  // Video and custom gallery sections on dedicated pages that do not render them themselves.
  if (emc && c.video?.url && !section('video') && enabled('video')) {
    const url = c.video.url;
    const match = url.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/))([\w-]{11})/);
    const href = safeHref(url);
    if (match || href) {
      const media = match
        ? `<div class="lc-video"><iframe src="https://www.youtube-nocookie.com/embed/${esc(match[1])}" title="${esc(c.video.title || c.video.heading || 'Video')}" loading="lazy" allowfullscreen></iframe></div>`
        : `<a class="lc-link" href="${esc(href)}">${esc(c.video.title || 'Watch the video')}</a>`;
      insert(wrap('video', c.video.heading || c.video.title || 'See how it works', media, c.video.text), 'video');
    }
  }
  for (const row of layout) {
    if (row.enabled === false || !['block', 'tiles', 'gallery', 'features', 'cta'].includes(row.type)) continue;
    const id = dedicatedAnchor(row, emc);
    if (section(id)) {
      // Existing dedicated templates render tile text; add any uploaded tile images.
      if (['tiles', 'features'].includes(row.type)) {
        const existing = section(id)!;
        const cards = all(existing, (n) => n.name === 'article');
        const items = row.items ?? [];
        for (let i = 0; i < items.length && i < cards.length; i++) {
          if (items[i].image && !tag(cards[i], 'img')) prepend(cards[i], await imageHtml(items[i].image, items[i].image_alt || items[i].alt || items[i].title || ''));
        }
      }
      continue;
    }
    if (row.type === 'block' || row.type === 'cta') {
      if (!row.heading && !row.text && !row.image) continue;
      const img = await imageHtml(row.image, row.image_alt || row.heading || '');
      const body = `${rich(row.text)}${row.points?.length ? `<ul class="lc-checks">${row.points.map((p) => `<li>${esc(clean(p))}</li>`).join('')}</ul>` : ''}${row.type === 'cta' ? `<a class="lc-button" href="${enquiry}">${esc(clean(row.button) || 'Get my free quote')}</a>` : ''}`;
      insert(`<section id="${esc(id)}" class="lc-section"><div class="container-page"><div class="${img ? 'lc-split' : ''}${row.type === 'cta' ? ' lc-card lc-dark' : ''}"><div>${row.heading ? `<h2>${esc(clean(row.heading))}</h2>` : ''}${body}</div>${img ? `<figure class="lc-figure">${img}${row.image_caption ? `<figcaption>${esc(row.image_caption)}</figcaption>` : ''}</figure>` : ''}</div></div></section>`, row.type, row);
    } else {
      const cards = (await Promise.all((row.items ?? []).map(async (item) => {
        const img = await imageHtml(item.image, item.image_alt || item.alt || item.title || '');
        if (row.type === 'gallery' ? !img : row.type === 'features' ? !item.title : !(item.title || img)) return '';
        const link = safeHref(item.href);
        return `<article class="lc-card">${img}${item.title ? `<h3>${esc(clean(item.title))}</h3>` : ''}${rich(item.text)}${item.caption ? `<p>${esc(clean(item.caption))}</p>` : ''}${link ? `<a class="lc-link" href="${esc(link)}">Learn more</a>` : ''}</article>`;
      }))).filter(Boolean).join('');
      if (cards) insert(wrap(id, row.heading || (row.type === 'gallery' ? 'Photo gallery' : ''), `<div class="lc-grid">${cards}</div>`, row.intro).replace('<h2></h2>', ''), row.type, row);
    }
  }

  // Clearing a list in the editor hides that section, as the editor describes.
  if (edited.has('faqs.items') && !c.faqs?.items?.some((f) => f?.question && f?.answer)) hide(section('faq'));
  if (edited.has('steps.items') && !c.steps?.items?.some((s) => s?.title)) hide(section('how-it-works'));
  if (edited.has('checklist.groups') && !c.checklist?.groups?.some((g) => g?.items?.length)) hide(section('documents'));
  if (edited.has('hero.points') && !h.points?.length) {
    hide(byClass(heroCopy, `${prefix}-benefits`) ?? byClass(heroCopy, `${prefix}-hero-points`));
  }

  if (edited.has('work.hidden') && c.work?.hidden) hide(section('work'));
  if (edited.has('reviews.hidden') && c.reviews?.hidden) hide(section('reviews'));
  if (edited.has('offices.hidden') && c.offices?.hidden) hide(section('offices'));

  // Section order and visibility from Sections & header.
  if (layout.length && (edited.has('layout.visibility') || edited.has('layout.order'))) {
    const controlled = new Set(Object.keys(dedicatedAnchors).map((type) => dedicatedAnchor({ type }, emc)));
    const visible = new Set(layout.filter((r) => r.enabled !== false).map((r) => dedicatedAnchor(r, emc)));
    if (edited.has('layout.visibility')) {
      const changed = e.visibility_changes?.length
        ? new Set(e.visibility_changes.map((type) => dedicatedAnchor({ type }, emc)))
        : null;
      for (const child of root.children ?? []) {
        const id = child.attributes?.id;
        if (id && controlled.has(id) && !visible.has(id) && (!changed || changed.has(id))) hide(child);
      }
    }
    if (edited.has('layout.order')) {
      const children = root.children ?? [];
      const order = layout.map((r) => dedicatedAnchor(r, emc)).filter(Boolean);
      const slots: number[] = [];
      const selected = new Map<string, N>();
      children.forEach((child, i) => {
        const id = child.attributes?.id;
        if (child.type === 1 && id && order.includes(id)) {
          slots.push(i);
          selected.set(id, child);
        }
      });
      const ordered = [...new Set(order)].flatMap((id) => selected.has(id) ? [selected.get(id)!] : []);
      slots.forEach((slot, i) => { children[slot] = ordered[i]; });
    }
  }

  return renderSync(root);
}
