// Site-wide delivery improvements for the static build: AVIF images with WebP fallbacks,
// and early discovery of the main image. Runs after `astro build`, before precompress.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { basename, join, resolve, sep } from 'node:path';

const DIST = resolve('dist');
const MANIFEST = resolve('.astro', 'image-avif.jsonl');
const CACHE = resolve('node_modules', '.cache', 'instacertify-avif-v1');
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
const hash = (data) => createHash('sha256').update(data).digest('hex').slice(0, 12);

const localFile = (url) => {
  if (!url || !url.startsWith('/_astro/')) return null;
  try {
    const file = resolve(DIST, '.' + decodeURIComponent(url));
    return file.startsWith(DIST + sep) && existsSync(file) && statSync(file).isFile() ? file : null;
  } catch {
    return null;
  }
};

const sizes = new Map();
const byteSize = (url) => {
  if (!sizes.has(url)) {
    const file = localFile(url);
    sizes.set(url, file ? statSync(file).size : 0);
  }
  return sizes.get(url);
};

const TAG = /<(img|link)\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi;
const PROTECTED = /(<script\b[^>]*>[\s\S]*?<\/script\s*>|<style\b[^>]*>[\s\S]*?<\/style\s*>|<textarea\b[^>]*>[\s\S]*?<\/textarea\s*>|<!--[\s\S]*?-->)/gi;

