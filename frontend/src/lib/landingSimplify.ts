import type { LandingPageRecord } from './types';
import { normalizeCopy } from './landingCorrections';
import { byId, classes, dec, elements, esc, findNode, fragment, has, keyOf, textOf, type N } from './landingVisuals';

function ancestors(n: N): N[] {
  const out: N[] = [];
  let p = n.parent;
  while (p) { out.push(p); p = p.parent; }
  return out;
}

function allText(n: N, out = new Set<string>()): Set<string> {
  if (n.type === 2 && n.value?.trim()) out.add(normalizeCopy(dec(n.value)));
  if (n.type === 1) {
    const t = normalizeCopy(textOf(n));
    if (t && t.length < 500) out.add(t);
  }
  for (const c of n.children ?? []) allText(c, out);
  return out;
}

function hide(n?: N) {
  if (!n) return;
  n.attributes['data-ls-hidden'] = '';
}

/** Wrap existing content without removing interactive controls or their identifiers. */
function disclose(nodes: N[], label: string, className = '', hint = '') {
  const first = nodes[0];
  const parent = first?.parent;
  if (!parent?.children) return;
  const details = fragment(`<details class="ls-details ${className}" data-ls-details><summary><span class="ls-summary-title">${esc(label)}</span>${hint ? `<span class="ls-summary-hint">${esc(hint)}</span>` : ''}<span class="ls-chevron" aria-hidden="true"></span></summary><div class="ls-details-body"></div></details>`, parent)[0];
  const body = elements(details).find((n) => has(n, 'ls-details-body'))!;
  const at = parent.children.indexOf(first);
  parent.children.splice(at, 0, details);
  parent.children = parent.children.filter((n) => !nodes.includes(n));
  body.children = nodes;
  nodes.forEach((n) => { n.parent = body; });
  const hiddenHeading = nodes.map((n) => findNode(n, (x) => has(x, 'ls-duplicate-heading'))).find(Boolean);
  if (hiddenHeading && /^h[2-4]$/.test(hiddenHeading.name ?? '')) {
    const summaryTitle = findNode(details, (n) => has(n, 'ls-summary-title'));
    if (summaryTitle) {
      summaryTitle.attributes.role = 'heading';
      summaryTitle.attributes['aria-level'] = hiddenHeading.name!.slice(1);
    }
  }
  return details;
}

