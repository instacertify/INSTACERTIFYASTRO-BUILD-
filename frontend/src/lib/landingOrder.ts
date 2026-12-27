import type { LandingPageRecord } from './types';
import { reorderLandingSections, sectionKey } from './landingEditor';
import { isIpLanding } from './ipLanding';
import { isLm79Landing } from './lm79Landing';
import { isUn38Landing } from './un38Landing';
import { landingSourcePath } from './landingTemplates';
import { stableExtraAnchor } from './landingExtra';

type N = { type: number; name?: string; value?: string; attributes: Record<string, string>; children?: N[]; parent?: N };

/** The visitor journey shared by every landing page design. */
const GROUPS: [number, string[]][] = [
  [0, ['landing-hero']],
  [5, ['about']],
  [8, ['image-showcase']],
  [10, ['trust']],
  [20, [
    'compliance-planner', 'bis-fees', 'service-explorer', 'environmental-tests', 'ip-custom-explorer',
    'un-shipping', 'un-summary', 'emc-test-finder', 'lmpc-guide', 'lmpc-label',
    'msds-regulations', 'msds-guide', 'wpc-rf', 'wpc-explorer',
  ]],
  [40, ['options', 'lmpc-services', 'emc-cost']],
  [50, ['scope']],
  [65, ['testing-fees']],
  [70, ['how-it-works']],
  [80, ['documents']],
  [90, ['compare', 'emc-standards', 'sds-sections', 'lmpc-channels', 'wpc-approvals', 'wpc-consulting', 'wpc-help']],
  [100, ['why-us']],
  [110, ['work']],
  [120, ['video']],
  [130, ['knowledge-library']],
  [140, ['products']],
  [150, ['reviews']],
  [160, ['faq']],
  [170, ['offices']],
  [180, ['landing-articles', 'wpc-guides']],
  [190, ['closing', 'emc-enquiry']],
  [200, ['landing-related']],
  [210, ['landing-declaration']],
];

export const landingRanks: Record<string, number> = Object.fromEntries(
  GROUPS.flatMap(([rank, ids]) => ids.map((id) => [id, rank])),
);

const DEFAULT_ORDER = [
  'trust', 'planner', 'finder', 'explorer', 'intro', 'options', 'scope', 'steps', 'checklist',
  'compare', 'benefits', 'work', 'video', 'library', 'related', 'reviews', 'faqs', 'offices', 'closing',
];
const LEGACY_ORDER = [
  'trust', 'finder', 'intro', 'scope', 'options', 'compare', 'steps', 'work', 'video',
  'reviews', 'benefits', 'checklist', 'related', 'faqs', 'offices', 'closing',
];
const CUSTOM = ['block', 'tiles', 'gallery', 'features', 'cta'];

const keyOf = (n: N): string | null => {
  if (n.type !== 1) return null;
  const key = sectionKey(n as Parameters<typeof sectionKey>[0]);
  if (key) return key;
  if (n.name === 'section' && (n.attributes?.class ?? '').split(/\s+/).some((c) => c.endsWith('-declaration'))) return 'landing-declaration';
  return null;
};
const alias = (id: string) => id === 'wpc-guides' ? 'landing-articles' : id;

function subsequence(actual: string[], expected: string[]): boolean {
  let i = 0;
  for (const item of expected) if (actual[i] === item) i++;
  return i === actual.length;
}

export function hasCustomLandingLayout(page: LandingPageRecord, dedicated: boolean): boolean {
  const c = page.content ?? {};
  const layout = c.layout ?? [];
  if (!layout.length) return false;
  if (typeof c.experience?.custom_order === 'boolean') return c.experience.custom_order;
  if (c.experience?.edited_fields?.includes('layout.order')) return true;
  if (dedicated) return false;
  const actual = layout.map((r) => r.type).filter((type) => !CUSTOM.includes(type));
  const template = c.experience?.template ?? 'auto';
  if (template === 'previous') return !subsequence(actual, LEGACY_ORDER)
    && !subsequence(actual, ['intro', ...LEGACY_ORDER.filter((type) => type !== 'intro')]);
  const source = landingSourcePath(page);
  const testing = (!template || template === 'auto') && (isIpLanding(source) || isLm79Landing(source) || isUn38Landing(source));
  const expected = testing
    ? ['trust', 'explorer', ...DEFAULT_ORDER.filter((type) => type !== 'trust' && type !== 'explorer')]
    : DEFAULT_ORDER;
  if (subsequence(actual, expected)) return false;
  // The editor now shows the service introduction first.
  if (template !== 'previous' && subsequence(actual, ['intro', ...expected.filter((type) => type !== 'intro')])) return false;
  // The editor previously listed the shared default order for specialized testing pages.
  if (testing && subsequence(actual, DEFAULT_ORDER)) return false;
  // Switching designs keeps an untouched default order of the previous design.
  if (template === 'unified' && (isIpLanding(source) || isLm79Landing(source) || isUn38Landing(source))) {
    const testingOrder = ['trust', 'explorer', ...DEFAULT_ORDER.filter((type) => type !== 'trust' && type !== 'explorer')];
    if (subsequence(actual, testingOrder)) return false;
  }
  return true;
}

