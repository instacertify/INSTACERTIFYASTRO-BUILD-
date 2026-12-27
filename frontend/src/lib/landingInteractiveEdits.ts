import type { LandingPageRecord } from './types';
import { displayText } from './unifiedLanding';
import { safeHref } from './safeHref';

export type InteractiveItem = {
  item_id?: string;
  [key: string]: string | string[] | undefined;
};
export type InteractiveEdits = Partial<Record<'wpc' | 'emc' | 'msds' | 'lmpc', Record<string, InteractiveItem[] | string | undefined>>>;

const blocked = /(?:₹|\bRs\.?|\bINR|\$|€|£)\s*\d|\b\d[\d,.]*\s*(?:rupees|INR)\b|\bFMCS\b|foreign manufacturers? certification scheme/i;

/**
 * Apply editor changes to existing interactive items.
 * Item identifiers and the relationships between items stay unchanged.
 */
export function interactiveEdits<T extends object>(
  defaults: T,
  page: LandingPageRecord | null | undefined,
  design: 'wpc' | 'emc' | 'msds' | 'lmpc',
  group: string,
  fields: string[],
): T {
  const edits = page?.content?.experience?.interactive?.[design]?.[group];
  if (!Array.isArray(edits) || !edits.length) return defaults;

  const apply = (item: any, id: string) => {
    const edit = edits.find((e) => e && String(e.item_id ?? '') === id);
    if (!edit) return item;
    const next = { ...item };
    for (const field of fields) {
      const value = edit[field];
      if (field === 'href') {
        const href = typeof value === 'string' ? safeHref(value) : null;
        if (href) next[field] = href;
      } else if (Array.isArray(item[field])) {
        if (Array.isArray(value)) {
          const values = value.map((v) => typeof v === 'string' ? v.trim() : '').filter((v) => v && !blocked.test(v));
          if (values.length) next[field] = values.map((v) => displayText(v));
        }
      } else if (design === 'lmpc' && group === 'labels' && ['imported', 'domestic'].includes(field)) {
        // These are examples of prices printed on retail product labels.
        if (typeof value === 'string' && value.trim() && !/\bFMCS\b|foreign manufacturers? certification scheme/i.test(value)) next[field] = value.trim();
      } else if (typeof value === 'string' && value.trim() && !blocked.test(value)) {
        next[field] = displayText(value.trim());
      }
    }
    return next;
  };

  if (Array.isArray(defaults)) {
    return defaults.map((item, i) => apply(item, String(item?.id ?? i))) as T;
  }
  return Object.fromEntries(Object.entries(defaults).map(([id, item]) => [id, apply(item, id)])) as T;
}

/** WPC product search entries can be added, removed and reordered. */
export function wpcProductEdits<T extends { name: string; device: any; radios: string[]; keywords: string }>(
  defaults: T[],
  page: LandingPageRecord | null | undefined,
  devices: object,
  radios: object,
): T[] {
  const edits = page?.content?.experience?.interactive?.wpc?.products;
  if (!Array.isArray(edits) || !edits.length) return defaults;
  const result = edits.flatMap((edit) => {
    const name = typeof edit?.name === 'string' ? edit.name.trim() : '';
    const device = typeof edit?.device === 'string' ? edit.device : '';
    if (!name || blocked.test(name) || !Object.hasOwn(devices, device)) return [];
    const selected = Array.isArray(edit.radios) ? edit.radios.filter((r) => Object.hasOwn(radios, r)) : [];
    const keywords = typeof edit.keywords === 'string' && !blocked.test(edit.keywords) ? edit.keywords : '';
    return [{ name: displayText(name), device, radios: selected, keywords } as T];
  });
  return result.length ? result : defaults;
}
