import { decodeHTML } from 'entities';
import { parse as parseVisibilityHtml } from 'ultrahtml';
import type { LandingPageRecord } from './types';

export type VN = { type: number; name?: string; value?: string; attributes: Record<string, string>; children?: VN[]; parent?: VN };

export type VisibilityRule = {
  key: string;
  section?: string;
  tag?: string;
  label?: string;
  kind?: string;
  sig?: string;
  title?: string;
  occurrence?: number;
  path?: string;
  edited?: string;
  cls?: string;
  mode?: 'text' | 'section' | 'image' | 'chrome';
  text?: string;
  required?: boolean;
  depth?: number;
};

const dec = (s?: string) => decodeHTML(s ?? '');
const norm = (s: string) => s.replace(/\s+/g, ' ').trim();
const SKIP = new Set(['script', 'style', 'template', 'source', 'br', 'meta', 'link', 'noscript', 'option', 'col', 'colgroup']);
const MEDIA = new Set(['img', 'video', 'iframe', 'audio', 'canvas', 'svg']);
const CONTROLS = new Set(['input', 'select', 'textarea']);
const HEADINGS = new Set(['h1', 'h2', 'h3', 'h4', 'h5', 'h6']);

export function visibilityHash(value: string): string {
  let a = 2166136261;
  let b = 5381;
  for (let i = 0; i < value.length; i++) {
    const c = value.charCodeAt(i);
    a = Math.imul(a ^ c, 16777619);
    b = Math.imul(b, 33) ^ c;
  }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
}

const classes = (n: VN) => (n.attributes?.class ?? '').split(/\s+/).filter(Boolean);
const has = (n: VN, c: string) => classes(n).includes(c);
const elements = (n: VN) => (n.children ?? []).filter((c) => c.type === 1);

function linkParents(n: VN) {
  for (const c of n.children ?? []) {
    c.parent = n;
    linkParents(c);
  }
}

function descendants(n: VN, test: (n: VN) => boolean, out: VN[] = []): VN[] {
  if (n.type === 1 && test(n)) out.push(n);
  if (n.name === 'svg' || n.name === 'script' || n.name === 'style') return out;
  for (const c of n.children ?? []) descendants(c, test, out);
  return out;
}

function textOf(n: VN): string {
  const parts: string[] = [];
  const visit = (x: VN) => {
    if (x.type === 2) { parts.push(dec(x.value)); return; }
    if (x.type !== 0 && x.type !== 1) return;
    if (['script', 'style', 'svg', 'template'].includes(x.name ?? '')) return;
    for (const c of x.children ?? []) visit(c);
    if (x.type === 1 && !['span', 'strong', 'em', 'b', 'i', 'small', 'sup', 'sub', 'a', 'mark'].includes(x.name ?? '')) parts.push(' ');
  };
  visit(n);
  return norm(parts.join(''));
}

function placeholder(n: VN): boolean {
  return n.name === 'span' && n.attributes?.['aria-hidden'] === 'true'
    && !(n.children ?? []).some((c) => c.type === 1 || (c.type === 2 && (c.value ?? '').trim()));
}

function transparent(n: VN): boolean {
  return n.name === 'picture';
}

function logicalChildren(n: VN): VN[] {
  return elements(n).flatMap((c) => {
    if (SKIP.has(c.name ?? '') || placeholder(c)) return [];
    if (transparent(c)) return logicalChildren(c);
    return [c];
  });
}

function topSection(n: VN, index: number): string {
  const a = n.attributes ?? {};
  const c = classes(n);
  if (n.name === 'div' && c.includes('ul-finder')) return 'bis-fees';
  if (a.id) return a.id;
  if (/(?:^|\s)[\w-]*hero(?:\s|$)/.test(a.class ?? '')) return 'landing-hero';
  if (c.some((x) => x.includes('declaration'))) return 'landing-declaration';
  if (c.includes('ul-library')) return 'knowledge-library';
  const alias = elements(n).find((x) => placeholder(x) && ['bis-fees', 'knowledge-library', 'landing-declaration'].includes(x.attributes?.id ?? ''));
  if (alias) return alias.attributes.id;
  const meaningful = c.find((x) => /^[a-z][\w-]*$/.test(x));
  return `page-${n.name}${meaningful ? '-' + meaningful : ''}-${index}`;
}

function semanticClass(n: VN): string {
  return classes(n).filter((c) => /^(?:ul|ec|ms|lm|wp|li|lv|lq|ls|lc|lp|ip|un|lx|showcase|landing|marquee|logo|site-logo)(?:-|$)/.test(c))
    .filter((c) => !/^li-cols-/.test(c)).slice(0, 2).join(' ');
}

