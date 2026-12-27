// Build additional discovery files from the final, canonical pages.
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const fromAstro = createRequire(require.resolve('astro/package.json'));
const resolveModule = (name) => {
  try { return require.resolve(`${name}/package.json`); }
  catch { return fromAstro.resolve(`${name}/package.json`); }
};
const ultraPackage = resolveModule('ultrahtml');
const { parse } = await import(new URL('./dist/index.js', pathToFileURL(ultraPackage)).href);
const { decodeHTML } = require('entities');

const DIST = resolve('dist');
const SITE = 'https://instacertify.com';
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => e.isDirectory()
  ? (e.name === '_astro' ? [] : walk(join(dir, e.name)))
  : [join(dir, e.name)]);
const clean = (s) => String(s ?? '').replace(/[\s\u00a0]+/g, ' ').trim();
const attr = (n, k) => decodeHTML(n?.attributes?.[k] ?? '');
const restricted = /\bFMCS\b|foreign manufacturers? certification scheme/i;
const price = /(?:₹|\bRs\.?|\bINR|\$|€|£)\s*\d|\b\d[\d,.]*\s*(?:rupees|INR)\b/i;
const safe = (s) => !!s && !restricted.test(s) && !price.test(s) && !/our (?:NABL[- ]?)?accredited/i.test(s);
const md = (s) => clean(s).replace(/[\[\]]/g, '');
const xml = (s) => String(s ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');

function all(n, test, out = []) {
  if (n.type === 1 && test(n)) out.push(n);
  for (const c of n.children ?? []) all(c, test, out);
  return out;
}
function text(n) {
  if (!n) return '';
  if (n.type === 2) return decodeHTML(n.value ?? '');
  if (['script', 'style', 'svg', 'template', 'noscript'].includes(n.name)) return '';
  return (n.children ?? []).map(text).join(' ');
}
function hidden(n) {
  for (let p = n; p; p = p.parent) {
    if (p.type === 1 && (p.attributes?.hidden !== undefined || p.attributes?.['data-landing-hidden'] !== undefined
      || /display\s*:\s*none/i.test(p.attributes?.style ?? ''))) return true;
  }
  return false;
}
function write(name, content) {
  const file = join(DIST, name);
  writeFileSync(file, content);
  for (const ext of ['.br', '.gz']) rmSync(file + ext, { force: true });
}

const sitemapFile = join(DIST, 'sitemap.xml');
const sitemap = new Set();
for (const f of readdirSync(DIST).filter((f) => /^sitemap(?:-\d+)?\.xml$/.test(f))) {
  for (const m of readFileSync(join(DIST, f), 'utf8').matchAll(/<loc>(.*?)<\/loc>/g)) sitemap.add(decodeHTML(m[1]));
}

const pages = new Map();
for (const file of walk(DIST).filter((f) => f.endsWith('.html'))) {
  const path = '/' + relative(DIST, file).replace(/\\/g, '/').replace(/\.html$/, '').replace(/(^|\/)index$/, '');
  const url = SITE + path;
  if (!sitemap.has(url)) continue;
  const html = readFileSync(file, 'utf8');
  const doc = parse(html);
  const head = all(doc, (n) => n.name === 'head')[0] ?? doc;
  const canonical = attr(all(head, (n) => n.name === 'link' && attr(n, 'rel') === 'canonical')[0], 'href');
  const metas = all(head, (n) => n.name === 'meta');
  const meta = (key) => attr(metas.find((n) => attr(n, 'name') === key || attr(n, 'property') === key), 'content');
  if (canonical !== url || /noindex/i.test(meta('robots'))) continue;
  const main = all(doc, (n) => n.name === 'main')[0];
  if (!main) continue;
  const h1 = all(main, (n) => n.name === 'h1' && !hidden(n))[0];
  const title = clean(text(h1)) || clean(text(all(head, (n) => n.name === 'title')[0]));
  if (restricted.test(`${path} ${title}`)) continue;
  const schemas = [];
  for (const s of all(doc, (n) => n.name === 'script' && attr(n, 'type') === 'application/ld+json')) {
    try {
      const data = JSON.parse((s.children ?? []).map((c) => c.value ?? '').join(''));
      for (const item of [].concat(data)) schemas.push(...(item['@graph'] ?? [item]));
    } catch { /* The schema audit reports invalid structured data. */ }
  }
  const types = schemas.flatMap((s) => [].concat(s['@type'] ?? []));
  const faq = schemas.find((s) => [].concat(s['@type'] ?? []).includes('FAQPage'));
  const article = schemas.find((s) => [].concat(s['@type'] ?? []).some((t) => ['BlogPosting', 'NewsArticle', 'Article'].includes(t)));
  const service = schemas.find((s) => [].concat(s['@type'] ?? []).includes('Service'));
  const paragraphs = all(main, (n) => n.name === 'p' && !hidden(n))
    .map((n) => clean(text(n)))
    .filter((p) => p.length >= 60 && p.length <= 700 && safe(p));
  pages.set(path, {
    path, url, title,
    description: meta('description'),
    types, article, service,
    published: meta('article:published_time') || article?.datePublished || '',
    modified: meta('article:modified_time') || '',
    author: [].concat(article?.author ?? [])[0]?.name ?? '',
    paragraphs: [...new Set(paragraphs)].slice(0, 3),
    faqs: [].concat(faq?.mainEntity ?? []).map((q) => ({ q: clean(q.name), a: clean(q.acceptedAnswer?.text) }))
      .filter((f) => safe(f.q) && safe(f.a)),
    organization: schemas.find((s) => [].concat(s['@type'] ?? []).includes('ProfessionalService')),
    offices: schemas.filter((s) => [].concat(s['@type'] ?? []).includes('LocalBusiness')),
    landing: /<header\b[^>]*\sdata-landing-header(?:[\s=>])/.test(html),
  });
}

const list = [...pages.values()];
const entry = (p) => {
  const description = safe(p.description) ? `: ${clean(p.description)}` : '';
  return `- [${md(p.title)}](${p.url})${description}`;
};
const newest = (a, b) => (Date.parse(b.published) || 0) - (Date.parse(a.published) || 0) || a.path.localeCompare(b.path);
const articles = list.filter((p) => p.article).sort(newest);
const home = pages.get('/');
const contact = pages.get('/contact');
const org = home?.organization;

const llmsPath = join(DIST, 'llms.txt');
if (existsSync(llmsPath)) {
  let llms = readFileSync(llmsPath, 'utf8');
  const start = '<!-- additional discovery -->';
  const end = '<!-- end additional discovery -->';
  if (llms.includes(start)) {
    llms = llms.slice(0, llms.indexOf(start)) + llms.slice(llms.indexOf(end) + end.length);
  }
  const listed = new Set([...llms.matchAll(/\]\((https?:\/\/[^)]+)\)/g)].map((m) => m[1]));
  const groups = [];
  const addGroup = (heading, entries, limit = Infinity) => {
    const chosen = [];
    for (const p of entries) {
      if (chosen.length >= limit) break;
      if (listed.has(p.url)) continue;
      listed.add(p.url);
      chosen.push(p);
    }
    if (chosen.length) groups.push(`## ${heading}\n${chosen.map(entry).join('\n')}`);
  };
  addGroup('Industries', list.filter((p) => p.path === '/industries' || p.path.startsWith('/industries/')));
  addGroup('Service overviews', list.filter((p) => p.landing || (p.path.split('/').length === 2 && p.service)));
  addGroup('Standards categories', list.filter((p) => /^\/resources\/standards\/[^/]+$/.test(p.path)));
  addGroup('News and regulatory updates', articles.filter((p) => !p.types.includes('BlogPosting')), 20);
  addGroup('Company and trust', list.filter((p) => ['/trust', '/careers', '/html-sitemap'].includes(p.path)));

  const address = (a) => a ? [a.streetAddress, a.addressLocality, a.addressRegion, a.postalCode, a.addressCountry].filter(Boolean).join(', ') : '';
  const offices = [];
  if (org?.address) offices.push(`- ${md(org.name)}: ${clean(address(org.address))}`);
  for (const o of contact?.offices ?? []) {
    if (o.address) offices.push(`- ${md(o.name)}: ${clean(address(o.address))}`);
  }
  if (offices.length) groups.push(`## Offices\n${[...new Set(offices)].join('\n')}`);
  if (org?.sameAs?.length) groups.push(`## Official profiles\n${org.sameAs.map((u) => {
    let label = u;
    try { label = new URL(u).hostname.replace(/^www\./, ''); } catch {}
    return `- [${md(org.name)} on ${md(label)}](${u})`;
  }).join('\n')}`);
  groups.push(`## Optional\n- [Detailed answers](${SITE}/llms-full.txt): Descriptions and frequently asked questions from the main service pages.\n- [Latest articles feed](${SITE}/rss.xml): Recent guides, news and regulatory updates.`);

  write('llms.txt', `${llms.trimEnd()}\n\n${start}\n${groups.join('\n\n')}\n${end}\n`);
}

