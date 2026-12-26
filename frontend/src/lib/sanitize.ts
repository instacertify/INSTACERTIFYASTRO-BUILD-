/** Tags the admin editor and imported articles actually use. Everything else is dropped. */
const ALLOWED = new Set([
  'a', 'abbr', 'b', 'blockquote', 'br', 'caption', 'code', 'col', 'colgroup', 'dd', 'div', 'dl', 'dt',
  'em', 'figcaption', 'figure', 'h2', 'h3', 'h4', 'h5', 'h6', 'hr', 'i', 'img', 'li', 'ol', 'p', 'pre',
  'span', 'strong', 'sub', 'sup', 'table', 'tbody', 'td', 'tfoot', 'th', 'thead', 'tr', 'u', 'ul',
  'iframe',
]);

const ATTRS: Record<string, Set<string>> = {
  a: new Set(['href', 'title', 'rel', 'target', 'id']),
  img: new Set(['src', 'srcset', 'sizes', 'alt', 'title', 'width', 'height', 'loading', 'decoding', 'class']),
  iframe: new Set(['src', 'title', 'loading', 'allow', 'allowfullscreen', 'referrerpolicy', 'class']),
  td: new Set(['colspan', 'rowspan', 'class']),
  th: new Set(['colspan', 'rowspan', 'scope', 'class']),
  col: new Set(['span']),
  ol: new Set(['start', 'class']),
  div: new Set(['class', 'id']),
  span: new Set(['class']),
  figure: new Set(['class']),
  figcaption: new Set(['class']),
  p: new Set(['class', 'id']),
  h2: new Set(['id', 'class']),
  h3: new Set(['id', 'class']),
  h4: new Set(['id', 'class']),
  table: new Set(['class']),
};

const GLOBAL = new Set(['class', 'id']);

const YOUTUBE = /^https:\/\/(?:www\.)?(?:youtube(?:-nocookie)?\.com)\/embed\/([A-Za-z0-9_-]{11})(?:\?[^"'\\\s]*)?$/i;

function youtubeId(url: string): string | null {
  return url.trim().match(YOUTUBE)?.[1] ?? null;
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: '\u00a0',
  colon: ':', sol: '/', bsol: '\\', tab: '\t', newline: '\n', Tab: '\t', NewLine: '\n',
};

function decodeUrl(value: string): string {
  return value.replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]*);?/gi, (full, entity: string) => {
    if (entity[0] === '#') {
      const code = entity[1].toLowerCase() === 'x' ? parseInt(entity.slice(2), 16) : parseInt(entity.slice(1), 10);
      return code > 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff) ? String.fromCodePoint(code) : '\ufffd';
    }
    return Object.prototype.hasOwnProperty.call(NAMED_ENTITIES, entity)
      ? NAMED_ENTITIES[entity]
      : (Object.prototype.hasOwnProperty.call(NAMED_ENTITIES, entity.toLowerCase()) ? NAMED_ENTITIES[entity.toLowerCase()] : full);
  });
}

function safeUrl(value: string, kind: 'href' | 'src'): string | null {
  const url = decodeUrl(value).trim().replace(/[\u0000-\u001F\u007F]/g, '');
  if (!url || url.startsWith('//') || /[\\]/.test(url)) return null;
  if (kind === 'href' && (url.startsWith('/') || url.startsWith('#') || url.startsWith('mailto:') || url.startsWith('tel:'))) return url;
  if (/^https:\/\//i.test(url)) return url;
  if (kind === 'src' && url.startsWith('/')) return url;
  return null;
}

function attrsFor(tag: string, raw: string): string {
  const allowed = ATTRS[tag] ?? GLOBAL;
  const out: string[] = [];
  const re = /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(raw))) {
    const name = match[1].toLowerCase();
    if (name.startsWith('on') || name === 'style' || name === 'srcdoc') continue;
    if (!allowed.has(name) && !GLOBAL.has(name)) continue;
    const value = match[2] ?? match[3] ?? match[4] ?? '';
    if (name === 'href' || name === 'src') {
      const url = safeUrl(value, name);
      if (!url) continue;
      if (tag === 'iframe') {
        const id = youtubeId(url);
        if (!id) continue;
        const query = url.includes('?') ? url.slice(url.indexOf('?')) : '?rel=0';
        out.push(`src="https://www.youtube-nocookie.com/embed/${id}${escapeAttr(query)}"`);
        continue;
      }
      out.push(`${name}="${escapeAttr(url)}"`);
      continue;
    }
    if (name === 'srcset') {
      const parts: string[] = [];
      for (const part of decodeUrl(value).split(',').map((p) => p.trim()).filter(Boolean)) {
        const [src, descriptor, ...rest] = part.split(/\s+/);
        // The candidate is already decoded; encode it again for safeUrl's input.
        const safe = safeUrl(src.replace(/&/g, '&amp;'), 'src');
        if (safe && !rest.length && (!descriptor || /^\d+(?:\.\d+)?[wx]$/.test(descriptor))) {
          parts.push(descriptor ? `${safe} ${descriptor}` : safe);
        }
      }
      if (parts.length) out.push(`srcset="${escapeAttr(parts.join(', '))}"`);
      continue;
    }
    if (name === 'target' && value !== '_blank') continue;
    if (!value && (name === 'allowfullscreen' || name === 'loading')) {
      out.push(name);
      continue;
    }
    out.push(`${name}="${value.replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}"`);
  }
  if (tag === 'a' && out.some((a) => a.startsWith('target='))) {
    const relIndex = out.findIndex((a) => a.startsWith('rel='));
    if (relIndex === -1) {
      out.push('rel="noopener noreferrer"');
    } else {
      const rel = out[relIndex].slice(5, -1).split(/\s+/).filter((v) => v && v.toLowerCase() !== 'opener');
      for (const required of ['noopener', 'noreferrer']) {
        if (!rel.some((v) => v.toLowerCase() === required)) rel.push(required);
      }
      out[relIndex] = `rel="${rel.join(' ')}"`;
    }
  }
  return out.length ? ` ${out.join(' ')}` : '';
}