function controls(n: VN): VN[] {
  return descendants(n, (x) => CONTROLS.has(x.name ?? '') && x.attributes?.type !== 'hidden');
}

function controlName(n: VN): string {
  const a = n.attributes ?? {};
  if (a.name) return a.name;
  for (const k of ['data-lf-preference', 'data-lf-timeline', 'data-lf-additional']) if (a[k] !== undefined) return k;
  return a.id ? a.id.replace(/^.*?-(?=[^-]+$)/, '') : (a.placeholder ?? n.name ?? '');
}

function imageIdentity(n: VN): string {
  const a = n.attributes ?? {};
  if (a.alt) return dec(a.alt);
  const src = dec(a.src);
  return src.split('?')[0].split('/').pop()?.replace(/[-_.]\d+(?:w|x)?(?=\.)/g, '') ?? '';
}

type Entry = {
  node: VN;
  rule: VisibilityRule;
  text: string;
  signature: string;
  section: string;
  listed: boolean;
};

function kindOf(n: VN, top: boolean): string {
  const name = n.name ?? '';
  if (top) return 'Whole section';
  if (HEADINGS.has(name)) return 'Heading';
  if (name === 'img' || name === 'figure') return 'Image';
  if (name === 'svg') return 'Icon';
  if (name === 'video' || name === 'iframe') return 'Video';
  if (name === 'a') return classes(n).some((c) => /button|btn|primary|secondary/.test(c)) ? 'Button' : 'Link';
  if (name === 'button') return 'Button';
  if (name === 'form') return 'Enquiry form';
  if (name === 'p') return 'Paragraph';
  if (name === 'li') return 'List item';
  if (name === 'ul' || name === 'ol' || name === 'dl') return 'List';
  if (name === 'article') return 'Card';
  if (name === 'details') return 'Expandable item';
  if (name === 'summary') return 'Expandable heading';
  if (name === 'table') return 'Table';
  if (name === 'tr') return 'Table row';
  if (name === 'th' && n.parent?.parent?.name === 'thead') return 'Table column';
  if (name === 'td' || name === 'th') return 'Table cell';
  if (name === 'figcaption') return 'Caption';
  if (name === 'nav') return 'Navigation';
  if (name === 'hr') return 'Divider';
  if (['span', 'strong', 'em', 'b', 'small', 'dt', 'dd', 'label', 'legend'].includes(name)) return 'Text';
  return 'Group';
}