function moveBefore(root: N, node: N, target: N | undefined) {
  if (!root.children || node === target) return;
  root.children = root.children.filter((n) => n !== node);
  const at = target ? root.children.indexOf(target) : -1;
  root.children.splice(at < 0 ? root.children.length : at, 0, node);
  node.parent = root;
}
function moveAfter(root: N, node: N, target: N) {
  if (!root.children || node === target) return;
  root.children = root.children.filter((n) => n !== node);
  root.children.splice(root.children.indexOf(target) + 1, 0, node);
  node.parent = root;
}

export function arrangeLanding(root: N, page: LandingPageRecord) {
  if (!root.children) return;
  const c = page.content ?? {};
  const e = c.experience ?? {};
  const hero = root.children.find((n) => keyOf(n) === 'landing-hero');
  if (!hero) return;
  const dedicated = (hero.attributes?.class ?? '').split(/\s+/).some((x) => /^(ec|ms|lm|wp)-hero$/.test(x));
  const custom = hasCustomLandingLayout(page, dedicated);
  const find = (ids: string[]) => {
    for (const id of ids) {
      const found = root.children!.find((n) => keyOf(n) === id);
      if (found) return found;
    }
    return undefined;
  };

  if (!custom) {
    const groups: { nodes: N[]; rank: number; index: number }[] = [];
    for (const node of root.children) {
      const key = keyOf(node);
      let rank = key ? landingRanks[key] : undefined;
      if (key === 'image-showcase') {
        if (c.showcase?.position === 'top') rank = 4;
        else if (c.showcase?.position === 'bottom') rank = 145;
        else if (root.children!.some((n) => keyOf(n) === 'about' && n.attributes?.['data-landing-hidden'] === undefined)) rank = 60;
      }
      if (rank !== undefined) {
        groups.push({ nodes: [node], rank, index: groups.length });
      } else if (groups.length) {
        groups[groups.length - 1].nodes.push(node);
      } else {
        groups.push({ nodes: [node], rank: -1, index: groups.length });
      }
    }
    groups.sort((a, b) => a.rank - b.rank || a.index - b.index);
    root.children = groups.flatMap((g) => g.nodes);

    // Additional sections follow the position chosen by the editor.
    const extras = e.extra_sections ?? [];
    const counts = { top: 0, middle: 0, bottom: 0 };
    const positioned: { node: N; position: 'top' | 'middle' | 'bottom' }[] = [];
    extras.forEach((extra, i) => {
      const position = extra.position === 'top' ? 'top' : extra.position === 'bottom' ? 'bottom' : 'middle';
      const valid = !!(extra.heading || extra.text || extra.image);
      const legacyId = dedicated || e.template === 'previous'
        ? `landing-extra-${i + 1}`
        : valid ? `extra-${position}-${counts[position]++}` : '';
      const id = stableExtraAnchor(extra) ?? legacyId;
      const node = id ? root.children!.find((n) => n.attributes?.id === id) : undefined;
      if (node) positioned.push({ node, position });
    });
    const topNodes: N[] = [];
    const bottomNodes: N[] = [];
    for (const { node, position } of positioned) {
      if (position === 'top') {
        moveAfter(root, node, topNodes[topNodes.length - 1] ?? hero);
        topNodes.push(node);
      } else if (position === 'middle') {
        const target = find(['faq', 'offices', 'landing-articles', 'wpc-guides', 'closing', 'emc-enquiry', 'landing-related', 'landing-declaration']);
        moveBefore(root, node, target);
      } else {
        bottomNodes.push(node);
      }
    }
    for (const node of bottomNodes) {
      moveBefore(root, node, find(['landing-related', 'landing-declaration']));
    }
  } else {
    // Keep the shared additions in a predictable place when the editor has arranged the other sections.
    const image = find(['image-showcase']);
    if (image) {
      const position = c.showcase?.position ?? 'middle';
      if (position === 'top') {
        const trust = find(['trust']);
        moveAfter(root, image, trust ?? hero);
      } else if (position === 'bottom') {
        moveBefore(root, image, find(['reviews', 'faq', 'offices', 'landing-articles', 'wpc-guides', 'closing', 'emc-enquiry', 'landing-declaration']));
      } else {
        moveBefore(root, image, find(['how-it-works', 'documents', 'reviews', 'faq', 'closing', 'emc-enquiry', 'landing-declaration']));
      }
    }
    const articles = find(['landing-articles', 'wpc-guides']);
    if (articles) moveBefore(root, articles, find(['closing', 'emc-enquiry', 'landing-related', 'landing-declaration']));
    const fees = find(['testing-fees']);
    if (fees) moveBefore(root, fees, find(['how-it-works', 'documents', 'faq', 'closing', 'emc-enquiry', 'landing-related', 'landing-declaration']));
  }

  // The order saved under Fix text, images & links has the final priority.
  const order = [...new Set((e.section_order ?? [])
    .map((s) => s.section)
    .filter((s): s is string => !!s && s !== 'landing-hero' && s !== 'landing-declaration')
    .map(alias))];
  if (order.length) {
    reorderLandingSections(root, order, (n) => {
      const key = keyOf(n);
      return key ? alias(key) : null;
    });
  }
}
