// Combines each page's stylesheets into one cached request, preserving their cascade order.
// Ad landing pages and the home page are almost always a first visit, so their stylesheet is inlined to save the
// render-blocking request. On the home page the common stylesheet is prefetched at low priority for the next page.
// Runs after `astro build`, before precompress.
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { landingCssContext, pruneLandingCss } from './landing-css.mjs';

const DIST = resolve('dist');
const LANDING = join(DIST, 'lp');
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));

const require = createRequire(import.meta.url);
let postcss = null;
try {
  postcss = require('postcss');
} catch {
  try { postcss = createRequire(require.resolve('astro/package.json'))('postcss'); } catch { /* Keep the complete stylesheet. */ }
}

const DESIGNS = new Set(['unified-landing', 'emc-landing', 'msds-landing', 'lmpc-landing', 'wpc-landing']);
const scopedCache = new Map();

// The shared route bundles every landing design. Remove only rules that require a different design on <body>.
function scopeToDesign(css, html) {
  if (!postcss) return css;
  const body = html.match(/<body\b[^>]*\sclass="([^"]*)"/i)?.[1];
  if (!body) return css;
  const present = body.split(/\s+/).filter((c) => DESIGNS.has(c)).sort();
  if (!present.length) return css;
  const key = `${present.join(',')}|${createHash('sha256').update(css).digest('hex')}`;
  if (scopedCache.has(key)) return scopedCache.get(key);
  try {
    const root = postcss.parse(css);
    root.walkRules((rule) => {
      if (rule.parent?.type === 'atrule' && /keyframes$/i.test(rule.parent.name)) return;
      const selectors = rule.selectors;
      const kept = selectors.filter((selector) => {
        const match = selector.trim().match(/^body((?:\.[\w-]+)+)(?=$|[\s>+~.#:\[])/);
        if (!match) return true;
        return match[1].slice(1).split('.').every((c) => !DESIGNS.has(c) || present.includes(c));
      });
      if (kept.length === selectors.length) return;
      if (!kept.length) rule.remove();
      else rule.selectors = kept;
    });
    root.walkAtRules((rule) => {
      if (rule.nodes && !rule.nodes.length && /^(?:media|supports|container)$/i.test(rule.name)) rule.remove();
    });
    const result = root.toString();
    scopedCache.set(key, result);
    return result;
  } catch {
    return css;
  }
}

// Regular pages share a smaller stylesheet without rules that only apply to landing-page bodies.
const LANDING_BODY = new Set([...DESIGNS, 'ad-landing-enhanced', 'landing-informative', 'previous-landing']);
const regularCache = new Map();
function regularStyles(href) {
  if (regularCache.has(href)) return regularCache.get(href);
  const css = readCss(href);
  let result = href;
  if (postcss && css !== null) {
    try {
      const root = postcss.parse(css);
      let changed = false;
      root.walkRules((rule) => {
        if (rule.parent?.type === 'atrule' && /keyframes$/i.test(rule.parent.name)) return;
        const selectors = rule.selectors;
        const kept = selectors.filter((selector) => {
          const match = selector.trim().match(/^body((?:\.[\w-]+)+)(?=$|[\s>+~.#:\[])/);
          return !match || !match[1].slice(1).split('.').some((c) => LANDING_BODY.has(c));
        });
        if (kept.length === selectors.length) return;
        changed = true;
        if (!kept.length) rule.remove();
        else rule.selectors = kept;
      });
      if (changed) {
        root.walkAtRules((rule) => {
          if (rule.nodes && !rule.nodes.length && /^(?:media|supports|container)$/i.test(rule.name)) rule.remove();
        });
        const content = root.toString();
        const hash = createHash('sha256').update(content).digest('hex').slice(0, 12);
        result = `/_astro/site.${hash}.css`;
        writeFileSync(join(DIST, result), content);
      }
    } catch {
      result = href;
    }
  }
  regularCache.set(href, result);
  return result;
}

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
    const used = landing && !isHome && /<body\b[^>]*\sclass="[^"]*\blanding-informative\b/.test(before)
      ? landingCssContext(before, DIST) : null;
    out = out.replace(LINK, (tag, href) => {
      const original = readCss(href);
      if (original === null) return tag;
      const scoped = landing && !isHome ? scopeToDesign(original, before) : original;
      const css = used ? pruneLandingCss(scoped, used) : scoped;
      const style = `<style>${css.replace(/<\/style/gi, '<\\/style')}</style>`;
      return isHome ? `${style}<link rel="prefetch" href="${href}" as="style">` : style;
    });
    if (used) {
      // Also prune styles that Astro inlined directly.
      const originalStyles = new Set([...before.matchAll(/<style>([\s\S]*?)<\/style>/g)].map((m) => m[1]));
      const end = out.indexOf('</head>');
      if (end >= 0) {
        out = out.slice(0, end).replace(/<style>([\s\S]*?)<\/style>/g, (tag, css) =>
          originalStyles.has(css) ? `<style>${pruneLandingCss(css, used).replace(/<\/style/gi, '<\\/style')}</style>` : tag) + out.slice(end);
      }
    }
    if (out !== before) {
      if (isHome) homeDone = true;
      else count++;
    }
  }
  if (!landing && !isHome) {
    const body = out.match(/<body\b[^>]*>/i)?.[0];
    const classes = body?.match(/\sclass="([^"]*)"/i)?.[1].split(/\s+/) ?? [];
    const end = out.indexOf('</head>');
    if (body && end >= 0 && !classes.some((c) => LANDING_BODY.has(c))) {
      const head = out.slice(0, end).replace(LINK, (tag, href) => {
        const next = regularStyles(href);
        if (next !== href) {
          usage.set(href, Math.max(0, (usage.get(href) || 0) - 1));
          usage.set(next, (usage.get(next) || 0) + 1);
        }
        return `<link rel="stylesheet" href="${next}">`;
      });
      out = head + out.slice(end);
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