/** Index the final rendered page. The same index supplies the admin editor and applies its choices. */
export function indexLandingElements(root: VN): Entry[] {
  const entries: Entry[] = [];
  const counts = new Map<string, number>();

  // Cache subtree descriptions to keep indexing linear.
  type Info = { text: string; content: string; title: string; controls: VN[]; forms: number };
  const info = new Map<VN, Info>();
  const describe = (n: VN): Info => {
    if (n.type === 2) return { text: dec(n.value), content: dec(n.value), title: '', controls: [], forms: 0 };
    if (n.type !== 1 && n.type !== 0) return { text: '', content: '', title: '', controls: [], forms: 0 };
    if (['script', 'style', 'template'].includes(n.name ?? '')) return { text: '', content: '', title: '', controls: [], forms: 0 };
    let text = '';
    let content = '';
    let title = '';
    let ctrls: VN[] = [];
    let forms = n.name === 'form' ? 1 : 0;
    if (n.name === 'svg') {
      const r = { text: '', content: '', title: '', controls: [], forms: 0 };
      info.set(n, r);
      return r;
    }
    for (const c of n.children ?? []) {
      const d = describe(c);
      text += c.type === 1 ? ` ${d.text} ` : d.text;
      content += d.content;
      if (!title && d.title) title = d.title;
      if (d.controls.length) ctrls = ctrls.concat(d.controls);
      forms += d.forms;
    }
    const name = n.name ?? '';
    if (name === 'img') {
      const id = imageIdentity(n);
      content += ` [image:${id}] `;
    } else if (['video', 'iframe', 'audio'].includes(name)) {
      content += ` [${name}:${dec(n.attributes?.title || n.attributes?.src)}] `;
    }
    if (CONTROLS.has(name) && n.attributes?.type !== 'hidden') ctrls.push(n);
    if (!['span', 'strong', 'em', 'b', 'i', 'small', 'sup', 'sub', 'a', 'mark'].includes(name)) {
      text += ' ';
      content += ' ';
    }
    if (HEADINGS.has(name) || name === 'summary' || name === 'legend' || name === 'dt') title = norm(text);
    const r = { text, content, title, controls: ctrls, forms };
    info.set(n, r);
    return r;
  };
  describe(root);

  const visit = (n: VN, section: string, path: string, depth: number, top: boolean, inForm: boolean) => {
    const name = n.name ?? '';
    const a = n.attributes ?? (n.attributes = {});
    if (SKIP.has(name) || placeholder(n)) return;
    if (name === 'input' && a.type === 'hidden') return;
    if (inForm && a['aria-hidden'] === 'true' && (a.class ?? '').includes('-left-[9999px]')) return;

    const d = info.get(n);
    if (!d) return;
    const text = norm(d.text);
    const kids = logicalChildren(n);
    const form = inForm || name === 'form';
    const directText = (n.children ?? []).some((c) => c.type === 2 && dec(c.value).trim());

    let field: VN | undefined;
    if (inForm && d.controls.length === 1 && ['div', 'label', 'fieldset'].includes(name)) {
      // Only the smallest wrapper around a single control represents that field.
      const childHasControl = kids.some((c) => ['div', 'label', 'fieldset'].includes(c.name ?? '') && (info.get(c)?.controls.length ?? 0) === 1);
      if (!childHasControl) field = d.controls[0];
    }

    let signature = norm(d.content);
    let kind = kindOf(n, top);
    if (top) signature = `section:${section}`;
    else if (name === 'form') signature = `form:${a['data-lead-form'] ?? a.id ?? 'form'}`;
    else if (field) {
      signature = `field:${controlName(field)}`;
      kind = 'Form field';
    } else if (name === 'img') signature = `image:${imageIdentity(n)}`;
    else if (name === 'svg') signature = `icon:${a['aria-label'] ?? a.class ?? ''}`;
    else if (name === 'a' && !text && !signature) signature = `link:${dec(a.href)}`;

    if (!signature) signature = `${name}:${a.id ?? ''}:${semanticClass(n)}:${dec(a['aria-label'])}`;

    const sig = visibilityHash(signature);
    const group = `${section}\u0000${name}\u0000${sig}`;
    const occurrence = counts.get(group) ?? 0;
    counts.set(group, occurrence + 1);

    let required = false;
    if (inForm) {
      if (d.controls.some((c) => c.attributes?.required !== undefined)) required = true;
      if (name === 'button' && (a.type === undefined || a.type === 'submit')) required = true;
      if (descendants(n, (x) => x.name === 'button' && (x.attributes?.type === undefined || x.attributes?.type === 'submit')).length) required = true;
      // Keep the honeypot and hidden submission data with the form.
      if (descendants(n, (x) => x.name === 'input' && x.attributes?.type === 'hidden').length) required = true;
    }

    const redundant = !top && !field && ['div', 'span'].includes(name) && !directText && kids.length === 1;
    const decorativeEmpty = !text && !signature && !MEDIA.has(name);
    const emptyAnchor = !text && !d.controls.length && !MEDIA.has(name) && !kids.length
      && !['hr', 'input', 'select', 'textarea'].includes(name);
    let listed = !redundant && !decorativeEmpty && !emptyAnchor;
    if (transparent(n)) listed = false;
    if (inForm && CONTROLS.has(name)) listed = false;
    if (name === 'figure' && kids.length === 1 && kids[0].name === 'img' && !directText) listed = false;

    // The second logo list only duplicates the first for animation.
    if (has(n, 'marquee-list') && n.parent) {
      const lists = elements(n.parent).filter((c) => has(c, 'marquee-list'));
      if (lists.indexOf(n) > 0) return;
    }

    // Avoid listing a wrapper and its only child twice; the outer semantic element remains available.
    if (!top && !field && ['span', 'strong', 'div'].includes(name)) {
      const p = n.parent;
      if (p && ['li', 'a', 'button', 'h1', 'h2', 'h3', 'h4', 'p', 'summary', 'figcaption', 'td', 'th'].includes(p.name ?? '')) {
        const siblings = logicalChildren(p);
        const parentText = (p.children ?? []).some((c) => c.type === 2 && dec(c.value).trim());
        if (siblings.length === 1 && !parentText) listed = false;
      }
    }

    let label = text;
    if (top) label = d.title || text || section;
    else if (name === 'img') label = imageIdentity(n) || 'Decorative image';
    else if (name === 'svg') label = dec(a['aria-label']) || 'Decorative icon';
    else if (name === 'form') {
      const heading = descendants(n, (x) => has(x, 'lf-header'))[0];
      const first = heading ? descendants(heading, (x) => x.name === 'p' || HEADINGS.has(x.name ?? ''))[0] : undefined;
      label = first ? textOf(first) : d.title || 'Enquiry form';
    }
    else if (field) {
      const labels = descendants(n, (x) => x.name === 'label');
      label = (labels.length ? textOf(labels[0]) : text) || dec(field.attributes?.placeholder) || controlName(field);
    } else if (!label) {
      const media = descendants(n, (x) => MEDIA.has(x.name ?? ''))[0];
      label = media ? (dec(media.attributes?.alt || media.attributes?.title || media.attributes?.['aria-label']) || (media.name === 'svg' ? 'Decorative icon' : 'Image'))
        : dec(a['aria-label'] || a.title) || semanticClass(n).replace(/^[a-z]+-/, '').replace(/-/g, ' ') || kind;
    } else if (['Group', 'Card', 'List', 'Expandable item', 'Table'].includes(kind) && d.title) {
      label = d.title;
    }
    label = norm(label);
    if (label.length > 140) label = label.slice(0, 137).trimEnd() + '…';

    const key = 'e' + visibilityHash(`${group}\u0000${occurrence}`);
    const rule: VisibilityRule = {
      key, section, tag: name, label, kind, sig, path,
      ...(occurrence ? { occurrence } : {}),
    };
    const cl = semanticClass(n);
    if (cl) rule.cls = cl;
    if (d.title && !top) rule.title = visibilityHash(d.title);
    if (required) rule.required = true;

    if (!transparent(n)) entries.push({ node: n, rule, text, signature, section, listed });

    if (field) {
      // A form field is controlled as one unit, including its label and input.
      return;
    }
    if (name === 'svg' || MEDIA.has(name) || name === 'select' || name === 'textarea' || name === 'input') return;
    const childCounts = new Map<string, number>();
    for (const c of logicalChildren(n)) {
      const tag = c.name ?? '';
      const i = childCounts.get(tag) ?? 0;
      childCounts.set(tag, i + 1);
      visit(c, section, `${path}/${tag}${i}`, depth + (listed ? 1 : 0), false, form);
    }
  };

  let index = 0;
  const topCounts = new Map<string, number>();
  for (const n of logicalChildren(root)) {
    let section = topSection(n, index++);
    const count = topCounts.get(section) ?? 0;
    topCounts.set(section, count + 1);
    if (count && section.startsWith('page-')) section += `-${count}`;
    visit(n, section, n.name ?? '', 0, true, false);
  }
  return entries;
}

