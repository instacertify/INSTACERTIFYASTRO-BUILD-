import { parse, renderSync } from 'ultrahtml';
import { decodeHTML } from 'entities';
import { getLandingPage, getLandingPages, getServices, linkResolver } from './content';
import { isCanonicalIndexable, officialSources } from './relatedContent';
import { prepareCorrections } from './landingCorrections';
import { cleanLandingClaims } from './landingClaims';
import { applyLandingCorrections, sectionKey } from './landingEditor';
import { libraryForLanding } from './landingLibrary';
import { landingSourcePath } from './landingTemplates';
import { changedDuplicateCategory, displayText, plainText } from './unifiedLanding';
import showcaseDefaults from './landingShowcaseDefaults.json';
import { safeHref } from './safeHref';
import type { LandingPageRecord, Service } from './types';
import { addLandingArticles, addLandingVisuals, applyLateEdits } from './landingVisuals';
import { applyLandingPhotos } from './landingPhotos';
import { simplifyLanding } from './landingSimplify';
import { arrangeLanding } from './landingOrder';
import { makeLandingInformative } from './landingInformative';
import { legacyExtraAliases } from './landingExtra';
import { applyLandingVisibility } from './landingVisibility';
import { categoryReplacer } from './landingDedicatedEdits';

type N = { type: number; name?: string; value?: string; attributes: Record<string, string>; children?: N[]; parent?: N };
const esc = (s: unknown) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const dec = (s?: string) => decodeHTML(s ?? '');
const cls = (n: N) => (n.attributes?.class ?? '').split(/\s+/);
const PRICE = /(?:₹|\bRs\.?|\bINR|\$|€|£)\s*\d|\b\d[\d,.]*\s*(?:rupees|INR)\b/i;
const RESTRICTED = /\bFMCS\b|foreign manufacturers? certification scheme/i;

function walk(n: N, fn: (n: N) => void) {
  fn(n);
  for (const c of [...(n.children ?? [])]) walk(c, fn);
}
function find(n: N | undefined, test: (n: N) => boolean): N | undefined {
  if (!n) return undefined;
  if (n.type === 1 && test(n)) return n;
  for (const c of n.children ?? []) {
    const found = find(c, test);
    if (found) return found;
  }
  return undefined;
}
function insertBefore(p: N, target: N | undefined, html: string) {
  p.children ??= [];
  const nodes = (parse(html) as N).children ?? [];
  nodes.forEach((x) => { x.parent = p; });
  const at = target ? p.children.indexOf(target) : -1;
  p.children.splice(at < 0 ? p.children.length : at, 0, ...nodes);
}