const priority = [
  '/', '/about', '/contact', '/faq',
  '/certification/india/bis-crs-mark-certification',
  '/certification/india/wpc-eta-approval',
  '/services/indian-registration-compliances/business-licenses/lmpc-for-packaging',
  '/lmpc-packaging-india',
  '/certification/emea/saber-certification',
  '/emi-emc-testing',
];
const selected = [];
const seen = new Set();
const select = (p) => {
  if (p && !seen.has(p.path)) { seen.add(p.path); selected.push(p); }
};
priority.forEach((p) => select(pages.get(p)));
list.filter((p) => p.path === '/services' || p.path === '/industries' || p.path.startsWith('/industries/')).forEach(select);
list.filter((p) => p.service && !p.landing && p.faqs.length && !p.path.startsWith('/resources/standards/')).slice(0, 120).forEach(select);
list.filter((p) => p.landing).forEach(select);
articles.slice(0, 20).forEach(select);

const details = selected.map((p) => {
  const lines = [`## ${md(p.title)}`, `Source: ${p.url}`];
  if (p.modified) lines.push(`Last modified: ${p.modified.slice(0, 10)}`);
  const intro = p.paragraphs.length ? p.paragraphs : safe(p.description) ? [clean(p.description)] : [];
  lines.push(...intro);
  for (const f of p.faqs.slice(0, 6)) lines.push(`### ${md(f.q)}\n${f.a}`);
  return lines.join('\n\n');
});
write('llms-full.txt', `# ${md(org?.name || 'Instacertify')}\n\n> ${clean(org?.description || home?.description || '')}\n\n${md(org?.name || 'Instacertify')} is a private consultancy. It is not a government body, laboratory or certification body.\n\n${details.join('\n\n---\n\n')}\n`);