export function catalogVisibility(root: VN): VisibilityRule[] {
  linkParents(root);
  const entries = indexLandingElements(root);
  const byNode = new Map(entries.map((e) => [e.node, e]));
  const content = (e: Entry) => e.signature;

  // One control is enough when nested elements show exactly the same content.
  for (const e of entries) {
    if (!e.listed) continue;
    let p = e.node.parent;
    let ancestor: Entry | undefined;
    while (p) {
      const candidate = byNode.get(p);
      if (candidate?.listed) { ancestor = candidate; break; }
      p = p.parent;
    }
    if (!ancestor) continue;
    const a = ancestor.node;
    const equivalent = content(e) === content(ancestor)
      || (e.node.name === 'img' && ancestor.signature === `[image:${imageIdentity(e.node)}]`);
    if (!equivalent) continue;
    if (ancestor.node.parent === root) {
      e.listed = false;
    } else if (['div', 'span', 'nav', 'section', 'aside'].includes(a.name ?? '') && ancestor.rule.kind !== 'Form field') {
      ancestor.listed = false;
    } else if (e.node.name === 'img' && a.name === 'li') {
      ancestor.listed = false;
    } else {
      e.listed = false;
    }
  }

  return entries.filter((e) => e.listed).map((e) => {
    const r = { ...e.rule };
    if (/\bFMCS\b|foreign manufacturers? certification scheme/i.test(r.label ?? '')) r.label = r.kind || 'Element';
    return r;
  });
}

function marked(n: VN | undefined): boolean {
  for (let p = n; p; p = p.parent) {
    if (p.type !== 1) continue;
    const a = p.attributes ?? {};
    if (a['data-landing-hidden'] !== undefined) return true;
  }
  return false;
}

function hide(n: VN) {
  n.attributes ??= {};
  n.attributes.hidden = '';
  n.attributes['data-landing-hidden'] = '';
  if (!/display\s*:\s*none\s*!important/i.test(n.attributes.style ?? '')) {
    n.attributes.style = `${n.attributes.style ? n.attributes.style.replace(/;?\s*$/, ';') : ''}display:none!important`;
  }
  for (const c of descendants(n, (x) => CONTROLS.has(x.name ?? '') || x.name === 'button')) {
    let form = c.parent;
    while (form && form.name !== 'form') form = form.parent;
    if (form && c.attributes?.type !== 'hidden') c.attributes.disabled = '';
  }
}

function hiddenNow(n: VN): boolean {
  const a = n.attributes ?? {};
  return a['data-landing-hidden'] !== undefined || a.hidden !== undefined || /display\s*:\s*none/i.test(a.style ?? '');
}