function attrs(tag) {
  const result = new Map();
  const body = tag.replace(/^<\w+/, '').replace(/\/?>$/, '');
  for (const m of body.matchAll(/([^\s=<>/"']+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g)) {
    result.set(m[1].toLowerCase(), m[2] ?? m[3] ?? m[4] ?? '');
  }
  return result;
}

function addAttr(tag, name, value) {
  return tag.replace(/\s*\/?>$/, (end) => ` ${name}="${value}"${end}`);
}

function srcset(value) {
  if (!value) return [];
  return value.split(',').map((part) => {
    const [url, ...rest] = part.trim().split(/\s+/);
    return { url, descriptor: rest.join(' ') };
  }).filter((item) => item.url);
}

const mapping = new Map();
if (existsSync(MANIFEST)) {
  for (const line of readFileSync(MANIFEST, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    for (const [webp, avif] of JSON.parse(line)) {
      if (localFile(webp) && localFile(avif)) mapping.set(webp, avif);
    }
  }
}

const pages = walk(DIST).filter((f) => f.endsWith('.html'));

// Bundled images (the home hero, industry photos and logos) are generated directly by Astro.
// Give those an AVIF copy as well, reusing the result on later builds.
const needed = new Set();
for (const file of pages) {
  const html = readFileSync(file, 'utf8');
  for (const m of html.matchAll(TAG)) {
    if (m[1].toLowerCase() !== 'img') continue;
    const a = attrs(m[0]);
    for (const url of [a.get('src'), ...srcset(a.get('srcset')).map((s) => s.url)]) {
      if (url && /^\/_astro\/.+\.webp$/.test(url) && !mapping.has(url) && byteSize(url) >= 4096) needed.add(url);
    }
  }
}

let generated = 0;
if (needed.size) {
  let sharp = null;
  try {
    sharp = (await import('sharp')).default;
  } catch (error) {
    console.warn('optimize-pages: Sharp is unavailable; bundled images keep their WebP versions.', error.message);
  }
  if (sharp) {
    try { mkdirSync(CACHE, { recursive: true }); } catch {}
    const queue = [...needed];
    const worker = async () => {
      for (let url = queue.pop(); url; url = queue.pop()) {
        try {
          const input = readFileSync(localFile(url));
          const key = hash(input);
          const cached = join(CACHE, `${key}.avif`);
          let output;
          if (existsSync(cached)) {
            output = readFileSync(cached);
          } else {
            const meta = await sharp(input).metadata();
            if ((meta.pages ?? 1) > 1) continue;
            output = await sharp(input).avif({ quality: 55, effort: 4 }).toBuffer();
            try { writeFileSync(cached, output); } catch {}
          }
          if (output.length >= input.length * 0.9) continue;
          const name = basename(url).replace(/\.webp$/, '');
          const href = `/_astro/${name}.${hash(output)}.avif`;
          writeFileSync(join(DIST, href), output);
          mapping.set(url, href);
          generated++;
        } catch (error) {
          console.warn(`optimize-pages: kept ${url} as WebP (${error.message})`);
        }
      }
    };
    await Promise.all(Array.from({ length: 4 }, worker));
  }
}

function avifFor(a) {
  const src = a.get('src');
  if (!src || a.has('data-eq-main') || a.has('data-eq-thumb')) return null;
  const set = srcset(a.get('srcset'));
  const candidates = set.length ? set : [{ url: src, descriptor: '' }];
  let before = 0;
  let after = 0;
  let converted = 0;
  const output = [];
  for (const item of candidates) {
    if (!/^\/_astro\/.+\.webp$/.test(item.url) || !localFile(item.url)) return null;
    const avif = mapping.get(item.url);
    const originalSize = byteSize(item.url);
    before += originalSize;
    if (avif && byteSize(avif) < originalSize) {
      output.push({ url: avif, descriptor: item.descriptor });
      after += byteSize(avif);
      converted++;
    } else {
      // All browsers that support AVIF also support WebP; retain a variant when it is already smaller.
      output.push(item);
      after += originalSize;
    }
  }
  if (!converted || after > before * 0.95) return null;
  return {
    src: output[output.length - 1].url,
    srcset: output.map((item) => item.descriptor ? `${item.url} ${item.descriptor}` : item.url).join(', '),
  };
}

function preloadTag(a, avif) {
  const href = avif ? avif.src : a.get('src');
  const set = avif ? avif.srcset : a.get('srcset');
  const size = a.get('sizes');
  let tag = `<link rel="preload" as="image" href="${href}"`;
  if (set) {
    tag += ` imagesrcset="${set}"`;
    if (size) tag += ` imagesizes="${size}"`;
  }
  if (avif) tag += ' type="image/avif"';
  return tag + ' fetchpriority="high">';
}

let imageCount = 0;
let preloadCount = 0;

for (const file of pages) {
  const html = readFileSync(file, 'utf8');
  if (!html.includes('</head>') || !html.includes('<main')) continue;
  let out = html;

  const convertedImages = [];
  const mainStart = out.indexOf('<main');
  const mainEnd = out.lastIndexOf('</main>');
  let position = 0;
  let priority = null;
  let fallback = null;
  const hasPreload = /<link\b[^>]*rel="preload"[^>]*as="image"[^>]*>/.test(out.slice(0, out.indexOf('</head>')));
  const existingHigh = /<img\b(?:[^>"']|"[^"]*"|'[^']*')*\sfetchpriority="high"/.test(out);

  // Find the main image before rewriting, excluding inert templates and dialogs.
  if (mainStart >= 0 && mainEnd > mainStart) {
    const main = out.slice(mainStart, mainEnd)
      .replace(PROTECTED, '')
      .replace(/<template\b[^>]*>[\s\S]*?<\/template>/gi, '')
      .replace(/<dialog\b[^>]*>[\s\S]*?<\/dialog>/gi, '');
    for (const m of main.matchAll(TAG)) {
      if (m[1].toLowerCase() !== 'img') continue;
      const a = attrs(m[0]);
      if (!a.get('src') || a.has('hidden') || a.get('loading') === 'lazy') continue;
      if (a.get('fetchpriority') === 'high') {
        priority = m[0];
        break;
      }
      if (!existingHigh && !fallback && a.get('loading') === 'eager') {
        const width = Number(a.get('width')) || 0;
        const height = Number(a.get('height')) || 0;
        if (width >= 300 && height >= 120) fallback = m[0];
      }
    }
  }
  const chosen = priority || fallback;
  let chosenPreload = null;

  const parts = out.split(PROTECTED);
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    const start = position;
    position += part.length;
    if (i % 2 === 1) continue;

    // Leave existing picture elements, including the hero artwork, unchanged.
    const segments = part.split(/(<picture\b[^>]*>[\s\S]*?<\/picture>)/gi);
    let offset = start;
    for (let j = 0; j < segments.length; j++) {
      const segment = segments[j];
      const segmentStart = offset;
      offset += segment.length;
      if (j % 2 === 1) continue;
      segments[j] = segment.replace(TAG, (tag, kind, index) => {
        if (kind.toLowerCase() !== 'img') return tag;
        const a = attrs(tag);
        const avif = avifFor(a);
        let next = tag;
        const absolute = segmentStart + index;
        const inMain = absolute >= mainStart && absolute < mainEnd;
        if (chosen && tag === chosen && inMain && !chosenPreload) {
          if (!a.has('fetchpriority')) next = addAttr(next, 'fetchpriority', 'high');
          chosenPreload = preloadTag(a, avif);
        }
        if (!avif) return next;
        imageCount++;
        convertedImages.push({ a, avif });
        const size = a.get('sizes');
        return `<picture class="perf-picture"><source type="image/avif" srcset="${avif.srcset}"${size ? ` sizes="${size}"` : ''}>${next}</picture>`;
      });
    }
    parts[i] = segments.join('');
  }
  out = parts.join('');

  const headEnd = out.indexOf('</head>');
  let head = out.slice(0, headEnd);
  if (hasPreload) {
    head = head.replace(TAG, (tag, kind) => {
      if (kind.toLowerCase() !== 'link') return tag;
      const a = attrs(tag);
      if (a.get('rel') !== 'preload' || a.get('as') !== 'image') return tag;
      const match = convertedImages.find(({ a: img }) =>
        img.get('src') === a.get('href') &&
        (img.get('srcset') || '') === (a.get('imagesrcset') || ''));
      return match ? preloadTag(match.a, match.avif) : tag;
    });
  } else if (chosenPreload) {
    const viewport = /<meta name="viewport"[^>]*>/;
    head = viewport.test(head) ? head.replace(viewport, (tag) => tag + chosenPreload) : head + chosenPreload;
    preloadCount++;
  }
  out = head + out.slice(headEnd);

  if (out !== html) {
    writeFileSync(file, out);
    for (const ext of ['.br', '.gz']) rmSync(file + ext, { force: true });
  }
}

console.log(`optimize-pages: ${imageCount} AVIF images (${generated} additional AVIF files), ${preloadCount} added image preloads`);