const feedItems = articles.slice(0, 50).map((p) => {
  const date = new Date(p.published);
  return [
    '    <item>',
    `      <title>${xml(p.title)}</title>`,
    `      <link>${xml(p.url)}</link>`,
    `      <guid isPermaLink="true">${xml(p.url)}</guid>`,
    `      <description>${xml(p.description)}</description>`,
    ...(p.published && !Number.isNaN(date.getTime()) ? [`      <pubDate>${date.toUTCString()}</pubDate>`] : []),
    ...(p.article?.articleSection ? [`      <category>${xml(p.article.articleSection)}</category>`] : []),
    '    </item>',
  ].join('\n');
});
const latest = articles.map((p) => Date.parse(p.published)).find((d) => !Number.isNaN(d));
write('rss.xml', `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${xml(org?.name || 'Instacertify')}</title>
    <link>${SITE}/</link>
    <description>${xml(org?.description || 'Certification, testing and regulatory compliance guides.')}</description>
    <language>en-in</language>
    <atom:link href="${SITE}/rss.xml" rel="self" type="application/rss+xml" />
${latest ? `    <lastBuildDate>${new Date(latest).toUTCString()}</lastBuildDate>\n` : ''}${feedItems.join('\n')}
  </channel>
</rss>
`);
console.log(`discovery-files: ${pages.size} indexable pages, ${selected.length} detailed entries, ${feedItems.length} feed items`);