/** Whether a node still contributes visible content. */
function meaningful(n: VN): boolean {
  if (n.type === 2) return !!dec(n.value).replace(/[\s·|+→=–—-]/g, '');
  if (n.type !== 1) return false;
  const name = n.name ?? '';
  if (['script', 'style', 'template', 'source', 'br', 'noscript'].includes(name)) return false;
  if (hiddenNow(n)) return false;
  if (name === 'input' && n.attributes?.type === 'hidden') return false;
  if (MEDIA.has(name) || CONTROLS.has(name) || name === 'hr') return true;
  if (name === 'button' || name === 'a') {
    if (n.attributes?.['aria-label'] && (n.children ?? []).length) return true;
  }
  return (n.children ?? []).some(meaningful);
}

function isFormSuccess(n: VN): boolean {
  const p = n.parent;
  return !!p && has(p, 'lf-card') && n.name === 'div' && elements(p).some((c) => c.name === 'form');
}

function cleanup(root: VN) {
  const visit = (n: VN): boolean => {
    let changed = n.type === 1 && n.attributes?.['data-landing-hidden'] !== undefined;
    for (const c of n.children ?? []) {
      if (c.type === 1 && !['script', 'style', 'svg', 'template'].includes(c.name ?? '')) {
        if (visit(c)) changed = true;
      }
    }
    if (!changed || n.type !== 1 || marked(n)) return changed;

    // The success message belongs to the form beside it.
    if (has(n, 'lf-card')) {
      const form = elements(n).find((c) => c.name === 'form');
      if (form && hiddenNow(form)) {
        for (const c of elements(n)) if (isFormSuccess(c)) hide(c);
      }
    }

    // Remove equation symbols that no longer connect two visible items.
    if (has(n, 'li-fee-equation')) {
      const kids = elements(n);
      for (let i = 0; i < kids.length; i++) {
        if (!has(kids[i], 'li-operator')) continue;
        const before = kids.slice(0, i).reverse().find((k) => !has(k, 'li-operator'));
        const after = kids.slice(i + 1).find((k) => !has(k, 'li-operator'));
        if (!before || !after || hiddenNow(before) || hiddenNow(after)) hide(kids[i]);
      }
    }

    // Keep supplementary contact links when the form beside them is hidden.
    if (classes(n).some((c) => /^(ul|ec|ms|lm|wp)-(hero|closing)-form$/.test(c))
      && descendants(n, (x) => x.name === 'form').some((x) => marked(x))
      && !descendants(n, (x) => x.name === 'form' && !marked(x)).length) {
      const parent = n.parent;
      const sibling = parent ? elements(parent).find((x) => x !== n && !hiddenNow(x) && !SKIP.has(x.name ?? '') && !placeholder(x)) : undefined;
      if (sibling && sibling.name === 'div') {
        for (const c of [...(n.children ?? [])]) {
          if (c.type !== 1) continue;
          if (placeholder(c) || (!hiddenNow(c) && (c.name === 'a' || has(c, 'ul-form-under')))) {
            n.children = (n.children ?? []).filter((x) => x !== c);
            sibling.children = [...(sibling.children ?? []), c];
            c.parent = sibling;
            if (!placeholder(c)) c.attributes['data-visibility-moved'] = '';
          }
        }
      }
    }

    if (!meaningful(n)) {
      hide(n);
      return true;
    }

    // A list item or card containing only its decorative icon has no remaining content.
    if (['li', 'article', 'figure', 'details'].includes(n.name ?? '')) {
      const remaining = descendants(n, (x) => !marked(x) && !hiddenNow(x));
      const hasText = remaining.some((x) => (x.children ?? []).some((c) => c.type === 2 && dec(c.value).trim()));
      const hasMedia = remaining.some((x) => ['img', 'video', 'iframe', 'input', 'select', 'textarea', 'audio'].includes(x.name ?? ''));
      if (!hasText && !hasMedia) {
        hide(n);
        return true;
      }
    }

    // Remove headings whose entire list or table was hidden.
    const kids = elements(n);
    const visible = kids.filter((c) => !hiddenNow(c) && !SKIP.has(c.name ?? '') && !placeholder(c));
    if (visible.length === 1) {
      const only = visible[0];
      const onlyHeading = HEADINGS.has(only.name ?? '') || classes(only).some((c) => /(?:^|-)(?:heading|head)$/.test(c))
        || only.name === 'summary' || only.name === 'legend';
      const removedBody = kids.some((c) => hiddenNow(c) && c.attributes?.['data-landing-hidden'] !== undefined
        && (['ul', 'ol', 'dl', 'table', 'details'].includes(c.name ?? '')
          || classes(c).some((x) => /grid|list|table-wrap|directory|stats|steps|faqs|doc-group/.test(x))));
      if (onlyHeading && removedBody && !['form'].includes(n.name ?? '')) {
        hide(n);
        return true;
      }
    }

    if (n.name === 'details') {
      const body = kids.filter((c) => c.name !== 'summary');
      if (body.length && body.every((c) => hiddenNow(c) || !meaningful(c)) && body.some((c) => c.attributes?.['data-landing-hidden'] !== undefined)) {
        hide(n);
        return true;
      }
      const summary = kids.find((c) => c.name === 'summary');
      if (summary && hiddenNow(summary)) {
        // Keep the remaining details readable when their toggle is hidden.
        n.attributes.open = '';
      }
    }
    return true;
  };
  visit(root);
}

