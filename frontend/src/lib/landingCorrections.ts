export interface Correction {
  original: string;
  replacement: string;
  scope?: string;
  mode?: 'exact' | 'partial';
}

export const normalizeCopy = (value: string) => value.replace(/\s+/g, ' ').trim();

export function correctCopy(value: string, rules: Correction[], scope?: string): string {
  const normalized = normalizeCopy(value);
  if (!normalized) return value;
  const applicable = rules.filter((r) => !r.scope || r.scope === scope);
  // A correction limited to one section takes priority over a page-wide correction.
  const exact = applicable.find((r) => r.scope && r.mode !== 'partial' && r.original === normalized)
    ?? applicable.find((r) => r.mode !== 'partial' && r.original === normalized);
  const leading = value.match(/^\s*/)?.[0] ?? '';
  const trailing = value.match(/\s*$/)?.[0] ?? '';
  if (exact) return exact.replacement ? leading + exact.replacement + trailing : '';
  let result = value;
  for (const rule of applicable) {
    if (rule.mode === 'partial' && rule.original && result.includes(rule.original)) {
      result = result.split(rule.original).join(rule.replacement);
    }
  }
  return result;
}

export function prepareCorrections(input?: { original?: string; replacement?: string; remove?: boolean; scope?: string; mode?: 'exact' | 'partial' }[] | null): Correction[] {
  return (input ?? []).flatMap((r) => {
    const original = normalizeCopy(r?.original ?? '');
    if (!original) return [];
    if (!r.remove && (r.replacement == null || r.replacement === '')) return [];
    return [{
      original,
      replacement: r.remove ? '' : String(r.replacement),
      ...(r.scope ? { scope: r.scope } : {}),
      mode: r.mode === 'partial' ? 'partial' as const : 'exact' as const,
    }];
  });
}
