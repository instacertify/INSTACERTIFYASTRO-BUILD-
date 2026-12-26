import type { ServiceDetail, ServiceSummary } from './types';

export const PRIORITY_SERVICE_PATHS = [
  'services/indian-registration-compliances/business-licenses/lmpc-for-packaging',
  'certification/india/bis-crs-mark-certification',
  'certification/india/wpc-eta-approval',
  'certification/global-certifications/msds-authoring',
];

export const PRIORITY_LANDING_PATHS = ['lmpc-packaging-india', 'msds-authoring-landing'];

export const filledText = (value: unknown): string =>
  typeof value === 'string' || typeof value === 'number' ? String(value).trim() : '';

export function hasHtmlContent(html: string | null | undefined): boolean {
  if (!html) return false;
  if (/<(img|iframe|video|audio|svg|picture)\b/i.test(html)) return true;
  return html.replace(/<[^>]*>/g, '').replace(/&(?:nbsp|#160|#xa0|#x0*a0);/gi, ' ').replace(/[\s\u00a0\u200b]/g, '') !== '';
}

/** Removes empty elements from editor HTML without changing the stored CMS content. */
export function removeEmptyHtml(html: string | null | undefined): string {
  let out = html ?? '';
  for (let i = 0; i < 5; i++) {
    const before = out;
    out = out.replace(/<(h[1-6]|ul|ol|li|table|thead|tbody|tfoot|tr|dl)(\s[^>]*)?>([\s\S]*?)<\/\1\s*>/gi, (all, tag: string, _attrs, inner: string) => {
      // Leave nested lists of the same kind to the next pass if the match ended at an inner closing tag.
      if (new RegExp(`<${tag}(?:\\s|>)`, 'i').test(inner)) return all;
      return hasHtmlContent(inner) ? all : '';
    });
    if (out === before) break;
  }
  return out;
}

const strings = (items: string[] | null | undefined) => (Array.isArray(items) ? items.filter((x) => filledText(x)) : items ?? undefined);

export function cleanServiceDetail(source: ServiceDetail): ServiceDetail {
  const d: ServiceDetail = { ...source };
  if (d.body) d.body = removeEmptyHtml(d.body);
  if (d.overview) d.overview = strings(d.overview);
  if (d.includes) d.includes = strings(d.includes);
  if (d.validity) d.validity = strings(d.validity);
  if (d.keyFacts) d.keyFacts = d.keyFacts.filter((f) => f && filledText(f.value));
  if (d.documents) d.documents = d.documents
    .filter(Boolean)
    .map((g) => ({ ...g, items: strings(g.items) ?? [] }))
    .filter((g) => g.items.length > 0);
  if (d.steps) d.steps = d.steps.filter((s) => s && (filledText(s.title) || filledText(s.text)));
  if (d.timeline) d.timeline = d.timeline.filter((t) => t && (filledText(t.phase) || filledText(t.duration)));
  if (d.costs) d.costs = d.costs.filter((c) => c && (filledText(c.title) || filledText(c.text)));
  if (d.faqs) d.faqs = d.faqs.filter((f) => f && filledText(f.q) && hasHtmlContent(f.a));
  if (d.sections) d.sections = d.sections
    .filter(Boolean)
    .map((s) => ({ ...s, html: removeEmptyHtml(s.html) }))
    .filter((s) => hasHtmlContent(s.html));
  if (d.table) {
    const rows = (d.table.rows ?? []).filter((r) => Array.isArray(r) && r.some((c) => filledText(c)));
    if (rows.length) d.table = { ...d.table, columns: d.table.columns ?? [], rows };
    else delete d.table;
  }
  if (d.consequences) {
    const items = (d.consequences.items ?? []).filter((c) => c && (filledText(c.title) || filledText(c.text)));
    if (items.length || filledText(d.consequences.text)) d.consequences = { ...d.consequences, items };
    else delete d.consequences;
  }
  if (d.headings) {
    d.headings = Object.fromEntries(Object.entries(d.headings).filter(([, v]) => filledText(v)));
  }
  return d;
}

export function summaryFacts(summary: ServiceSummary | null | undefined): { label: string; value: string }[] {
  if (!summary) return [];
  const fields: [keyof ServiceSummary, string][] = [
    ['price', 'Price'],
    ['time', 'Typical time'],
    ['authority', 'Issuing authority'],
    ['validity', 'Validity'],
    ['documents', 'Documents'],
  ];
  return fields.flatMap(([key, label]) => {
    const value = filledText(summary[key]);
    return value ? [{ label, value }] : [];
  });
}
