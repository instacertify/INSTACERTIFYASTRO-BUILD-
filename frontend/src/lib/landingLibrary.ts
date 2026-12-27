import { getLatestPosts, getServices, getStandardCategories, linkResolver } from './content';
import { isCanonicalIndexable } from './relatedContent';
import { cleanServiceDetail } from './serviceContent';
import type { LandingPageRecord, Seo } from './types';

export type LibraryCategory = 'services' | 'standards' | 'guides' | 'updates';
export interface LibraryItem {
  t: string;
  u: string;
  c: LibraryCategory;
  s: string;
  d?: [string, string[]][];
  k?: string;
}

const plain = (value: unknown, max = 240): string => {
  if (typeof value !== 'string' && typeof value !== 'number') return '';
  const text = String(value)
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  return cut.slice(0, Math.max(cut.lastIndexOf(' '), max - 25)).trimEnd() + '…';
};

const excluded = (text: string) => /fmcs|foreign manufacturers certification scheme/i.test(text);

let cached: { at: number; data: Promise<LibraryItem[]> } | null = null;

export function getLandingLibrary(): Promise<LibraryItem[]> {
  if (cached && Date.now() - cached.at < 60_000) return cached.data;
  const data = buildLibrary();
  cached = { at: Date.now(), data };
  data.catch(() => { cached = null; });
  return data;
}

async function buildLibrary(): Promise<LibraryItem[]> {
  const [services, categories, blogs, news, updates, resolve] = await Promise.all([
    getServices(),
    getStandardCategories(),
    getLatestPosts('blog', 500),
    getLatestPosts('news', 500),
    getLatestPosts('update', 500),
    linkResolver(),
  ]);
  const items: LibraryItem[] = [];
  const seen = new Set<string>();
  const add = (item: LibraryItem, seo?: Seo | null) => {
    if (!item.t || !item.u?.startsWith('/') || item.u.startsWith('//')) return;
    if (excluded(`${item.t} ${item.u} ${item.s}`) || !isCanonicalIndexable(item.u, seo)) return;
    const resolved = resolve(item.u);
    if (!resolved || !resolved.startsWith('/') || resolved.startsWith('//')) return;
    item.u = resolved;
    if (seen.has(item.u)) return;
    seen.add(item.u);
    if (item.d) {
      item.d = item.d
        .map(([label, values]) => [label, values.map((v) => plain(v, 260)).filter((v) => v && !excluded(v))] as [string, string[]])
        .filter(([, values]) => values.length);
      if (!item.d.length) delete item.d;
    }
    if (item.k) {
      item.k = plain(item.k, 300);
      if (excluded(item.k)) delete item.k;
    }
    items.push(item);
  };

  for (const s of services) {
    const d = s.detail && !Array.isArray(s.detail) ? cleanServiceDetail(s.detail) : {};
    const hidden = d.hiddenSectionTabs ?? {};
    const details: [string, string[]][] = [];
    if (!hidden.overview) {
      const facts = (d.keyFacts ?? []).filter((f) => !/price|cost|fee|₹/i.test(`${f.label} ${f.value}`)).slice(0, 4);
      if (facts.length) details.push(['Key facts', facts.map((f) => `${f.label}: ${f.value}`)]);
      if (d.includes?.length) details.push(['What is included', d.includes.slice(0, 5)]);
    }
    if (!hidden.documents && d.documents?.length) {
      details.push(['Documents to prepare', d.documents.flatMap((g) => g.items ?? []).slice(0, 6)]);
    }
    if (!hidden.process && d.steps?.length) {
      details.push(['Process', d.steps.slice(0, 5).map((step, i) => `${i + 1}. ${step.title}${step.text ? ` — ${step.text}` : ''}`)]);
    }
    if (!hidden.validity && d.validity?.length) details.push(['Validity', d.validity.slice(0, 2)]);
    const summary = /[a-z][A-Z][a-z]/.test(s.summary ?? '') && d.lead ? d.lead : s.summary || d.summaryDetails?.directAnswer || d.lead;
    add({ t: plain(s.title, 160), u: s.url, c: 'services', s: plain(summary), d: details }, s.seo);
  }

  for (const category of categories) {
    for (const s of category.standards) {
      const products = (s.products ?? []).map((p) => p.name).filter(Boolean);
      const details: [string, string[]][] = [];
      const facts = [
        ...(s.isNumbers ?? []).slice(0, 3).map((n) => `Standard: ${n}`),
        ...(s.statusLabel ? [`Status: ${s.statusLabel}`] : []),
        ...(s.sector ? [`Sector: ${s.sector}`] : []),
      ];
      if (facts.length) details.push(['Standard details', facts]);
      if (products.length) details.push(['Products covered', [...new Set(products)].slice(0, 8)]);
      add({
        t: plain(s.title, 160),
        u: s.url,
        c: 'standards',
        s: plain(s.summary || category.title),
        d: details,
        k: [...(s.isNumbers ?? []), ...products.slice(0, 8)].join(' '),
      }, s.seo);
    }
  }

  for (const p of [...blogs, ...news, ...updates]) {
    add({
      t: plain(p.title, 180),
      u: p.url,
      c: p.type === 'blog' ? 'guides' : 'updates',
      s: plain(p.excerpt),
      k: p.category?.name ?? '',
    }, p.seo);
  }
  return items;
}

