import type { LandingPageRecord } from './types';

export function stableExtraAnchor(extra: { id?: string | null }): string | null {
  return extra.id && /^x[a-z0-9]+$/.test(extra.id) ? `landing-extra-${extra.id}` : null;
}

/** Keep previously published anchor links working after additional sections receive stable ids. */
export function legacyExtraAliases(page: LandingPageRecord): Map<string, string[]> {
  const aliases = new Map<string, string[]>();
  for (const extra of page.content?.experience?.extra_sections ?? []) {
    const stable = stableExtraAnchor(extra);
    if (!stable) continue;
    const previous = (extra.legacy_anchors ?? []).filter((id) => /^(landing-extra-\d+|extra-(top|middle|bottom)-\d+)$/.test(id));
    if (previous.length) aliases.set(stable, previous);
  }
  return aliases;
}

/** Remove inactive CMS overrides from the rendered copy, restoring the dedicated design's defaults. */
export function dedicatedContent(page: LandingPageRecord, design: 'wpc' | 'lmpc' | 'msds'): NonNullable<LandingPageRecord['content']> {
  const content = page.content ?? {};
  const e = content.experience;
  if (!e?.dedicated_tracking) return content;
  const active = new Set([...(e.edited_fields ?? []), ...(e.legacy_fields ?? [])]);
  const fields = [
    'hero.cta', 'hero.form_title', 'hero.form_button', 'hero.form_note', 'hero.form_success',
    'stats', 'offices.heading', 'offices.directions',
  ];
  if (design === 'wpc') {
    fields.push('hero.headline', 'hero.subheadline', 'hero.form_subtitle', 'faqs.items',
      'reviews.heading', 'closing.heading', 'closing.text');
  } else if (design === 'lmpc') {
    fields.push('hero.reply_note', 'hero.form_subtitle', 'steps.heading', 'steps.items',
      'checklist.groups', 'checklist.note', 'faqs.items', 'reviews.heading', 'closing.heading', 'closing.text');
  } else {
    fields.push('hero.reply_note');
  }
  const out = structuredClone(content) as Record<string, any>;
  const clear = (field: string) => {
    const [group, key] = field.split('.');
    if (!key) delete out[group];
    else if (out[group] && typeof out[group] === 'object') delete out[group][key];
  };
  for (const field of fields) if (!active.has(field)) clear(field);
  if (!active.has('hero.form_fields')) {
    for (const key of ['name_label', 'phone_label', 'email_label', 'product_label', 'product_placeholder',
      'company_label', 'certification_label', 'optional_label', 'email_required',
      'show_company', 'company_required', 'show_certification', 'certification']) clear(`hero.${key}`);
  }
  if (!active.has('closing.call')) {
    clear('closing.call_label');
    clear('closing.show_call');
  }
  return out;
}