function escapeAttr(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}

/** Turns a YouTube embed into a click-to-play block so the page does not contact YouTube until the visitor asks. */
function liteYoutube(html: string): string {
  return html.replace(/<iframe\b([^>]*)>(?:\s*<\/iframe>)?/gi, (_full, raw: string) => {
    const src = raw.match(/\ssrc="([^"]+)"/i)?.[1] ?? '';
    const id = youtubeId(src);
    if (!id) return '';
    const title = raw.match(/\stitle="([^"]*)"/i)?.[1] || 'YouTube video';
    return `<div class="lite-yt relative my-6 aspect-video overflow-hidden rounded-xl bg-slate-900" data-id="${id}" data-title="${escapeAttr(title)}"><button type="button" class="absolute inset-0 flex items-center justify-center text-white" aria-label="Play video: ${escapeAttr(title)}"><span class="rounded-full bg-cta px-4 py-2 text-sm font-semibold">Play video</span></button></div>`;
  });
}

/**
 * Strips scripts, event handlers and unsafe URLs from CMS HTML before it is written into a page.
 * YouTube embeds become click-to-play blocks.
 */
const DROP_CONTENT = new Set(['script', 'style', 'object', 'form', 'svg', 'math', 'template', 'noscript', 'textarea', 'title', 'xmp']);
const TAG = /<(\/?)([a-zA-Z][a-zA-Z0-9:-]*)(?=[\s/>])((?:"[^"]*"|'[^']*'|[^'">])*)>/y;

export function sanitizeHtml(input: string | null | undefined): string {
  if (!input) return '';
  let out = '';
  let pos = 0;

  while (pos < input.length) {
    const start = input.indexOf('<', pos);
    if (start === -1) {
      out += input.slice(pos);
      break;
    }
    out += input.slice(pos, start);

    if (input.startsWith('<!--', start)) {
      const end = input.indexOf('-->', start + 4);
      pos = end === -1 ? input.length : end + 3;
      continue;
    }

    TAG.lastIndex = start;
    const match = TAG.exec(input);
    if (!match) {
      // Keep ordinary comparisons readable; never emit an unparsed tag.
      if (/^<\/?[a-zA-Z!?]/.test(input.slice(start, start + 3))) {
        const end = input.indexOf('>', start + 1);
        if (end === -1) {
          out += '&lt;';
          pos = start + 1;
        } else {
          out += '&lt;' + input.slice(start + 1, end + 1).replace(/</g, '&lt;');
          pos = end + 1;
        }
      } else {
        out += '&lt;';
        pos = start + 1;
      }
      continue;
    }

    pos = start + match[0].length;
    const closing = match[1] === '/';
    const tag = match[2].toLowerCase();

    if (!closing && DROP_CONTENT.has(tag)) {
      const close = new RegExp(`</${tag}\\s*>`, 'ig');
      close.lastIndex = pos;
      const end = close.exec(input);
      if (!end) {
        if (tag === 'script' || tag === 'style') break;
        continue;
      }
      pos = end.index + end[0].length;
      continue;
    }

    if (!ALLOWED.has(tag)) continue;
    if (closing && tag === 'iframe') continue;
    out += closing ? `</${tag}>` : `<${tag}${attrsFor(tag, match[3])}>`;
  }

  return liteYoutube(out);
}
