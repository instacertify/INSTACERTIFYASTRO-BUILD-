// Remove landing-page selectors that cannot match the rendered page or content created by its scripts.
import { createRequire } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';

const require = createRequire(import.meta.url);
let csstree = null;
try { csstree = require('css-tree'); } catch { /* Retain the original styles if the parser is unavailable. */ }

const fileCache = new Map();
const read = (file) => {
  if (!fileCache.has(file)) fileCache.set(file, readFileSync(file, 'utf8'));
  return fileCache.get(file);
};

function decodeEntities(value) {
  return value.replace(/&#(x[\da-f]+|\d+);|&(amp|quot|apos|lt|gt);/gi, (whole, num, name) => {
    if (num) {
      const code = num[0].toLowerCase() === 'x' ? parseInt(num.slice(1), 16) : parseInt(num, 10);
      return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
    }
    return { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>' }[name.toLowerCase()];
  });
}

export function landingCssContext(html, dist) {
  const tokens = new Set();
  const prefixes = new Set();
  const add = (text) => {
    for (const m of text.matchAll(/[^\s"'`<>={}\[\],;()+]+/g)) {
      tokens.add(m[0]);
      // Selectors and markup embedded in scripts contain punctuation around class names.
      for (const part of m[0].match(/[\w-]+/g) ?? []) tokens.add(part);
    }
    for (const m of text.matchAll(/(?:class|id)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
      for (const token of (m[1] ?? m[2] ?? '').split(/\s+/)) if (token) tokens.add(token);
    }
    for (const m of text.matchAll(/([\w-]+-)(?:\$\{|["'`]\s*\+)/g)) prefixes.add(m[1]);
  };
  const markup = decodeEntities(html.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ''));
  add(markup);

  const seen = new Set();
  const root = resolve(dist);
  const load = (file) => {
    file = resolve(file);
    if (seen.has(file) || !file.startsWith(root + sep) || !existsSync(file)) return;
    seen.add(file);
    const js = read(file);
    add(js);
    for (const m of js.matchAll(/["'`]((?:\.{1,2}\/|\/_astro\/)[^"'`\s]+\.m?js)["'`]/g)) {
      load(m[1].startsWith('/') ? join(root, m[1]) : resolve(dirname(file), m[1]));
    }
  };
  for (const m of markup.matchAll(/["'](\/_astro\/[^"']+\.m?js)["']/g)) load(join(root, m[1]));

  // Classes added by the static build after stylesheets are inlined.
  tokens.add('perf-picture');
  const cache = new Map();
  const exists = (name) => {
    if (cache.has(name)) return cache.get(name);
    let found = tokens.has(name);
    if (!found) for (const prefix of prefixes) {
      if (name.startsWith(prefix)) { found = true; break; }
    }
    cache.set(name, found);
    return found;
  };
  return exists;
}

function possible(node, exists) {
  if (!node) return true;
  const children = [];
  if (node.children) node.children.forEach((child) => children.push(child));
  switch (node.type) {
    case 'ClassSelector':
      return exists(csstree.ident.decode(node.name));
    case 'IdSelector':
      return exists(csstree.ident.decode(node.name));
    case 'AttributeSelector':
    case 'Nth':
      return true;
    case 'PseudoClassSelector': {
      const name = node.name.toLowerCase();
      if (name === 'not') return true;
      if (['is', 'where', 'has', 'matches', '-webkit-any'].includes(name)) {
        return !children.length || children.some((child) => possible(child, exists));
      }
      return children.every((child) => possible(child, exists));
    }
    case 'SelectorList':
      return !children.length || children.some((child) => possible(child, exists));
    default:
      return children.every((child) => possible(child, exists));
  }
}

export function pruneLandingCss(css, exists) {
  if (!csstree) return css;
  try {
    const ast = csstree.parse(css, { parseCustomProperty: false });
    csstree.walk(ast, {
      visit: 'Rule',
      enter(rule, item, list) {
        // Nested rules depend on their parent; keep their internal selectors.
        if (this.atrule && /keyframes$/i.test(this.atrule.name)) return;
        if (rule.prelude?.type !== 'SelectorList') return;
        const selectors = rule.prelude;
        selectors.children.forEach((selector, selectorItem) => {
          if (!possible(selector, exists)) selectors.children.remove(selectorItem);
        });
        if (selectors.children.isEmpty) list.remove(item);
      },
    });
    // Remove empty conditional blocks from the inside out.
    let removed = true;
    while (removed) {
      removed = false;
      csstree.walk(ast, {
        visit: 'Atrule',
        enter(rule, item, list) {
          if (/^(media|supports|container)$/i.test(rule.name) && rule.block?.children.isEmpty) {
            list.remove(item);
            removed = true;
          }
        },
      });
    }
    return csstree.generate(ast);
  } catch {
    return css;
  }
}
