// Reduce repeated markup, hide later list pages before first paint, and defer offscreen media.
import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

// Astro installs ultrahtml; resolve it from Astro even when npm does not hoist it.
const require = createRequire(import.meta.url);
const ultrahtml = createRequire(require.resolve('astro/package.json')).resolve('ultrahtml/package.json');
const { parse, walkSync } = await import(new URL('./dist/index.js', pathToFileURL(ultrahtml)).href);
const { decodeHTML } = require('entities');

const DIST = resolve(process.argv[2] || 'dist');
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
const PROTECTED = /(<script\b[^>]*>[\s\S]*?<\/script\s*>|<style\b[^>]*>[\s\S]*?<\/style\s*>|<textarea\b[^>]*>[\s\S]*?<\/textarea\s*>|<!--[\s\S]*?-->)/gi;

const assets = new Map();
function asset(content) {
  const name = `/_astro/hero-waves.${createHash('sha256').update(content).digest('hex').slice(0, 12)}.svg`;
  if (!assets.has(name)) {
    mkdirSync(join(DIST, '_astro'), { recursive: true });
    writeFileSync(join(DIST, name), content);
    assets.set(name, true);
  }
  return name;
}

const waveCache = new Map();
function externalWaves(svg) {
  if (waveCache.has(svg)) return waveCache.get(svg);
  const open = svg.match(/^<svg\b[^>]*>/)?.[0];
  const inner = open ? svg.slice(open.length, -6) : '';
  const upper = inner.match(/<g class="tech-hero-upper-waves"[\s\S]*?<\/g>/)?.[0];
  const defs = [...inner.matchAll(/<defs>[\s\S]*?<\/defs>/g)].map((m) => m[0]).join('');
  if (!open || !upper) return svg;
  const lower = inner.replace(/<defs>[\s\S]*?<\/defs>/g, '').replace(upper, '');
  const file = (body) => asset(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 720" preserveAspectRatio="none">${defs}${body}</svg>`);
  const image = (href) => `<image href="${href}" x="0" y="0" width="1600" height="720" preserveAspectRatio="none"/>`;
  const result = `${open}<g class="tech-hero-upper-waves">${image(file(upper))}</g>${image(file(lower))}</svg>`;
  waveCache.set(svg, result);
  return result;
}

const elements = (node) => (node.children ?? []).filter((child) => child.type === 1);
function descendants(node, predicate, result = []) {
  for (const child of elements(node)) {
    if (predicate(child)) result.push(child);
    descendants(child, predicate, result);
  }
  return result;
}
const simpleAttr = (selector) => selector?.match(/^\[([\w-]+)\]$/)?.[1];
const has = (node, name) => Object.prototype.hasOwnProperty.call(node.attributes ?? {}, name);

function applyEdits(html, edits) {
  edits.sort((a, b) => b.start - a.start);
  let out = html;
  let limit = html.length;
  for (const edit of edits) {
    if (edit.end > limit) continue;
    out = out.slice(0, edit.start) + edit.text + out.slice(edit.end);
    limit = edit.start;
  }
  return out;
}

function addAttributes(html, edits, node, attributes) {
  const loc = node.loc?.[0];
  if (!loc) return;
  const tag = html.slice(loc.start, loc.end);
  if (!tag.startsWith(`<${node.name}`)) return;
  edits.set(loc.start, { start: loc.start, end: loc.end, text: tag.replace(/\s*\/?>$/, (end) => `${attributes}${end}`) });
}

let before = 0;
let after = 0;
let hidden = 0;
let lazy = 0;
let tableHeaders = 0;
let descriptiveLinks = 0;

for (const file of walk(DIST).filter((f) => f.endsWith('.html'))) {
  const html = readFileSync(file, 'utf8');
  if (!html.includes('</head>') || !html.includes('<main')) continue;
  before += Buffer.byteLength(html);
  const doc = parse(html);
  const edits = new Map();
  const pending = new Map();
  const queue = (node, attribute, value = '') => {
    if (has(node, attribute)) return false;
    if (!pending.has(node)) pending.set(node, '');
    if (pending.get(node).includes(` ${attribute}`)) return false;
    pending.set(node, pending.get(node) + ` ${attribute}="${value}"`);
    return true;
  };

  walkSync(doc, (node) => {
    if (node.type !== 1 || !has(node, 'data-list-pager')) return;
    const a = node.attributes;
    let items;
    if (a['data-pager-items']) {
      const name = simpleAttr(a['data-pager-items']);
      if (!name) return;
      items = descendants(node, (n) => has(n, name));
    } else {
      items = elements(node);
    }
    items = items.filter((n) => !(n.attributes.class ?? '').split(/\s+/).includes('list-pager'));
    const matches = items.filter((n) => !has(n, 'hidden'));
    const per = Number(a['data-per-page']) || 12;
    const visible = new Set(matches.slice(0, per));
    for (const item of matches.slice(per)) {
      if (queue(item, 'data-page-hidden')) hidden++;
    }
    const groupName = simpleAttr(a['data-pager-groups']);
    if (groupName) {
      for (const group of descendants(node, (n) => has(n, groupName))) {
        const contains = (parent) => [...visible].some((item) => {
          for (let p = item; p; p = p.parent) if (p === parent) return true;
          return false;
        });
        if (!contains(group)) queue(group, 'data-page-hidden');
      }
    }
  });

  let mainImages = 0;
  walkSync(doc, (node) => {
    if (node.type !== 1) return;
    if (node.name === 'iframe' && !has(node, 'loading')) {
      if (queue(node, 'loading', 'lazy')) lazy++;
      return;
    }
    if (node.name !== 'img') return;
    let inMain = false;
    let inFooter = false;
    let inert = false;
    let hiddenItem = false;
    for (let p = node.parent; p; p = p.parent) {
      if (p.name === 'main') inMain = true;
      if (p.name === 'footer') inFooter = true;
      if (p.name === 'template' || p.name === 'dialog' || p.name === 'noscript') inert = true;
      if (has(p, 'data-page-hidden') || pending.get(p)?.includes('data-page-hidden')) hiddenItem = true;
    }
    if (inMain && !inert) mainImages++;
    const a = node.attributes;
    if (a.fetchpriority === 'high' || a.loading === 'eager') return;
    if (!has(node, 'loading') && (inFooter || hiddenItem || (inMain && !inert && mainImages > 3))) {
      if (queue(node, 'loading', 'lazy')) lazy++;
    }
    if (!has(node, 'decoding') && (inMain || inFooter)) queue(node, 'decoding', 'async');
  });

  // Give CMS tables accessible headers without changing their content or appearance.
  const nodeText = (n) => n.type === 2 ? decodeHTML(n.value ?? '') : (n.children ?? []).map(nodeText).join('');
  walkSync(doc, (node) => {
    if (node.type !== 1 || node.name !== 'table' || has(node, 'role')) return;
    const rows = elements(node).flatMap((child) => child.name === 'tr' ? [child]
      : ['thead', 'tbody', 'tfoot'].includes(child.name) ? elements(child).filter((r) => r.name === 'tr') : []);
    const cells = rows.map((row) => elements(row).filter((c) => c.name === 'td' || c.name === 'th'));
    // Comparison tables can leave the top-left header empty because the first column names each row.
    if (rows.length > 1 && cells[0].length > 1 && cells[0][0].name === 'th' && !nodeText(cells[0][0]).trim()
        && cells[0].slice(1).every((c) => c.name === 'th')
        && cells.every((row) => row.length === cells[0].length && row.every((c) => !has(c, 'colspan') && !has(c, 'rowspan')))) {
      for (const row of cells.slice(1)) {
        const label = row[0];
        if (label?.name === 'td' && !has(label, 'role') && nodeText(label).trim()) {
          if (queue(label, 'role', 'rowheader')) tableHeaders++;
        }
      }
      return;
    }
    if (cells.some((row) => row.some((c) => c.name === 'th' || has(c, 'role')))) return;
    if (rows.length < 2 || cells[0].length < 2) return;
    const first = cells[0].map((c) => nodeText(c).replace(/\s+/g, ' ').trim());
    if (first.some((text) => !text || text.length > 120)) return;
    const rowHeaders = /^\d+$/.test(first[0]) ||
      (first.length === 3 && cells.every((row) => row.length === 3 && /^IS\s+\d+/i.test(nodeText(row[1]).trim())));
    if (rowHeaders) {
      for (const row of cells) {
        if (row[0] && nodeText(row[0]).trim()) {
          if (queue(row[0], 'role', 'rowheader')) tableHeaders++;
        }
      }
    } else {
      for (const cell of cells[0]) {
        if (queue(cell, 'role', 'columnheader')) tableHeaders++;
      }
    }
  });

  for (const [node, attributes] of pending) addAttributes(html, edits, node, attributes);
  let out = applyEdits(html, [...edits.values()]);

  // Use descriptive names for links whose visible text is only a URL.
  const linkParts = out.split(PROTECTED);
  for (let i = 0; i < linkParts.length; i += 2) {
    linkParts[i] = linkParts[i].replace(/<a\b((?:[^>"']|"[^"]*"|'[^']*')*)>(https?:\/\/[^<\s]+)<\/a>/gi, (tag, attributes, text) => {
      const href = attributes.match(/\shref="([^"]*)"/i)?.[1];
      if (!href) return tag;
      try {
        const target = new URL(decodeHTML(href), 'https://instacertify.com');
        const displayed = new URL(decodeHTML(text));
        if (target.hostname.replace(/^www\./, '') !== displayed.hostname.replace(/^www\./, '')) return tag;
        const host = target.hostname.replace(/^www\./, '');
        const root = target.pathname === '/' && !target.search && !target.hash;
        const label = host === 'instacertify.com' && root ? 'Instacertify'
          : host === 'saber.sa' && root ? 'SABER'
          : host + (root ? '' : target.pathname.replace(/\/$/, ''));
        descriptiveLinks++;
        return `<a${attributes}>${label.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</a>`;
      } catch {
        return tag;
      }
    });
  }
  out = linkParts.join('');

  const parts = out.split(PROTECTED);
  for (let i = 0; i < parts.length; i += 2) {
    parts[i] = parts[i].replace(/<svg class="tech-hero-waves"[^>]*>[\s\S]*?<\/svg>/g, externalWaves);
  }
  out = parts.join('');

  if (out.includes('data-page-hidden') && !out.includes('data-pagination-fallback')) {
    out = out.replace('</head>', '<noscript data-pagination-fallback><style>[data-page-hidden]{display:revert!important}</style></noscript></head>');
  }

  after += Buffer.byteLength(out);
  if (out !== html) {
    writeFileSync(file, out);
    for (const ext of ['.br', '.gz']) rmSync(file + ext, { force: true });
  }
}

console.log(`reduce-html: ${Math.round((before - after) / 1024)} KB removed, ${hidden} later list items hidden before first paint, ${lazy} media elements lazy-loaded, ${tableHeaders} table headers added, ${descriptiveLinks} URL links renamed`);