function align(root: VN) {
  const visit = (n: VN) => {
    if (n.type !== 1 && n.type !== 0) return;
    if (['script', 'style', 'svg', 'template'].includes(n.name ?? '')) return;
    for (const c of n.children ?? []) visit(c);
    if (n.type !== 1 || hiddenNow(n)) return;

    const kids = elements(n).filter((c) => !SKIP.has(c.name ?? '') && !placeholder(c));
    const removed = kids.filter((c) => c.attributes?.['data-landing-hidden'] !== undefined);
    if (!removed.length) return;
    const remaining = kids.filter((c) => !hiddenNow(c));
    n.attributes['data-visibility-changed'] = '';

    if (n.parent === root) return;

    // Known card grids can be laid out before the first paint.
    if (has(n, 'li-grid')) {
      const count = remaining.length;
      n.attributes['data-visibility-grid'] = String(Math.min(count, 4));
    }

    if (remaining.length === 1 && kids.length > 1) {
      const only = remaining[0];
      // A single remaining column takes the full width of its container.
      n.attributes['data-visibility-single'] = '';
      only.attributes['data-visibility-fill'] = '';
    }

    // Reset fixed positions when a grid child disappears; the browser then distributes the remaining items.
    for (const c of remaining) {
      if (c.name !== 'th' && c.name !== 'td') c.attributes['data-visibility-item'] = '';
    }

    if (has(n, 'lv-photos') || has(n, 'showcase-grid')) {
      n.attributes['data-count'] = String(remaining.length);
    }

    // Renumber sequential steps after one of them is hidden.
    const numbered = kids.map((item) => descendants(item, (x) => {
      if (x === item) return false;
      const value = norm((x.children ?? []).filter((c) => c.type === 2).map((c) => dec(c.value)).join(''));
      return (x.children ?? []).filter((c) => c.type === 1).length === 0
        && (/^\d{1,2}$/.test(value) && (classes(x).some((c) => /number|num|step|index|badge/.test(c)) || x.attributes?.['aria-hidden'] !== undefined || has(n, 'lv-points'))
          || /^Step \d+ of \d+$/i.test(value));
    })[0]);
    if (numbered.length > 1 && numbered.every(Boolean)) {
      const values = numbered.map((x) => textOf(x!));
      const numbers = values.map((v) => Number(v.match(/\d+/)?.[0]));
      if (numbers.every((v, i) => v === i + 1)) {
        remaining.forEach((item, i) => {
          const index = kids.indexOf(item);
          const node = numbered[index]!;
          const original = values[index];
          const next = /^Step /i.test(original) ? `Step ${i + 1} of ${remaining.length}`
            : String(i + 1).padStart(original.length, '0');
          const t = (node.children ?? []).find((c) => c.type === 2);
          if (t) t.value = next;
        });
      }
    }

    // Remove excess spacing at the beginning or end of a block after its neighbour disappears.
    if (remaining.length) {
      const first = kids.findIndex((c) => !hiddenNow(c));
      const last = kids.length - 1 - [...kids].reverse().findIndex((c) => !hiddenNow(c));
      if (first > 0) remaining[0].attributes['data-visibility-first'] = '';
      if (last < kids.length - 1) remaining[remaining.length - 1].attributes['data-visibility-last'] = '';
    }
  };
  visit(root);
}

export function chromeHidden(page: LandingPageRecord | undefined | null, key: string): boolean {
  const rules = page?.content?.experience?.hidden_elements ?? [];
  return Array.isArray(rules) && rules.some((r) => r && (r.key === `chrome-${key}`));
}

