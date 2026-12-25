import type { APIRoute } from 'astro';
import { POST_TYPES, eventPlace, formatDate, getEquipment, getEvents, getIndustries, getPageCopy, getPosts, getServices, getStandardCategories, postTypes, regions } from '../lib/content';
import { isLabel } from '../lib/standards';
import type { SearchEntry, SearchGroup } from '../lib/siteSearch';
import type { PostType, Seo } from '../lib/types';

const KIND_GROUP: Record<string, SearchGroup> = { certification: 'c', testing: 't', registration: 'r', quality: 'q' };
const GENERIC_PRODUCT = /^(indian standard|product|products)$/i;
// "BIS ISI Mark Certification for Air Purifier IS 302 Part 1" → "Air Purifier"
const productFromTitle = (title: string) => title.replace(/^.*?\bfor\s+/i, '').replace(/\s+IS\s*\d.*$/i, '').trim();
const listed = (seo?: Pick<Seo, 'robots'> | null) => !/noindex/i.test(seo?.robots ?? '');
const clip = (text: string | null | undefined, max = 140) => (text ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

/** Everything the site search finds (home page hero, /search, 404), fetched when a visitor first uses the box. */
export const GET: APIRoute = async () => {
  const copy = await getPageCopy();
  const regionMeta = regions(copy);
  const typeMeta = postTypes(copy);
  const [services, categories, industries, events, posts, equipment] = await Promise.all([
    getServices(),
    getStandardCategories(),
    getIndustries(),
    getEvents(),
    Promise.all((Object.keys(POST_TYPES) as PostType[]).map((type) => getPosts(type))),
    getEquipment(),
  ]);
  const entries: SearchEntry[] = [];

  for (const s of services) {
    if (!listed(s.seo)) continue;
    entries.push({ g: KIND_GROUP[s.kind] ?? 'c', t: s.title, u: s.url, d: (s.region && regionMeta[s.region]?.label) || undefined, k: clip(s.summary) });
  }

  const products = new Set<string>();
  for (const c of categories) {
    for (const s of c.standards) {
      const hsn = [...new Set((s.products ?? []).map((p) => p.hsn).filter(Boolean))];
      const names = (s.products ?? []).map((p) => p.name).filter(Boolean);
      entries.push({ g: 's', t: s.title, u: s.url, d: [s.isNumbers.slice(0, 2).map(isLabel).join(' · '), hsn[0] && `HSN ${hsn[0]}`, c.title].filter(Boolean).join(' · '), k: [...s.isKeys, ...hsn, ...names].join(' ') });
      for (const p of s.products ?? []) {
        const name = (GENERIC_PRODUCT.test(p.name.trim()) ? productFromTitle(s.title) : p.name).trim();
        const key = `${s.url}|${name.toLowerCase()}`;
        if (!name || products.has(key)) continue;
        products.add(key);
        entries.push({ g: 'p', t: name, u: s.url, d: [isLabel(p.is_number.trim()), p.hsn && `HSN ${p.hsn}`, s.regulationStatus === 'voluntary' ? 'Voluntary' : s.regulationStatus === 'mandatory' ? 'Mandatory' : null].filter(Boolean).join(' · '), k: [p.hsn, p.is_number, s.regulationStatus].filter(Boolean).join(' ') });
      }
    }
  }

  for (const p of posts.flat()) {
    if (!listed(p.seo)) continue;
    entries.push({ g: 'a', t: p.title, u: p.url, d: [typeMeta[p.type].label, p.publishedAt && formatDate(p.publishedAt)].filter(Boolean).join(' · '), k: clip(p.excerpt) });
  }

  for (const i of industries) {
    if (listed(i.seo)) entries.push({ g: 'i', t: i.name, u: i.url, d: 'Industry', k: clip(i.summary) });
  }

  for (const e of events) {
    entries.push({ g: 'e', t: e.title, u: e.url, d: [formatDate(e.startsAt), eventPlace(e)].filter(Boolean).join(' · ') });
  }

  if (equipment) {
    entries.push({ g: 'm', t: 'Equipment', u: '/equipment', d: 'Testing instruments and laboratory equipment' });
    for (const category of equipment.categories) {
      entries.push({ g: 'm', t: category.name, u: category.url, d: 'Equipment category', k: category.summary ?? undefined });
    }
    for (const item of equipment.instruments) {
      entries.push({ g: 'm', t: item.name, u: item.url, d: [item.brand, item.modelNumber, item.category?.name].filter(Boolean).join(' · '), k: item.summary ?? undefined });
    }
  }

  return new Response(JSON.stringify(entries), { headers: { 'Content-Type': 'application/json' } });
};
