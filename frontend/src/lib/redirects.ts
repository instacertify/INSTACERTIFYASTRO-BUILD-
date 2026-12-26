import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { getPosts, getRedirects, getServiceIndex } from './content';
import { publicQualityPaths } from './publicPaths';

export interface SiteRedirect {
  from: string;
  to: string;
  status: number;
}

const isRedirect = (r: SiteRedirect) => r.status !== 200 && r.status !== 410;
const validFrom = (from: string) => /^\/[\w\-./]*$/.test(from);
const validTo = (to: string) => /^(?:\/(?!\/)[^\s"'<>\\{}`\u0000-\u001F\u007F]*|https?:\/\/[^\s"'<>\\{}`\u0000-\u001F\u007F]+)$/.test(to);

export function splitUrl(url: string): { path: string; query: string; hash: string } {
  const m = url.match(/^([^?#]*)(\?[^#]*)?(#.*)?$/);
  return { path: m?.[1] ?? url, query: m?.[2] ?? '', hash: m?.[3] ?? '' };
}

export function localUrl(url: string): string {
  return url.replace(/^https?:\/\/(?:www\.)?instacertify\.com(?=\/|$|[?#])/i, '').replace(/^(?=$|[?#])/, '/');
}

function canonicalTarget(url: string): string {
  const local = localUrl(url);
  if (!local.startsWith('/') || local.startsWith('//')) return url;
  const { path, query, hash } = splitUrl(publicQualityPaths(local));
  let clean = path;
  if (clean === '/index.html') clean = '/';
  else if (clean.endsWith('.html')) clean = clean.slice(0, -5);
  if (clean.length > 1) clean = clean.replace(/\/+$/, '') || '/';
  return clean + query + hash;
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  text = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell.replace(/\r$/, '')); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell.replace(/\r$/, '')); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim()));
}

function csvRedirects(): SiteRedirect[] {
  const file = [resolve(process.cwd(), '../seo-input/redirect-map.csv'), resolve(process.cwd(), 'seo-input/redirect-map.csv')].find(existsSync);
  if (!file) return [];
  const [header, ...rows] = parseCsv(readFileSync(file, 'utf8'));
  if (!header) return [];
  const oldIndex = header.findIndex((h) => h.trim() === 'old_url');
  const newIndex = header.findIndex((h) => h.trim() === 'new_url');
  if (oldIndex < 0 || newIndex < 0) {
    console.warn('[redirects] seo-input/redirect-map.csv needs old_url,new_url columns.');
    return [];
  }
  return rows.flatMap((r) => {
    const from = localUrl((r[oldIndex] ?? '').trim());
    const to = (r[newIndex] ?? '').trim();
    if (!validFrom(from) || !validTo(to) || from === '/') {
      console.warn(`[redirects] Skipped unsupported CSV row: ${r.join(', ')}`);
      return [];
    }
    return [{ from, to, status: 301 }];
  });
}

function resolveChains(list: SiteRedirect[]): SiteRedirect[] {
  const byFrom = new Map(list.filter(isRedirect).map((r) => [r.from.toLowerCase(), r]));
  return list.map((r) => {
    if (r.status === 410) return r;
    let to = publicQualityPaths(r.to);
    if (!isRedirect(r)) return { ...r, to };
    to = canonicalTarget(to);
    const seen = new Set([r.from.toLowerCase()]);
    for (let i = 0; i < 30; i++) {
      const parts = splitUrl(to);
      const key = parts.path.toLowerCase();
      if (seen.has(key)) {
        console.warn(`[redirects] Redirect loop involving ${r.from}; keeping the original rule.`);
        return r;
      }
      seen.add(key);
      const next = byFrom.get(key);
      if (!next) break;
      const target = splitUrl(canonicalTarget(next.to));
      const queries = [target.query.slice(1), parts.query.slice(1)].filter(Boolean);
      to = target.path + (queries.length ? `?${queries.join('&')}` : '') + (target.hash || parts.hash);
    }
    if (splitUrl(to).path.toLowerCase() === r.from.toLowerCase()) return r;
    return { ...r, to };
  });
}

/** Admin redirects plus the site's permanent legacy addresses, each resolved to its final destination. */
export async function getSiteRedirects(): Promise<SiteRedirect[]> {
  const [admin, posts, services] = await Promise.all([getRedirects(), getPosts('blog'), getServiceIndex()]);
  const map = new Map<string, SiteRedirect>();
  for (const r of admin) {
    if (!validFrom(r.from)) continue;
    if (r.status !== 410 && (r.from === r.to || !validTo(r.to))) continue;
    if (r.status === 200 && !r.to.startsWith('/')) continue;
    map.set(r.from.toLowerCase(), r);
  }
  const add = (from: string, to: string) => {
    if (validFrom(from)) map.set(from.toLowerCase(), { from, to, status: 301 });
  };

  for (const r of csvRedirects()) map.set(r.from.toLowerCase(), r);

  if (posts.length) add('/blog', '/resources/blogs');
  for (const post of posts) {
    if (!post.url.startsWith('/resources/blogs/')) continue;
    const slug = post.url.slice('/resources/blogs/'.length);
    if (slug && !slug.includes('/')) add(`/blog/${slug}`, post.url);
  }
  add('/services/qualitiy', '/services/quality');
  for (const service of services) {
    if (service.path.startsWith('services/quality/')) {
      add(`/${service.path.replace(/^services\/quality\//, 'services/qualitiy/')}`, `/${service.path}`);
    }
  }
  return resolveChains([...map.values()]);
}
