import { renderSync } from 'ultrahtml';
import { getSite } from './content';
import { responsive } from './images';
import { localLandingImages } from './landingLocalImages';
import { safeHref } from './safeHref';
import { displayText, plainText } from './unifiedLanding';
import { cleanLandingClaims } from './landingClaims';
import { correctCopy, prepareCorrections } from './landingCorrections';
import { categoryReplacer } from './landingDedicatedEdits';
import { landingSourcePath } from './landingTemplates';
import { un38Chemistries, type UnChemistry } from './un38Landing';
import { un38Classification, un38Shipments } from './un38Shipping';
import {
  applyLateEdits, beforeNode, byId, classes, dec, elements, esc, findNode, fragment, has, keyOf,
  landingTopic, removeNode, textOf, type N,
} from './landingVisuals';
import type { LandingPageRecord } from './types';

export const TESTING_FEES = {
  heading: 'Understanding laboratory testing fees',
  intro: 'If your product needs laboratory testing, we’ll send you a written testing quote before any testing begins.',
  lab_title: 'Lab fees',
  lab_text: 'The charge from the independent partner laboratory that carries out your tests. It depends on the tests, standards and number of samples.',
  quote_title: 'Your testing quote',
  quote_text: 'A written quote for the tests agreed for your product.',
  note: 'This quote covers only the testing listed in it. Government fees, certification fees and other services are not included. Testing starts after you approve the written quote.',
  call_button: 'Call us',
  enquire_button: 'Request a testing quote',
};

const SERVICE_INFO: [RegExp, string][] = [
  [/un.?38.?3/i, 'UN 38.3 testing checks whether lithium and sodium-ion cells and batteries can withstand the conditions of transport. We help you identify the applicable tests, arrange them with an independent partner laboratory and review the test summary.'],
  [/lm.?79/i, 'LM-79 testing measures the light output, colour, distribution and electrical performance of LED lamps and luminaires. We arrange the measurements with an independent partner laboratory and help you understand the report.'],
  [/ingress|ip.?testing/i, 'Ingress protection testing shows how well a product enclosure protects against solid objects, dust and water. We arrange the tests with an independent partner laboratory and help you understand the resulting IP rating.'],
  [/emi|emc/i, 'EMI/EMC testing checks the electromagnetic interference your product produces and whether it continues to work when exposed to interference. We arrange testing with independent partner laboratories and help you understand your report.'],
  [/msds|sds|safety.data/i, 'A safety data sheet (SDS), also called an MSDS, explains a product’s hazards and how to handle, store and transport it safely. We prepare and review 16-section safety data sheets for your product and the countries where you supply it.'],
  [/lmpc/i, 'LMPC registration is required under the Legal Metrology (Packaged Commodities) Rules for manufacturers, packers and importers of pre-packaged goods. We help you prepare your registration and check the information printed on your product labels.'],
  [/wpc/i, 'Wireless products sold or imported into India may need Wireless Planning and Coordination (WPC) approval. We review your device and its RF test reports and help you prepare the appropriate declaration.'],
  [/food.packaging|migration/i, 'Migration testing measures the substances that can move from packaging into food. We arrange testing with independent partner laboratories according to the requirements of the market where your packaging will be used.'],
  [/nutrition/i, 'Nutritional value testing measures the nutrients in your food so you can prepare an accurate nutrition label. We coordinate sample testing with independent partner laboratories and help you understand the results.'],
  [/bis/i, 'BIS certification shows that a product meets the applicable Indian Standard. We help you identify the requirements for your product, prepare documents and coordinate testing before the Bureau of Indian Standards makes its decision.'],
  [/epr/i, 'Extended Producer Responsibility (EPR) makes producers, importers and brand owners responsible for managing waste from their products and packaging. We help you understand your obligations and prepare your registration.'],
  [/imei/i, 'An IMEI is a unique number that identifies a mobile device on a cellular network. We help manufacturers and importers understand the requirements for registering the IMEI numbers of their devices in India.'],
  [/iso/i, 'ISO certification assesses your organisation’s management system against an international standard. We help your team prepare its processes and documents for an audit by an independent certification body.'],
  [/legal.metrology/i, 'Legal Metrology rules govern packaged commodities and weighing and measuring instruments. We help you understand which registration or approval applies to your business and prepare the required documents.'],
  [/g.?mark/i, 'The G-Mark shows that a product conforms to the applicable Gulf technical regulations. We help you identify the requirements for your product and coordinate the testing and documents needed for certification.'],
  [/saber/i, 'SABER is Saudi Arabia’s online system for checking that imported products meet its conformity requirements. We help you prepare product information and coordinate the certificates needed before shipping.'],
  [/soncap/i, 'SONCAP is Nigeria’s conformity assessment programme for regulated imported products. We help you understand the requirements and prepare the documents and tests needed before your goods are shipped.'],
];

function walk(n: N | undefined, fn: (n: N) => void) {
  if (!n) return;
  fn(n);
  for (const c of [...(n.children ?? [])]) walk(c, fn);
}
function all(n: N | undefined, test: (n: N) => boolean): N[] {
  const out: N[] = [];
  walk(n, (x) => { if (x.type === 1 && test(x)) out.push(x); });
  return out;
}
const attr = (n: N, a: string) => n.attributes?.[a] !== undefined;
const cls = (n: N | undefined, c: string) => !!n && has(n, c);
const byClass = (n: N | undefined, c: string) => findNode(n, (x) => has(x, c));
function inside(n: N | undefined, test: (p: N) => boolean): boolean {
  let p = n;
  const seen = new Set<N>();
  while (p && !seen.has(p)) {
    seen.add(p);
    if (test(p)) return true;
    p = p.parent;
  }
  return false;
}
const isLead = (n: N) => n.type === 1 && (n.name === 'form' && (attr(n, 'data-lead-form') || attr(n, 'data-landing-form')));
const inLead = (n: N) => inside(n, isLead);
function append(p: N, nodes: N[]) {
  p.children ??= [];
  for (const n of nodes) { n.parent = p; p.children.push(n); }
}
function replace(old: N, nodes: N[]) {
  const p = old.parent;
  if (!p?.children) return;
  const at = p.children.indexOf(old);
  if (at < 0) return;
  nodes.forEach((n) => { n.parent = p; });
  p.children.splice(at, 1, ...nodes);
}
function setContent(n: N, html: string) { n.children = fragment(html, n); }
function setText(n: N | undefined, text: string) { if (n) setContent(n, esc(text)); }
function addClass(n: N, c: string) {
  if (!has(n, c)) n.attributes.class = [...classes(n), c].join(' ');
}
function dropClass(n: N, ...cs: string[]) {
  n.attributes.class = classes(n).filter((c) => !cs.includes(c)).join(' ');
}
function inner(n: N): string {
  return renderSync({ type: 0, attributes: {}, children: n.children ?? [] } as Parameters<typeof renderSync>[0]);
}
function reveal(n: N) {
  if (n.attributes?.['data-landing-hidden'] !== undefined) return;
  delete n.attributes.hidden;
  delete n.attributes['aria-labelledby'];
  if (n.attributes.role === 'tabpanel') delete n.attributes.role;
}
function cardify(n: N) {
  reveal(n);
  n.name = 'article';
  n.attributes.class = 'li-card';
  delete n.attributes['aria-live'];
  delete n.attributes.tabindex;
  for (const a of Object.keys(n.attributes)) {
    if (/^data-(ip-|un-|ul-|ms-|lm-|wp-|ec-)/.test(a)) delete n.attributes[a];
  }
  walk(n, (x) => {
    if (x.type !== 1) return;
    if (has(x, 'ec-waves')) removeNode(x);
  });
}
function grid(nodes: N[], columns = 3): N {
  const g = fragment(`<div class="li-grid li-cols-${columns}"></div>`)[0];
  append(g, nodes);
  return g;
}
function disclosure(label: string, nodes: N[]): N {
  const d = fragment(`<details class="li-more"><summary>${esc(label)}</summary><div class="li-more-body"></div></details>`)[0];
  const body = elements(d).find((x) => has(x, 'li-more-body'))!;
  append(body, nodes);
  return d;
}
function limitedGrid(nodes: N[], limit: number, label: string, columns = 3): N[] {
  if (nodes.length <= limit + 1) return [grid(nodes, columns)];
  return [
    grid(nodes.slice(0, limit), columns),
    disclosure(`${label} (${nodes.length - limit})`, [grid(nodes.slice(limit), columns)]),
  ];
}
function expand(section: N) {
  const d = findNode(section, (n) => has(n, 'ls-section-details'));
  if (!d) return;
  const body = elements(d).find((n) => has(n, 'ls-details-body'));
  if (body) replace(d, [...(body.children ?? [])]);
  dropClass(section, 'ls-collapsed');
  for (const h of all(section, (n) => has(n, 'ls-duplicate-heading'))) dropClass(h, 'ls-duplicate-heading');
}
function expandInner(section: N, test: (n: N) => boolean) {
  for (const d of all(section, (n) => has(n, 'ls-inner-details'))) {
    if (!findNode(d, test)) continue;
    const body = elements(d).find((n) => has(n, 'ls-details-body'));
    if (body) replace(d, [...(body.children ?? [])]);
  }
  for (const h of all(section, (n) => has(n, 'ls-duplicate-heading'))) {
    if (!inside(h, (p) => p.name === 'details')) dropClass(h, 'ls-duplicate-heading');
  }
}

