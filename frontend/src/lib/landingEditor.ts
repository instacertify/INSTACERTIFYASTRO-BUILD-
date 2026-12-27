import { parse, renderSync } from 'ultrahtml';
import { decodeHTML } from 'entities';
import type { LandingPageRecord } from './types';
import { correctCopy, normalizeCopy, prepareCorrections, type Correction } from './landingCorrections';
import { safeHref } from './safeHref';
import { plainText } from './unifiedLanding';
import { emcLandingPaths, landingSourcePath } from './landingTemplates';
import { msdsLandingPaths } from './msdsLanding';
import { lmpcLandingPaths } from './lmpcLanding';
import { wpcLandingPaths } from './wpcLanding';
import { responsive } from './images';
import { applyDedicatedEdits, categoryReplacer, replaceCategoryHtml } from './landingDedicatedEdits';
import { cleanLandingClaims } from './landingClaims';
import { stableExtraAnchor } from './landingExtra';

type N = { type: number; name?: string; value?: string; attributes: Record<string, string>; children?: N[]; parent?: N };

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const dec = (s?: string) => decodeHTML(s ?? '');
const SKIP = new Set(['script', 'style', 'svg', 'textarea', 'noscript', 'code', 'pre']);
const INLINE = new Set(['span', 'strong', 'em', 'b', 'i', 'br', 'small', 'sup', 'sub', 'u', 'mark', 'svg', 'abbr']);
const CONTAINERS = new Set(['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'li', 'button', 'a', 'label', 'summary', 'legend', 'dt', 'dd', 'option', 'figcaption', 'th', 'td', 'blockquote']);
const ATTRS = ['placeholder', 'aria-label', 'alt', 'title'];

export function sectionKey(node: N): string | null {
  if (node.type !== 1) return null;
  const cls = node.attributes?.class ?? '';
  if (node.name === 'div' && cls.split(/\s+/).includes('ul-finder')) return 'bis-fees';
  if (node.name === 'section' || (node.name === 'div' && cls.split(/\s+/).includes('ul-library'))) {
    if (node.attributes?.id) return node.attributes.id;
    if (/(?:^|\s)[\w-]*hero(?:\s|$)/.test(cls)) return 'landing-hero';
    if (cls.includes('declaration')) return 'landing-declaration';
    if (cls.includes('ul-library')) return 'knowledge-library';
  }
  return null;
}

function textOf(node: N): string {
  if (node.type === 2) return dec(node.value);
  if (node.type !== 1 && node.type !== 0) return '';
  if (node.name === 'svg' || node.name === 'script' || node.name === 'style') return '';
  if (node.name === 'br') return ' ';
  return (node.children ?? []).map(textOf).join('');
}

function onlyInline(node: N): boolean {
  return (node.children ?? []).every((c) => c.type !== 1 || (INLINE.has(c.name ?? '') && onlyInline(c)));
}

function textNodes(node: N, out: N[] = []): N[] {
  if (node.type === 2) out.push(node);
  else if (node.type === 1 && !SKIP.has(node.name ?? '')) (node.children ?? []).forEach((c) => textNodes(c, out));
  return out;
}

function applyAttributes(node: N, rules: Correction[], scope?: string) {
  for (const attr of ATTRS) {
    if (node.attributes?.[attr] !== undefined) {
      const before = dec(node.attributes[attr]);
      const after = correctCopy(before, rules, scope);
      if (after !== before) node.attributes[attr] = esc(after);
    }
  }
}

function applyText(node: N, rules: Correction[], scope?: string) {
  if (node.type === 2) {
    const before = dec(node.value);
    const after = correctCopy(before, rules, scope);
    if (after !== before) node.value = esc(after);
    return;
  }
  if (node.type !== 0 && node.type !== 1) return;
  if (node.type === 1) {
    if (node.name === 'textarea') {
      // Only the placeholder is editable; preserve anything the visitor enters.
      applyAttributes(node, rules, scope);
      return;
    }
    if (SKIP.has(node.name ?? '')) return;
    scope = sectionKey(node) ?? scope;
    applyAttributes(node, rules, scope);
    if (node.name === 'option' && node.attributes.value === undefined) {
      node.attributes.value = esc(textOf(node).trim());
    }
    if (CONTAINERS.has(node.name ?? '') && onlyInline(node)) {
      const full = normalizeCopy(textOf(node));
      const exact = rules.find((r) => r.mode !== 'partial' && r.original === full && (!r.scope || r.scope === scope) && r.scope)
        ?? rules.find((r) => r.mode !== 'partial' && r.original === full && !r.scope);
      const texts = textNodes(node).filter((t) => normalizeCopy(dec(t.value)));
      if (exact && texts.length > 1) {
        texts[0].value = esc(exact.replacement);
        texts.slice(1).forEach((t) => { t.value = ''; });
        // Remove line breaks left between the original parts.
        const removeBreaks = (n: N) => {
          if (!n.children) return;
          n.children = n.children.filter((c) => !(c.type === 1 && c.name === 'br'));
          n.children.forEach(removeBreaks);
        };
        removeBreaks(node);
        return;
      }
    }
  }
  const removable = node.type === 1 && ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'li', 'a', 'button', 'figcaption', 'dt', 'dd', 'blockquote'].includes(node.name ?? '');
  const before = removable ? normalizeCopy(textOf(node)) : '';
  (node.children ?? []).forEach((c) => applyText(c, rules, scope));
  if (removable && before && !normalizeCopy(textOf(node))
    && !(node.children ?? []).some((c) => c.type === 1 && !['svg', 'br'].includes(c.name ?? ''))) {
    node.attributes['data-landing-hidden'] = '';
    node.attributes.hidden = '';
    node.attributes.style = `${node.attributes.style ?? ''};display:none!important`;
  }
}

/** Clean automatic claims first, while retaining corrections written for the original wording. */
export function prepareClaimsForCorrections(node: N, rules: Correction[]) {
  const originals = rules.filter((r) => cleanLandingClaims(r.original) !== r.original);
  const clean = (value: string) => {
    if (originals.some((r) => r.mode === 'partial' ? value.includes(r.original) : normalizeCopy(value) === r.original)) return value;
    return cleanLandingClaims(value);
  };
  const visit = (n: N) => {
    if (n.type === 2 && n.value) {
      const before = dec(n.value);
      const after = clean(before);
      if (after !== before) n.value = esc(after);
      return;
    }
    if (n.type === 1) {
      if (SKIP.has(n.name ?? '')) return;
      for (const attr of ATTRS) {
        if (n.attributes?.[attr] !== undefined) {
          const before = dec(n.attributes[attr]);
          const after = clean(before);
          if (after !== before) n.attributes[attr] = esc(after);
        }
      }
    }
    (n.children ?? []).forEach(visit);
  };
  visit(node);
}

export function applyLandingCorrections(node: N, rules: Correction[], scope?: string) {
  prepareClaimsForCorrections(node, rules);
  const descriptions = new Map<N, string>();
  walk(node, (n) => {
    if (n.type !== 1 || !(n.attributes?.class ?? '').split(/\s+/).includes('lv-points')) return;
    walk(n, (p) => { if (p.type === 1 && p.name === 'p') descriptions.set(p, textOf(p)); });
  });
  applyText(node, rules, scope);
  // Show corrected preparation descriptions on mobile, where default descriptions are hidden.
  descriptions.forEach((before, p) => {
    if (textOf(p) !== before) p.attributes['data-landing-corrected'] = '';
  });
}

/** Reorder selected sections together with the unlisted content that follows each one. */
export function reorderLandingSections(root: N, order: string[], keyFor: (n: N) => string | null = sectionKey) {
  const children = root.children ?? [];
  type Group = { key: string | null; nodes: N[] };
  const groups: Group[] = [];
  const selected = new Map<string, Group>();
  for (const child of children) {
    const key = child.type === 1 ? keyFor(child) : null;
    if (key && order.includes(key) && !selected.has(key)) {
      const group = { key, nodes: [child] };
      groups.push(group);
      selected.set(key, group);
    } else if (!groups.length || key === 'landing-hero' || key === 'landing-declaration'
      || (child.name === 'section' && (child.attributes?.class ?? '').split(/\s+/).some((c) => c.endsWith('-declaration')))) {
      groups.push({ key: null, nodes: [child] });
    } else {
      groups[groups.length - 1].nodes.push(child);
    }
  }
  const ordered = order.flatMap((key) => selected.has(key) ? [selected.get(key)!] : []);
  let i = 0;
  const next = groups.flatMap((g) => (g.key !== null ? ordered[i++] : g).nodes);
  root.children.splice(0, children.length, ...next);
}

function walk(node: N, fn: (n: N) => void) {
  fn(node);
  (node.children ?? []).forEach((c) => walk(c, fn));
}

export function catalogLanding(html: string) {
  const root = parse(html) as N;
  const sections: { id: string; label: string }[] = [];
  const texts: { text: string; section: string }[] = [];
  const seen = new Set<string>();
  const images: { alt: string; section: string }[] = [];
  const links: { href: string; text: string; section: string }[] = [];

  const add = (value: string, section: string) => {
    const text = normalizeCopy(value);
    if (text.length < 2 || !/\p{L}/u.test(text)) return;
    const key = `${section}\u0000${text}`;
    if (seen.has(key)) return;
    seen.add(key);
    texts.push({ text, section });
  };

  const visit = (node: N, scope = '') => {
    if (node.type === 2) { add(dec(node.value), scope); return; }
    if (node.type !== 0 && node.type !== 1) return;
    if (node.name === 'textarea') {
      for (const attr of ['placeholder', 'aria-label']) if (node.attributes?.[attr]) add(dec(node.attributes[attr]), scope);
      return;
    }
    if (SKIP.has(node.name ?? '')) return;
    const key = sectionKey(node);
    if (key) {
      scope = key;
      if (!sections.some((s) => s.id === key)) {
        let heading = '';
        walk(node, (n) => { if (!heading && n.type === 1 && (n.name === 'h1' || n.name === 'h2')) heading = normalizeCopy(textOf(n)); });
        sections.push({ id: key, label: key === 'landing-hero' ? 'Top of page' : heading || key });
      }
    }
    if (node.type === 1) {
      if (CONTAINERS.has(node.name ?? '') && onlyInline(node)) add(textOf(node), scope);
      for (const attr of ['placeholder', 'aria-label']) if (node.attributes?.[attr]) add(dec(node.attributes[attr]), scope);
      if (node.name === 'img' && node.attributes?.alt) {
        const alt = dec(node.attributes.alt);
        if (!images.some((i) => i.alt === alt)) images.push({ alt, section: scope });
      }
      if (node.name === 'a' && node.attributes?.href) {
        const href = dec(node.attributes.href);
        if (!links.some((l) => l.href === href)) links.push({ href, text: normalizeCopy(textOf(node)) || dec(node.attributes['aria-label']), section: scope });
      }
    }
    (node.children ?? []).forEach((c) => visit(c, scope));
  };
  visit(root);
  return { sections, texts, images, links };
}

export async function editLandingHtml(html: string, page: LandingPageRecord, dedicated: boolean): Promise<string> {
  const e = page.content?.experience;
  if (!e) return html;
  html = replaceCategoryHtml(html, page);
  if (dedicated) html = await applyDedicatedEdits(html, page);
  const rules = prepareCorrections(e.corrections);
  const extraHere = dedicated || page.content?.experience?.template === 'previous';
  const hasStructure = !!(e.hidden_sections?.length || e.section_order?.length || (extraHere && e.extra_sections?.length));
  if (!rules.length && !hasStructure && !e.image_replacements?.length && !e.link_replacements?.length && !(dedicated && e.hide_waves)) return html;

  const root = parse(html) as N;
  const originalAlts = new Map<N, string>();
  walk(root, (n) => {
    if (n.type === 1 && n.name === 'img') originalAlts.set(n, dec(n.attributes.alt));
  });
  if (rules.length) applyLandingCorrections(root, rules);

  const globalRules = rules.filter((r) => !r.scope);
  if (globalRules.length) {
    const displayKeys = new Set(['title', 'text', 'label', 'description', 'note', 'points', 'subtitle', 'action', 'short', 'band', 'related', 'name', 'summary', 'caption', 'question', 'answer', 'q', 'a', 't', 's', 'gsr', 'date', 'standard', 'standards', 'examples', 'authority', 'documents', 'domestic', 'imported', 'route', 'timeline', 'badge']);
    const correctData = (value: unknown, key = ''): unknown => {
      if (typeof value === 'string') {
        if (!displayKeys.has(key)) return value;
        const direct = correctCopy(value, globalRules);
        return direct !== value ? direct : correctCopy(cleanLandingClaims(value), globalRules);
      }
      if (Array.isArray(value)) return value.map((v) => correctData(v, key));
      if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, correctData(v, k)]));
      return value;
    };
    walk(root, (n) => {
      if (n.type !== 1 || n.name !== 'script' || n.attributes?.type !== 'application/json') return;
      const id = n.attributes.id ?? '';
      if (!['ul-data', 'wp-data', 'lm-data', 'ms-data', 'ec-data'].includes(id)) return;
      const raw = (n.children ?? []).map((c) => c.value ?? '').join('');
      try {
        const corrected = JSON.stringify(correctData(JSON.parse(raw))).replace(/</g, '\\u003c');
        if (n.children?.length) {
          n.children[0].value = corrected;
          n.children = n.children.slice(0, 1);
        }
      } catch {
        // Keep the original interactive data if it cannot be parsed.
      }
    });
  }

  const imageRules = e.image_replacements ?? [];
  const linkRules = e.link_replacements ?? [];
  walk(root, (n) => {
    if (n.type !== 1) return;
    if (n.name === 'img') {
      const alt = dec(n.attributes.alt);
      const originalAlt = originalAlts.get(n) ?? alt;
      const rule = imageRules.find((r) => r.original_alt && r.original_alt === originalAlt)
        ?? imageRules.find((r) => r.original_alt && r.original_alt === alt);
      if (rule) {
        if (rule.image && safeHref(rule.image)) {
          n.attributes.src = esc(rule.image);
          delete n.attributes.srcset;
          delete n.attributes.sizes;
          let p = n.parent;
          while (p && p.type === 1) {
            if (p.name === 'picture') {
              p.children = (p.children ?? []).filter((c) => !(c.type === 1 && c.name === 'source'));
            }
            if (p.name === 'a' && p.attributes['data-showcase-open'] !== undefined) {
              p.attributes.href = esc(rule.image);
              break;
            }
            p = p.parent;
          }
        }
        if (rule.alt) n.attributes.alt = esc(rule.alt);
        if (rule.hidden) {
          n.attributes.style = `${n.attributes.style ?? ''};display:none!important`;
          n.attributes['data-landing-hidden'] = '';
          const parent = n.parent;
          if (parent?.name === 'a' && parent.attributes['data-showcase-open'] !== undefined) {
            parent.attributes.style = `${parent.attributes.style ?? ''};display:none!important`;
            parent.attributes['data-landing-hidden'] = '';
          }
        }
      }
    }
    if (n.name === 'a' && n.attributes.href) {
      const href = dec(n.attributes.href);
      const rule = linkRules.find((r) => r.original === href);
      const next = rule ? safeHref(rule.href) : null;
      if (next) n.attributes.href = esc(next);
    }
  });

  if (hasStructure) {
    const children = root.children ?? [];
    const hidden = new Set(e.hidden_sections ?? []);
    for (const child of children) {
      const key = sectionKey(child);
      if (key && hidden.has(key) && key !== 'landing-hero') {
        child.attributes.hidden = '';
        child.attributes.style = `${child.attributes.style ?? ''};display:none!important`;
        child.attributes['data-landing-hidden'] = '';
      }
    }

    const order = (e.section_order ?? []).map((s) => s.section).filter((s): s is string => !!s && s !== 'landing-hero' && s !== 'landing-declaration');
    if (order.length) {
      reorderLandingSections(root, [...new Set(order)]);
    }

    for (const [i, extra] of (extraHere ? e.extra_sections ?? [] : []).entries()) {
      if (!extra.heading && !extra.text && !extra.image) continue;
      const picture = extra.image ? await responsive(extra.image, [480, 760, 1140]) : null;
      const href = safeHref(extra.href) || '#quote';
      const paragraphs = (extra.text ?? '').split(/\n\s*\n/).filter(Boolean).map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('');
      const extraId = stableExtraAnchor(extra) ?? `landing-extra-${i + 1}`;
      const extraHidden = hidden.has(extraId) ? ' hidden data-landing-hidden style="display:none!important"' : '';
      const markup = `<section id="${extraId}"${extraHidden} class="landing-extra${extra.style === 'blue' ? ' landing-extra-blue' : ''}"><div class="container-page"><div class="landing-extra-inner${picture ? ' landing-extra-split' : ''}"><div>${extra.heading ? `<h2>${esc(extra.heading)}</h2>` : ''}${paragraphs}${extra.button ? `<a href="${esc(href)}">${esc(extra.button)}</a>` : ''}</div>${picture ? `<img src="${esc(picture.src)}" ${picture.srcset ? `srcset="${esc(picture.srcset)}"` : ''} sizes="(min-width: 1024px) 36rem, 100vw" alt="${esc(extra.image_alt ?? extra.heading ?? '')}" loading="lazy" decoding="async">` : ''}</div></div></section>`;
      const fragment = (parse(markup) as N).children ?? [];
      let at = children.length;
      if (extra.position === 'top') {
        const hero = children.findIndex((c) => sectionKey(c) === 'landing-hero');
        at = hero + 1;
      } else if (extra.position !== 'bottom') {
        const faq = children.findIndex((c) => sectionKey(c) === 'faq');
        if (faq >= 0) at = faq;
      }
      if (at === children.length) {
        const declaration = children.findIndex((c) => sectionKey(c) === 'landing-declaration');
        if (declaration >= 0) at = declaration;
      }
      children.splice(at, 0, ...fragment);
    }
  }

  let output = renderSync(root);
  if (dedicated && e.hide_waves) output += '<style>body.ad-landing-enhanced .ec-waves{display:none!important}</style>';
  if (rules.length) {
    output += `<script type="application/json" id="landing-corrections">${JSON.stringify(rules).replace(/</g, '\\u003c')}</script>`;
  }
  return output;
}

