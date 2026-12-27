import defaults from './landingShowcaseDefaults.json';
import { landingSourcePath } from './landingTemplates';
import { safeHref } from './safeHref';
import type { LandingPageRecord } from './types';
import type { LandingContent } from './unifiedLanding';

export type LandingProduct = { text: string; href: string | null };
type Related = NonNullable<LandingContent['related']>;

/** The general BIS page and copies that remain about BIS receive additional BIS products. */
export function hasDefaultBisProducts(page: LandingPageRecord): boolean {
  if (landingSourcePath(page) !== 'bis-cetifications') return false;
  const category = page.content?.experience?.duplicate?.category?.trim();
  return !category || /\b(?:bis|isi|crs)\b/i.test(category.replace(/[-_/]+/g, ' '));
}

export function landingProducts(page: LandingPageRecord, related: Related | undefined = page.content?.related): LandingProduct[] {
  const normalize = (items: Related['keywords']): LandingProduct[] => (Array.isArray(items) ? items : []).flatMap((item) => {
    if (!item) return [];
    const text = typeof item === 'string' ? item.trim() : item.text?.trim();
    return text ? [{ text, href: typeof item === 'string' ? null : safeHref(item.href) }] : [];
  });
  const main = normalize(related?.keywords);
  const mode = related?.additional_mode || 'auto';
  if (mode === 'none') return main;

  const custom = normalize(related?.additional_products);
  const bis = hasDefaultBisProducts(page);
  const automatic = mode === 'auto' && bis && main.length > 0
    ? defaults.bisProducts.map((text) => ({ text, href: null }))
    : [];
  const extra = [...automatic, ...custom];
  const out = [...main];
  const seen = new Set(main.map((item) => item.text.toLowerCase()));
  for (const item of extra) {
    const key = item.text.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }
  return out;
}

export function productNote(page: LandingPageRecord, related: Related | undefined = page.content?.related): string {
  if (related?.hide_product_note) return '';
  if (related?.product_note?.trim()) return related.product_note.trim();
  return hasDefaultBisProducts(page)
    ? 'These are some of the products we help with. BIS certification and registration cover many more products; ask us about yours.'
    : '';
}