export function serviceDescription(page: LandingPageRecord): string {
  const e = page.content?.experience;
  const source = e?.duplicate?.category || `${page.path} ${landingSourcePath(page)}`;
  const found = SERVICE_INFO.find(([re]) => re.test(source));
  if (found) return found[1];
  const name = page.content?.hero?.headline || 'your product requirements';
  return `Instacertify helps you understand the requirements for ${name}. Tell us about your product and we’ll explain the applicable tests, documents and next steps.`;
}

/** Turn interactive landing-page selectors into readable information and direct contact options. */
export async function makeLandingInformative(root: N, page: LandingPageRecord) {
  const c = page.content ?? {};
  const e = c.experience ?? {};
  const site = await getSite();
  const rules = prepareCorrections(e.corrections);
  const replaceCategory = categoryReplacer(page) ?? ((s: string) => s);
  let scope = '';
  const clean = (value: unknown): string => {
    let s = plainText(String(value ?? ''));
    s = cleanLandingClaims(displayText(replaceCategory(s), !!c.finder?.enabled));
    if (rules.length) s = correctCopy(s, rules, scope);
    return s;
  };
  const t = (value: unknown) => esc(clean(value));
  const list = (values?: unknown[]) => values?.length
    ? `<ul class="li-list">${values.filter(Boolean).map((v) => `<li>${t(typeof v === 'object' ? (v as { text?: string }).text ?? '' : v)}</li>`).join('')}</ul>`
    : '';
  const card = (title: unknown, body: unknown = '', extra = '', badge = '') =>
    `<article class="li-card">${badge ? `<span class="li-badge">${t(badge)}</span>` : ''}<h3>${t(title)}</h3>${body ? `<p>${t(body)}</p>` : ''}${extra}</article>`;

  const hero = elements(root).find((n) => keyOf(n) === 'landing-hero')
    ?? elements(root).find((n) => !!findNode(n, (x) => x.name === 'h1'));
  if (!hero) return;
  hero.attributes['data-landing-informative'] = '';
  const originalNodes = new Set<N>();
  walk(root, (n) => originalNodes.add(n));
  const dedicated = classes(hero).some((x) => /^(ec|ms|lm|wp)-hero$/.test(x));
  const visible = (n?: N) => !!n && !inside(n, (p) => p.attributes?.['data-landing-hidden'] !== undefined);
  const quoteNode = ['quote', 'closing', 'emc-enquiry'].find((id) => visible(byId(root, id)) && byId(root, id));
  const quote = quoteNode ? `#${quoteNode}` : '/contact';
  const phone = site.contact.phone || site.contact.phoneE164;
  const tel = `tel:${site.contact.phoneE164}`;
  const h1 = findNode(hero, (n) => n.name === 'h1');
  const serviceName = textOf(h1) || c.hero?.headline || 'your product';
  const wa = `https://wa.me/${site.contact.whatsapp}?text=${encodeURIComponent(`Hi Instacertify, I need help with ${e.duplicate?.category || serviceName}.`)}`;
  const call = (label?: string) => `<a class="li-button li-secondary" href="${esc(tel)}" data-track="call">${esc(label || 'Call')} ${esc(phone)}</a>`;
  const enquire = (label = 'Send an enquiry') => `<a class="li-button li-primary" href="${quote}" data-track="quote">${esc(label)}</a>`;
  const whatsapp = () => e.hide_whatsapp ? '' : `<a class="li-link" href="${esc(wa)}" target="_blank" rel="noopener" data-track="whatsapp">${esc(e.whatsapp && (!dedicated || e.edited_fields?.includes('experience.whatsapp')) ? clean(e.whatsapp) : 'WhatsApp us')}</a>`;
  const actions = (label = 'Send an enquiry') => `<div class="li-actions">${enquire(label)}${call()}${whatsapp()}</div>`;
  const ask = (title: string) => `<a class="li-link" href="${quote}" data-ul-enquire="${t(title)}" data-li-enquire="${t(title)}">Ask about this<span class="sr-only">: ${t(title)}</span> <span aria-hidden="true">→</span></a>`;

  const json = (id: string): any => {
    const n = byId(root, id);
    if (!n) return {};
    try { return JSON.parse((n.children ?? []).map((x) => x.value ?? '').join('')); } catch { return {}; }
  };
  const ul = json('ul-data');
  const ec = json('ec-data');
  const ms = json('ms-data');
  const lm = json('lm-data');
  const wp = json('wp-data');

  const corrected = (text: string, id: string) => rules.some((r) => (!r.scope || r.scope === id) && r.replacement === text);
  const section = (id: string) => {
    const n = elements(root).find((x) => keyOf(x) === id) ?? byId(root, id);
    if (n) scope = id;
    return n;
  };

  /** Replace a section's body while keeping its heading, identifiers and any administrator images. */
  const rebuild = (s: N, heading: string, intro: string, body: string, customIntro = false) => {
    const id = keyOf(s) ?? '';
    expand(s);
    const oldHeading = findNode(s, (n) => n.name === 'h2');
    const headingText = oldHeading ? textOf(oldHeading) : '';
    const layoutHeading = (c.layout ?? []).find((r) => {
      const map: Record<string, string> = { planner: 'compliance-planner', explorer: 'service-explorer', finder: 'bis-fees', checklist: 'documents' };
      return map[r.type] === id;
    })?.heading?.trim();
    const dedicatedHeading = dedicated && e.edited_fields?.some((f) => f === `${id}.heading`);
    const keepHeading = !!headingText && (
      !!layoutHeading || !!dedicatedHeading || corrected(headingText, id)
      || !!findNode(s, (n) => n === oldHeading && attr(n, 'data-landing-corrected'))
      || customHeading(id)
    );
    const oldContainer = elements(s).find((n) => has(n, 'container-page'))
      ?? findNode(s, (n) => has(n, 'container-page'));
    const oldIntro = oldHeading?.parent
      ? elements(oldHeading.parent).find((n) => n.name === 'p' && !classes(n).some((x) => /eyebrow|kicker/.test(x)))
      : undefined;
    const introText = oldIntro && (customIntro || corrected(oldIntro ? textOf(oldIntro) : '', id)) ? textOf(oldIntro) : intro;

    const title = keepHeading ? headingText : heading;
    const headingId = oldHeading?.attributes.id;
    const container = fragment(`<div class="container-page li-content"><div class="li-heading"><h2${headingId ? ` id="${esc(headingId)}"` : ''}>${esc(keepHeading ? title : clean(title))}</h2>${introText ? `<p>${esc(introText === intro ? clean(intro) : introText)}</p>` : ''}</div>${body}</div>`)[0];

    // Preserve images and anchors that were part of the original section.
    const preservedIds = new Set(all(container, (n) => !!n.attributes.id).map((n) => n.attributes.id));
    const oldImages = all(s, (n) => n.name === 'img');
    for (const image of oldImages) {
      const figure = fragment('<figure class="li-extra-image"></figure>')[0];
      append(figure, [image]);
      append(container, [figure]);
    }
    const anchors: N[] = [];
    for (const n of all(s, (x) => x !== s && !!x.attributes?.id)) {
      const old = n.attributes.id;
      if (preservedIds.has(old)) continue;
      // Form-control identifiers are not useful destinations.
      if (['input', 'select', 'textarea', 'label', 'button'].includes(n.name ?? '')) continue;
      anchors.push(...fragment(`<span id="${esc(old)}" aria-hidden="true"></span>`));
      preservedIds.add(old);
    }
    const scripts = all(s, (n) => n.name === 'script' && n.attributes.type !== 'application/json');
    s.children = [];
    append(s, [...anchors, container, ...scripts]);
    addClass(s, 'li-section');
    dropClass(s, 'ul-decorated');
    if (headingId) s.attributes['aria-labelledby'] = headingId;
    else delete s.attributes['aria-labelledby'];
    return container;
  };

  function customHeading(id: string): boolean {
    const interactive = (e.interactive ?? {}) as Record<string, any>;
    if (id === 'compliance-planner') return !!e.planner?.heading;
    if (id === 'service-explorer') {
      return !!(e.ip?.ratings_heading || e.lm79?.ratings_heading || e.un38?.heading || e.explorer?.heading);
    }
    if (id === 'un-shipping') return !!e.un38?.shipping_heading;
    if (id === 'un-summary') return !!e.un38?.summary_heading;
    if (id === 'bis-fees') return !!c.finder?.heading;
    for (const group of Object.values(interactive)) {
      if (!group || typeof group !== 'object') continue;
      for (const [key, value] of Object.entries(group)) {
        if (typeof value !== 'string' || !value.trim()) continue;
        const s = byId(root, id);
        const h = s && findNode(s, (n) => n.name === 'h2');
        if (/heading|title/.test(key) && h && textOf(h) === plainText(value)) return true;
      }
    }
    return false;
  }

  // Hero: give visitors a direct way to call or enquire.
  scope = 'landing-hero';
  const heroCopy = findNode(hero, (n) => classes(n).some((x) => /^(ul|ec|ms|lm|wp|lx)-hero-copy$/.test(x)))
    ?? h1?.parent;
  if (heroCopy) {
    for (const n of all(heroCopy, (x) =>
      classes(x).some((k) => ['ul-hero-search-wrap', 'ec-hero-search', 'ec-quick', 'wp-hero-connect', 'lm-quick', 'ip-hero-links'].includes(k)))) {
      removeNode(n);
    }
    for (const n of elements(heroCopy)) {
      if (classes(n).some((k) => ['ul-actions', 'ms-actions', 'lm-hero-actions', 'wp-hero-actions'].includes(k))) removeNode(n);
    }
    const cta = c.hero?.cta?.trim();
    const customCta = cta && (!dedicated || e.edited_fields?.includes('hero.cta'));
    const feeHidden = !!e.testing_fees?.hidden || !!e.hidden_sections?.includes('testing-fees');
    const block = fragment(`<div class="li-hero-actions">${actions(customCta ? clean(cta) : 'Send an enquiry')}</div>`)[0];
    const lead = elements(heroCopy).find((n) => classes(n).some((k) => /^(ul|ec|ms|lm|wp)-lead$/.test(k)))
      ?? elements(heroCopy).find((n) => n.name === 'p' && h1 && heroCopy.children!.indexOf(n) > heroCopy.children!.indexOf(h1));
    if (lead) {
      const at = heroCopy.children!.indexOf(lead);
      block.parent = heroCopy;
      heroCopy.children!.splice(at + 1, 0, block);
    } else append(heroCopy, [block]);

    // Remove repeated fee statements from the hero.
    const price = findNode(heroCopy, (n) => has(n, 'ul-hero-note'));
    if (price && !feeHidden && /lab|testing|our fee/i.test(textOf(price)) && !corrected(textOf(price), 'landing-hero')) removeNode(price);
    const points = findNode(heroCopy, (n) => has(n, 'ul-hero-points'));
    if (points && !feeHidden) {
      for (const item of elements(points)) {
        if (/^Lab charge and our fee shown separately/i.test(textOf(item)) && !corrected(textOf(item), 'landing-hero')) removeNode(item);
      }
    }
  }


  // Shared unified design.
  {
    const s = section('compliance-planner');
    if (s && byClass(s, 'ul-guide') && Array.isArray(ul.routes)) {
      const specialized = !!byId(root, 'environmental-tests') || !!byId(root, 'un-shipping');
      const routes = ul.routes as any[];
      const cards = routes.map((r) => {
        const link = safeHref(r.link);
        return card(r.title, r.description,
          `${r.standards ? `<p class="li-meta">${t(r.standards)}</p>` : ''}${list(r.points)}${link ? `<a class="li-link" href="${esc(link)}">Read more <span aria-hidden="true">→</span></a>` : ask(r.title)}`);
      });
      const intro = e.planner?.intro || 'Read about the requirements below to understand how this service applies to your product. Call us if you would like help with your specific situation.';
      const advice = (title: string, items?: { label: string; text?: string }[]) => items?.length
        ? `<h3 class="li-subhead">${t(title)}</h3><div class="li-grid li-cols-${Math.min(3, items.length)}">${items.map((item) => card(item.label, item.text)).join('')}</div>`
        : '';
      const additional = advice(e.planner?.role_label && !/\?$/.test(e.planner.role_label) ? e.planner.role_label : 'Information for different businesses', e.planner?.roles)
        + advice(e.planner?.stage_label && !/\?$/.test(e.planner.stage_label) ? e.planner.stage_label : 'Getting started with this service', e.planner?.stages);
      const container = rebuild(s, e.duplicate?.category ? `About ${e.duplicate.category}` : `What ${ul.name || 'this service'} covers`,
        intro, `<div class="li-grid li-cols-${Math.min(3, Math.max(1, cards.length))}">${cards.join('')}</div>${additional}${e.planner?.note ? `<p class="li-note">${t(e.planner.note)}</p>` : ''}${actions(e.planner?.button ? clean(e.planner.button) : 'Send an enquiry')}`, !!e.planner?.intro);
      if (specialized && !e.planner && !e.expanded_sections?.includes('compliance-planner') && !rules.some((r) => r.scope === 'compliance-planner')) {
        // The specialised testing sections already explain the main service.
        const children = [...(container.children ?? [])];
        const d = disclosure('More about the services we offer', children);
        container.children = [];
        append(container, [d]);
      }
    } else if (s && attr(s, 'data-lx-planner')) {
      rebuild(s, 'How we can help', serviceDescription(page),
        `<div class="li-grid li-cols-3">${card('Understand the requirements', 'Tell us about your product and the market where you plan to sell it. We’ll explain which requirements apply.')}${card('Prepare your documents', 'Share the documents and reports you already have. We’ll tell you what else is needed.')}${card('Arrange testing when needed', 'If your product needs testing, we’ll send a written quote for the laboratory tests required.')}</div>${actions()}`);
    }
  }

  for (const id of ['service-explorer', 'ip-custom-explorer']) {
    const s = section(id);
    if (!s) continue;
    const explorer = byClass(s, 'ul-explorer');
    if (explorer) {
      expand(s);
      const items = (ul.explorer ?? []) as any[];
      const panels = all(explorer, (n) => attr(n, 'data-ul-explore-panel'));
      const cards = panels.map((p, i) => {
        const item = items[Number(p.attributes['data-ul-explore-panel'])] ?? items[i];
        const label = findNode(p, (n) => has(n, 'ul-select-check'));
        removeNode(label);
        const badge = findNode(p, (n) => has(n, 'ul-detail-badge'));
        if (badge) {
          if (/^\d+$/.test(textOf(badge))) removeNode(badge);
          else badge.attributes.class = 'li-badge';
        }
        for (const u of all(p, (n) => has(n, 'ul-checks'))) u.attributes.class = 'li-list';
        cardify(p);
        if (item?.title) append(p, fragment(ask(item.title)));
        return p;
      });
      replace(explorer, cards.length ? limitedGrid(cards, 6, 'Read about more topics') : []);
      for (const tool of all(s, (n) => has(n, 'ul-tool'))) {
        let explanation = '';
        if (findNode(tool, (n) => attr(n, 'data-ul-imei'))) {
          explanation = `<h3>How an IMEI is structured</h3><p>A standard IMEI has 15 digits: eight digits for the device type allocation code, six digits for the serial number and one check digit. The format alone does not confirm that a device is registered.</p>`;
        } else if (findNode(tool, (n) => attr(n, 'data-ul-nutrient'))) {
          explanation = `<h3>Understanding values per serving</h3><p>A value per serving is calculated by multiplying the value per 100 g or 100 ml by the serving size and dividing by 100. Use laboratory results for your final nutrition label.</p>`;
        } else if (findNode(tool, (n) => attr(n, 'data-ul-shipping'))) {
          explanation = `<h3>Prepare before your shipping date</h3><p>Tell us when you plan to ship. We’ll explain which documents to prepare and how much time to allow.</p>`;
        } else if (findNode(tool, (n) => attr(n, 'data-ul-epr-grid'))) {
          explanation = `<h3>Keep a record of annual quantities</h3><p>When you contact us, share the approximate annual quantities for each type of product or packaging your business handles.</p>`;
        } else if (has(tool, 'ul-ip-tool')) {
          explanation = `<h3>Understanding an IP rating</h3><p>The first digit describes protection against solid objects and dust. The second describes protection against water. Protection against immersion does not automatically mean protection against water jets.</p>`;
        }
        if (explanation) replace(tool, fragment(`<div class="li-info">${explanation}</div>`));
        else removeNode(tool);
      }
      for (const n of all(s, (x) => has(x, 'ul-selection') || has(x, 'ec-waves'))) removeNode(n);
      const container = findNode(s, (n) => has(n, 'container-page'));
      const heading = container && findNode(container, (n) => has(n, 'ul-heading'));
      const intro = heading && elements(heading).find((n) => n.name === 'p');
      if (intro && !e.explorer?.intro && !corrected(textOf(intro), id)) {
        const current = textOf(intro);
        if (/\b(select|choose|click|add|enter|explore)\b/i.test(current)) {
          setText(intro, 'Learn what this service covers and which requirements may apply to your product.');
        }
      }
      if (container) {
        addClass(container, 'li-content');
        append(container, fragment(actions(e.explorer?.button ? clean(e.explorer.button) : 'Send an enquiry')));
      }
      addClass(s, 'li-section');
      dropClass(s, 'ul-decorated');
    }
  }

  // Specialised testing pages.
  {
    const s = section('service-explorer');
    if (s && findNode(s, (n) => attr(n, 'data-ip-panel'))) {
      const lighting = attr(s, 'data-lm-section');
      const panels = all(s, (n) => attr(n, 'data-ip-panel'));
      const chart = findNode(s, (n) => has(n, 'ip-chart'));
      const cards = panels.map((p) => {
        removeNode(findNode(p, (n) => has(n, 'ip-detail-actions')));
        const conditions = elements(p);
        const h4 = conditions.find((n) => n.name === 'h4');
        if (h4) {
          const idx = p.children!.indexOf(h4);
          const next = p.children!.slice(idx + 1).find((n) => n.type === 1);
          if (next?.name === 'ul') {
            p.children = p.children!.filter((n) => n !== next);
            const d = disclosure(textOf(h4), [next]);
            replace(h4, [d]);
          }
        }
        for (const u of all(p, (n) => has(n, 'ul-checks'))) u.attributes.class = 'li-list';
        cardify(p);
        return p;
      });
      const container = rebuild(s,
        lighting ? 'What LM-79 lighting testing measures' : 'Understanding IP ratings',
        lighting
          ? 'LM-79 testing measures how much light a product produces, its colour and how efficiently it uses electricity.'
          : 'An IP code has two digits. The first describes protection against solid objects and dust, and the second describes protection against water.',
        '', !!(lighting ? e.lm79?.ratings_intro : e.ip?.ratings_intro));
      append(container, limitedGrid(cards, 6, lighting ? 'Read about more measurements' : 'Read about more IP ratings'));
      if (chart) {
        chart.attributes.class = 'li-chart';
        append(container, [chart]);
      }
      if (lighting && !e.lm79?.hide_calculator) {
        append(container, fragment('<div class="li-info"><h3>Understanding luminous efficacy</h3><p>Luminous efficacy is the light output in lumens divided by the electrical power in watts. For example, 12,000 lumens at 100 watts equals 120 lumens per watt. The laboratory measures the actual values during testing.</p></div>'));
      }
      append(container, fragment(actions('Request a testing quote')));
    } else if (s && attr(s, 'data-un-tests')) {
      const panels = all(s, (n) => attr(n, 'data-un-detail'));
      const cards = panels.map((p) => {
        removeNode(findNode(p, (n) => has(n, 'un-detail-status')));
        cardify(p);
        return p;
      });
      const container = rebuild(s, 'The eight UN 38.3 battery tests',
        'UN 38.3 testing simulates the conditions batteries experience during transport. The applicable tests depend on the battery chemistry and whether you ship cells or complete battery packs.',
        '', !!e.un38?.intro);
      append(container, limitedGrid(cards, 4, 'Read about the remaining tests', 4));
      append(container, fragment(`<div class="li-info"><h3>Which batteries are covered?</h3><p>UN 38.3 covers lithium-ion, lithium metal and sodium-ion cells and batteries. Impact or crush testing applies to cells, while overcharge testing applies to rechargeable batteries. The partner laboratory confirms the tests and any exceptions for your design.</p></div>`));
      append(container, fragment(actions('Request a testing quote')));
    }
  }

  {
    const s = section('environmental-tests');
    if (s) {
      expand(s);
      const headings = all(s, (n) => n.name === 'h2');
      const otherHeading = headings[headings.length - 1];
      const otherIntro = otherHeading?.parent && elements(otherHeading.parent).find((n) => n.name === 'p' && !has(n, 'ul-kicker'));
      const envs = all(s, (n) => attr(n, 'data-ip-env-panel'));
      const tests = all(s, (n) => attr(n, 'data-ip-test'));
      const lighting = attr(s, 'data-lm-section');
      const envCards = envs.map((p) => {
        removeNode(findNode(p, (n) => has(n, 'ul-actions')));
        const label = findNode(p, (n) => has(n, 'ip-env-label'));
        if (label) { label.name = 'h3'; label.attributes.class = ''; }
        const rating = findNode(p, (n) => has(n, 'ip-env-rating'));
        if (rating) rating.attributes.class = 'li-badge';
        for (const h of all(p, (n) => n.name === 'h3' && n !== label)) h.name = 'h4';
        for (const u of all(p, (n) => has(n, 'ul-checks'))) u.attributes.class = 'li-list';
        cardify(p);
        return p;
      });
      const testCards = tests.map((p) => {
        const action = findNode(p, (n) => has(n, 'ip-test-actions'));
        if (action) {
          for (const b of all(action, (n) => n.name === 'button')) removeNode(b);
          if (!elements(action).length) removeNode(action);
        }
        for (const u of all(p, (n) => has(n, 'ul-checks'))) u.attributes.class = 'li-list';
        cardify(p);
        return p;
      });
      const title = otherHeading ? textOf(otherHeading) : 'Other environmental, safety and performance tests';
      const intro = otherIntro ? textOf(otherIntro) : 'We coordinate additional tests with independent partner laboratories.';
      const container = rebuild(s, title, intro, '', false);
      const h = findNode(container, (n) => n.name === 'h2');
      setText(h, title);
      const p = h?.parent && elements(h.parent).find((n) => n.name === 'p');
      setText(p, intro);
      append(container, limitedGrid(testCards, 6, 'Read about more tests'));
      if (envCards.length) {
        const envTitle = lighting ? (e.lm79?.environments_heading || 'Testing for different lighting products') : (e.ip?.environments_heading || 'Testing for different working environments');
        append(container, [disclosure(envTitle, limitedGrid(envCards, 30, 'More examples'))]);
      }
      append(container, fragment(`<p class="li-note">Test availability and the laboratory’s accredited scope are confirmed for each product and standard before booking.</p>${actions('Request a testing quote')}`));
    }
  }

  {
    const s = section('un-shipping');
    if (s) {
      const rows = un38Chemistries.flatMap((chem) => un38Shipments.filter((x) => x.id !== 'powerbank').map((ship) => {
        const x = un38Classification(chem.id as UnChemistry, ship.id);
        return `<tr><th scope="row">${esc(chem.title)}</th><td>${esc(ship.title)}</td><td>${esc(x.un)}</td><td>${esc(x.pi)}</td></tr>`;
      })).join('');
      rebuild(s, 'UN numbers for battery shipments',
        'The shipping classification depends on the battery chemistry and whether the battery travels on its own or with equipment.',
        `<div class="li-table-wrap" tabindex="0" role="region" aria-label="Battery shipping classifications"><table class="li-table"><thead><tr><th scope="col">Battery</th><th scope="col">Shipment</th><th scope="col">UN number</th><th scope="col">Air packing instruction</th></tr></thead><tbody>${rows}</tbody></table></div>
        <div class="li-grid li-cols-2 li-after">${card('Battery energy and lithium content', 'Battery energy in watt-hours equals voltage multiplied by capacity in ampere-hours. For lithium metal batteries, check the lithium content on the datasheet. Power banks are classified as batteries shipped on their own.')}${card('Transport requirements', 'Air, sea and road transport have different packaging, marking and documentation requirements. Confirm the final classification with your carrier before shipping.')}</div>
        <p class="li-note">Vehicles, damaged or defective batteries, waste batteries and prototypes have additional requirements.</p>${actions('Ask about your shipment')}`, !!e.un38?.shipping_intro);
    }
  }
  {
    const s = section('un-summary');
    if (s) {
      const summary = byClass(s, 'un-summary-list');
      const changes = all(s, (n) => attr(n, 'data-un-change-result'));
      const options = all(s, (n) => has(n, 'un-change'));
      const links = byClass(s, 'un-links');
      const summaryItems = summary ? elements(summary).map((li) => {
        const input = findNode(li, (n) => n.name === 'input');
        removeNode(input);
        return `<li>${inner(li)}</li>`;
      }).join('') : '';
      const changeCards = changes.map((ch, i) => {
        const title = options[i] ? textOf(options[i]) : textOf(findNode(ch, (n) => n.name === 'h4'));
        const p = findNode(ch, (n) => n.name === 'p');
        return `<article class="li-card"><h3 class="li-compact-heading">${esc(title)}</h3><p>${esc(textOf(p))}</p></article>`;
      }).join('');
      rebuild(s, 'What a UN 38.3 test summary contains',
        'If you already have a report from your supplier, compare its test summary with the information below and check whether your battery design has changed.',
        `<ul class="li-doc-list li-doc-two">${summaryItems}</ul><details class="li-more"><summary>When a battery may need retesting</summary><div class="li-more-body"><div class="li-grid li-cols-3">${changeCards}</div></div></details>${links ? `<div class="li-actions">${inner(links)}</div>` : ''}${actions('Ask us to review your report')}`, !!e.un38?.summary_intro);
    }
  }

  // BIS: explain the fees without requiring visitors to submit personal details.
  {
    const s = section('bis-fees');
    if (s && findNode(s, (n) => attr(n, 'data-finder')) || (s && attr(s, 'data-finder'))) {
      rebuild(s!, 'Understanding BIS certification costs',
        'BIS certification can involve government fees and, where required, laboratory testing. The amounts depend on your product, the applicable standard and your business.',
        `<div class="li-grid li-cols-2">${card('BIS government fees', 'BIS publishes its own fees for applications, licences and marking. Concessions may apply to eligible businesses. We can explain which government fees apply to your product.')}${card('Laboratory testing', 'If your product needs testing, your testing quote shows the laboratory fees. This quote covers testing only.')}</div>${actions('Ask about your product')}`, !!c.finder?.intro && !/\bsearch\b/i.test(c.finder.intro));
      delete s!.attributes['data-finder'];
      delete s!.attributes['data-config'];
    }
  }

  // Dedicated designs.
  {
    const s = section('emc-test-finder');
    if (s) {
      const products = (ec.products ?? []) as any[];
      const markets = Object.entries(ec.markets ?? {}).filter(([k]) => k !== 'unsure').map(([, v]) => v as any);
      const productCards = products.map((p) => card(p.label || p.short, p.examples,
        `${p.standards?.length ? `<p class="li-meta">${t((p.standards as string[]).join(' · '))}</p>` : ''}${p.note ? `<p>${t(p.note)}</p>` : ''}`));
      const first = productCards.slice(0, 6).join('');
      const rest = productCards.slice(6).join('');
      rebuild(s, 'EMI/EMC testing for your products',
        'The tests and standards depend on the type of product, how it is powered and where it will be sold. We’ll help you understand which tests apply.',
        `<div class="li-grid li-cols-3">${first}</div>${rest ? `<details class="li-more"><summary>Read about more product categories (${productCards.length - 6})</summary><div class="li-more-body"><div class="li-grid li-cols-3">${rest}</div></div></details>` : ''}
        ${markets.length ? `<h3 class="li-subhead">Requirements in different markets</h3><div class="li-grid li-cols-3">${markets.map((m) => card(m.label, m.note)).join('')}</div>` : ''}${actions('Request a testing quote')}`);
    }
  }
  {
    const s = section('emc-standards');
    if (s) {
      // The preceding section already lists product standards; keep the test explanations.
      const finder = byId(root, 'emc-test-finder');
      const tests = all(s, (n) => attr(n, 'data-directory-test'));
      const directory = all(s, (n) => attr(n, 'data-directory-product'));
      const testCards = tests.map((p) => {
        for (const b of all(p, (n) => n.name === 'button')) removeNode(b);
        cardify(p);
        return p;
      });
      const dirCards = directory.map((d) => {
        const summary = findNode(d, (n) => n.name === 'summary');
        const body = byClass(d, 'ec-directory-body');
        if (body) for (const a of all(body, (n) => attr(n, 'data-pick-product'))) removeNode(a);
        return fragment(`<article class="li-card"><h3>${summary ? esc(textOf(summary)) : ''}</h3>${body ? inner(body) : ''}</article>`)[0];
      });
      const container = rebuild(s, 'Emission, immunity, harmonics and flicker tests',
        'EMI testing measures the interference your product produces. Immunity testing checks that your product continues to work when exposed to electromagnetic interference.', '');
      append(container, limitedGrid(testCards, 6, 'Read about more tests'));
      if (dirCards.length && !finder) append(container, [disclosure('Standards by product', [grid(dirCards)])]);
      else if (dirCards.length) {
        // Keep the old directory anchor available.
        append(container, fragment('<span id="ec-product-directory" aria-hidden="true"></span>'));
      }
      if (!byId(container, 'emc-tests')) append(container, fragment('<span id="emc-tests" aria-hidden="true"></span>'));
      append(container, fragment(actions('Request a testing quote')));
    }
  }

  {
    const s = section('msds-regulations');
    if (s) {
      const panels = all(s, (n) => attr(n, 'data-ms-panel'));
      if (panels.length) {
        const parent = panels[0].parent!;
        panels.forEach(cardify);
        replace(parent, [grid(panels, 3)]);
      }
      addClass(s, 'li-section');
    }
  }
  {
    const s = section('msds-guide');
    if (s) {
      const products = Object.values(ms.products ?? {}) as any[];
      const markets = Object.entries(ms.markets ?? {}).filter(([k]) => k !== 'unsure').map(([, v]) => v as any);
      rebuild(s, 'Safety data sheets for your products and markets',
        'We prepare new safety data sheets and update or review existing ones. The information we need depends on your product, and the format depends on where you supply it.',
        `<h3 class="li-subhead">Information needed for different products</h3><div class="li-grid li-cols-4">${products.map((p) => card(p.label, p.note)).join('')}</div>
        <details class="li-more"><summary>Safety data sheet requirements by country</summary><div class="li-more-body"><div class="li-grid li-cols-3">${markets.map((m) => card(m.label, m.note, m.standard ? `<p class="li-meta">${t(m.standard)}</p>` : '')).join('')}</div></div></details>${actions('Ask about your safety data sheet')}`);
    }
  }
  {
    const s = section('sds-sections');
    if (s) {
      const buttons = all(s, (n) => attr(n, 'data-ms-sds'));
      if (buttons.length) {
        const cards = buttons.map((b, i) => card(dec(b.attributes['data-title']), dec(b.attributes['data-description']), '', String(i + 1).padStart(2, '0')));
        rebuild(s, 'The 16 sections of a safety data sheet', 'Each safety data sheet presents safety information in the same standard order.',
          `<div class="li-grid li-cols-4">${cards.join('')}</div>`);
      }
    }
  }

  {
    const s = section('lmpc-guide');
    if (s) {
      const roles = Object.values(lm.roles ?? {}) as any[];
      const products = Object.values(lm.products ?? {}) as any[];
      rebuild(s, 'Who needs LMPC registration?',
        'LMPC stands for Legal Metrology (Packaged Commodities). Rule 27 requires manufacturers, packers and importers of pre-packaged goods to register.',
        `<div class="li-grid li-cols-4">${roles.map((r) => card(r.label, r.description, `${r.authority ? `<p>${t(r.authority)}</p>` : ''}${r.note ? `<p>${t(r.note)}</p>` : ''}`)).join('')}</div>
        ${products.length ? `<details class="li-more"><summary>Labelling information for different products</summary><div class="li-more-body"><div class="li-grid li-cols-3">${products.map((p) => card(p.label, p.note)).join('')}</div></div></details>` : ''}${actions('Ask about LMPC registration')}`);
    }
  }
  {
    const s = section('lmpc-label');
    if (s) {
      const labels = (lm.labels ?? []) as any[];
      rebuild(s, 'Information required on your product label',
        'Pre-packaged products sold in India generally need the following declarations. The exact requirements depend on the product and package.',
        `<div class="li-table-wrap" tabindex="0" role="region" aria-label="Product label declarations"><table class="li-table"><thead><tr><th scope="col">Declaration</th><th scope="col">What to show</th></tr></thead><tbody>${labels.map((l) => `<tr><th scope="row">${t(l.title)}</th><td>${t(l.text)}</td></tr>`).join('')}</tbody></table></div>
        <p class="li-note">Some declarations have exceptions. Food, cosmetics and other products may need additional labelling.</p>${actions('Ask us to review your label')}`);
    }
  }
  {
    const s = section('lmpc-channels');
    if (s) {
      const panels = all(s, (n) => has(n, 'lm-reg-panel'));
      if (panels.length) {
        expand(s);
        const parent = panels[0].parent!;
        for (const p of panels) {
          removeNode(byClass(p, 'lm-reg-visual'));
          const copy = byClass(p, 'lm-reg-copy');
          if (copy) { p.children = []; append(p, [...(copy.children ?? [])]); }
          cardify(p);
        }
        replace(parent, [grid(panels, 3)]);
        addClass(s, 'li-section');
      }
    }
  }

  {
    const s = section('wpc-rf');
    if (s) {
      const rows = all(s, (n) => attr(n, 'data-wr-row'));
      const value = (row: N, name: string) => textOf(findNode(row, (n) => attr(n, name)));
      const source = byClass(s, 'wr-source');
      const checks = all(s, (n) => attr(n, 'data-wr-check')).map((input) => {
        const label = inside(input, (p) => p.name === 'label') ? input.parent! : input;
        removeNode(input);
        return `<li>${inner(label)}</li>`;
      });
      const table = (items: N[]) => `<div class="li-table-wrap" tabindex="0" role="region" aria-label="Wireless frequencies and standards"><table class="li-table"><thead><tr><th scope="col">Wireless technology</th><th scope="col">Frequency</th><th scope="col">Typical RF standard</th><th scope="col">GSR number</th></tr></thead><tbody>${items.map((r) => `<tr><th scope="row">${esc(value(r, 'data-wr-label'))}</th><td>${esc(value(r, 'data-wr-frequency'))}</td><td>${esc(value(r, 'data-wr-standard'))}</td><td>${esc(value(r, 'data-wr-gsr'))}</td></tr>`).join('')}</tbody></table></div>`;
      const oldIntro = findNode(s, (n) => n.name === 'h2');
      const introP = oldIntro?.parent && elements(oldIntro.parent).find((n) => n.name === 'p' && !has(n, 'wp-eyebrow'));
      rebuild(s, 'RF reports and WPC requirements',
        introP ? textOf(introP) : 'We check your RF test report and match each wireless frequency to the applicable requirements.',
        `${table(rows.slice(0, 6))}${rows.length > 6 ? `<details class="li-more"><summary>Read about more frequencies (${rows.length - 6})</summary><div class="li-more-body">${table(rows.slice(6))}</div></details>` : ''}
        ${source ? `<p class="li-note">${inner(source)}</p>` : ''}
        ${checks.length ? `<details class="li-more"><summary>What we check in your RF report</summary><div class="li-more-body"><ul class="li-doc-list li-doc-two">${checks.join('')}</ul></div></details>` : ''}${actions('Ask about your wireless product')}`, true);
    }
  }
  {
    const s = section('wpc-explorer');
    if (s) {
      const devices = Object.values(wp.devices ?? {}) as any[];
      const applicants = Object.values(wp.applicants ?? {}) as any[];
      rebuild(s, 'WPC requirements for different wireless products',
        'We review every wireless function in your product and check that the RF reports match the model you plan to sell or import.',
        `<div class="li-grid li-cols-4">${devices.map((d) => card(d.label, d.note)).join('')}</div>
        ${applicants.length ? `<h3 class="li-subhead">Who makes the WPC declaration?</h3><div class="li-grid li-cols-4">${applicants.map((a) => card(a.label, a.text)).join('')}</div>` : ''}${actions()}`);
    }
  }
  if (dedicated && has(hero, 'wp-hero')) {
    const process = section('how-it-works');
    if (process) {
      const panels = all(process, (n) => has(n, 'wp-process-panel'));
      const parent = byClass(process, 'wp-process');
      if (parent && panels.length) {
        panels.forEach((p) => {
          removeNode(byClass(p, 'wp-process-nav'));
          cardify(p);
        });
        replace(parent, [grid(panels, 3)]);
        for (const p of all(process, (n) => n.name === 'p')) {
          if (/^Select a step to see/.test(textOf(p))) setText(p, 'Here’s what you need to provide and what our team will do at each stage.');
        }
        addClass(process, 'li-section');
      }
    }
    const approvals = section('wpc-approvals');
    if (approvals) {
      expand(approvals);
      for (const n of all(approvals, (x) => has(x, 'wp-approval-actions') || has(x, 'wp-suggested') || has(x, 'wp-included'))) removeNode(n);
      for (const input of all(approvals, (x) => attr(x, 'data-wp-approval'))) removeNode(input.parent?.name === 'label' ? input.parent : input);
      for (const p of all(approvals, (x) => x.name === 'p')) {
        if (/select any additional/i.test(textOf(p))) setText(p, 'Wireless products may also need other approvals, depending on the product and how it is sold.');
      }
      const g = byClass(approvals, 'wp-approvals');
      if (g) { elements(g).forEach(cardify); g.attributes.class = 'li-grid li-cols-3'; }
      addClass(approvals, 'li-section');
    }
    const consulting = section('wpc-consulting');
    if (consulting) {
      expand(consulting);
      removeNode(byClass(consulting, 'wp-toggle'));
      const journeys = all(consulting, (n) => attr(n, 'data-wp-journey-panel'));
      if (journeys.length) {
        const parent = journeys[0].parent!;
        const cards = journeys.map((j) => {
          const own = j.attributes.id === 'wp-journey-own';
          reveal(j);
          j.attributes.class = 'li-card';
          j.children = [...fragment(`<h3>${own ? 'Managing the declaration yourself' : 'Working with Instacertify'}</h3>`, j), ...(j.children ?? [])];
          return j;
        });
        const g = grid(cards, 2);
        parent.children = parent.children!.filter((n) => !journeys.slice(1).includes(n));
        replace(journeys[0], [g]);
      }
      addClass(consulting, 'li-section');
    }
    const help = section('wpc-help');
    if (help) {
      expand(help);
      const panels = all(help, (n) => has(n, 'wp-help-panel'));
      const parent = byClass(help, 'wp-help');
      if (parent && panels.length) {
        panels.forEach(cardify);
        replace(parent, limitedGrid(panels, 6, 'Read about more situations'));
      }
      for (const p of all(help, (n) => n.name === 'p')) {
        if (/^Choose the situation/i.test(textOf(p))) setText(p, 'Our team can help at any stage, from arranging RF testing to resolving a question about your declaration.');
      }
      const hh = findNode(help, (n) => n.name === 'h2');
      if (hh && textOf(hh) === 'What’s holding up your wireless product?') setText(hh, 'Help with common WPC questions');
      addClass(help, 'li-section');
    }
    for (const n of all(root, (x) => attr(x, 'data-wp-page-nav'))) removeNode(n);
    for (const n of all(root, (x) => attr(x, 'data-wp-next'))) {
      const target = byId(root, n.attributes['data-wp-target'] || '');
      if (!target || !visible(target)) removeNode(n);
      else if (!attr(n, 'data-landing-hidden')) delete n.attributes.hidden;
    }
    const faq = byId(root, 'wp-faq-list');
    if (faq) {
      for (const d of elements(faq)) if (!attr(d, 'data-landing-hidden')) delete d.attributes.hidden;
      for (const n of all(root, (x) => attr(x, 'data-wp-faq-more') || attr(x, 'data-wp-faq-search'))) removeNode(n);
    }
  }

  // Documents: present a readable list instead of a readiness score.
  {
    const s = section('documents');
    if (s) {
      const inputs = all(s, (n) => n.name === 'input' && ['checkbox', 'radio'].includes(n.attributes.type || 'checkbox'));
      if (inputs.length) {
        for (const n of all(s, (x) => classes(x).some((k) => ['ul-progress-box', 'ul-doc-actions', 'ms-progress', 'lm-doc-roles', 'lm-progress', 'wp-readiness-score'].includes(k)))) removeNode(n);
        for (const input of inputs) {
          const label = input.parent?.name === 'label' ? input.parent : undefined;
          removeNode(input);
          if (label) {
            label.name = 'div';
            label.attributes.class = 'li-doc';
            delete label.attributes.for;
          }
        }
        for (const f of all(s, (n) => n.name === 'fieldset')) {
          reveal(f);
          f.name = 'div';
          addClass(f, 'li-doc-group');
          const legend = elements(f).find((n) => n.name === 'legend');
          if (legend) { legend.name = 'h3'; legend.attributes.class = 'li-doc-title'; }
        }
        for (const n of all(s, (x) => attr(x, 'data-wp-doc-extra'))) {
          reveal(n);
          const kind = n.attributes['data-wp-doc-extra'];
          append(n, fragment(`<small class="li-meta">${kind === 'foreign' ? 'For foreign manufacturers' : 'If you have an existing approval'}</small>`));
        }
        for (const b of all(s, (n) => n.name === 'button' && !inLead(n))) {
          if (/doc-quote|doc_quote/.test(Object.keys(b.attributes).join(' ')) || /help|send/i.test(textOf(b))) {
            replace(b, fragment(enquire('Ask about your documents')));
          }
        }
        const replacements: Record<string, string> = {
          'Tick off what you already have. You can contact us even if some documents are missing.': 'These are the documents we usually need. You can contact us even if some documents are missing.',
          'Tick off what you already have. If something is missing, contact us and we’ll help you work out what': '',
        };
        for (const p of all(s, (n) => n.name === 'p')) {
          const text = textOf(p);
          if (corrected(text, 'documents')) continue;
          if (replacements[text]) setText(p, replacements[text]);
          else if (/tick|mark the information/i.test(text)) {
            setText(p, 'Share the documents you have available. If something is missing, contact us and we’ll help you work out what else is needed.');
          }
        }
        for (const small of all(s, (n) => n.name === 'small')) {
          const text = textOf(small);
          if (/^If you(?:’|')re unsure, leave this unticked\. We(?:’|')ll match the GSR numbers to your RF report\.$/.test(text) && !corrected(text, 'documents')) {
            setText(small, 'If you’re unsure which GSR numbers apply, we’ll match them to your RF report.');
          }
        }
        const hh = findNode(s, (n) => n.name === 'h2');
        if (hh && textOf(hh) === 'See how ready you are to declare') setText(hh, 'Information for your WPC declaration');
        const lmpc = byClass(s, 'lm-checklists');
        if (lmpc) {
          const groups = elements(lmpc);
          if (groups.length > 1) {
            const [first, ...rest] = groups;
            replace(lmpc, [grid([first], 1), disclosure('Documents for other types of businesses', [grid(rest, 2)])]);
          }
        }
        addClass(s, 'li-documents');
      }
    }
  }

  // Remove unnecessary view switches and repeated links.
  for (const n of all(root, (x) => has(x, 'ul-toggle') || attr(x, 'data-ul-options-compare'))) removeNode(n);
  for (const n of all(root, (x) => has(x, 'ul-services'))) {
    for (const a of elements(n)) dropClass(a, 'ul-dark', 'ul-decorated');
    for (const w of all(n, (x) => has(x, 'ec-waves'))) removeNode(w);
  }
  for (const p of all(root, (n) => n.name === 'p' && textOf(n) === 'See what happens at each stage. If you’ve already started, choose the step where you need help.')) {
    setText(p, 'Here’s what happens at each stage. Contact us if you have questions about any step.');
  }
  for (const a of all(root, (n) => n.name === 'a' && /^Help with this step/.test(textOf(n)))) removeNode(a);

  // Keep useful service information open.
  for (const id of ['compare', 'products']) {
    const s = section(id);
    if (s) expand(s);
  }

  // A short, static list of related reading replaces the searchable library.
  {
    const s = section('knowledge-library');
    if (s) {
      expand(s);
      const cards = all(s, (n) => has(n, 'lx-card') && visible(n));
      const links = cards.slice(0, e.library?.items?.length ? 6 : 3).flatMap((item) => {
        const a = findNode(item, (n) => n.name === 'a' && !!n.attributes.href);
        if (!a || !visible(a)) return [];
        const heading = findNode(item, (n) => n.name === 'h3');
        if (heading && !visible(heading)) return [];
        const title = textOf(heading) || textOf(a);
        const p = findNode(item, (n) => n.name === 'p' && visible(n));
        return [`<article class="li-card"><h3><a href="${a.attributes.href}">${esc(title)}</a></h3>${p ? `<p>${esc(textOf(p))}</p>` : ''}</article>`];
      });
      const old = findNode(s, (n) => n.name === 'h2');
      const custom = !!(e.library?.heading || (c.layout ?? []).find((r) => r.type === 'library')?.heading);
      const title = custom && old ? textOf(old) : 'Further reading';
      if (links.length) {
        const container = rebuild(s, title, e.library?.intro || 'Read more about the standards, services and guides related to your product.',
          `<div class="li-grid li-cols-3">${links.join('')}</div>`, !!e.library?.intro);
        setText(findNode(container, (n) => n.name === 'h2'), title);
      } else removeNode(s);
    }
  }

  // FAQ search is unnecessary for a short list of questions.
  for (const input of all(root, (n) => attr(n, 'data-ul-faq-search'))) {
    removeNode(input.parent);
  }

  // Convert remaining enquiry buttons on dedicated pages into normal links.
  if (dedicated) {
    for (const b of all(root, (n) => n.name === 'button' && !inLead(n))) {
      const keys = Object.keys(b.attributes);
      if (keys.some((k) => /quote|enquire|enquiry/.test(k))) {
        const label = textOf(b);
        const article = (() => { let p = b.parent; while (p && p.name !== 'article') p = p.parent; return p; })();
        const title = article ? textOf(findNode(article, (n) => n.name === 'h3')) : '';
        const links = fragment(`<a class="li-link" href="${quote}"${title ? ` data-li-enquire="${esc(title)}"` : ''}>${esc(label || 'Send an enquiry')} <span aria-hidden="true">→</span></a>`);
        if (attr(b, 'data-landing-hidden')) {
          for (const key of ['hidden', 'data-landing-hidden', 'style']) {
            if (b.attributes[key] !== undefined) links[0].attributes[key] = b.attributes[key];
          }
        }
        replace(b, links);
      }
    }
  }

  // Static client logos reduce motion and avoid an extra pause control.
  const trust = elements(root).find((n) => keyOf(n) === 'trust');
  if (trust) {
    addClass(trust, 'li-trust');
    for (const b of all(trust, (n) => n.name === 'button' && /logo/i.test(`${Object.keys(n.attributes).join(' ')} ${textOf(n)}`))) removeNode(b);
  }

  // Decorative waves add markup and rendering work without informing visitors.
  for (const n of all(root, (x) => has(x, 'ec-waves'))) {
    removeNode(n);
  }

  // Blend the service explanation with a relevant photograph.
  scope = 'about';
  const about = elements(root).find((n) => keyOf(n) === 'about');
  const showcase = elements(root).find((n) => keyOf(n) === 'image-showcase');
  const topic = landingTopic(page);
  const imageMarkup = async (src: string | undefined, alt: string, sizes = '(min-width: 1024px) 36rem, 100vw') => {
    if (!src || !safeHref(src)) return '';
    try {
      const img = localLandingImages[src] ?? (src.startsWith('/images/landing/') ? { src, width: 1200, height: 900 } : await responsive(src, [400, 640, 960], 68));
      if (!img) return '';
      return `<img src="${esc(img.src)}"${img.srcset ? ` srcset="${esc(img.srcset)}" sizes="${esc(sizes)}"` : ''} width="${img.width ?? 1200}" height="${img.height ?? 900}" alt="${esc(alt)}" loading="lazy" decoding="async">`;
    } catch { return ''; }
  };

  if (about && visible(about)) {
    const container = elements(about).find((n) => has(n, 'container-page'));
    if (container) {
      for (const d of all(about, (n) => n.name === 'details')) {
        const summary = elements(d).find((n) => n.name === 'summary');
        const body = (d.children ?? []).filter((n) => n !== summary);
        const block = fragment(`<div class="li-about-detail"><h3>${esc(textOf(summary))}</h3></div>`)[0];
        for (const key of ['id', 'hidden', 'data-landing-hidden', 'style']) {
          if (d.attributes[key] !== undefined) block.attributes[key] = d.attributes[key];
        }
        append(block, body);
        replace(d, [block]);
      }
      if (!findNode(about, (n) => n.name === 'img') && !c.showcase?.hidden) {
        const photo = topic.photos[0];
        const image = await imageMarkup(photo.src, photo.alt);
        if (image) {
          const children = elements(container);
          if (children.length === 1) {
            append(container, fragment(`<figure class="ul-figure li-about-photo">${image}</figure>`));
            addClass(container, 'ul-split');
          }
        }
      }
      // Use a product photograph in place of the large government certification mark.
      for (const image of all(about, (n) => n.name === 'img' && /bis-bh05fm(?:[_.-]|$)/.test(dec(n.attributes.src || '')))) {
        const alt = dec(image.attributes.alt);
        if (e.image_replacements?.some((r) => r.original_alt === alt)) continue;
        const photo = topic.photos[0];
        const replacement = fragment(await imageMarkup(photo.src, photo.alt))[0];
        if (replacement) {
          replacement.attributes.class = image.attributes.class || '';
          replace(image, [replacement]);
        }
      }
      if (has(container, 'ul-split')) addClass(container, 'li-blend');
    }
  } else if (!about) {
    // Dedicated pages begin with a clear explanation of the service.
    if (showcase && visible(showcase)) {
      const intro = byClass(showcase, 'lv-intro');
      if (intro && !c.showcase?.intro && !corrected(textOf(intro), 'image-showcase')) {
        scope = 'image-showcase';
        const description = serviceDescription(page);
        setText(intro, clean(description));
      }
    } else if (!e.hidden_sections?.includes('about')) {
      scope = 'about';
      const photo = topic.photos[0];
      const image = await imageMarkup(photo.src, photo.alt);
      const markup = `<section id="about" class="li-section"><div class="container-page li-content${image ? ' li-blend' : ''}"><div><div class="li-heading"><h2>About ${t(e.duplicate?.category || serviceName)}</h2></div><p>${t(serviceDescription(page))}</p>${actions()}</div>${image ? `<figure class="li-about-photo">${image}</figure>` : ''}</div></section>`;
      const at = root.children!.indexOf(hero);
      const nodes = fragment(markup, root);
      root.children!.splice(at + 1, 0, ...nodes);
    }
  }

  // Show document-section diagrams and certification marks in full.
  for (const image of all(root, (n) => n.name === 'img')) {
    if (!inside(image, (p) => p.attributes?.id === 'documents')) continue;
    let src = dec(image.attributes.src || '');
    try { src = decodeURIComponent(src); } catch { /* Use the original source. */ }
    if (/(?:\/)(?:bis-bh05fm|crsisi-2|epr|iso-1|lmpc-1|lm-legal|imei-1|saber|pcoc|isi-mark|crs-standard-mark|instacertify-sds-business-benefits-1200px-inset|msds-sds-document-checklist-infographic)(?:[_.-])|\/marks\//i.test(src)) {
      addClass(image, 'li-document-graphic');
    }
  }

  // Testing fees: one consistent explanation on every landing page.
  scope = 'testing-fees';
  const fees = e.testing_fees ?? {};
  if (!fees.hidden && !e.hidden_sections?.includes('testing-fees') && !byId(root, 'testing-fees')) {
    const intro = fees.intro || TESTING_FEES.intro;
    const feeImage = fees.image ? await imageMarkup(fees.image, fees.image_alt || 'Product samples prepared for laboratory testing', '(min-width: 1024px) 30rem, 100vw') : '';
    const feeHeading = fees.heading || TESTING_FEES.heading;
    const markup = `<section id="testing-fees" class="li-section li-fees" aria-labelledby="testing-fees-heading"><div class="container-page li-content"><div class="li-fee-panel${feeImage ? ' li-fee-with-image' : ''}">${feeImage ? `<figure>${feeImage}</figure>` : ''}<div class="li-fee-body"><div class="li-heading"><h2 id="testing-fees-heading">${t(feeHeading)}</h2><p>${t(intro)}</p></div><div class="li-fee-equation"><article><h3>${t(fees.lab_title || TESTING_FEES.lab_title)}</h3><p>${t(fees.lab_text || TESTING_FEES.lab_text)}</p></article><article class="li-fee-total"><h3>${t(fees.quote_title || TESTING_FEES.quote_title)}</h3><p>${t(fees.quote_text || TESTING_FEES.quote_text)}</p></article></div><p class="li-note">${t(fees.note || TESTING_FEES.note)}</p><div class="li-actions">${enquire(fees.enquire_button || TESTING_FEES.enquire_button)}${call(fees.call_button || TESTING_FEES.call_button)}${whatsapp()}</div></div></div></section>`;
    const target = elements(root).find((n) => ['how-it-works', 'documents', 'faq', 'closing', 'emc-enquiry', 'landing-related', 'landing-declaration'].includes(keyOf(n) ?? ''));
    const added = beforeNode(root, target, markup).find((n) => n.type === 1);
    if (added) applyLateEdits(added, page, 'testing-fees');
  }

  // Remove consulting prices from service cards; quotes shown here concern testing only.
  for (const meta of all(root, (n) => has(n, 'ul-option-meta'))) {
    for (const row of elements(meta)) {
      const dt = findNode(row, (n) => n.name === 'dt');
      if (attr(row, 'data-option-price') || (dt && /consult|price|fee/i.test(textOf(dt)))) removeNode(row);
    }
    if (!elements(meta).length) removeNode(meta);
  }

  // Keep the outer container's spacing while joining each image and its information.
  for (const container of all(root, (n) => has(n, 'container-page') &&
    (has(n, 'li-blend') || has(n, 'lv-visual-grid') || has(n, 'showcase-side')))) {
    const moved = classes(container).filter((c) => ['li-blend', 'lv-visual-grid', 'showcase-layout', 'showcase-side'].includes(c));
    const wrapper = fragment(`<div class="li-blend-wrap ${moved.join(' ')}"></div>`, container)[0];
    wrapper.children = container.children ?? [];
    wrapper.children.forEach((child) => { child.parent = wrapper; });
    container.children = [wrapper];
    dropClass(container, ...moved, 'ul-split');
    addClass(container, 'li-blend-outer');
  }

  // Restore consistent parent links after moving content between sections.
  walk(root, (n) => {
    for (const child of n.children ?? []) child.parent = n;
  });

  // Keep the business disclosure outside the hero, as requested for landing pages.
  const declaration = elements(root).find((n) => keyOf(n) === 'landing-declaration' || classes(n).some((x) => x.endsWith('-declaration')));
  for (const note of all(hero, (n) => has(n, 'li-private'))) removeNode(note);
  if (declaration) addClass(declaration, 'li-declaration');
  else if (!e.hidden_sections?.includes('landing-declaration')) {
    append(root, fragment('<section id="landing-declaration" class="li-section li-declaration"><div class="container-page li-content"><p>Instacertify is a private consultancy. We are not a government body or affiliated with any government authority.</p></div></section>', root));
  }

  // Apply administrator edits to contact links and images introduced by this design.
  if (rules.length || e.image_replacements?.length || e.link_replacements?.length) {
    const applyNew = (n: N, sectionScope?: string) => {
      const own = keyOf(n) ?? sectionScope;
      if (!originalNodes.has(n) && n.type === 1 && n.attributes?.id !== 'testing-fees') {
        const isNewContent = has(n, 'li-actions') || has(n, 'li-hero-fee') || has(n, 'li-private')
          || has(n, 'li-about-photo') || (n.name === 'a' && attr(n, 'data-li-enquire'));
        if (isNewContent) {
          applyLateEdits(n, page, own);
          return;
        }
      }
      if (n.attributes?.id === 'testing-fees') return;
      for (const child of n.children ?? []) applyNew(child, own);
    };
    applyNew(root);
  }

  // Apply advertising-policy wording to the rendered page, preserving administrator corrections.
  const adminValues = new Set(rules.map((r) => r.replacement));
  for (const dt of all(root, (n) => n.name === 'dt')) {
    const dd = dt.parent && elements(dt.parent).find((n) => n.name === 'dd');
    if (!dd || adminValues.has(textOf(dd)) || adminValues.has(textOf(dt))) continue;
    const label = textOf(dt);
    const value = textOf(dd);
    if (/^(?:Standard turnaround|Listing-ready SDS|Shipping-ready)$/i.test(label) && /^24\s*(?:hrs?|hours?)$/i.test(value)) {
      setText(dt, 'SDS format');
      setText(dd, '16 sections');
    } else if (/^Typical turnaround$/i.test(label) && /^1\s*day$/i.test(value)) {
      setText(dt, 'Registration validity');
      setText(dd, 'All India');
    }
  }
  walk(root, (n) => {
    if (n.type !== 2 || !n.value) return;
    if (inside(n.parent, (p) => ['script', 'style', 'svg', 'textarea', 'code', 'pre'].includes(p.name ?? ''))) return;
    const before = dec(n.value);
    if (adminValues.has(before.trim())) return;
    const after = cleanLandingClaims(before);
    if (after !== before) n.value = esc(after);
  });

  // Retained cards keep their identifiers; remove redundant copies created for old anchors.
  const usedIds = new Set<string>();
  walk(root, (n) => {
    if (n.type !== 1 || !n.attributes?.id) return;
    if (!(n.name === 'span' && n.attributes['aria-hidden'] === 'true' && !(n.children ?? []).length)) usedIds.add(n.attributes.id);
  });
  walk(root, (n) => {
    if (n.type !== 1 || n.name !== 'span' || n.attributes?.['aria-hidden'] !== 'true' || !n.attributes.id || (n.children ?? []).length) return;
    if (usedIds.has(n.attributes.id)) removeNode(n);
    else usedIds.add(n.attributes.id);
  });
  walk(root, (n) => {
    if (n.type !== 1 || n.name !== 'img') return;
    const local = localLandingImages[dec(n.attributes.src)];
    if (!local) return;
    n.attributes.src = local.src;
    n.attributes.srcset = local.srcset ?? local.src;
    n.attributes.sizes = '(min-width: 1024px) 36rem, 100vw';
    n.attributes.width = String(local.width);
    n.attributes.height = String(local.height);
  });

  // Reduce duplicate data sent to the browser. Enquiry links only need the service name.
  const ulData = byId(root, 'ul-data');
  if (ulData) {
    const minimal = { name: ul.name || serviceName, routes: [], roles: [], stages: [], explorer: [], search: [], library: false, enquiryTarget: ul.enquiryTarget || quote };
    ulData.children = [{ type: 2, value: JSON.stringify(minimal).replace(/</g, '\\u003c'), attributes: {}, parent: ulData }];
  }
  if (dedicated) {
    for (const id of ['ec-data', 'ms-data', 'lm-data', 'wp-data']) {
      const data = byId(root, id);
      if (data) data.attributes['data-informative'] = '';
      removeNode(data);
    }
  }
}
