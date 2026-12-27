import { parse } from 'ultrahtml';
import { decodeHTML } from 'entities';

type N = { type: number; name?: string; value?: string; attributes?: Record<string, string>; children?: N[]; parent?: N };
type Schema = Record<string, any>;

const clean = (s: string) => s.replace(/[\s\u00a0]+/g, ' ').trim();
const compare = (s: unknown) => clean(decodeHTML(String(s ?? '')).replace(/<[^>]+>/g, ' ')).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const types = (s: Schema): string[] => [].concat(s?.['@type'] ?? []);

function isHidden(n: N): boolean {
  if (n.type !== 1) return false;
  return n.attributes?.hidden !== undefined || n.attributes?.['data-landing-hidden'] !== undefined
    || /display\s*:\s*none/i.test(n.attributes?.style ?? '')
    || ['script', 'style', 'svg', 'template', 'dialog', 'noscript'].includes(n.name ?? '');
}

function text(n: N | undefined): string {
  if (!n) return '';
  if (n.type === 2) return decodeHTML(n.value ?? '');
  if (isHidden(n)) return '';
  return (n.children ?? []).map(text).join(' ');
}

function all(n: N, test: (n: N) => boolean, out: N[] = []): N[] {
  if (n.type === 1 && test(n)) out.push(n);
  for (const c of n.children ?? []) all(c, test, out);
  return out;
}

function hiddenTree(n: N | undefined): boolean {
  for (let p = n; p; p = p.parent) if (isHidden(p)) return true;
  return false;
}

/** Keep landing-page answer markup consistent with the final content after admin edits. */
export function syncLandingFaqs(schemas: Schema[], html: string): Schema[] {
  const root = parse(html) as N;
  const visible = compare(text(root));
  const pairs = new Map<string, { name: string; answer: string }>();
  const hiddenQuestions = new Set<string>();

  for (const details of all(root, (n) => n.name === 'details')) {
    const summary = (details.children ?? []).find((n) => n.type === 1 && n.name === 'summary');
    if (!summary) continue;
    const rawName = clean((summary.children ?? []).map((n) => n.type === 2 ? decodeHTML(n.value ?? '') : text(n)).join(' '));
    if (hiddenTree(details)) {
      if (rawName) hiddenQuestions.add(compare(rawName));
      continue;
    }
    const answer = clean((details.children ?? []).filter((n) => n !== summary).map(text).join(' '));
    if (rawName && answer && !pairs.has(compare(rawName))) pairs.set(compare(rawName), { name: rawName, answer });
  }

  let found = false;
  const out: Schema[] = [];
  for (const schema of schemas) {
    if (!types(schema).includes('FAQPage')) {
      out.push(schema);
      continue;
    }
    found = true;
    const seen = new Set<string>();
    const questions: Schema[] = [];
    for (const q of ([] as Schema[]).concat(schema.mainEntity ?? [])) {
      const key = compare(q.name);
      if (!key || seen.has(key)) continue;
      const pair = pairs.get(key);
      if (!pair && (hiddenQuestions.has(key) || !visible.includes(key))) continue;
      seen.add(key);
      const answer = compare(q.acceptedAnswer?.text);
      if (pair && (!answer || !visible.includes(answer))) {
        questions.push({ ...q, acceptedAnswer: { ...q.acceptedAnswer, '@type': 'Answer', text: pair.answer } });
      } else {
        questions.push(q);
      }
    }
    if (questions.length) out.push({ ...schema, mainEntity: questions });
  }

  if (!found) {
    const faq = all(root, (n) => n.attributes?.id === 'faq' && !hiddenTree(n))[0];
    if (faq) {
      const questions: Schema[] = [];
      const seen = new Set<string>();
      for (const details of all(faq, (n) => n.name === 'details' && !hiddenTree(n))) {
        const summary = (details.children ?? []).find((n) => n.type === 1 && n.name === 'summary');
        const pair = summary ? pairs.get(compare(text(summary))) : undefined;
        if (!pair || seen.has(compare(pair.name))) continue;
        seen.add(compare(pair.name));
        questions.push({ '@type': 'Question', name: pair.name, acceptedAnswer: { '@type': 'Answer', text: pair.answer } });
      }
      if (questions.length) out.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: questions });
    }
  }
  return out;
}

const GENERIC = new Set(['ProfessionalService', 'Organization', 'WebSite', 'WebPage', 'BreadcrumbList', 'FAQPage']);

/** Describe directory pages that otherwise only carry the site-wide markup. */
export function collectionSchema(schemas: Schema[], html: string, path: string, canonical: string, name: string, description: string, resolve: (href: string) => string | undefined): Schema | null {
  if (!/^\/(?:services|certification|industries|equipment|resources|careers)(?:\/|$)/.test(path)) return null;
  if (/^\/resources\/events\/[^/]+$/.test(path)) return null;
  if (schemas.some((s) => types(s).some((t) => !GENERIC.has(t)))) return null;
  const root = parse(html) as N;
  const items: { name: string; url: string }[] = [];
  const seen = new Set<string>([path]);
  for (const a of all(root, (n) => n.name === 'a' && !hiddenTree(n))) {
    let inNav = false;
    for (let p = a.parent; p; p = p.parent) if (p.name === 'nav' || p.name === 'aside' || p.name === 'form') inNav = true;
    if (inNav) continue;
    const href = decodeHTML(a.attributes?.href ?? '');
    if (!href.startsWith('/') || href.startsWith('//')) continue;
    const resolved = resolve(href) ?? href;
    let url: URL;
    try { url = new URL(resolved, 'https://instacertify.com'); } catch { continue; }
    if (url.hostname !== 'instacertify.com') continue;
    const target = url.pathname.replace(/\/+$/, '') || '/';
    if (seen.has(target) || url.search || /fmcs/i.test(target)) continue;
    if (!/^\/(?:services|certification|industries|equipment|resources|careers|news-item)(?:\/|$)/.test(target)) continue;
    const heading = all(a, (n) => /^h[2-4]$/.test(n.name ?? ''))[0];
    const label = clean(text(heading ?? a));
    if (!label || /^(?:know more|get a quote|view test|read more|learn more|view details|next|previous)(?:\s*→)?$/i.test(label)) continue;
    if (/fmcs/i.test(label)) continue;
    seen.add(target);
    items.push({ name: label.length > 160 ? label.slice(0, 157).replace(/\s+\S*$/, '') + '…' : label, url: `https://instacertify.com${target}` });
    if (items.length >= 50) break;
  }
  if (!items.length) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name,
    description,
    url: canonical,
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: items.map((item, i) => ({ '@type': 'ListItem', position: i + 1, name: item.name, url: item.url })),
    },
  };
}

/** Describe service content pages whose products link directly to an enquiry form. */
export function fallbackServiceSchema(schemas: Schema[], html: string, path: string, canonical: string, title: string, description: string, siteUrl: string): Schema | null {
  if (!/^\/(?:services|certification)\/.+/.test(path)) return null;
  if (schemas.some((s) => types(s).some((t) => !GENERIC.has(t)))) return null;
  const h1 = all(parse(html) as N, (n) => n.name === 'h1' && !hiddenTree(n))[0];
  const heading = clean(text(h1));
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: /^rohs$/i.test(heading) ? 'RoHS Testing' : heading || title,
    description,
    provider: { '@id': `${siteUrl}/#organization` },
    areaServed: ['IN', 'Worldwide'],
    url: canonical,
  };
}
