import type { LandingPageRecord } from './types';
import { responsive } from './images';
import { safeHref } from './safeHref';
import { classes, dec, esc, findNode, fragment, has, keyOf, type N } from './landingVisuals';

type Settings = { image_size?: string | null; image_align?: string | null; image_focus?: string | null };

/** Apply explicit photo settings to the shared and dedicated landing page designs. */
export async function applyLandingPhotos(root: N, page: LandingPageRecord) {
  const c = page.content ?? {};
  const e = c.experience ?? {};
  if (e.template === 'previous') return;
  const hero = (root.children ?? []).find((n) => keyOf(n) === 'landing-hero');
  const dedicated = !!hero && classes(hero).some((x) => /^(ec|ms|lm|wp)-hero$/.test(x));
  const h = c.hero ?? {};
  const allowHero = !dedicated || !!e.edited_fields?.includes('hero.image');

  if (hero && allowHero && h.photo_display === 'background') {
    const separate = h.backdrop && safeHref(h.backdrop) ? h.backdrop : null;
    const source = separate || (h.image && safeHref(h.image) ? h.image : null);
    const photo = source ? await responsive(source, [768, 1280, 1920], 60) : null;
    if (photo) {
      const alt = separate ? h.backdrop_alt?.trim() || '' : '';
      const markup = `<div class="lp-hero-backdrop"${alt ? '' : ' aria-hidden="true"'}><img src="${esc(photo.src)}"${photo.srcset ? ` srcset="${esc(photo.srcset)}" sizes="100vw"` : ''} alt="${esc(alt)}" style="object-position:${['center', 'top', 'bottom', 'left', 'right'].includes(h.image_focus ?? c.images?.focus ?? '') ? (h.image_focus || c.images?.focus) : 'center'}"></div>`;
      hero.children = [...fragment(markup, hero), ...(hero.children ?? [])];
      hero.attributes.class = `${hero.attributes.class ?? ''} lp-has-backdrop`;
      if (separate && h.image && safeHref(h.image)) {
        const copy = findNode(hero, (n) => classes(n).some((x) => /^(ul|ec|ms|lm|wp)-hero-copy$/.test(x)));
        const inline = await responsive(h.image, [480, 760, 1140]);
        if (copy && inline) {
          copy.children ??= [];
          copy.children.push(...fragment(`<img class="lc-image lc-hero-image" src="${esc(inline.src)}"${inline.srcset ? ` srcset="${esc(inline.srcset)}" sizes="(min-width: 1024px) 40rem, 100vw"` : ''} alt="${esc(h.image_alt || h.headline || '')}" loading="lazy">`, copy));
        }
      }
    }
  }

  const defaults = c.images ?? {};
  const overrides: { alt: string; src: string; settings: Settings }[] = [];
  const collect = (value: unknown) => {
    if (Array.isArray(value)) { value.forEach(collect); return; }
    if (!value || typeof value !== 'object') return;
    const v = value as Record<string, unknown>;
    if (typeof v.image === 'string' && (v.image_size || v.image_align || v.image_focus)) {
      overrides.push({
        alt: String(v.image_alt || v.alt || ''),
        src: v.image,
        settings: { image_size: v.image_size as string, image_align: v.image_align as string, image_focus: v.image_focus as string },
      });
    }
    Object.values(v).forEach(collect);
  };
  collect(c);
  if (!defaults.size && !defaults.align && !defaults.focus && !overrides.length) return;

  const basename = (src: string) => {
    try { src = decodeURIComponent(src); } catch { /* Keep the original path. */ }
    return (src.split('?')[0].split('/').pop() ?? '').replace(/\.[a-z0-9]+$/i, '').toLowerCase();
  };
  const visit = (n: N) => {
    if (n.type !== 0 && n.type !== 1) return;
    if (n.type === 1) {
      if (n.name === 'dialog' || has(n, 'lp-hero-backdrop') || keyOf(n) === 'trust' || keyOf(n) === 'reviews') return;
      if (n.name === 'img') {
        const alt = dec(n.attributes.alt);
        const src = dec(n.attributes.src);
        const own = overrides.find((o) => (o.alt && o.alt === alt) || (basename(o.src) && basename(o.src) === basename(src)))?.settings;
        const size = own?.image_size || defaults.size;
        const align = own?.image_align || defaults.align;
        const focus = own?.image_focus || defaults.focus;
        if (size && ['small', 'medium', 'large', 'full'].includes(size)) n.attributes['data-lp-size'] = size;
        if (align && ['left', 'center', 'right'].includes(align)) n.attributes['data-lp-align'] = align;
        if (focus && ['center', 'top', 'bottom', 'left', 'right'].includes(focus)) {
          n.attributes.style = `${n.attributes.style ?? ''};object-position:${focus}`;
        }
      }
    }
    for (const child of n.children ?? []) visit(child);
  };
  visit(root);
}
