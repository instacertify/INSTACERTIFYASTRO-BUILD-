import { appendFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { getImage, inferRemoteSize } from 'astro:assets';
import { linkResolver } from './content';
import { mediaOrigins } from './media-url';
import { escapeAttr, safeHref } from './safeHref';
import { sanitizeHtml } from './sanitize';

export interface Responsive {
  src: string;
  srcset?: string;
  avifSrcset?: string;
  width?: number;
  height?: number;
}

/** Social card for pages without their own image (public/og-default.png). */
export const DEFAULT_SHARE_IMAGE = { src: '/og-default.png', width: 1200, height: 630 } as const;

const RASTER = /\.(jpe?g|png|webp|avif)(?:[?#]|$)/i;
const ANIMATED = /\.gif(?:[?#]|$)/i;
const VIDEO = /\.(mp4|webm)(?:[?#]|$)/i;

export function mediaKind(src: string | null | undefined, animated = false): 'video' | 'animated' | 'image' | null {
  if (!src) return null;
  if (VIDEO.test(src)) return 'video';
  if (animated || ANIMATED.test(src)) return 'animated';
  return 'image';
}
const done = new Map<string, Promise<Responsive>>();
const natural = new Map<string, ReturnType<typeof inferRemoteSize>>();
const reachable = new Map<string, Promise<boolean>>();
const media = mediaOrigins(import.meta.env.API_URL ?? '', import.meta.env.PUBLIC_API_URL ?? '');

/** Point retired CMS image hosts at the public media origin. Admin records stay unchanged. */
export function currentMediaUrl(src: string): string {
  return media.currentMediaUrl(src);
}

async function mediaOk(src: string): Promise<boolean> {
  if (!reachable.has(src)) {
    reachable.set(
      src,
      fetch(src, { method: 'GET', headers: { Range: 'bytes=0-0' } })
        .then((response) => response.ok || response.status === 206)
        .catch(() => false),
    );
  }
  return reachable.get(src)!;
}

/** Use a reachable copy of a CMS image. Missing legacy files are dropped so pages do not hotlink a dead host. */
export async function resolveMedia(src: string | null | undefined): Promise<string | null> {
  if (!src) return null;
  if (!media.isManagedMedia(src)) return src;
  const publicUrl = media.currentMediaUrl(src);
  const fetchUrl = media.fetchMediaUrl(src);
  if (await mediaOk(fetchUrl)) return publicUrl;
  if (fetchUrl !== publicUrl && (await mediaOk(publicUrl))) return publicUrl;
  if (publicUrl !== src && src !== fetchUrl && (await mediaOk(src))) return media.currentMediaUrl(src) || src;
  return null;
}

/** Download from the in-network API when that host is reachable; keep the public URL for HTML. */
async function readableSrc(src: string): Promise<string> {
  const fetchUrl = media.fetchMediaUrl(src);
  if (fetchUrl !== src && (await mediaOk(fetchUrl))) return fetchUrl;
  return src;
}

async function build(src: string, widths: number[], quality: number): Promise<Responsive> {
  src = await readableSrc(src);
  if (!natural.has(src)) natural.set(src, inferRemoteSize(src));
  const size = await natural.get(src)!;
  // A width above the original would only be labelled bigger, not made bigger.
  const fitting = widths.filter((w) => w < size.width);
  if (fitting.length < widths.length) fitting.push(size.width);
  const width = Math.max(...fitting);
  const height = Math.round((width / size.width) * size.height);
  const image = await getImage({ src, width, height, widths: fitting, format: 'webp', quality });
  let avifSrcset: string | undefined;
  try {
    const avif = await getImage({ src, width, height, widths: fitting, format: 'avif', quality: Math.max(45, quality - 15) });
    avifSrcset = avif.srcSet.attribute || undefined;
  } catch {
    avifSrcset = undefined;
  }
  // The production post-build step uses these pairs to serve the smaller AVIF copies with a WebP fallback.
  if (import.meta.env.PROD && !import.meta.env.PREVIEW_SERVER && avifSrcset) {
    const webp = (image.srcSet.attribute || image.src).split(',').map((s) => s.trim().split(/\s+/)[0]);
    const avif = avifSrcset.split(',').map((s) => s.trim().split(/\s+/)[0]);
    if (webp.length === avif.length) {
      try {
        const dir = resolve(process.cwd(), '.astro');
        mkdirSync(dir, { recursive: true });
        appendFileSync(resolve(dir, 'image-avif.jsonl'), JSON.stringify(webp.map((src, i) => [src, avif[i]])) + '\n');
      } catch (error) {
        console.warn('Could not record AVIF image mapping:', error);
      }
    }
  }
  return { src: image.src, srcset: image.srcSet.attribute || undefined, avifSrcset, width, height };
}

/**
 * Resized WebP copies of a CMS image, made once per build however many pages use it.
 * Vector/animated images and images that can't be fetched keep their original URL.
 */
export async function responsive(src: string | null | undefined, widths: number[], quality = 72): Promise<Responsive | null> {
  const resolved = await resolveMedia(src);
  if (!resolved) return null;
  if (!RASTER.test(resolved)) return { src: resolved };

  const key = `${resolved}|${widths.join(',')}|${quality}`;
  if (!done.has(key)) {
    done.set(
      key,
      build(resolved, widths, quality)
        .catch(async () => {
          // A temporary failure should not leave the original image without dimensions.
          natural.delete(await readableSrc(resolved));
          await new Promise((done) => setTimeout(done, 300));
          return build(resolved, widths, quality);
        })
        .catch((error) => {
          console.warn(`Image not optimised (${resolved}): ${error}`);
          return { src: resolved };
        }),
    );
  }
  return done.get(key)!;
}

/**
 * A CMS image shown at a fixed CSS height (logos, icons), stored at twice that height for sharp screens.
 * Vector images and images that can't be fetched keep their original URL.
 */
export async function atHeight(src: string | null | undefined, height: number, format: 'webp' | 'png' = 'webp'): Promise<Responsive | null> {
  const resolved = await resolveMedia(src);
  if (!resolved) return null;
  if (!RASTER.test(resolved)) return { src: resolved, height };
  src = await readableSrc(resolved);
  try {
    if (!natural.has(src)) natural.set(src, inferRemoteSize(src));
    const size = await natural.get(src)!;
    const stored = Math.min(height * 2, size.height);
    const image = await getImage({ src, height: stored, width: Math.round((size.width * stored) / size.height), format, quality: 80 });
    return { src: image.src, width: Math.round((size.width * height) / size.height), height };
  } catch (error) {
    console.warn(`Image not optimised (${resolved}): ${error}`);
    return { src: resolved, height };
  }
}

/**
 * A logo sized by area instead of height, so long wordmarks and square badges carry the same visual weight.
 * The height is kept between min and max; vector logos use the middle of that range.
 */
export async function atArea(src: string | null | undefined, area: number, min: number, max: number): Promise<Responsive | null> {
  const resolved = await resolveMedia(src);
  if (!resolved) return null;
  src = resolved;
  if (!RASTER.test(src)) return { src, height: Math.round((min + max) / 2) };
  try {
    const sized = await readableSrc(src);
    if (!natural.has(sized)) natural.set(sized, inferRemoteSize(sized));
    const size = await natural.get(sized)!;
    const height = Math.round(Math.min(max, Math.max(min, Math.sqrt(area / (size.width / size.height)))));
    return atHeight(src, height);
  } catch {
    return atHeight(src, Math.round((min + max) / 2));
  }
}

const BODY_WIDTHS = [400, 760, 1140];

/** Points rich-text links straight at the page the admin's Redirects screen sends them to. */
async function resolveLinks(html: string): Promise<string> {
  if (!html.includes('href="')) return html;
  const resolve = await linkResolver();
  return html.replace(/(\shref=")((?:https?:\/\/(?:www\.)?instacertify\.com)?\/[^"]*)"/gi, (all, open: string, href: string) => {
    const to = resolve(href);
    if (!to || to === href) return all;
    const safe = to.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
    if (!safeHref(to) || (!safe.startsWith('/') && !/^https:\/\//i.test(safe))) return all;
    return `${open}${safe}"`;
  });
}

/** Adds srcset/sizes to the uploaded images inside rich-text HTML and resolves redirected links; everything else is kept. */
export async function responsiveHtml(input: string | null | undefined, sizes: string): Promise<string> {
  if (!input) return '';
  const html = await resolveLinks(sanitizeHtml(input));
  if (!html.includes('<img')) return html;
  const tags = [...new Set(html.match(/<img\b[^>]*>/gi) ?? [])];
  const rewritten = await Promise.all(
    tags.map(async (tag) => {
      if (/\ssrcset=/i.test(tag)) return tag;
      const src = tag.match(/\ssrc="([^"]+)"/i)?.[1];
      if (!src || !src.includes('/storage/')) return tag;
      const original = src.replace(/&amp;/g, '&');
      const image = await responsive(original, BODY_WIDTHS);
      if (!image) return '';
      if (!image.srcset) return tag.replace(/\ssrc="[^"]+"/i, () => ` src="${escapeAttr(currentMediaUrl(original))}"`);
      const declared = Number(tag.match(/\swidth="(\d+)"/i)?.[1]) || 0;
      const sized = declared || /\sheight="/i.test(tag);
      // Without a width, srcset alone would stretch a small original to the column width.
      const shown = declared || (image.width && image.width < 760 ? image.width : 0);
      const fit = shown && shown < 760 ? `min(${shown}px, 100vw)` : sizes;
      let out = tag.replace(/\ssrc="[^"]+"/i, () => ` src="${escapeAttr(image.src)}" srcset="${escapeAttr(image.srcset!)}" sizes="${escapeAttr(fit)}"`);
      if (!sized && image.width && image.height) out = out.replace(/^<img/i, `<img width="${image.width}" height="${image.height}"`);
      if (!/\sloading=/i.test(out)) out = out.replace(/^<img/i, '<img loading="lazy"');
      if (!/\sdecoding=/i.test(out)) out = out.replace(/^<img/i, '<img decoding="async"');
      return out;
    }),
  );
  return tags.reduce((acc, tag, i) => (tag === rewritten[i] ? acc : acc.split(tag).join(rewritten[i])), html);
}