export function applyLandingVisibility(root: VN, page: LandingPageRecord, transform?: (value: string) => string) {
  linkParents(root);
  const e = page.content?.experience;
  const rules = (Array.isArray(e?.hidden_elements) ? e!.hidden_elements! : []).filter((r): r is VisibilityRule => !!r && typeof r === 'object');

  // Include visibility choices made with the earlier image and text controls.
  const existingHidden = descendants(root, (n) => n.attributes?.['data-landing-hidden'] !== undefined);

  if (!rules.length && !existingHidden.length) return;

  const entries = rules.length ? indexLandingElements(root) : [];
  const bySignature = new Map<string, Entry[]>();
  const byPath = new Map<string, Entry>();
  for (const entry of entries) {
    const k = `${entry.section}\u0000${entry.rule.tag}\u0000${entry.rule.sig}`;
    if (!bySignature.has(k)) bySignature.set(k, []);
    bySignature.get(k)!.push(entry);
    byPath.set(`${entry.section}\u0000${entry.rule.path}`, entry);
  }

  const targets = new Set<VN>();
  for (const r of rules) {
    if (r.mode === 'chrome') continue;
    if (r.mode === 'section') {
      for (const n of elements(root)) {
        const i = elements(root).indexOf(n);
        if (topSection(n, i) === r.section || n.attributes?.id === r.section) targets.add(n);
      }
      continue;
    }
    if (r.mode === 'text' && r.text) {
      const wanted = norm(r.text);
      let matches = entries.filter((x) => (!r.section || x.section === r.section) && x.text === wanted
        && !x.rule.required && !['img', 'svg'].includes(x.node.name ?? ''));
      if (!matches.length && r.section) {
        matches = entries.filter((x) => x.text === wanted && !x.rule.required && !['img', 'svg'].includes(x.node.name ?? ''));
      }
      // Hide the outermost equivalent element within each matching branch, without hiding a whole section.
      for (const m of matches) {
        if (m.node.parent === root) continue;
        const parent = matches.find((p) => p !== m && p.node === m.node.parent);
        if (!parent) targets.add(m.node);
      }
      continue;
    }
    if (r.mode === 'image' && r.text) {
      for (const n of descendants(root, (x) => x.name === 'img' && dec(x.attributes?.alt) === r.text)) {
        if (!r.section || entries.some((x) => x.node === n && x.section === r.section)) targets.add(n);
      }
      continue;
    }

    const occurrence = Number(r.occurrence ?? 0);
    let found: Entry | undefined;
    const exact = bySignature.get(`${r.section}\u0000${r.tag}\u0000${r.sig}`) ?? [];
    if (exact.length) {
      const atPath = exact.find((x) => x.rule.path === r.path);
      found = exact[occurrence] ?? atPath;
    }

    // Match wording edited after the element was hidden, or replaced on a duplicated page.
    if (!found) {
      const alternatives = [r.edited, r.label, transform && r.label ? transform(r.label) : undefined]
        .filter((v): v is string => !!v && !v.endsWith('…')).map(norm);
      for (const alternative of alternatives) {
        const matches = entries.filter((x) => x.section === r.section && x.rule.tag === r.tag
          && (x.text === alternative || (x.node.name === 'img' && imageIdentity(x.node) === alternative)));
        if (matches.length) {
          found = matches.find((x) => x.rule.path === r.path) ?? matches[Math.min(occurrence, matches.length - 1)];
          break;
        }
      }
    }

    if (!found && r.title) {
      const titled = entries.filter((x) => x.section === r.section && x.rule.tag === r.tag && x.rule.title === r.title
        && (x.rule.cls ?? '') === (r.cls ?? ''));
      if (titled.length === 1 && ['article', 'li', 'details', 'figure', 'fieldset'].includes(r.tag ?? '')) found = titled[0];
    }

    if (!found && r.path) {
      const candidate = byPath.get(`${r.section}\u0000${r.path}`);
      if (candidate && candidate.rule.tag === r.tag && (candidate.rule.cls ?? '') === (r.cls ?? '')) {
        // The editor changed this element's wording or image. Keep the visibility choice at the same position.
        found = candidate;
      }
    }
    if (!found && r.cls) {
      const same = entries.filter((x) => x.section === r.section && x.rule.tag === r.tag && x.rule.cls === r.cls);
      if (same.length === 1) found = same[0];
    }

    if (found && !found.rule.required) targets.add(found.node);
  }

  for (const target of targets) {
    hide(target);
    if (target.name === 'img' && target.parent?.name === 'picture') hide(target.parent);

    // Hiding a column heading removes that column from the whole table.
    if (target.name === 'th' && target.parent?.name === 'tr' && target.parent.parent?.name === 'thead') {
      const row = target.parent;
      const column = elements(row).indexOf(target);
      const table = row.parent!.parent;
      if (table) {
        for (const tr of descendants(table, (x) => x.name === 'tr')) {
          const cells = elements(tr).filter((x) => x.name === 'td' || x.name === 'th');
          if (cells.length === elements(row).length && cells[column]) hide(cells[column]);
        }
      }
    }
  }

  cleanup(root);

  // Apply the same logo choices to the duplicate list used for the scrolling animation.
  for (const marquee of descendants(root, (n) => has(n, 'marquee'))) {
    const lists = elements(marquee).filter((n) => has(n, 'marquee-list'));
    if (lists.length < 2) continue;
    const original = elements(lists[0]);
    for (const copy of lists.slice(1)) {
      if (hiddenNow(lists[0])) {
        hide(copy);
        continue;
      }
      const copies = elements(copy);
      if (copies.length !== original.length) continue;
      original.forEach((item, i) => {
        if (!meaningful(item) && descendants(item, (n) => n.attributes?.['data-landing-hidden'] !== undefined).length) hide(copies[i]);
      });
    }
  }

  align(root);
  repairLinks(root);
}

