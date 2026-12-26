// Checks every URL in the sitemap.
// Usage:
//   node scripts/seo-check.mjs                         (checks frontend/dist)
//   node scripts/seo-check.mjs --dist frontend/dist
//   node scripts/seo-check.mjs --base http://localhost:3000
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const option = (name) => {
  const i = args.indexOf(name);
  if (i >= 0) return args[i + 1];
  return args.find((a) => a.startsWith(name + '='))?.slice(name.length + 1);
};
const base = (option('--base') ?? process.env.BASE_URL ?? '').replace(/\/$/, '');
const dist = resolve(option('--dist') ?? join(root, 'frontend', 'dist'));
const SITE = 'https://instacertify.com';

const decode = (s = '') => s.replace(/&(?:amp|quot|apos|lt|gt|#39|#x27);/gi, (m) => ({
  '&amp;': '&', '&quot;': '"', '&apos;': "'", '&lt;': '<', '&gt;': '>', '&#39;': "'", '&#x27;': "'",
})[m.toLowerCase()] ?? m);

function attributes(tag) {
  const out = {};
  for (const m of tag.replace(/^<\w+/, '').matchAll(/([^\s=<>/"']+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g)) {
    out[m[1].toLowerCase()] = decode(m[2] ?? m[3] ?? m[4] ?? '');
  }
  return out;
}

const redirects = new Map();
if (!base) {
  if (!existsSync(dist)) {
    console.error(`Build not found: ${dist}. Run the frontend build or pass --base <url>.`);
    process.exit(1);
  }
  const file = join(dist, 'redirects.caddy');
  if (existsSync(file)) {
    for (const line of readFileSync(file, 'utf8').split('\n')) {
      const [kind, from, to] = line.trim().split(/\s+/);
      if (kind === 'redir') redirects.set(from.toLowerCase(), { status: 301, location: to });
      if (kind === 'error') redirects.set(from.toLowerCase(), { status: Number(to) || 410 });
    }
  }
}

async function load(path) {
  if (base) {
    let lastError;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const res = await fetch(base + path, { redirect: 'manual', signal: AbortSignal.timeout(30000) });
        return {
          status: res.status,
          location: res.headers.get('location'),
          robots: res.headers.get('x-robots-tag') ?? '',
          body: res.status === 200 ? await res.text() : '',
        };
      } catch (error) {
        lastError = error;
        if (attempt < 2) await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
      }
    }
    throw lastError;
  }
  const redirect = redirects.get(path.toLowerCase());
  if (redirect) return { ...redirect, robots: '', body: '' };
  if (path !== '/' && (path.endsWith('/') || path.endsWith('.html'))) return { status: 301, location: path, robots: '', body: '' };
  const decoded = decodeURIComponent(path);
  const candidates = decoded === '/' ? ['index.html'] : [decoded.slice(1), decoded.slice(1) + '.html', join(decoded.slice(1), 'index.html')];
  for (const candidate of candidates) {
    const file = resolve(dist, candidate);
    if (file.startsWith(dist + sep) && existsSync(file) && statSync(file).isFile()) {
      return { status: 200, robots: '', body: readFileSync(file, 'utf8') };
    }
  }
  return { status: 404, robots: '', body: '' };
}

const errors = [];
const fail = (url, message) => errors.push(`${url}: ${message}`);

async function sitemap(path, seen = new Set()) {
  if (seen.has(path)) return [];
  seen.add(path);
  const res = await load(path);
  if (res.status !== 200) throw new Error(`Sitemap ${path} returned ${res.status}`);
  const locs = [...res.body.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/gi)].map((m) => decode(m[1]));
  if (/<sitemapindex\b/i.test(res.body)) {
    const nested = [];
    for (const loc of locs) nested.push(...await sitemap(new URL(loc).pathname, seen));
    return nested;
  }
  if (!/<urlset\b/i.test(res.body)) throw new Error(`${path} is not a sitemap`);
  return locs;
}

try {
  const urls = await sitemap('/sitemap.xml');
  if (!urls.length) throw new Error('The sitemap contains no URLs');
  const seen = new Set();
  let index = 0;
  const worker = async () => {
    while (index < urls.length) {
      const url = urls[index++];
      try {
        if (seen.has(url)) fail(url, 'duplicate sitemap URL');
        seen.add(url);
        const parsed = new URL(url);
        if (parsed.origin !== SITE) fail(url, `URL is not on ${SITE}`);
        if (parsed.pathname !== '/' && parsed.pathname.endsWith('/')) fail(url, 'URL has a trailing slash');
        const res = await load(parsed.pathname + parsed.search);
        if (res.status >= 300 && res.status < 400) {
          fail(url, `redirect ${res.status} to ${res.location ?? '(unknown)'}`);
          continue;
        }
        if (res.status !== 200) {
          fail(url, `HTTP ${res.status}`);
          continue;
        }
        const head = res.body.split(/<\/head>/i)[0];
        const canonicals = [...head.matchAll(/<link\b[^>]*>/gi)].map((m) => attributes(m[0])).filter((a) => (a.rel ?? '').toLowerCase().split(/\s+/).includes('canonical'));
        const metas = [...head.matchAll(/<meta\b[^>]*>/gi)].map((m) => attributes(m[0]));
        const robots = [res.robots, ...metas.filter((m) => /^(robots|googlebot)$/i.test(m.name ?? '')).map((m) => m.content ?? '')].join(',');
        if (/\b(noindex|none)\b/i.test(robots)) fail(url, `noindex (${robots})`);
        if (!canonicals.length) fail(url, 'missing canonical');
        else if (canonicals.length > 1) fail(url, `${canonicals.length} canonical tags`);
        else if (canonicals[0].href !== url) fail(url, `canonical is ${canonicals[0].href}`);
        const og = metas.filter((m) => m.property === 'og:url');
        if (og.length !== 1 || og[0].content !== url) fail(url, `og:url is ${og.map((m) => m.content).join(', ') || 'missing'}`);
        for (const m of res.body.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
          try { JSON.parse(m[1]); } catch { fail(url, 'invalid JSON-LD'); }
        }
      } catch (error) {
        fail(url, error instanceof Error ? error.message : String(error));
      }
    }
  };
  await Promise.all(Array.from({ length: base ? 8 : 1 }, worker));
  for (const error of errors.sort()) console.error(error);
  console.log(`seo-check: ${urls.length} sitemap URLs checked (${base || dist}), ${errors.length} errors`);
  process.exitCode = errors.length ? 1 : 0;
} catch (error) {
  console.error(`seo-check: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
}