export function editLandingSchema(value: unknown, page: LandingPageRecord): unknown {
  const rules = prepareCorrections(page.content?.experience?.corrections).filter((r) => !r.scope);
  const replace = categoryReplacer(page);
  const c = page.content ?? {};
  const e = c.experience ?? {};
  const edited = new Set(e.edited_fields ?? []);
  const category = e.duplicate?.category;
  const source = landingSourcePath(page);
  const dedicated = [...emcLandingPaths, ...msdsLandingPaths, ...lmpcLandingPaths, ...wpcLandingPaths].includes(source)
    && !['unified', 'previous'].includes(e.template ?? 'auto');
  if (!rules.length && !replace && !category && !(dedicated && edited.has('faqs.items'))) return value;

  if (Array.isArray(value)) {
    value = value.map((entry) => {
      if (!entry || typeof entry !== 'object') return entry;
      const item = { ...(entry as Record<string, unknown>) };
      if (item['@type'] === 'Service' && category) {
        const name = c.hero?.headline || category;
        item.name = name;
        item.serviceType = category;
      }
      if (item['@type'] === 'FAQPage' && dedicated && edited.has('faqs.items') && !c.faqs?.items?.some((f) => f.question && f.answer)) {
        return null;
      }
      if (item['@type'] === 'FAQPage' && dedicated && edited.has('faqs.items') && c.faqs?.items?.length) {
        item.mainEntity = c.faqs.items.filter((f) => f.question && f.answer).map((f) => ({
          '@type': 'Question',
          name: plainText(f.question),
          acceptedAnswer: { '@type': 'Answer', text: plainText(f.answer) },
        }));
      }
      return item;
    }).filter((entry, i) => entry !== null || (value as unknown[])[i] === null);
  }
  const visit = (v: unknown, key = ''): unknown => {
    if (typeof v === 'string') {
      if (['@context', '@type', '@id', 'url', 'image', 'logo'].includes(key)) return v;
      const value = replace ? replace(v) : v;
      const direct = correctCopy(value, rules);
      return direct !== value || !rules.length ? direct : correctCopy(cleanLandingClaims(value), rules);
    }
    if (Array.isArray(v)) return v.map((x) => visit(x));
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, visit(x, k)]));
    return v;
  };
  return visit(value);
}