export function simplifyLanding(root: N, page: LandingPageRecord) {
  const e = page.content?.experience;
  const corrections = e?.corrections ?? [];
  const edited = (n: N) => {
    if (!corrections.length) return false;
    let section: N | undefined = n;
    while (section && !keyOf(section)) section = section.parent;
    const scope = section ? keyOf(section) : null;
    const texts = allText(n);
    return corrections.some((r) => {
      const original = normalizeCopy(r.original ?? '');
      const replacement = normalizeCopy(r.replacement ?? '');
      return (r.scope && r.scope === scope) || (!!original && texts.has(original)) || (!!replacement && texts.has(replacement));
    });
  };

  const visit = (n: N) => {
    if (n.type === 1) {
      const chain = ancestors(n);
      const inHero = chain.some((p) => keyOf(p) === 'landing-hero' || classes(p).some((c) => /(?:^|-)hero$/.test(c))) || !!chain.find((p) => p.name === 'section' && findNode(p, (x) => x.name === 'h1'));
      const inForm = chain.some((p) => p.name === 'form');
      const cs = classes(n);

      // Secondary labels above headings repeat information already given by the heading.
      if (!inHero && !inForm && n.name === 'p' && cs.some((c) => /^(?:wp|ms|lm|ec|ul|lx)-(?:eyebrow|kicker)$/.test(c))) {
        const dynamic = Object.keys(n.attributes).some((a) => a.startsWith('data-') && !a.startsWith('data-astro-'));
        if (!dynamic && !edited(n)) hide(n);
      }
      if (!inForm && ['p', 'div'].includes(n.name ?? '') && !has(n, 'container-page')
        && !findNode(n, (x) => ['ul', 'ol', 'form', 'section'].includes(x.name ?? ''))
        && /^Also searched as\b/i.test(textOf(n)) && !edited(n)) hide(n);
      if (cs.includes('lx-total')) hide(n);
      if (!inForm && cs.includes('wr-preview-kicker') && !edited(n)) hide(n);
    }
    for (const c of [...(n.children ?? [])]) visit(c);
  };
  visit(root);

  const secondary: Record<string, { label?: string; hint: string }> = {
    'wpc-approvals': { label: 'Other approvals for your wireless product', hint: 'BIS, telecom and packaging requirements' },
    'wpc-consulting': { label: 'How Instacertify helps with your declaration', hint: 'Compare preparing it yourself with getting our support' },
    'wpc-help': { label: 'Help with common WPC problems', hint: 'Testing, reports, shipments and multiple models' },
    'knowledge-library': { label: 'Browse more services, standards and guides', hint: 'Search the full compliance library' },
    compare: { hint: 'Compare the usual process with working with Instacertify' },
    'lmpc-channels': { hint: 'Requirements for imports, online sales and retail' },
    'sds-sections': { hint: 'Explore the information included in a safety data sheet' },
    products: { hint: '' },
    'emc-standards': { hint: 'Browse standards and tests for different products' },
    'wpc-explorer': { label: 'Build a detailed plan for your device', hint: 'Choose your device, connections and reporting needs' },
  };

  const available = (id: string) => {
    const n = elements(root).find((s) => keyOf(s) === id);
    return !!n && n.attributes['data-landing-hidden'] === undefined && n.attributes.hidden === undefined;
  };
  // Specialised testing pages already begin with their own interactive test finder.
  if ((available('environmental-tests') || available('un-shipping')) && !e?.planner) {
    secondary['compliance-planner'] = { label: 'Create a personalised test plan', hint: 'Tell us about your product and where you are starting' };
  }
  // Keep one main planning tool open on general service pages.
  const explorerSection = elements(root).find((s) => keyOf(s) === 'service-explorer');
  if (explorerSection && available('compliance-planner') && findNode(explorerSection, (n) => has(n, 'ul-explorer'))
    && !findNode(explorerSection, (n) => has(n, 'ul-tool')) && !e?.explorer) {
    secondary['service-explorer'] = { hint: '' };
  }
  if (!available('wpc-rf') || !findNode(root, (n) => has(n, 'wp-hero')) || e?.interactive?.wpc) delete secondary['wpc-explorer'];

  for (const section of elements(root)) {
    const id = keyOf(section);
    if (!id || !secondary[id] || section.attributes['data-landing-hidden'] !== undefined) continue;
    if (findNode(section, (n) => n.name === 'form' && (n.attributes['data-lead-form'] !== undefined || n.attributes['data-landing-form'] !== undefined))) continue;
    // Keep content open when an administrator has customised this section.
    if (edited(section) || e?.expanded_sections?.includes(id)) continue;
    const standardEdits: Record<string, string[]> = {
      compare: ['compare'],
      products: ['related'],
    };
    if ((standardEdits[id] ?? []).some((field) => e?.edited_fields?.includes(field))) continue;
    if (id === 'knowledge-library' && (e?.library?.heading || e?.library?.intro || e?.library?.items?.length)) continue;
    const heading = findNode(section, (n) => n.name === 'h2');
    if (!heading) continue;
    const config = secondary[id];
    const useCustom = !e?.duplicate?.category && !!config.label;
    const keywordHeading = id === 'products' && /^Also searched as\b/i.test(textOf(heading));
    const label = keywordHeading ? 'Choose the service you need' : useCustom ? config.label! : textOf(heading);
    const hint = e?.duplicate?.category ? '' : config.hint;
    section.attributes.class = `${section.attributes.class ?? ''} ls-collapsed`;
    if (!useCustom) heading.attributes.class = `${heading.attributes.class ?? ''} ls-duplicate-heading`;
    // Keep the original container so existing layout rules continue to apply.
    const container = elements(section).find((n) => has(n, 'container-page')) ?? section;
    const children = [...(container.children ?? [])];
    const details = disclose(children, label, 'ls-section-details', hint);
    if (details) {
      const summaryTitle = findNode(details, (n) => has(n, 'ls-summary-title'));
      if (summaryTitle) {
        summaryTitle.attributes.role = 'heading';
        summaryTitle.attributes['aria-level'] = '2';
      }
      // The disclosure itself is the section's accessible control.
      delete section.attributes['aria-labelledby'];
      section.attributes['aria-label'] = esc(label);
    }
  }

  const environmental = byId(root, 'environmental-tests');
  if (environmental && !edited(environmental) && !e?.ip && !e?.lm79 && !e?.expanded_sections?.includes('environmental-tests')) {
    const environments = findNode(environmental, (n) => has(n, 'ip-environments'));
    const heading = environments && findNode(environments, (n) => n.name === 'h2');
    if (environments && heading) {
      heading.attributes.class = `${heading.attributes.class ?? ''} ls-duplicate-heading`;
      disclose([environments], textOf(heading), 'ls-inner-details');
    }
    const custom = findNode(root, (n) => has(n, 'ip-custom'));
    if (custom && !edited(custom)) {
      const title = findNode(custom, (n) => n.name === 'h3');
      if (title) title.attributes.class = `${title.attributes.class ?? ''} ls-duplicate-heading`;
      disclose([custom], title ? textOf(title) : 'Build a custom rating', 'ls-inner-details');
    }
  }

  const wpc = byId(root, 'wpc-rf');
  if (wpc) {
    const flow = findNode(wpc, (n) => has(n, 'wr-flow'));
    const process = byId(root, 'how-it-works');
    if (flow && process && process.attributes['data-landing-hidden'] === undefined && !edited(flow)) hide(flow);

    const checks = findNode(wpc, (n) => has(n, 'wr-checks'));
    if (checks && !edited(checks) && !e?.expanded_sections?.includes('wpc-rf')) {
      disclose([checks], 'Check your RF report before declaring', 'ls-inner-details', 'Optional checklist for your test report');
    }

    const toolbarText = findNode(wpc, (n) => has(n, 'wr-toolbar'));
    const instruction = toolbarText ? findNode(toolbarText, (n) => n.name === 'p') : undefined;
    if (instruction && textOf(instruction) === 'Select every band enabled on your product. Your choices stay in sync with the device explorer.') {
      instruction.children = fragment('Select every band your product uses.', instruction);
    }
  }

  // On small screens, keep the benefit titles and shorten the distance to the enquiry form.
  const heroPoints = findNode(root, (n) => has(n, 'ul-hero-points'));
  if (heroPoints) {
    for (const item of elements(heroPoints)) {
      const description = findNode(item, (n) => n.name === 'small');
      if (description && !edited(description)) description.attributes.class = `${description.attributes.class ?? ''} ls-mobile-detail`;
    }
  }

  const hero = elements(root).find((n) => has(n, 'wp-hero'));
  if (hero) {
    const top = findNode(hero, (n) => has(n, 'wp-connect-heading'));
    const small = top ? findNode(top, (n) => n.name === 'small') : undefined;
    if (small && !edited(small)) hide(small);
    const points = findNode(hero, (n) => has(n, 'wp-hero-points'));
    const customPoints = e?.edited_fields?.includes('hero.points') && !!page.content?.hero?.points?.length;
    if (points && !customPoints && !edited(points)) hide(points);
    const route = findNode(hero, (n) => n.attributes?.['data-wp-hero-route'] !== undefined);
    if (route?.parent) route.parent.attributes.class = `${route.parent.attributes.class ?? ''} ls-wpc-route`;
    const radio = findNode(hero, (n) => n.attributes?.['data-wp-hero-radio'] !== undefined);
    if (radio && !edited(radio)) hide(radio);
  }

  const explorer = byId(root, 'wpc-explorer');
  if (explorer) {
    const intro = findNode(explorer, (n) => n.name === 'p' && textOf(n) === 'Choose your device and its wireless connections. We’ll match them to the RF tests and GSR numbers needed to prepare your declaration.');
    if (intro && !edited(intro)) hide(intro);
    const fields = elements(findNode(explorer, (n) => has(n, 'wp-explorer-controls'))).filter((n) => n.name === 'fieldset');
    const optional = fields[2];
    if (optional && !edited(optional)) {
      const legend = elements(optional).find((n) => n.name === 'legend');
      if (legend) hide(legend);
      disclose([optional], 'Add business and report details', 'ls-inner-details ls-explorer-details', 'Optional');
    }
  }

  const consulting = byId(root, 'wpc-consulting');
  if (consulting) {
    const walk = (n: N) => {
      if (n.type === 1 && n.name === 'small' && n.parent?.name === 'li' && !edited(n)) hide(n);
      for (const c of n.children ?? []) walk(c);
    };
    const journey = findNode(consulting, (n) => has(n, 'wp-journey'));
    if (journey) walk(consulting);
  }

  // The repeated steps below the second enquiry form are already shown with the first form.
  for (const section of elements(root)) {
    if (!['closing', 'emc-enquiry'].includes(keyOf(section) ?? '')) continue;
    const next = findNode(section, (n) => has(n, 'lf-next'));
    if (next && !edited(next)) hide(next);
  }

  // Keep the required business disclosure visible, in a compact form.
  const declaration = byId(root, 'landing-declaration');
  if (declaration) declaration.attributes.class = `${declaration.attributes.class ?? ''} ls-declaration`;
}