/** Clean rendered metadata only; the values saved by the administrator remain unchanged. */
export function landingMetadata(value: string, page: LandingPageRecord, kind: 'title' | 'description'): string {
  if (!value) return value;
  let out = cleanLandingClaims(value);
  const priced = PRICE.test(out) && !/government fees?|official fees?|turnover/i.test(out);
  if (RESTRICTED.test(out)) {
    out = out
      .replace(/,\s*CRS\s*&\s*FMCS\b/gi, ' & CRS')
      .replace(/,\s*CRS Registration\s*&\s*FMCS\b/gi, ' & CRS Registration')
      .replace(/\s*[&,/]\s*FMCS\b/gi, '')
      .replace(/\bFMCS\s*[&,/]\s*/gi, '');
    out = displayText(out, true);
  }
  if (priced) {
    const amount = String.raw`(?:₹|\bRs\.?|\bINR|\$|€|£)\s*\d(?:[\d,]*\d)?(?:\.\d+)?(?:\s*(?:all[- ]inclusive|per product|per item|onwards))?`;
    if (kind === 'title') {
      out = out
        .replace(new RegExp(String.raw`\s*[–—-]\s*(?:from\s+)?${amount}`, 'ig'), '')
        .replace(new RegExp(String.raw`\s*\(\s*(?:from\s+)?${amount}\s*\)`, 'ig'), '')
        .replace(new RegExp(String.raw`\s*(?:from|starting at|at)?\s*${amount}`, 'ig'), '');
    } else {
      out = out
        .replace(new RegExp(String.raw`\s*\(\s*(?:from\s+)?${amount}\s*\)`, 'ig'), '')
        .replace(new RegExp(String.raw`(?:^|(?<=[.!?]\s))(?:from|starting at)\s+${amount}\s*,\s*`, 'ig'), '')
        .replace(new RegExp(String.raw`,\s*(?:from|starting at)\s+${amount}`, 'ig'), '')
        .replace(new RegExp(String.raw`(?:^|(?<=[.!?]\s))${amount}\s*,\s*`, 'ig'), '');
      if (PRICE.test(out)) out = displayText(out);
      out = out.replace(/(^|[.!?]\s+)([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase());
    }
  }
  out = out.replace(/\s{2,}/g, ' ').trim();
  if (kind === 'description' && (priced || /(?:…|\.\.\.)$/.test(out) || out.length > 160)) {
    if (out.length > 160) {
      const parts = out.split(/(?<=[.!?])\s+/);
      let complete = '';
      for (const part of parts) {
        const next = complete ? `${complete} ${part}` : part;
        if (next.length > 160 || !/[.!?]$/.test(part)) break;
        complete = next;
      }
      if (complete.length >= 55) out = complete;
      else out = out.slice(0, 157).replace(/\s+\S*$/, '').replace(/[\s,;:–—-]+$/, '') + '.';
    }
    if (priced && out.length <= 125) {
      const base = out.replace(/[.!?]*$/, '.');
      const addition = ['Contact Instacertify about your product.', 'Contact Instacertify.']
        .find((text) => `${base} ${text}`.length <= 155);
      out = addition ? `${base} ${addition}` : base;
    }
  }
  if (kind === 'description' && /(?:…|\.\.\.)$/.test(out)) {
    if (out.startsWith('Bring your wireless products to India with one consulting team. Instacertify checks your device')) {
      return 'Bring your wireless products to India with Instacertify. We check your device, coordinate RF testing and prepare your WPC application.';
    }
    const parts = out.split(/(?<=[.!?])\s+/);
    const complete = parts.filter((p) => /[.!?]$/.test(p) && !/\.\.\.$/.test(p));
    const base = complete.join(' ');
    const name = landingName(page);
    const addition = 'Ask Instacertify about the requirements, documents and next steps for your product.';
    if (base.length >= 100) out = base;
    else if (base.length >= 30) out = `${base} ${addition}`.length <= 160 ? `${base} ${addition}` : `${base} Contact Instacertify for guidance.`;
    else out = `Get help with ${name}. Share your product details and our team will explain the requirements, documents and next steps.`;
  }
  return cleanLandingClaims(out);
}

export function landingName(page: LandingPageRecord): string {
  const source = landingSourcePath(page);
  const known: Record<string, string> = {
    'bis-cetifications': 'BIS certification',
    'emi-emc-testingi': 'EMI/EMC testing',
    'emi-emc-testing': 'EMI/EMC testing',
    'lp/emi-emc-testing': 'EMI/EMC testing',
    'lp/emi-emc-testingi': 'EMI/EMC testing',
    'epr-registration': 'EPR registration',
    'imei-certification': 'IMEI certification',
    'iso-certification': 'ISO certification',
    'lmpc-certificate': 'LMPC certificate',
    'lp/food-packaging-migration-testing': 'Food packaging migration testing',
    'lp/g-mark-certification': 'G-Mark certification',
    'lp/imei-certificate-for-import': 'IMEI registration for imports',
    'lp/imei-registration-for-manufacturers': 'IMEI registration for manufacturers',
    'lp/ingress-protection-testing': 'Ingress protection testing',
    'lp/legal-metrology-registration': 'Legal Metrology registration',
    'lp/msds-authoring': 'MSDS and SDS authoring',
    'msds-certification': 'MSDS and SDS authoring',
    'lp/msds-for-amazon': 'MSDS for online marketplaces',
    'lp/msds-for-export': 'MSDS for export and shipping',
    'lp/nutritional-value-testing': 'Nutritional value testing',
    'lp/saber-certification': 'SABER certification',
    'lp/soncap-certification': 'SONCAP certification',
    'wpc-certification': 'WPC certification',
    'lp/lm79-testing': 'LM-79 lighting testing',
    'lp/un38-3-testing': 'UN 38.3 battery testing',
  };
  const duplicate = page.content?.experience?.duplicate;
  const custom = duplicate?.category || (!known[source] ? page.content?.hero?.headline : undefined);
  const value = custom || known[source] || page.content?.hero?.headline || 'Compliance support';
  return displayText(plainText(value));
}

function serviceDescription(page: LandingPageRecord): string {
  const descriptions = showcaseDefaults.descriptions as Record<string, string>;
  const source = landingSourcePath(page);
  if (!changedDuplicateCategory(page).changed) {
    const key = source === 'emi-emc-testingi' || source === 'lp/emi-emc-testingi' || source === 'lp/emi-emc-testing' ? 'emi-emc-testing' : source;
    if (descriptions[key]) return descriptions[key];
  }
  return `Explore the requirements and next steps for ${landingName(page)}.`;
}

export function landingUrl(page: LandingPageRecord): string {
  if (page.path === 'emi-emc-testingi' || page.path === 'lp/emi-emc-testingi') return '/emi-emc-testing';
  return `/${page.path}`;
}

const GROUPS: [string, RegExp][] = [
  ['battery', /\bun ?38 ?3\b/i],
  ['msds', /\bmsds\b|\bsds\b|safety data/i],
  ['lighting', /\blm ?79\b|\blight(?:s|ing)?\b|\bled\b/i],
  ['testing', /\bemi\b|\bemc\b|ingress|\bip ?testing\b|environmental|\bik ?10\b|salt spray/i],
  ['electronics', /\bimei\b|\bwpc\b|wireless|\bbis\b/i],
  ['packaging', /\blmpc\b|legal metrology|\bepr\b|packaging|nutrition|food/i],
  ['export', /\bsaber\b|\bsoncap\b|\bg ?mark\b|export/i],
  ['quality', /\biso\b/i],
];
const RELATED: Record<string, string[]> = {
  battery: ['msds', 'export', 'testing', 'packaging'],
  msds: ['msds', 'battery', 'export', 'packaging'],
  lighting: ['testing', 'electronics', 'export'],
  testing: ['testing', 'lighting', 'electronics'],
  electronics: ['electronics', 'testing', 'packaging'],
  packaging: ['packaging', 'msds', 'export'],
  export: ['export', 'testing', 'msds'],
  quality: ['electronics', 'testing', 'export'],
};
const groupOf = (p: LandingPageRecord) => {
  const duplicate = p.content?.experience?.duplicate;
  const candidates = duplicate?.category
    ? [duplicate.category, p.path, p.content?.hero?.headline ?? '', landingSourcePath(p)]
    : [p.path, p.content?.hero?.headline ?? '', landingSourcePath(p)];
  for (const candidate of candidates) {
    const text = candidate.replace(/[-_/]+/g, ' ');
    const found = GROUPS.find(([, re]) => re.test(text));
    if (found) return found[0];
  }
  return 'quality';
};

function withFallbacks(pages: LandingPageRecord[]): LandingPageRecord[] {
  const available = [...pages];
  const fallbacks = [
    { path: 'wpc-certification', servicePath: 'certification/india/wpc-eta-approval' },
    { path: 'lp/lm79-testing', servicePath: 'services/testing/lm79' },
    { path: 'lp/un38-3-testing', servicePath: 'un38-3-testing-and-certification' },
  ];
  for (const fallback of fallbacks) {
    if (!available.some((p) => p.path === fallback.path)) {
      available.push({ ...fallback, url: `/${fallback.path}`, updatedAt: null, content: {} });
    }
  }
  return available;
}

/** The public list contains only paths; load each published page to use its category and service. */
async function fullLandingPages(): Promise<LandingPageRecord[]> {
  const list = await getLandingPages();
  const pages = await Promise.all(list.map(async (p) => p.content ? p : (await getLandingPage(p.path)) ?? p));
  return pages;
}

export async function landingsForService(service: Service): Promise<{ href: string; label: string }[]> {
  const [pages, resolve] = await Promise.all([fullLandingPages(), linkResolver()]);
  const candidates = withFallbacks(pages).filter((p) => p.servicePath === service.path);
  // Prefer pages that can appear in search results, while still connecting each service to its enquiry page.
  candidates.sort((a, b) => Number(isCanonicalIndexable(landingUrl(b), b.seo)) - Number(isCanonicalIndexable(landingUrl(a), a.seo)));
  const seen = new Set<string>([service.url]);
  const out: { href: string; label: string }[] = [];
  for (const p of candidates) {
    const href = resolve(landingUrl(p));
    const label = landingName(p);
    if (!href || seen.has(href) || seen.has(label.toLowerCase()) || RESTRICTED.test(href)) continue;
    seen.add(href);
    seen.add(label.toLowerCase());
    out.push({ href, label });
    if (out.length === 3) break;
  }
  return out;
}

export { cleanLandingClaims };

export function cleanLandingSchema(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(cleanLandingSchema);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, entry]) => [
      key,
      typeof entry === 'string' && ['name', 'description', 'text', 'headline', 'serviceType'].includes(key)
        ? displayText(cleanLandingClaims(entry), /government fees?|official fees?/i.test(entry))
        : cleanLandingSchema(entry),
    ]));
  }
  return value;
}

