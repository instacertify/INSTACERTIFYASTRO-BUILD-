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

function safeUrl(value: string, kind: 'href' | 'src'): string | null {
  const url = value.trim().replace(/[\u0000-\u001F\u007F]/g, '');
  if (!url || url.startsWith('//')) return null;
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
        out.push(`src="https://www.youtube-nocookie.com/embed/${id}${query.replace(/"/g, '')}"`);
        continue;
      }
      out.push(`${name}="${url.replace(/"/g, '&quot;')}"`);
      continue;
    }
    if (name === 'srcset') {
      const parts = value.split(',').map((part) => part.trim()).filter((part) => {
        const src = part.split(/\s+/)[0] ?? '';
        return !!safeUrl(src, 'src');
      });
      if (parts.length) out.push(`srcset="${parts.join(', ').replace(/"/g, '&quot;')}"`);
      continue;
    }
    if (name === 'target' && value !== '_blank') continue;
    if (!value && (name === 'allowfullscreen' || name === 'loading')) {
      out.push(name);
      continue;
    }
    out.push(`${name}="${value.replace(/"/g, '&quot;')}"`);
  }
  if (tag === 'a' && out.some((a) => a.startsWith('target=')) && !out.some((a) => a.startsWith('rel='))) {
    out.push('rel="noopener noreferrer"');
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
export function sanitizeHtml(input: string | null | undefined): string {
  if (!input) return '';
  let html = input.replace(/<!--[\s\S]*?-->/g, '');
  html = html.replace(/<(script|style|object|embed|form|link|meta|base|svg|math|template)\b[\s\S]*?<\/\1>/gi, '');
  html = html.replace(/<\/?(?:script|style|object|embed|form|link|meta|base|svg|math|template)\b[^>]*>/gi, '');
  html = html.replace(/<\/?([a-zA-Z][a-zA-Z0-9:-]*)\b([^>]*)>/g, (full, name: string, raw: string) => {
    const tag = name.toLowerCase();
    if (!ALLOWED.has(tag)) return '';
    if (full.startsWith('</')) return `</${tag}>`;
    if (tag === 'br' || tag === 'hr' || tag === 'img' || tag === 'col') return `<${tag}${attrsFor(tag, raw)}>`;
    return `<${tag}${attrsFor(tag, raw)}>`;
  });
  return liteYoutube(html);
}
