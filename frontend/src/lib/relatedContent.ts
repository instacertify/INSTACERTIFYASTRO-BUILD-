import type { Post, Seo, Service } from './types';

const STOP = new Set('a an and the of for in to on with from by is are as at or india indian services service testing test tests certification certificate certificates registration complete guide requirements requirement standards standard process how what why your new part products product compliance 2024 2025 2026 2027'.split(' '));

const TOPICS: [string, RegExp][] = [
  ['lmpc', /\blmpc\b|legal[- ]metrology/i],
  ['msds', /\bmsds\b|\bsds\b|safety[- ]data[- ]sheet/i],
  ['rohs', /\brohs\b/i],
  ['reach', /\breach\b/i],
  ['imei', /\bimei\b|\bicdr\b/i],
  ['epr', /\bepr\b|extended[- ]producer/i],
  ['wpc', /\bwpc\b/i],
  ['saber', /\bsaber\b|\bsaso\b/i],
  ['gmark', /\bg[- ]?mark\b/i],
  ['fssai', /\bfssai\b/i],
  ['cdsco', /\bcdsco\b/i],
  ['bee', /\bbee\b/i],
  ['emc', /\bemi\b|\bemc\b|\bcispr\b|electromagnetic/i],
  ['battery', /batter(?:y|ies)|un[- ]?38[.-]?3/i],
  ['bis', /\bbis\b|\bisi\b|\bcrs\b|\bqco\b/i],
  ['ce', /\bce\b/i],
  ['iso', /\biso\b/i],
  ['toy', /\btoys?\b/i],
  ['food', /\bfood\b/i],
  ['environment', /\benvironment(?:al)?\b|\behs\b|green[- ]credit/i],
  ['business', /business[- ]licen[cs]es?|small[- ]compan(?:y|ies)|director[- ]identification|\bgst\b/i],
  ['labour', /\blabou?r\b|man[- ]power/i],
];

const cache = new WeakMap<object, { words: Set<string>; topics: Set<string> }>();
function info(item: { title: string; url: string }) {
  let value = cache.get(item);
  if (!value) {
    const text = `${item.title} ${item.url.split('/').pop() ?? ''}`.replace(/[-_/]+/g, ' ').toLowerCase();
    value = {
      words: new Set((text.match(/[a-z0-9]+/g) ?? []).filter((w) => w.length > 1 && !STOP.has(w))),
      topics: new Set(TOPICS.filter(([, re]) => re.test(text)).map(([name]) => name)),
    };
    cache.set(item, value);
  }
  return value;
}

export function isCanonicalIndexable(url: string, seo?: Seo | null): boolean {
  if (/noindex/i.test(seo?.robots ?? '')) return false;
  if (!seo?.canonical) return true;
  const clean = (v: string) => v.replace(/^https?:\/\/[^/]+/i, '').replace(/\/$/, '') || '/';
  return clean(seo.canonical) === clean(url);
}

function score(a: { title: string; url: string }, b: { title: string; url: string }): number {
  const x = info(a), y = info(b);
  let value = 0;
  for (const t of x.topics) if (y.topics.has(t)) value += t === 'bis' || t === 'iso' ? 2 : 5;
  for (const w of x.words) if (y.words.has(w)) value += /\d/.test(w) ? 3 : 1;
  return value;
}

const allowed = (title: string, url: string) => !/fmcs/i.test(`${title} ${url}`);

export function relatedGuides(service: Service, posts: Post[], limit = 4): Post[] {
  return posts
    .filter((p) => p.url !== service.url && allowed(p.title, p.url) && isCanonicalIndexable(p.url, p.seo))
    .map((p) => ({ p, score: score(service, p) + (p.relatedServices?.some((s) => s.url === service.url) ? 10 : 0) }))
    .filter((x) => x.score >= 4)
    .sort((a, b) => b.score - a.score || a.p.url.localeCompare(b.p.url))
    .slice(0, limit)
    .map((x) => x.p);
}