function isHidden(n: N | undefined): boolean {
  while (n) {
    if (n.type === 1 && n.attributes?.['data-landing-hidden'] !== undefined) return true;
    n = n.parent;
  }
  return false;
}

/** Shared transparency, related links and navigation for every landing page design. */
export async function improveLandingHtml(html: string, page: LandingPageRecord): Promise<string> {
  const root = parse(html) as N;
  const [library, pages, services, resolve] = await Promise.all([
    libraryForLanding(page), fullLandingPages(), getServices(), linkResolver(),
  ]);
  walk(root, (n) => {
    if (n.type !== 2 || !n.value) return;
    let p = n.parent;
    while (p) {
      if (['script', 'style', 'svg', 'textarea', 'code', 'pre'].includes(p.name ?? '')) return;
      p = p.parent;
    }
    const before = dec(n.value);
    const after = cleanLandingClaims(before);
    if (after !== before) n.value = esc(after);
  });

  const declaration = find(root, (n) => n.name === 'section' && (
    cls(n).some((c) => /^(ul|ec|ms|lm|wp)-declaration$/.test(c)) || n.attributes?.['aria-labelledby'] === 'declaration-h'
  ));
  if (declaration && !declaration.attributes.id) declaration.attributes.id = 'landing-declaration';
  else if (declaration && declaration.attributes.id !== 'landing-declaration') {
    const nodes = (parse('<span id="landing-declaration"></span>') as N).children ?? [];
    nodes.forEach((n) => { n.parent = declaration; });
    declaration.children = [...nodes, ...(declaration.children ?? [])];
  }

  await addLandingVisuals(root, page);
  await addLandingArticles(root, page);
  simplifyLanding(root, page);
  const articleLinks = new Set<string>();
  const articleSection = find(root, (n) => n.type === 1 && cls(n).includes('lv-articles') && !isHidden(n));
  if (articleSection) walk(articleSection, (n) => {
    if (n.type === 1 && n.name === 'a' && n.attributes.href) articleLinks.add(dec(n.attributes.href));
  });

  const current = landingUrl(page);
  const seen = new Set<string>([current, `/${page.path}`]);
  const hiddenLibrary = (page.content?.experience?.library?.hidden ?? []).map((s) => s.trim().toLowerCase());
  type Item = { href: string; title: string; text: string; kind: string };
  const items: Item[] = [];
  const add = (href: string | undefined | null, title: string, text: string, kind: string) => {
    const resolved = href ? resolve(href) : undefined;
    const safe = safeHref(resolved);
    if (!safe || !safe.startsWith('/') || seen.has(safe) || RESTRICTED.test(`${safe} ${title}`)) return;
    if (hiddenLibrary.includes(safe.toLowerCase()) || hiddenLibrary.includes(title.trim().toLowerCase())) return;
    // Articles have their own section; keep this list focused on services and standards.
    if (kind !== 'Further information' && articleSection && /^\/(?:resources\/)?(?:blogs?|news)(?:\/|$)/.test(safe)) return;
    seen.add(safe);
    const readable = plainText(title)
      .replace(/^EMI EMC Standards\s+/i, 'EMI/EMC standard: ')
      .replace(/\bCispr\s*(\d+)/gi, 'CISPR $1')
      .replace(/\bIec\s*/gi, 'IEC ')
      .replace(/\bItu\s*T\b/gi, 'ITU-T')
      .replace(/^Ip Testing$/, 'Ingress protection testing');
    items.push({ href: safe, title: displayText(readable), text: displayText(plainText(text)), kind });
  };

  const settings = page.content?.experience?.related_links;
  for (const item of settings?.items ?? []) {
    if (item.title && item.href) add(item.href, item.title, item.text ?? '', 'Further information');
  }
  const service = services.find((s) => s.path === page.servicePath);
  const serviceTitle = service?.path === 'ip-testing' ? 'Ingress protection testing' : service?.title;
  if (service && isCanonicalIndexable(service.url, service.seo)) {
    add(service.url, serviceTitle!, 'Read the full service details, requirements and documents.', 'Service details');
  }
  const allLandingUrls = new Set(withFallbacks(pages).map((p) => resolve(landingUrl(p)) ?? landingUrl(p)));
  const addLibraryItem = (item: typeof library.initial[number]) => {
    const href = resolve(item.u) ?? item.u;
    if (seen.has(href) || articleLinks.has(href)) return false;
    if (!page.content?.experience?.directory?.hidden && allLandingUrls.has(href)) return false;
    const before = items.length;
    add(item.u, item.t, item.s.length > 150 ? item.s.slice(0, 147).replace(/\s+\S*$/, '') + '…' : item.s,
      item.c === 'guides' ? 'Guide' : item.c === 'standards' ? 'Standard' : 'Service details');
    return items.length > before;
  };
  for (const category of ['guides', 'standards', 'services'] as const) {
    for (const item of library.initial) {
      if (item.c === category && addLibraryItem(item)) break;
    }
    if (items.length >= 2) break;
  }

  const group = groupOf(page);
  const relatedGroups = RELATED[group] ?? [];
  const currentName = landingName(page).toLowerCase();
  const names = new Set([currentName]);
  const available = withFallbacks(pages);
  const position = available.findIndex((p) => p.path === page.path);
  // Rotate through each topic so that every published landing page receives links.
  const ranked = available
    .map((p, index) => {
      const g = groupOf(p);
      const at = relatedGroups.indexOf(g);
      const distance = position < 0 ? index : (index - position + available.length) % available.length;
      return { p, score: at < 0 ? 0 : 30 - at * 8, index: distance };
    })
    .filter(({ p }) => p.path !== page.path && landingUrl(p) !== current)
    .sort((a, b) => b.score - a.score || a.index - b.index);
  // Mix the closest topic with other related topics for a broader set of useful links.
  const mixed: typeof ranked = [];
  const buckets = [...relatedGroups.map((g) => ranked.filter(({ p }) => groupOf(p) === g)), ranked.filter(({ p }) => !relatedGroups.includes(groupOf(p)))];
  const unique = (bucket: typeof ranked) => {
    const seenNames = new Set<string>();
    return bucket.filter(({ p }) => {
      const name = landingName(p).toLowerCase();
      if (names.has(name) || seenNames.has(name)) return false;
      seenNames.add(name);
      return true;
    });
  };
  const groups = buckets.map(unique);
  // Start with the two most relevant pages, then include other related requirements.
  mixed.push(...groups[0].splice(0, 2));
  while (groups.some((g) => g.length)) {
    for (const bucket of groups) {
      const next = bucket.shift();
      if (next) mixed.push(next);
    }
  }
  let relatedCount = 0;
  for (const { p } of mixed) {
    if (relatedCount >= 4 || items.length >= 6) break;
    const name = landingName(p);
    if (names.has(name.toLowerCase())) continue;
    const before = items.length;
    add(landingUrl(p), name.charAt(0).toUpperCase() + name.slice(1), `Explore the requirements and next steps for ${name}.`, 'Related service');
    if (items.length > before) {
      names.add(name.toLowerCase());
      relatedCount++;
    }
  }

  const directorySettings = page.content?.experience?.directory;
  const hiddenLandings = new Set((directorySettings?.hidden_pages ?? []).map((s) => s.trim().toLowerCase()));
  const excludedLanding = (p: LandingPageRecord, href: string, name: string) =>
    hiddenLandings.has(href.toLowerCase()) || hiddenLandings.has(`/${p.path}`.toLowerCase()) || hiddenLandings.has(name.toLowerCase());

  // Every published landing page is listed directly, in the same groups on every design.
  const directory: { href: string; title: string; group: string; current: boolean }[] = [];
  const directoryUrls = new Set<string>();
  const directoryNames = new Map<string, number>();
  const currentResolved = resolve(current) ?? current;
  const categories = ['Certification and registration', 'Testing', 'Export and shipping'];
  for (const p of [...available].sort((a, b) => Number(isCanonicalIndexable(landingUrl(b), b.seo)) - Number(isCanonicalIndexable(landingUrl(a), a.seo)))) {
    const href = safeHref(resolve(landingUrl(p)));
    const name = landingName(p);
    if (!href || !href.startsWith('/') || directoryUrls.has(href)) continue;
    if (RESTRICTED.test(`${href} ${name}`) || excludedLanding(p, href, name)) continue;
    directoryUrls.add(href);
    let title = name.charAt(0).toUpperCase() + name.slice(1);
    const count = directoryNames.get(name.toLowerCase()) ?? 0;
    directoryNames.set(name.toLowerCase(), count + 1);
    if (count > 0) {
      const distinct: Record<string, string> = {
        'lp/emi-emc-testing': 'EMI/EMC testing: CISPR and IEC 61000',
        'lp/msds-authoring': 'MSDS and SDS authoring: shipping documents',
      };
      const headline = displayText(plainText(p.content?.hero?.headline ?? ''));
      title = distinct[p.path] || (headline && headline.toLowerCase() !== name.toLowerCase() ? headline : `${title} (${p.path.replace(/^lp\//, '').replace(/-/g, ' ')})`);
    }
    const g = groupOf(p);
    const group = ['battery', 'lighting', 'testing'].includes(g) || /testing|test$/.test(p.path)
      ? categories[1]
      : g === 'export' || /export/.test(p.path) ? categories[2] : categories[0];
    const isCurrent = p.path === page.path || href === current || href === currentResolved || `/${p.path}` === current;
    directory.push({ href, title, group, current: isCurrent });
  }
  directory.sort((a, b) => a.title.localeCompare(b.title));

  // Keep the cards above focused on services and guides; all landing pages appear together below.
  const directoryEnabled = !directorySettings?.hidden;
  if (directoryEnabled) {
    const landingUrls = new Set(available.map((p) => resolve(landingUrl(p)) ?? landingUrl(p)));
    for (let i = items.length - 1; i >= 0; i--) {
      if (items[i].kind === 'Related service' || (items[i].kind !== 'Further information' && landingUrls.has(items[i].href))) items.splice(i, 1);
    }
  } else {
    for (let i = items.length - 1; i >= 0; i--) {
      const p = available.find((candidate) => (resolve(landingUrl(candidate)) ?? landingUrl(candidate)) === items[i].href);
      if (p && excludedLanding(p, items[i].href, landingName(p))) items.splice(i, 1);
    }
  }
  // Refill the cards when landing-page links move into the directory.
  if (directoryEnabled && items.length < 3) {
    for (const item of library.initial) {
      if (items.length >= 3) break;
      if (item.c !== 'updates') addLibraryItem(item);
    }
    for (const { p } of mixed) {
      if (items.length >= 3) break;
      const relatedService = services.find((s) => s.path === p.servicePath);
      if (!relatedService || !isCanonicalIndexable(relatedService.url, relatedService.seo)) continue;
      const href = resolve(relatedService.url);
      if (!href || allLandingUrls.has(href)) continue;
      add(relatedService.url, relatedService.path === 'ip-testing' ? 'Ingress protection testing' : relatedService.title,
        'Read the full service details, requirements and documents.', 'Service details');
    }
  }
  const directoryMode = directorySettings?.mode === 'all' || directorySettings?.mode === 'selected' ? directorySettings.mode : 'related';
  const requestedLimit = Number(directorySettings?.limit);
  const directoryLimit = Number.isInteger(requestedLimit) && requestedLimit >= 1 && requestedLimit <= 24 ? requestedLimit : 6;
  type Showcase = { href: string; title: string; text: string };
  const showcase: Showcase[] = [];
  const showcaseUrls = new Set<string>([current, currentResolved, `/${page.path}`]);
  const showcaseNames = new Set<string>([currentName]);
  const excluded = (href: string, title: string, original = href) =>
    [href, original, title].some((value) => hiddenLandings.has(value.trim().toLowerCase()));

  const addShowcase = (href: string | undefined | null, title: string, text: string, original: string, manual = false) => {
    const resolved = href ? resolve(href) : undefined;
    const safe = safeHref(resolved);
    if (!safe || !safe.startsWith('/') || showcaseUrls.has(safe)) return;
    if (RESTRICTED.test(`${safe} ${title}`) || excluded(safe, title, original)) return;
    const name = plainText(title).trim();
    if (!name || (!manual && showcaseNames.has(name.toLowerCase()))) return;
    showcaseUrls.add(safe);
    showcaseNames.add(name.toLowerCase());
    showcase.push({
      href: safe,
      title: displayText(name.charAt(0).toUpperCase() + name.slice(1)),
      text: displayText(plainText(text)),
    });
  };

  if (directoryMode === 'selected') {
    for (const item of Array.isArray(directorySettings?.items) ? directorySettings!.items! : []) {
      if (!item?.href) continue;
      const original = item.href.trim();
      const resolved = resolve(original) ?? original;
      const landing = available.find((p) => landingUrl(p) === original || `/${p.path}` === original
        || (resolve(landingUrl(p)) ?? landingUrl(p)) === resolved);
      const targetService = landing ? undefined : services.find((s) => s.url === original || `/${s.path}` === original
        || (resolve(s.url) ?? s.url) === resolved);
      if (!landing && !targetService) continue;
      const title = item.title?.trim() || (landing ? landingName(landing) : targetService!.title);
      const name = landing ? landingName(landing) : targetService!.title;
      const text = item.text?.trim() || (landing
        ? serviceDescription(landing)
        : 'Read the full service details, requirements and documents.');
      if (landing && excludedLanding(landing, resolved, landingName(landing))) continue;
      addShowcase(landing ? landingUrl(landing) : targetService!.url, title, text, original, true);
    }
  } else if (directoryMode === 'related') {
    const source = landingSourcePath(page);
    const category = page.content?.experience?.duplicate?.category?.trim();
    const maps = showcaseDefaults.related as Record<string, string[]>;
    const groupMaps = showcaseDefaults.groups as Record<string, string[]>;
    const changed = !!category && changedDuplicateCategory(page).changed;
    const preferred = (!changed && (maps[page.path] ?? maps[source])) || groupMaps[group] || [];
    const candidates: LandingPageRecord[] = [];
    for (const path of preferred) {
      const p = available.find((candidate) => candidate.path === path || landingUrl(candidate) === `/${path}`);
      if (p) candidates.push(p);
    }
    // Fill any remaining places only with pages from related topics.
    for (const { p } of mixed) {
      if (relatedGroups.includes(groupOf(p))) candidates.push(p);
    }
    for (const p of candidates) {
      if (showcase.length >= directoryLimit) break;
      if (p.path === page.path || landingUrl(p) === current) continue;
      const name = landingName(p);
      const href = resolve(landingUrl(p)) ?? landingUrl(p);
      if (excludedLanding(p, href, name)) continue;
      addShowcase(landingUrl(p), name, serviceDescription(p), `/${p.path}`);
    }
  }

  // Keep the cards above consistent with the services chosen or excluded in the editor.
  for (let i = items.length - 1; i >= 0; i--) {
    const item = items[i];
    if (directorySettings?.hide_resources) {
      items.splice(i, 1);
    } else if (item.kind !== 'Further information' && (
      excluded(item.href, item.title)
      || (directoryEnabled && directoryMode !== 'all' && showcaseUrls.has(item.href))
      || (directoryEnabled && directoryMode === 'selected' && item.kind !== 'Guide' && item.kind !== 'Standard')
    )) {
      items.splice(i, 1);
    }
  }

  const defaultDirectoryHeading = directoryMode === 'all'
    ? 'All certification, registration and testing services'
    : 'Explore related services';
  const directoryHeading = directorySettings?.heading || defaultDirectoryHeading;
  const directoryIntro = directorySettings?.intro ? `<p class="lq-directory-intro">${esc(displayText(directorySettings.intro))}</p>` : '';
  const directoryMarkup = !directoryEnabled ? ''
    : directoryMode === 'all'
      ? (directory.length
        ? `<nav id="all-landing-pages" class="lq-directory lq-directory-visible" data-directory-mode="all" aria-labelledby="all-landing-pages-heading"><h3 id="all-landing-pages-heading">${esc(displayText(directoryHeading))}</h3>${directoryIntro}<div class="lq-directory-groups">${categories.map((category) => {
            const links = directory.filter((i) => i.group === category);
            return links.length ? `<div class="lq-directory-group"><h4>${category}</h4><ul>${links.map((i) => i.current
              ? `<li><span class="lq-current" aria-current="page">${esc(i.title)}</span></li>`
              : `<li><a href="${esc(i.href)}">${esc(i.title)}</a></li>`).join('')}</ul></div>` : '';
          }).join('')}</div></nav>`
        : '')
      : (showcase.length
        ? `<nav id="all-landing-pages" class="lq-directory lq-directory-visible" data-directory-mode="${directoryMode}" aria-labelledby="all-landing-pages-heading"><h3 id="all-landing-pages-heading">${esc(displayText(directoryHeading))}</h3>${directoryIntro}<ul class="lq-service-showcase">${showcase.map((i) => `<li><a href="${esc(i.href)}"><strong>${esc(i.title)}</strong><span class="lq-service-text">${esc(i.text)}</span><span class="lq-service-arrow" aria-hidden="true">→</span></a></li>`).join('')}</ul></nav>`
        : '');

  const duplicateCategory = page.content?.experience?.duplicate?.category;
  const topic = duplicateCategory || landingName(page);
  let official = officialSources({ title: topic, path: duplicateCategory ? page.path : landingSourcePath(page) });
  if (!official.length && /un ?38[.\- ]?3/i.test(topic)) {
    official = [{ label: 'UNECE Manual of Tests and Criteria', url: 'https://unece.org/transport/dangerous-goods/un-manual-tests-and-criteria-rev8-2023' }];
  }
  if (!official.length && /soncap/i.test(topic)) {
    official = [{ label: 'Standards Organisation of Nigeria', url: 'https://son.gov.ng/' }];
  }
  if (!official.length && /nutrition|food/i.test(topic)) {
    official = [{ label: 'Food Safety and Standards Authority of India (FSSAI)', url: 'https://www.fssai.gov.in/' }];
  }
  if (!official.length && service && !duplicateCategory) official = officialSources(service);
  official = official.slice(0, 2);
  const hidden = new Set(page.content?.experience?.hidden_sections ?? []);
  if (!hidden.has('landing-related') && !settings?.hidden && (items.length || directoryMarkup)) {
    const previousHeadingEdited = page.content?.experience?.corrections?.some((r) => r.original === 'Related services and further reading');
    const heading = settings?.heading || (previousHeadingEdited ? 'Related services and further reading' : 'Related services');
    const intro = settings?.intro || '';
    const customLinks = new Set((settings?.items ?? []).filter((i) => i.text && i.href).map((i) => resolve(i.href!)));
    const markup = `<section id="landing-related" class="lq-related ls-related" aria-labelledby="landing-related-heading"><div class="container-page"><div class="lq-head"><h2 id="landing-related-heading">${esc(displayText(heading))}</h2>${intro ? `<p>${esc(displayText(intro))}</p>` : ''}</div>${items.length ? `<ul class="lq-grid">${items.map((i) => `<li><a href="${esc(i.href)}"><strong>${esc(i.title)}</strong>${i.text && customLinks.has(i.href) ? `<span class="lq-text">${esc(i.text)}</span>` : ''}<span class="lq-more"><span class="sr-only">Read more about ${esc(i.title)}</span><span aria-hidden="true">→</span></span></a></li>`).join('')}</ul>` : ''}${directoryMarkup}<div class="lq-bottom"><p>${official.length ? `Official information: ${official.map((o) => `<a href="${esc(o.url)}" target="_blank" rel="noopener noreferrer">${esc(o.label)}</a>`).join(' · ')}.` : 'Certificates and test reports are issued by the relevant authority, certification body or independent partner laboratory.'}</p><a class="lq-quote" href="#quote">${esc(displayText(settings?.button || 'Ask about your product'))}</a></div></div></section>`;
    const target = declaration?.parent === root ? declaration : undefined;
    insertBefore(root, target, markup);
  }

  const rules = prepareCorrections(page.content?.experience?.corrections);
  const relatedSection = find(root, (n) => n.attributes?.id === 'landing-related');
  if (relatedSection) {
    if (rules.length) {
      applyLandingCorrections(relatedSection, rules, 'landing-related');
    }
    walk(relatedSection, (n) => {
      if (n.type !== 1 || n.name !== 'a' || !n.attributes.href) return;
      const rule = page.content?.experience?.link_replacements?.find((r) => r.original === dec(n.attributes.href));
      const next = rule ? safeHref(rule.href) : null;
      if (next) n.attributes.href = esc(next);
    });

    // This section is created after the other sections have been reordered.
    const order = [...new Set((page.content?.experience?.section_order ?? [])
      .map((s) => s.section)
      .filter((s): s is string => !!s && s !== 'landing-hero' && s !== 'landing-declaration'))];
    const at = order.indexOf('landing-related');
    if (at >= 0 && relatedSection.parent === root) {
      const children = root.children ?? [];
      const keyOf = (n: N) => n.type === 1 ? sectionKey(n as Parameters<typeof sectionKey>[0]) : null;
      const following = order.slice(at + 1).map((id) => children.find((n) => keyOf(n) === id)).find(Boolean);
      const preceding = order.slice(0, at).reverse().map((id) => children.find((n) => keyOf(n) === id)).find(Boolean);
      if (following || preceding) {
        children.splice(children.indexOf(relatedSection), 1);
        if (following) children.splice(children.indexOf(following), 0, relatedSection);
        else if (preceding) children.splice(children.indexOf(preceding) + 1, 0, relatedSection);
      }
    }
  }

  await makeLandingInformative(root, page);
  arrangeLanding(root, page);
  await applyLandingPhotos(root, page);
  const backdrop = find(root, (n) => n.type === 1 && cls(n).includes('lp-hero-backdrop'));
  if (backdrop) {
    const hero = backdrop.parent;
    const inline = hero && find(hero, (n) => n.type === 1 && cls(n).includes('lc-hero-image'));
    if (inline && page.content?.hero?.photo_display === 'background') applyLateEdits(inline, page, 'landing-hero');
  }

  // Apply shared contact and section visibility settings to every design, including sections added above.
  walk(root, (n) => {
    if (n.type !== 1) return;
    const key = n.parent === root ? sectionKey(n as Parameters<typeof sectionKey>[0]) : null;
    const articleHidden = key === 'wpc-guides' && hidden.has('landing-articles');
    const whatsapp = n.name === 'a' && page.content?.experience?.hide_whatsapp
      && /^https:\/\/(wa\.me|api\.whatsapp\.com)\//i.test(dec(n.attributes?.href));
    if ((key && key !== 'landing-hero' && (hidden.has(key) || articleHidden)) || whatsapp) {
      n.attributes.hidden = '';
      n.attributes.style = `${n.attributes.style ?? ''};display:none!important`;
      n.attributes['data-landing-hidden'] = '';
    }
  });

  // Preserve anchor links that visitors used before additional sections received stable ids.
  const legacyAliases = legacyExtraAliases(page);
  if (legacyAliases.size) {
    const existing = new Set<string>();
    walk(root, (n) => { if (n.type === 1 && n.attributes?.id) existing.add(n.attributes.id); });
    for (const [stable, previous] of legacyAliases) {
      const section = find(root, (n) => n.type === 1 && n.attributes?.id === stable);
      if (!section) continue;
      for (const id of previous) {
        if (existing.has(id)) continue;
        const alias: N = { type: 1, name: 'span', attributes: { id, 'aria-hidden': 'true' }, children: [], parent: section };
        section.children = [alias, ...(section.children ?? [])];
        existing.add(id);
      }
    }
  }

  // Keep links usable when an administrator hides or removes a section.
  const ids = new Map<string, N>();
  walk(root, (n) => { if (n.type === 1 && n.attributes?.id) ids.set(n.attributes.id, n); });
  const fallbacks: Record<string, string> = {
    closing: 'quote', 'emc-enquiry': 'quote', documents: 'quote', 'how-it-works': 'quote',
    faq: 'quote', 'compliance-planner': 'quote', 'service-explorer': 'quote',
  };
  walk(root, (n) => {
    if (n.type !== 1 || n.name !== 'a') return;
    const href = dec(n.attributes?.href);
    if (href.startsWith('#') && href.length > 1) {
      let id = href.slice(1);
      try { id = decodeURIComponent(id); } catch { /* Use the original fragment. */ }
      const target = ids.get(id);
      if (target && isHidden(target)) {
        const fallback = fallbacks[id] ?? 'quote';
        n.attributes.href = `#${fallback}`;
      } else if (!target && fallbacks[id] && ids.has(fallbacks[id])) {
        n.attributes.href = `#${fallbacks[id]}`;
      }
    } else if (href.startsWith('/') && !href.startsWith('//') && !href.startsWith('/_image') && !href.startsWith('/_astro')) {
      const resolved = resolve(href);
      if (resolved && resolved !== href && safeHref(resolved)) n.attributes.href = esc(resolved);
    }
    if (n.attributes?.target === '_blank') {
      const rel = new Set((n.attributes.rel ?? '').split(/\s+/).filter(Boolean));
      rel.add('noopener');
      n.attributes.rel = [...rel].join(' ');
    }
  });

  // Keep bookmarks and advertising links to sections of the previous landing design working.
  if (page.content?.experience?.template !== 'previous') {
    const previousAnchors: Record<string, string[]> = {
      closing: ['emc-enquiry', 'quote'],
      about: ['trust', 'compliance-planner', 'service-explorer', 'emc-test-finder', 'msds-guide', 'lmpc-guide', 'wpc-rf', 'quote'],
      options: ['emc-cost', 'lmpc-services', 'service-explorer', 'compliance-planner', 'msds-guide', 'wpc-explorer', 'quote'],
      compare: ['emc-standards', 'sds-sections', 'lmpc-channels', 'wpc-approvals', 'service-explorer', 'quote'],
      'why-us': ['trust', 'reviews', 'how-it-works', 'quote'],
      products: ['ec-product-directory', 'service-explorer', 'emc-test-finder', 'lmpc-guide', 'msds-guide', 'wpc-explorer', 'quote'],
      offices: ['closing', 'emc-enquiry', 'quote'],
      reviews: ['trust', 'quote'],
      'bis-fees': ['compliance-planner', 'service-explorer', 'emc-cost', 'quote'],
    };
    for (const [previous, candidates] of Object.entries(previousAnchors)) {
      if (ids.has(previous)) continue;
      const target = candidates.map((id) => ids.get(id))
        .map((n) => n?.name === 'span' && n.attributes?.['aria-hidden'] === 'true' ? n.parent : n)
        .find((n): n is N => !!n && !isHidden(n));
      if (!target) continue;
      const alias: N = { type: 1, name: 'span', attributes: { id: previous, 'aria-hidden': 'true' }, children: [], parent: target };
      target.children = [alias, ...(target.children ?? [])];
      ids.set(previous, alias);
    }
  }

  // Preserve each anchor once, giving actual content priority over placeholder anchors.
  const placeholder = (n: N) => n.name === 'span' && n.attributes?.['aria-hidden'] === 'true'
    && !(n.children ?? []).some((c) => c.type === 1 || (c.value ?? '').trim());
  const contentIds = new Set<string>();
  walk(root, (n) => {
    if (n.type === 1 && n.attributes?.id && !placeholder(n)) contentIds.add(n.attributes.id);
  });
  const removeRedundant = (n: N) => {
    if (!n.children) return;
    n.children = n.children.filter((c) => {
      if (c.type === 1 && c.attributes?.id && placeholder(c)) {
        if (contentIds.has(c.attributes.id)) return false;
        contentIds.add(c.attributes.id);
      }
      removeRedundant(c);
      return true;
    });
  };
  removeRedundant(root);

  const replaceCategory = categoryReplacer(page);
  applyLandingVisibility(root as unknown as Parameters<typeof applyLandingVisibility>[0], page, replaceCategory ?? undefined);

  return renderSync(root);
}