function repairLinks(root: VN) {
  const ids = new Map<string, VN>();
  for (const n of descendants(root, (x) => !!x.attributes?.id)) ids.set(n.attributes.id, n);

  const forms = descendants(root, (n) => n.name === 'form' && n.attributes?.['data-lead-form'] !== undefined && !marked(n));
  let formTarget: VN | undefined;
  if (forms.length) {
    formTarget = forms[0];
    if (!formTarget.attributes.id) {
      let p = formTarget.parent;
      while (p && p.type === 1 && !p.attributes?.id) p = p.parent;
      if (p?.type === 1 && p.attributes?.id && !marked(p)) formTarget = p;
      else formTarget.attributes.id = 'landing-enquiry';
    }
  }
  const phone = descendants(root, (n) => n.name === 'a' && /^tel:/i.test(dec(n.attributes?.href)) && !marked(n))[0];
  const fallback = formTarget?.attributes.id ? `#${formTarget.attributes.id}` : phone ? dec(phone.attributes.href) : '/contact';

  const affected = new Set<string>();
  for (const [id, n] of ids) if (marked(n)) affected.add(id);

  for (const a of descendants(root, (n) => n.name === 'a' && !!n.attributes?.href)) {
    if (marked(a)) continue;
    const href = dec(a.attributes.href);
    if (!href.startsWith('#') || href.length < 2) continue;
    let id = href.slice(1);
    try { id = decodeURIComponent(id); } catch { /* Keep the original fragment. */ }
    const target = ids.get(id);
    const quote = target && (id === 'quote' || target.attributes?.['data-lead-form'] !== undefined);
    const quoteFormHidden = quote && descendants(target!, (n) => n.name === 'form').length > 0
      && !descendants(target!, (n) => n.name === 'form' && !marked(n)).length;
    if (affected.has(id) || quoteFormHidden) {
      if (fallback.startsWith('#') && fallback.slice(1) === id) {
        a.attributes.href = phone ? phone.attributes.href : '/contact';
      } else {
        a.attributes.href = fallback.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
      }
    }
  }

  // Accessibility references must not point to removed headings.
  for (const n of descendants(root, (x) => !!x.attributes?.['aria-labelledby'] || !!x.attributes?.['aria-describedby'])) {
    if (marked(n)) continue;
    for (const attr of ['aria-labelledby', 'aria-describedby']) {
      const value = n.attributes[attr];
      if (!value) continue;
      const remaining = value.split(/\s+/).filter((id) => !affected.has(id));
      if (remaining.length) n.attributes[attr] = remaining.join(' ');
      else delete n.attributes[attr];
    }
  }
}

/** Keep navigation and image preloading consistent with the elements removed from the page. */
export function visibilityLayoutInfo(html: string) {
  const root = parseVisibilityHtml(html) as VN;
  linkParents(root);
  const forms = descendants(root, (n) => n.name === 'form' && n.attributes?.['data-lead-form'] !== undefined);
  const visibleForms = forms.filter((n) => !marked(n));
  const quote = descendants(root, (n) => n.attributes?.id === 'quote')[0];
  let quoteHref: string | undefined;
  if (quote && (marked(quote) || (descendants(quote, (n) => n.name === 'form').length > 0
    && !descendants(quote, (n) => n.name === 'form' && !marked(n)).length))) {
    let target = visibleForms[0];
    if (target && !target.attributes.id) {
      let p = target.parent;
      while (p && p.type === 1 && !p.attributes?.id) p = p.parent;
      if (p?.type === 1 && p.attributes?.id) target = p;
    }
    quoteHref = target?.attributes.id ? `#${target.attributes.id}` : '/contact';
  }
  const hiddenImages = descendants(root, (n) => n.name === 'img' && marked(n)).map((n) => dec(n.attributes.src));
  const visibleImages = new Set(descendants(root, (n) => n.name === 'img' && !marked(n)).map((n) => dec(n.attributes.src)));
  return { quoteHref, hiddenImages: hiddenImages.filter((src) => !visibleImages.has(src)) };
}
