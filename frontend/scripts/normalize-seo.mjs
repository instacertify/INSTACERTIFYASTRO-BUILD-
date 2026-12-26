// Point every rendered internal link directly at its final address, including links inside CMS content.
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const DIST = resolve('dist');
const SITE = 'https://instacertify.com';
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
const decode = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const encode = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
const PROTECTED = /(<script\b[^>]*>[\s\S]*?<\/script\s*>|<style\b[^>]*>[\s\S]*?<\/style\s*>|<textarea\b[^>]*>[\s\S]*?<\/textarea\s*>|<!--[\s\S]*?-->)/gi;

const redirects = new Map();
const removed = new Set();
const redirectFile = join(DIST, 'redirects.caddy');
if (existsSync(redirectFile)) {
  for (const line of readFileSync(redirectFile, 'utf8').split('\n')) {
    const [kind, from, to] = line.trim().split(/\s+/);
    if (!from) continue;
    if (kind === 'redir' && to) redirects.set(from.toLowerCase(), to.replace('{?query}', ''));
    if (kind === 'error') removed.add(from.toLowerCase());
  }
}

function split(url) {
  const m = url.match(/^([^?#]*)(\?[^#]*)?(#.*)?$/);
  return { path: m?.[1] ?? url, query: m?.[2] ?? '', hash: m?.[3] ?? '' };
}

function local(href) {
  if (href.startsWith('/') && !href.startsWith('//')) return href;
  const m = href.match(/^https?:\/\/(?:www\.)?instacertify\.com(?=\/|$|[?#])(.*)$/i);
  if (!m) return null;
  return m[1] ? (m[1].startsWith('/') ? m[1] : '/' + m[1]) : '/';
}

export function finalLink(href) {
  let current = local(href);
  if (current === null) return href;
  const seen = new Set();
  for (let i = 0; i < 30; i++) {
    let { path, query, hash } = split(current);
    if (path === '/index.html') path = '/';
    else if (path.endsWith('.html')) path = path.slice(0, -5);
    if (path.length > 1) path = path.replace(/\/+$/, '') || '/';
    const target = redirects.get(path.toLowerCase());
    if (!target) {
      current = path + query + hash;
      break;
    }
    if (seen.has(path.toLowerCase())) return href;
    seen.add(path.toLowerCase());
    const next = local(target);
    if (next === null) return target;
    const t = split(next);
    const queries = [t.query.slice(1), query.slice(1)].filter(Boolean);
    current = t.path + (queries.length ? '?' + queries.join('&') : '') + (t.hash || hash);
  }
  // Preserve the original form when nothing redirects or needs normalizing.
  const original = local(href);
  if (current === original && !/^http:\/\/|^https?:\/\/www\./i.test(href)) return href;
  return /^https?:/i.test(href) ? SITE + current : current;
}

let changedLinks = 0;
const cache = new Map();
for (const file of walk(DIST).filter((f) => f.endsWith('.html'))) {
  const html = readFileSync(file, 'utf8');
  const parts = html.split(PROTECTED);
  for (let i = 0; i < parts.length; i += 2) {
    parts[i] = parts[i].replace(/<a\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi, (tag) =>
      tag.replace(/(\shref\s*=\s*)(["'])(.*?)\2/i, (all, prefix, quote, value) => {
        const href = decode(value);
        if (!cache.has(href)) cache.set(href, finalLink(href));
        const next = cache.get(href);
        if (next === href) return all;
        changedLinks++;
        return `${prefix}"${encode(next)}"`;
      }),
    );
  }
  const out = parts.join('');
  if (out !== html) {
    writeFileSync(file, out);
    for (const ext of ['.br', '.gz']) rmSync(file + ext, { force: true });
  }
}

let removedUrls = 0;
for (const file of readdirSync(DIST).filter((f) => /^sitemap(?:-\d+)?\.xml$/.test(f))) {
  const path = join(DIST, file);
  const xml = readFileSync(path, 'utf8');
  const out = xml.replace(/<url>[\s\S]*?<\/url>/g, (entry) => {
    const loc = entry.match(/<loc>([^<]+)<\/loc>/)?.[1];
    if (!loc) return entry;
    const p = new URL(decode(loc)).pathname;
    const built = existsSync(join(DIST, p === '/' ? 'index.html' : p.slice(1) + '.html'));
    if (built && !redirects.has(p.toLowerCase()) && !removed.has(p.toLowerCase())) return entry;
    removedUrls++;
    return '';
  });
  if (out !== xml) writeFileSync(path, out);
}
console.log(`normalize-seo: ${changedLinks} internal links updated, ${removedUrls} sitemap URLs removed`);