export function servicesForPost(post: Post, services: Service[], limit = 3): { title: string; url: string; path: string }[] {
  if (post.relatedServices?.length) return post.relatedServices;
  const available = services.filter((s) => allowed(s.title, s.url) && isCanonicalIndexable(s.url, s.seo));
  const matches = available
    .map((s) => ({ s, score: score(post, s) }))
    .filter((x) => x.score >= 4)
    .sort((a, b) => b.score - a.score || a.s.path.length - b.s.path.length || a.s.url.localeCompare(b.s.url))
    .slice(0, limit)
    .map(({ s }) => ({ title: s.title, url: s.url, path: s.path }));
  if (matches.length) return matches;

  const text = `${post.title} ${post.slug}`.replace(/[-_]+/g, ' ');
  if (/compan(?:y|ies)|director|gst|business|licen[cs]e/i.test(text)) {
    return [{ title: 'Indian registrations and business licences', url: '/services/indian-registration-compliances', path: 'services/indian-registration-compliances' }];
  }
  if (/labou?r|employment/i.test(text)) {
    return [{ title: 'Indian registrations and compliance services', url: '/services/indian-registration-compliances', path: 'services/indian-registration-compliances' }];
  }
  if (/test|product|import|export|cpsc|drone|vessel/i.test(text)) {
    return [{ title: 'Product testing services', url: '/services/testing', path: 'services/testing' }];
  }
  return [{ title: 'Certification and compliance services', url: '/services', path: 'services' }];
}

export interface OfficialSource { label: string; url: string }

/** Official authorities relevant to a service, selected from its name and URL. */
export function officialSources(service: Pick<Service, 'title' | 'path'>): OfficialSource[] {
  const text = `${service.title} ${service.path}`.replace(/[-_/]+/g, ' ');
  const sources: [RegExp, OfficialSource][] = [
    [/\bbis\b|\bisi\b|\bcrs\b|\bis \d/i, { label: 'Bureau of Indian Standards (BIS)', url: 'https://www.bis.gov.in/' }],
    [/\bwpc\b/i, { label: 'Wireless Planning and Coordination Wing (WPC)', url: 'https://www.wpc.gov.in/' }],
    [/\bemi\b|\bemc\b|\bcispr\b|electromagnetic/i, { label: 'International Electrotechnical Commission (IEC)', url: 'https://www.iec.ch/' }],
    [/\btec\b|\bmtcte\b/i, { label: 'Telecommunication Engineering Centre (TEC)', url: 'https://www.tec.gov.in/' }],
    [/\blmpc\b|legal metrology/i, { label: 'Department of Consumer Affairs', url: 'https://consumeraffairs.nic.in/' }],
    [/\bepr\b|extended producer|plastic waste|e waste/i, { label: 'Central Pollution Control Board (CPCB)', url: 'https://cpcb.nic.in/' }],
    [/\bfssai\b/i, { label: 'Food Safety and Standards Authority of India (FSSAI)', url: 'https://www.fssai.gov.in/' }],
    [/\bcdsco\b/i, { label: 'Central Drugs Standard Control Organisation (CDSCO)', url: 'https://cdsco.gov.in/' }],
    [/\bbee\b/i, { label: 'Bureau of Energy Efficiency (BEE)', url: 'https://beeindia.gov.in/' }],
    [/\bimei\b|\bicdr\b/i, { label: 'Department of Telecommunications', url: 'https://www.dot.gov.in/' }],
    [/\bsaber\b|\bsaso\b/i, { label: 'Saudi Standards, Metrology and Quality Organization (SASO)', url: 'https://www.saso.gov.sa/en' }],
    [/\bg mark\b|\bgso\b/i, { label: 'GCC Standardization Organization (GSO)', url: 'https://www.gso.org.sa/en/' }],
    [/\bce\b/i, { label: 'European Commission: CE marking', url: 'https://single-market-economy.ec.europa.eu/single-market/ce-marking_en' }],
    [/\brohs\b/i, { label: 'European Commission: RoHS Directive', url: 'https://environment.ec.europa.eu/topics/waste-and-recycling/rohs-directive_en' }],
    [/\breach\b/i, { label: 'European Chemicals Agency (ECHA)', url: 'https://echa.europa.eu/' }],
    [/\bukca\b/i, { label: 'UK government product marking guidance', url: 'https://www.gov.uk/guidance/using-the-ukca-marking' }],
    [/\bmsds\b|\bsds\b/i, { label: 'UNECE Globally Harmonized System (GHS)', url: 'https://unece.org/about-ghs' }],
    [/\bfcc\b/i, { label: 'US Federal Communications Commission (FCC)', url: 'https://www.fcc.gov/' }],
    [/\biec\b/i, { label: 'International Electrotechnical Commission (IEC)', url: 'https://www.iec.ch/' }],
    [/\biso\b/i, { label: 'International Organization for Standardization (ISO)', url: 'https://www.iso.org/' }],
  ];
  const matched = sources.filter(([re]) => re.test(text)).map(([, source]) => source);
  return matched.filter((source, i) => matched.findIndex((s) => s.url === source.url) === i).slice(0, 3);
}