const STOP = new Set('a an and the of for in to on with from by is are as at or india indian services service testing test tests certification certificate certificates registration complete guide requirements requirement standards standard process how what why your new products product compliance lp get'.split(' '));
const TOPICS: [string, RegExp][] = [
  ['battery', /\bun ?38 ?3\b/i],  ['lmpc', /\blmpc\b|legal[- ]metrology/i],
  ['msds', /\bmsds\b|\bsds\b|safety[- ]data[- ]sheet/i],
  ['imei', /\bimei\b|\bicdr\b/i],
  ['epr', /\bepr\b|extended[- ]producer/i],
  ['saber', /\bsaber\b|\bsaso\b/i],
  ['soncap', /\bsoncap\b/i],
  ['gmark', /\bg[- ]?mark\b/i],
  ['emc', /\bemi\b|\bemc\b|\bcispr\b|electromagnetic/i],
  ['ip', /\bingress[- ]protection\b|\bip[- ]?(?:rating|testing|code)\b/i],
  ['nutrition', /\bnutrition(?:al)?\b|\bfssai\b/i],
  ['food', /\bfood\b|\bfssai\b/i],
  ['packaging', /\bpackaging\b/i],
  ['bis', /\bbis\b|\bisi\b|\bcrs\b|\bqco\b/i],
  ['iso', /\biso\s*(?:9001|14001|45001|27001|22000|13485|50001|20000|22301|37001|42001|certification|management)\b/i],
  ['ce', /\bce\b/i],
];

const normalize = (s: string) => s.toLowerCase().replace(/[-_/]+/g, ' ');
const tokens = (s: string) => [...new Set((normalize(s).match(/[a-z0-9]+/g) ?? []).filter((w) => w.length > 2 && !STOP.has(w)))];

export async function libraryForLanding(page: LandingPageRecord) {
  const [all, services] = await Promise.all([getLandingLibrary(), getServices()]);
  const service = services.find((s) => s.path === page.servicePath);
  const duplicate = page.content?.experience?.duplicate;
  const primary = `${page.path} ${duplicate?.category ?? ''} ${page.seo?.keyword ?? ''} ${page.content?.hero?.headline ?? ''}`;
  const source = normalize(`${primary} ${service?.title ?? ''} ${service?.path ?? ''}`);
  let topics = TOPICS.filter(([, re]) => re.test(normalize(primary)));
  if (!topics.length) topics = TOPICS.filter(([, re]) => re.test(source));
  if (!topics.length && duplicate?.source_path) {
    topics = TOPICS.filter(([, re]) => re.test(normalize(duplicate.source_path!)));
  }
  topics = topics.map(([name, re]) => name === 'battery'
    ? [name, /\bun ?38 ?3\b|\bbatter(?:y|ies)\b|\blithium\b/i]
    : [name, re]);
  // A specific topic should not be overwhelmed by a broader related topic.
  if (topics.some(([name]) => name === 'nutrition')) topics = topics.filter(([name]) => name !== 'packaging' && name !== 'food');
  const words = tokens(primary).filter((w) => !['export', 'exports', 'exporter', 'import', 'imports', 'importer', 'saudi', 'arabia', 'price', 'cost', 'free', 'hours'].includes(w));
  const ranked = all.filter((item) => !/good for clicks/i.test(item.t)).map((item) => {
    const title = normalize(`${item.t} ${item.u}`);
    const body = normalize(`${item.s} ${item.k ?? ''}`);
    let score = 0;
    const linked = !!service && (item.u === service.url || item.u === `/${service.path}`);
    if (linked) score += 100;
    let topicScore = 0;
    for (const [, re] of topics) {
      if (re.test(title)) topicScore += 8;
      else if (item.c !== 'standards' && re.test(body)) topicScore += 3;
    }
    score += topicScore;
    const titleWords = new Set(tokens(title));
    for (const w of words) if (titleWords.has(w)) score += 2;
    if (topics.length && !topicScore && !linked) score = 0;
    return { item, score };
  }).sort((a, b) => b.score - a.score);

  const limits: Record<LibraryCategory, number> = { services: 6, standards: 6, guides: 6, updates: 6 };
  const initial: LibraryItem[] = [];
  for (const category of Object.keys(limits) as LibraryCategory[]) {
    const matches = ranked.filter((x) => x.item.c === category && x.score >= 4).slice(0, limits[category]);
    initial.push(...matches.map((x) => x.item));
  }
  // Interleave categories so the default view shows a variety of information.
  const mixed: LibraryItem[] = [];
  const groups = (Object.keys(limits) as LibraryCategory[]).map((c) => initial.filter((i) => i.c === c));
  for (let i = 0; i < 9; i++) for (const g of groups) if (g[i]) mixed.push(g[i]);

  // Put the linked service first.
  mixed.sort((a, b) => Number(b.u === service?.url) - Number(a.u === service?.url));
  return { initial: mixed, total: all.length, service };
}
