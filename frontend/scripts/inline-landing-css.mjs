// Combines each page's stylesheets into one cached request, preserving their cascade order.
// Ad landing pages and the home page are almost always a first visit, so their stylesheet is inlined to save the
// render-blocking request. On the home page the common stylesheet is prefetched at low priority for the next page.
// Runs after `astro build`, before precompress.
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';

const DIST = resolve('dist');
const LANDING = join(DIST, 'lp');
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));

const cssCache = new Map();
const readCss = (href) => {
  if (!cssCache.has(href)) {
    const file = join(DIST, href);
    cssCache.set(href, existsSync(file) ? readFileSync(file, 'utf8') : null);
  }
  return cssCache.get(href);
};

const LINK = /<link rel="stylesheet" href="(\/_astro\/[^"]+\.css)">/g;
const combined = new Map();
const usage = new Map();

function combine(html) {
  const end = html.indexOf('</head>');
  if (end < 0) return html;
  const head = html.slice(0, end);
  const links = [...head.matchAll(LINK)];
  if (links.length < 2) return html;

  const start = links[0].index;
  const last = links[links.length - 1];
  const stop = last.index + last[0].length;
  const segment = head.slice(start, stop);
  const tokens = [...segment.matchAll(/<link rel="stylesheet" href="(\/_astro\/[^"]+\.css)">|<style>([\s\S]*?)<\/style>/g)];
  if (segment.replace(/<link rel="stylesheet" href="\/_astro\/[^"]+\.css">|<style>[\s\S]*?<\/style>/g, '').trim()) return html;

  const parts = [];
  for (const token of tokens) {
    const css = token[1] ? readCss(token[1]) : token[2];
    if (css === null || /@import\b|@charset\b/i.test(css)) return html;
    parts.push(css);
  }
  const content = parts.join('\n');
  if (!combined.has(content)) {
    const hash = createHash('sha256').update(content).digest('hex').slice(0, 12);
    const href = `/_astro/site.${hash}.css`;
    writeFileSync(join(DIST, href), content);
    combined.set(content, href);
  }
  const href = combined.get(content);
  usage.set(href, (usage.get(href) || 0) + 1);
  return head.slice(0, start) + `<link rel="stylesheet" href="${href}">` + html.slice(stop);
}

function save(file, before, after) {
  if (before === after) return false;
  writeFileSync(file, after);
  for (const ext of ['.br', '.gz']) rmSync(file + ext, { force: true });
  return true;
}

let count = 0;
let combinedPages = 0;
const home = join(DIST, 'index.html');
let homeDone = false;

for (const file of walk(DIST).filter((f) => f.endsWith('.html'))) {
  const html = readFileSync(file, 'utf8');
  let out = combine(html);
  if (out !== html) combinedPages++;

  const rel = relative(LANDING, file);
  const inLandingDir = !rel.startsWith('..') && !rel.includes(sep) && rel !== '';
  const landing = inLandingDir || /<header\b[^>]*\sdata-landing-header(?:[\s=>])/.test(out);
  const isHome = file === home;
  if (landing || isHome) {
    const before = out;
    out = out.replace(LINK, (tag, href) => {
      const css = readCss(href);
      if (css === null) return tag;
      const style = `<style>${css.replace(/<\/style/gi, '<\\/style')}</style>`;
      return isHome ? `${style}<link rel="prefetch" href="${href}" as="style">` : style;
    });
    if (out !== before) {
      if (isHome) homeDone = true;
      else count++;
    }
  }
  save(file, html, out);
}

// Most inner pages share one combined stylesheet; warm that file instead of only the base layout styles.
const common = [...usage].sort((a, b) => b[1] - a[1])[0]?.[0];
if (common && existsSync(home)) {
  const html = readFileSync(home, 'utf8');
  const out = html.replace(/<link rel="prefetch" href="\/_astro\/[^"]+\.css" as="style">/g, '')
    .replace('</head>', () => `<link rel="prefetch" href="${common}" as="style"></head>`);
  save(home, html, out);
}

console.log(`inline-landing-css: ${combinedPages} pages with combined stylesheets, ${count} landing pages${homeDone ? ' + home page' : ''} inlined`);
