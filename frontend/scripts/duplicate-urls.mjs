// Lists industry URLs that exist at both /{slug} and /industries/{slug}, plus same-page rewrites.
// Usage: node scripts/duplicate-urls.mjs
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const DIST = resolve('dist');
if (!existsSync(DIST)) {
  console.error('dist/ not found — run `npm run build` first.');
  process.exit(1);
}

const walk = (dir) => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)]));
const pages = walk(DIST)
  .filter((f) => f.endsWith('.html') && !f.includes('_astro'))
  .map((f) => '/' + relative(DIST, f).replace(/\\/g, '/').replace(/\.html$/, '').replace(/(^|\/)index$/, ''));

const industries = pages.filter((p) => p.startsWith('/industries/') && p !== '/industries');
const pairs = industries
  .map((canonical) => {
    const slug = canonical.slice('/industries/'.length);
    const root = `/${slug}`;
    return pages.includes(root) ? { root, canonical } : null;
  })
  .filter(Boolean);

const samePage = [];
if (existsSync(join(DIST, 'redirects.caddy'))) {
  for (const line of readFileSync(join(DIST, 'redirects.caddy'), 'utf8').split('\n')) {
    const [kind, from, to] = line.trim().split(/\s+/);
    if (kind === 'rewrite' && from && to) samePage.push(`${from} shows ${to}`);
  }
}

console.log(`Industry duplicate pairs: ${pairs.length}`);
for (const pair of pairs) console.log(`  ${pair.root}  canonical ${pair.canonical}`);
console.log(`Same-page rewrites: ${samePage.length}`);
for (const line of samePage) console.log(`  ${line}`);
