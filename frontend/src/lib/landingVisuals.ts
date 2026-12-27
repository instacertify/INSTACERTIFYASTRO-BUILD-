import { parse } from 'ultrahtml';
import { decodeHTML } from 'entities';
import { getLatestPosts, linkResolver } from './content';
import { mediaKind, responsive, type Responsive } from './images';
import { isCanonicalIndexable } from './relatedContent';
import { landingSourcePath } from './landingTemplates';
import { applyLandingCorrections, sectionKey } from './landingEditor';
import { categoryReplacer } from './landingDedicatedEdits';
import { prepareCorrections } from './landingCorrections';
import { displayText, plainText } from './unifiedLanding';
import { safeHref } from './safeHref';
import { localLandingImages } from './landingLocalImages';
import type { LandingPageRecord, Post } from './types';

export type N = { type: number; name?: string; value?: string; attributes: Record<string, string>; children?: N[]; parent?: N };
export const esc = (s: unknown) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const dec = (s?: string) => decodeHTML(s ?? '');
export const classes = (n?: N) => (n?.attributes?.class ?? '').split(/\s+/).filter(Boolean);
export const has = (n: N | undefined, c: string) => classes(n).includes(c);
export const elements = (n?: N) => (n?.children ?? []).filter((c) => c.type === 1);
export const RESTRICTED = /\bFMCS\b|foreign manufacturers? certification scheme/i;

export function textOf(n?: N): string {
  if (!n) return '';
  if (n.type === 2) return dec(n.value);
  if (['script', 'style', 'svg'].includes(n.name ?? '')) return '';
  return (n.children ?? []).map(textOf).join(' ').replace(/\s+/g, ' ').trim();
}
export function findNode(n: N | undefined, test: (n: N) => boolean): N | undefined {
  if (!n) return undefined;
  if (n.type === 1 && test(n)) return n;
  for (const c of n.children ?? []) {
    const result = findNode(c, test);
    if (result) return result;
  }
  return undefined;
}
export function fragment(html: string, parent?: N): N[] {
  const nodes = ((parse(html) as unknown as N).children ?? []);
  if (parent) nodes.forEach((n) => { n.parent = parent; });
  return nodes;
}
export function removeNode(n?: N) {
  if (n?.parent?.children) n.parent.children = n.parent.children.filter((c) => c !== n);
}
export function beforeNode(parent: N, target: N | undefined, html: string): N[] {
  parent.children ??= [];
  const nodes = fragment(html, parent);
  const at = target ? parent.children.indexOf(target) : -1;
  parent.children.splice(at < 0 ? parent.children.length : at, 0, ...nodes);
  return nodes;
}
export const byId = (root: N, id: string) => findNode(root, (n) => n.attributes?.id === id);
export const keyOf = (n: N) => n.type === 1 ? sectionKey(n as Parameters<typeof sectionKey>[0]) : null;

type Photo = { src: string; alt: string };
const cms = (p: string, alt: string): Photo => ({ src: `https://cms.instacertify.com/storage/landing/${p}`, alt });
const local = (p: string, alt: string): Photo => ({ src: `/images/landing/${p}.webp`, alt });

const P = {
  electronics: local('electronics', 'Engineer working with electronic equipment'),
  testing: local('testing', 'Electronic product connected to measurement equipment'),
  port: local('port', 'Shipping containers at a cargo port'),
  lab: local('laboratory', 'Laboratory workstations for analysing product samples'),
  food: local('food', 'Fresh fruit, vegetables and nuts'),
  plastics: local('plastics', 'Coloured plastic granules used to make packaging'),
  wireless: local('wireless-devices', 'Wireless headphones, cables and connected devices'),
  watches: local('wireless-wearables', 'Smartwatches prepared with their packaging'),
  speakers: local('wireless-speakers', 'Wireless speakers beside audio testing equipment'),
  battery: local('lithium-batteries', 'Lithium-ion battery cells'),
  lighting: local('led-lighting', 'LED pendant lights'),
  street: local('street-lighting', 'Illuminated LED bulb'),
  waste: local('electronic-waste', 'Collected electronic components for recycling'),
  emc: cms('2026/12/emi-emc-testing-1.webp', 'Antenna and test table inside an EMI/EMC test chamber'),
  emc2: cms('sections/intro-emc.webp', 'Measurement equipment used for electromagnetic compatibility testing'),
  samples: cms('sections/checklist-samples.webp', 'Product samples being prepared for testing'),
  documents: cms('sections/checklist-documents.webp', 'Product documents, a technical drawing and a sample'),
  ip: cms('sections/intro-ip.webp', 'Lighting equipment inside a water and dust test chamber'),
  phones: cms('sections/2026/10/imei-mobile.webp', 'Mobile phones'),
  phoneImport: cms('hero/lp-imei-certificate-for-import.webp', 'Mobile phones packed for import'),
  phoneFactory: cms('hero/lp-imei-registration-for-manufacturers.webp', 'Electronic devices on a manufacturing line'),
  labels: cms('sections/intro-lmpc.webp', 'Product label being checked with a magnifying glass'),
  weighing: cms('hero/lp-legal-metrology-registration.webp', 'Packaged goods beside a weighing scale'),
  foodPack: cms('hero/lp-food-packaging-migration-testing.webp', 'Food containers and packaging samples'),
  foodLab: cms('sections/intro-food-packaging.webp', 'Food packaging samples being examined'),
  nutrition: cms('sections/intro-nutrition.webp', 'Food samples on a laboratory scale'),
  msds: cms('hero/lp-msds-authoring.webp', 'Chemical containers with hazard labels and protective equipment'),
  msds2: cms('sections/intro-msds.webp', 'Product sample being reviewed alongside a safety data sheet'),
  msdsExport: cms('hero/lp-msds-for-export.webp', 'Chemical drums prepared for export'),
  marketplace: cms('hero/lp-msds-for-amazon.webp', 'Household products packed for online orders'),
  warehouse: cms('hero/lp-g-mark-certification.webp', 'Goods stored in a warehouse before shipment'),
  appliances: cms('sections/intro-g-mark.webp', 'Household electrical appliances'),
  shipping: cms('hero/lp-soncap-certification.webp', 'Cargo being loaded into a shipping container'),
};

type Topic = {
  id: string;
  match: RegExp;
  related: RegExp;
  photos: [Photo, Photo];
  heading: string;
  intro: string;
  points: [string, string][];
};

const TOPICS: Topic[] = [
  {
    id: 'battery', match: /\bun ?38 ?3\b|\blithium\b|\bbatter(?:y|ies)\b/i,
    related: /\bmsds\b|\bsds\b|\bepr\b.*batter/i,
    photos: [P.battery, P.samples],
    heading: 'Prepare your batteries for safe transport',
    intro: 'Share the battery type, model and intended shipping method. We’ll help you arrange the tests and documents your shipment needs.',
    points: [['Tell us about the battery', 'Include the model, chemistry and whether it ships alone or with equipment.'], ['Arrange battery testing', 'We’ll coordinate the required tests with an independent partner laboratory.'], ['Prepare for shipping', 'Review the test summary and check what your carrier requires.']],
  },
  {
    id: 'msds', match: /\bmsds\b|\bsds\b|safety data/i,
    related: /\breach\b|\brohs\b|chemical|\bhazard/i,
    photos: [P.msds, P.msds2],
    heading: 'Clear safety information for your products',
    intro: 'We turn your product information into a safety data sheet that helps customers handle, store and transport it safely.',
    points: [['Share your product details', 'Send the formulation or available information about your product.'], ['Review your safety data sheet', 'Check the hazards, handling instructions and transport information.'], ['Use it where you sell', 'Share the completed document with customers, marketplaces or shipping partners.']],
  },
  {
    id: 'lighting', match: /\blm ?79\b|\blm ?80\b|\bled\b|\blight(?:s|ing)?\b|photometric/i,
    related: /\blamps?\b|\bluminaires?\b|\bbee\b|energy efficient/i,
    photos: [P.lighting, P.street],
    heading: 'Understand how your lighting products perform',
    intro: 'Photometric and electrical measurements help you describe your lighting products accurately to buyers and partners.',
    points: [['Send the product specifications', 'Tell us which lighting models you want to test.'], ['Prepare your samples', 'We’ll confirm the samples and operating conditions for testing.'], ['Review the measurements', 'Use the report to check light output, colour and electrical performance.']],
  },
  {
    id: 'ip', match: /\bingress\b|\bip ?(?:testing|rating|code|67|68)\b/i,
    related: /environmental|climatic|vibration|solar radiation|temperature testing/i,
    photos: [P.ip, P.samples],
    heading: 'See how your product handles dust and water',
    intro: 'Choose the protection your product needs for the environment in which it will be used.',
    points: [['Describe where it will be used', 'Tell us about exposure to dust, rain, splashes or immersion.'], ['Choose the required rating', 'We’ll help you identify the appropriate ingress protection tests.'], ['Prepare the product samples', 'Send samples that match the product you plan to sell.']],
  },
  {
    id: 'emc', match: /\bemi\b|\bemc\b|\bcispr\b|electromagnetic/i,
    related: /\besd\b|surge testing|\brohs\b|electrical safety/i,
    photos: [P.emc, P.emc2],
    heading: 'Get your product ready for EMC testing',
    intro: 'Testing checks whether your product causes electromagnetic interference and whether it continues to work around other equipment.',
    points: [['Identify the tests', 'Share your product specifications and target markets.'], ['Prepare your samples', 'Include the cables, accessories and operating instructions used with the product.'], ['Understand the results', 'We’ll review the partner laboratory’s report with you.']],
  },
  {
    id: 'wpc', match: /\bwpc\b|\bwireless\b|\bbluetooth\b|\brf\b/i,
    related: /\btec\b|\bfcc\b|\bradio\b|\bemc\b/i,
    photos: [P.wireless, P.testing],
    heading: 'From your wireless product to your declaration',
    intro: 'Start with your product details. We’ll help you check the RF report and prepare your one-time WPC declaration.',
    points: [['Share your device details', 'Send a datasheet listing the model and wireless connections.'], ['Check your RF report', 'Use a report from an accredited laboratory or ask us to arrange testing.'], ['Make your declaration', 'Review the GSR numbers and submit your declaration on Saral Sanchar.']],
  },
  {
    id: 'imei', match: /\bimei\b|\bicdr\b|\btac\b/i,
    related: /\bmobile\b|\btelecom\b|\btec\b|\bgsma\b|\bwpc\b/i,
    photos: [P.phoneImport, P.phones],
    heading: 'Prepare your mobile devices for the Indian market',
    intro: 'We’ll help you identify the device registration steps for the models you manufacture or import.',
    points: [['List your device models', 'Share the manufacturer, model and device identification details.'], ['Check your documents', 'We’ll review the information needed for your registration.'], ['Prepare for sale or import', 'Keep your registration details ready for shipments and sales.']],
  },
  {
    id: 'epr', match: /\bepr\b|extended producer/i,
    related: /waste|recycl|plastic|pollution/i,
    photos: [P.waste, P.plastics],
    heading: 'Manage the products and packaging you put on the market',
    intro: 'Understand your extended producer responsibility and organise the information needed for registration and reporting.',
    points: [['Identify your waste category', 'Tell us which products or packaging your business handles.'], ['Gather your business records', 'Collect company details and quantities for each category.'], ['Register and keep records', 'We’ll help you prepare the registration and plan ongoing reporting.']],
  },
  {
    id: 'nutrition', match: /nutrition/i,
    related: /\bfssai\b|\bfood\b|labell?ing/i,
    photos: [P.nutrition, P.food],
    heading: 'Give your customers clear nutritional information',
    intro: 'Arrange nutritional testing and use the results to prepare accurate information for your food label.',
    points: [['Choose the nutrients to test', 'Tell us about your food product and the market where you sell it.'], ['Send representative samples', 'We’ll confirm how much product the laboratory needs.'], ['Prepare your label', 'Review the results before finalising your packaging.']],
  },
  {
    id: 'food', match: /food|migration test|\bfssai\b/i,
    related: /nutrition|packaging|\bfssai\b/i,
    photos: [P.foodPack, P.foodLab],
    heading: 'Check the packaging that comes into contact with food',
    intro: 'We’ll help you select tests based on the packaging material, the food it holds and how it is used.',
    points: [['Describe the packaging', 'Share the material, layers and intended food contact.'], ['Send packaging samples', 'Include information about storage and usage temperatures.'], ['Review the test report', 'Check the results against the requirements of your target market.']],
  },
  {
    id: 'lmpc', match: /\blmpc\b|legal metrology|packaged commodities/i,
    related: /\bfssai\b.*label|labell?ing|packaging|barcode/i,
    photos: [P.labels, P.weighing],
    heading: 'Get your packaging ready for sale',
    intro: 'We’ll review your product labels and help you prepare the registration for your packaged goods.',
    points: [['Share your label artwork', 'Send the labels or packaging for the products you sell.'], ['Check the declarations', 'We’ll review the information shown to customers.'], ['Complete your registration', 'We’ll help you prepare and submit the required documents.']],
  },
  {
    id: 'saber', match: /\bsaber\b|\bsaso\b|\bsaudi\b/i,
    related: /\bg ?mark\b|\bgcc\b|\bsoncap\b|export/i,
    photos: [P.warehouse, P.shipping],
    heading: 'Prepare your products for export to Saudi Arabia',
    intro: 'Organise your product documents and arrange the certificates needed before your shipment leaves.',
    points: [['Identify your products', 'Share product descriptions and HS codes.'], ['Prepare product documents', 'Gather technical files and any existing test reports.'], ['Arrange shipment certificates', 'We’ll help you complete the steps for each shipment.']],
  },
  {
    id: 'soncap', match: /\bsoncap\b|\bnigeria\b/i,
    related: /\bsaber\b|\bg ?mark\b|\bpcoc\b|\bcb test|customs clearance/i,
    photos: [P.shipping, P.port],
    heading: 'Prepare your shipment for Nigeria',
    intro: 'We’ll help you bring together the product information and certificates required for your export.',
    points: [['Share your product list', 'Include descriptions, models and destination details.'], ['Review product documents', 'We’ll check existing certificates and test reports.'], ['Prepare for shipment', 'Complete the shipment documentation before dispatch.']],
  },
  {
    id: 'gmark', match: /\bg ?mark\b|\bgcc\b|\bgulf\b/i,
    related: /\bsaber\b|\bsaso\b|\bsoncap\b|\bsfda\b|\bce\b/i,
    photos: [P.appliances, P.warehouse],
    heading: 'Prepare your appliances for Gulf markets',
    intro: 'Check the conformity requirements for your products before sending them to customers in the Gulf.',
    points: [['Identify your appliances', 'Share the models and countries where you plan to sell.'], ['Review safety documents', 'We’ll check your existing reports and arrange any further testing.'], ['Prepare your product markings', 'Review the certificate and labelling requirements before shipping.']],
  },
  {
    id: 'bis', match: /\bbis\b|\bisi\b|\bcrs\b|\bqco\b/i,
    related: /\bis ?\d|electronic products|product compliance/i,
    photos: [P.electronics, P.samples],
    heading: 'Prepare your products for BIS certification',
    intro: 'Start with your product and we’ll help you identify the applicable standard, tests and documents.',
    points: [['Identify the applicable standard', 'Share your product specifications and manufacturing details.'], ['Prepare documents and samples', 'We’ll give you a checklist for your application.'], ['Complete the certification process', 'We’ll support you through testing and application review.']],
  },
  {
    id: 'iso', match: /\biso\b|management system/i,
    related: /\baudit\b|\bzed\b|\bsedex\b|quality management/i,
    photos: [P.electronics, P.documents],
    heading: 'Build a management system that fits your business',
    intro: 'We’ll help your team organise its processes and prepare for an audit by an independent certification body.',
    points: [['Review your current processes', 'Identify the standard and the parts of your business it will cover.'], ['Prepare your documentation', 'Create procedures and records that match the way your team works.'], ['Get ready for the audit', 'Address any gaps before the certification body audits your business.']],
  },
];

const GENERIC: Topic = {
  id: 'generic', match: /$a/, related: /product compliance|import|export/i,
  photos: [P.samples, P.documents],
  heading: 'Prepare your product with confidence',
  intro: 'Share your product details and we’ll help you understand the requirements and prepare the next steps.',
  points: [['Tell us about your product', 'Include the specifications and the market where you plan to sell.'], ['Review your documents', 'We’ll check what you already have and identify anything missing.'], ['Complete the next steps', 'We’ll support you through testing, registration or certification.']],
};

const normalize = (s: string) => s.toLowerCase().replace(/[-_/]+/g, ' ').replace(/(\d)\.(?=\d)/g, '$1 ').replace(/[\u200b-\u200d\ufeff]/g, '');
const STOP = new Set('a an and the of for in to on with from by is are as at or india indian services service testing test tests certification certificate certificates registration complete guide requirements your new products product compliance lp get'.split(' '));
const words = (s: string) => [...new Set((normalize(s).match(/[a-z0-9]+/g) ?? []).filter((w) => w.length > 2 && !STOP.has(w)))];

export function landingTopic(page: LandingPageRecord): Topic {
  const duplicate = page.content?.experience?.duplicate?.category;
  const candidates = duplicate
    ? [duplicate, page.path]
    : [page.path, landingSourcePath(page), page.content?.hero?.headline ?? '', page.servicePath ?? ''];
  for (const candidate of candidates) {
    const value = normalize(candidate ?? '');
    // EPR for batteries is an EPR service, even though the path mentions batteries.
    if (/\bepr\b|extended producer/.test(value)) return TOPICS.find((t) => t.id === 'epr')!;
    const found = TOPICS.find((t) => t.match.test(value));
    if (found) return found;
  }
  if (duplicate) {
    const source = normalize(landingSourcePath(page));
    return { ...GENERIC, photos: TOPICS.find((t) => t.match.test(source))?.photos ?? GENERIC.photos };
  }
  return GENERIC;
}

const GRAPHIC = /\/(?:bis-bh05fm|crsisi-2|epr|iso-1|lmpc-1|lm-legal|imei-1|saber|pcoc|isi-mark|crs-standard-mark|instacertify-sds-business-benefits-1200px-inset|msds-sds-document-checklist-infographic)\.webp(?:\?|$)|\/marks\//i;
const GENERIC_IMAGE = /\/(?:benefits-office|benefits-lab|checklist-documents|checklist-samples)\.webp(?:\?|$)/i;

function imageTag(img: Responsive, alt: string, sizes: string, cls = ''): string {
  return `<img${cls ? ` class="${cls}"` : ''} src="${esc(img.src)}"${img.srcset ? ` srcset="${esc(img.srcset)}" sizes="${esc(sizes)}"` : ''} alt="${esc(alt)}" width="${img.width ?? 1200}" height="${img.height ?? 900}" loading="lazy" decoding="async">`;
}

async function loadPhoto(src?: string | null, widths = [480, 760, 1140]): Promise<Responsive | null> {
  if (!src || !/^(https?:\/\/|\/(?!\/))/i.test(src) || mediaKind(src) === 'video') return null;
  try {
    if (src.startsWith('/images/landing/')) return localLandingImages[src] ?? { src, width: 1200, height: 900 };
    return await responsive(src, widths);
  } catch {
    return null;
  }
}

export function applyLateEdits(section: N | undefined, page: LandingPageRecord, sectionScope?: string) {
  if (!section) return;
  const scope = sectionScope ?? keyOf(section) ?? undefined;
  const e = page.content?.experience;
  const rules = prepareCorrections(e?.corrections);
  const originalAlts = new Map<N, string>();
  const capture = (n: N) => {
    if (n.type === 1 && n.name === 'img') originalAlts.set(n, dec(n.attributes.alt));
    for (const c of n.children ?? []) capture(c);
  };
  capture(section);
  if (rules.length) applyLandingCorrections(section, rules, scope);
  const visit = (n: N) => {
    if (n.type === 1) {
      if (n.name === 'img') {
        const alt = dec(n.attributes.alt);
        const originalAlt = originalAlts.get(n) ?? alt;
        const rule = e?.image_replacements?.find((r) => r.original_alt && r.original_alt === originalAlt)
          ?? e?.image_replacements?.find((r) => r.original_alt && r.original_alt === alt);
        if (rule) {
          const src = rule.image ? safeHref(rule.image) : null;
          if (src) {
            n.attributes.src = esc(src);
            delete n.attributes.srcset;
            delete n.attributes.sizes;
            if (n.parent?.name === 'a' && n.parent.attributes['data-visual-image'] !== undefined) n.parent.attributes.href = esc(src);
          }
          if (rule.alt) n.attributes.alt = esc(rule.alt);
          if (rule.hidden) {
            n.attributes.style = `${n.attributes.style ?? ''};display:none!important`;
            n.attributes['data-landing-hidden'] = '';
          }
        }
      }
      if (n.name === 'a' && n.attributes.href) {
        const rule = e?.link_replacements?.find((r) => r.original === dec(n.attributes.href));
        const next = rule ? safeHref(rule.href) : null;
        if (next) n.attributes.href = esc(next);
      }
    }
    for (const c of n.children ?? []) visit(c);
  };
  visit(section);
}

export function placeSection(root: N, section: N | undefined, page: LandingPageRecord) {
  if (!section || section.parent !== root) return;
  const id = keyOf(section);
  const order = [...new Set((page.content?.experience?.section_order ?? [])
    .map((s) => s.section)
    .filter((s): s is string => !!s && s !== 'landing-hero' && s !== 'landing-declaration'))];
  const at = id ? order.indexOf(id) : -1;
  if (at < 0) return;
  const children = root.children ?? [];
  const following = order.slice(at + 1).map((key) => children.find((n) => keyOf(n) === key)).find(Boolean);
  const preceding = order.slice(0, at).reverse().map((key) => children.find((n) => keyOf(n) === key)).find(Boolean);
  if (following || preceding) {
    children.splice(children.indexOf(section), 1);
    if (following) children.splice(children.indexOf(following), 0, section);
    else children.splice(children.indexOf(preceding!) + 1, 0, section);
  }
}

function markHidden(section: N) {
  section.attributes.hidden = '';
  section.attributes.style = `${section.attributes.style ?? ''};display:none!important`;
  section.attributes['data-landing-hidden'] = '';
}

export async function addLandingVisuals(root: N, page: LandingPageRecord) {
  const c = page.content ?? {};
  const e = c.experience;
  const showcase = c.showcase ?? {};
  const hidden = new Set(e?.hidden_sections ?? []);
  const existing = byId(root, 'image-showcase');
  if (showcase.hidden || hidden.has('image-showcase') || existing?.attributes['data-landing-hidden'] !== undefined) {
    if (existing) markHidden(existing);
    return;
  }

  // Uploaded showcase photos create an expandable gallery. Text edits use the shared showcase.
  if (existing && showcase.photos?.some((p) => p.image)) {
    const points = (showcase.points ?? []).filter((p) => p?.title?.trim());
    if (points.length || showcase.button) {
      const copy = findNode(existing, (n) => has(n, 'lv-copy') || has(n, 'showcase-copy'))
        ?? findNode(existing, (n) => has(n, 'container-page')) ?? existing;
      const existingPoints = findNode(copy, (n) => has(n, 'lv-points'));
      if (points.length) {
        const markup = `<ol class="lv-points lv-points-custom">${points.map((p, i) => `<li><span aria-hidden="true">${i + 1}</span><div><strong>${esc(displayText(p.title!))}</strong>${p.text ? `<p>${esc(displayText(p.text))}</p>` : ''}</div></li>`).join('')}</ol>`;
        const list = fragment(markup, copy)[0];
        if (existingPoints?.parent) {
          list.parent = existingPoints.parent;
          existingPoints.parent.children!.splice(existingPoints.parent.children!.indexOf(existingPoints), 1, list);
        } else {
          const previousAction = elements(copy).find((n) => n.name === 'a' && (has(n, 'lv-action') || has(n, 'showcase-link')));
          if (previousAction) copy.children.splice(copy.children.indexOf(previousAction), 0, list);
          else copy.children.push(list);
        }
        applyLateEdits(list, page, 'image-showcase');
      }
      if (showcase.button) {
        const action = findNode(copy, (n) => n.name === 'a' && (has(n, 'lv-action') || has(n, 'showcase-link')));
        const markup = `${esc(displayText(showcase.button))} <span aria-hidden="true">→</span>`;
        if (action) {
          action.children = fragment(markup, action);
          action.attributes.href = byId(root, 'quote') || !byId(root, 'closing') ? '#quote' : '#closing';
          applyLateEdits(action, page, 'image-showcase');
        } else {
          const link = fragment(`<a class="lv-action" href="#quote">${markup}</a>`, copy)[0];
          copy.children ??= [];
          copy.children.push(link);
          applyLateEdits(link, page, 'image-showcase');
        }
      }
    }
    return;
  }

  const topic = landingTopic(page);
  let photos: Photo[] = [...topic.photos];
  const path = normalize(`${page.path} ${e?.duplicate?.category ?? ''}`);
  if (topic.id === 'msds' && /amazon|marketplace/.test(path)) photos = [P.marketplace, P.msds2];
  if (topic.id === 'msds' && /export|shipping/.test(path)) photos = [P.msdsExport, P.msds];
  if (topic.id === 'imei' && /manufacturer/.test(path)) photos = [P.phoneFactory, P.phones];

  // Use an administrator's explicit gallery when the original template did not render one.
  const configured = (showcase.photos ?? []).filter((p) => p.image).map((p) => ({ src: p.image!, alt: p.alt || p.caption || topic.heading }));
  if (configured.length) photos = configured.slice(0, 2);

  // Prefer a newly uploaded, topic-specific photograph from the page when available.
  if (!configured.length) {
    const custom = [c.hero, c.intro].flatMap((item) => {
      const data = item as { image?: string; image_alt?: string } | undefined;
      return data?.image ? [{ src: data.image, alt: data.image_alt || '' }] : [];
    });
    const uploaded = custom.find((p) => !GRAPHIC.test(p.src) && !GENERIC_IMAGE.test(p.src) && !RESTRICTED.test(p.alt)
      && !Object.values(P).some((known) => known.src === p.src));
    if (uploaded) photos = [{ src: uploaded.src, alt: uploaded.alt || topic.photos[0].alt }, photos[1]];
  }

  const loaded = (await Promise.all(photos.map(async (p) => {
    const img = await loadPhoto(p.src);
    return img ? { img, alt: displayText(p.alt) } : null;
  }))).filter((p): p is { img: Responsive; alt: string } => !!p);
  if (!loaded.length) {
    const fallback = await loadPhoto(P.samples.src);
    if (fallback) loaded.push({ img: fallback, alt: P.samples.alt });
  }
  if (!loaded.length) return;

  const duplicate = e?.duplicate?.category;
  const copy = duplicate && topic.id === 'generic' ? GENERIC : topic;
  const replace = categoryReplacer(page) ?? ((value: string) => value);
  const heading = showcase.heading || replace(copy.heading);
  const intro = showcase.intro || replace(copy.intro);
  const customPoints = (showcase.points ?? []).filter((p) => p?.title?.trim()).map((p) => [p.title!, p.text ?? '']);
  const points = customPoints.length ? customPoints : copy.points.map(([title, text]) => [replace(title), replace(text)]);
  const button = showcase.button || 'Discuss your requirements';
  const quote = byId(root, 'quote') ? '#quote' : byId(root, 'closing') ? '#closing' : '#quote';
  const markup = `<section id="image-showcase" class="lv-visual" aria-labelledby="image-showcase-heading"><div class="container-page lv-visual-grid"><div class="lv-photos" data-count="${loaded.length}">${loaded.map((p, i) => `<figure class="${i === 0 ? 'lv-photo-main' : 'lv-photo-secondary'}">${imageTag(p.img, p.alt, i === 0 ? '(min-width: 1024px) 40vw, 90vw' : '(min-width: 1024px) 20vw, 40vw')}</figure>`).join('')}</div><div class="lv-copy"><h2 id="image-showcase-heading">${esc(displayText(heading))}</h2><p class="lv-intro">${esc(displayText(plainText(intro)))}</p><ol class="lv-points${customPoints.length ? ' lv-points-custom' : ''}">${points.map(([title, text], i) => `<li><span aria-hidden="true">${i + 1}</span><div><strong>${esc(displayText(title))}</strong>${text ? `<p>${esc(displayText(text))}</p>` : ''}</div></li>`).join('')}</ol><a class="lv-action" href="${quote}">${esc(displayText(button))} <span aria-hidden="true">→</span></a></div></div></section>`;

  let section: N | undefined;
  if (existing?.parent) {
    const parent = existing.parent;
    const nodes = fragment(markup, parent);
    parent.children!.splice(parent.children!.indexOf(existing), 1, ...nodes);
    section = nodes.find((n) => n.type === 1);
  } else {
    const children = elements(root);
    if (showcase.position === 'bottom') {
      const target = children.find((n) => ['reviews', 'faq', 'closing', 'emc-enquiry', 'landing-related', 'landing-declaration'].includes(keyOf(n) ?? ''));
      section = beforeNode(root, target, markup).find((n) => n.type === 1);
    } else {
      const heroAt = children.findIndex((n) => keyOf(n) === 'landing-hero' || !!findNode(n, (x) => x.name === 'h1'));
      let after = heroAt;
      if (showcase.position !== 'top') {
        const first = children.findIndex((n, i) => i > heroAt && !!keyOf(n) && !['trust', 'bis-fees'].includes(keyOf(n)!));
        if (first >= 0) after = first;
      } else {
        const trust = children.findIndex((n) => keyOf(n) === 'trust');
        if (trust >= 0) after = trust;
      }
      const next = children[after + 1];
      section = beforeNode(root, next, markup).find((n) => n.type === 1);
    }
    placeSection(root, section, page);
  }
  applyLateEdits(section, page);
}

function excerpt(value: string | undefined, max = 145): string {
  const text = plainText(dec(value ?? '')).replace(/([a-z][.!?])(?=[A-Z][a-z])/g, '$1 ');
  if (text.length <= max) return text;
  return text.slice(0, max - 1).replace(/\s+\S*$/, '').replace(/[\s,;:.–—-]+$/, '') + '…';
}

export async function articlesForLanding(page: LandingPageRecord) {
  const topic = landingTopic(page);
  const resolve = await linkResolver();
  const [blogs, news, updates] = await Promise.all([
    getLatestPosts('blog', 500).catch(() => [] as Post[]),
    getLatestPosts('news', 500).catch(() => [] as Post[]),
    getLatestPosts('update', 500).catch(() => [] as Post[]),
  ]);
  const settings = page.content?.experience?.articles;
  const hidden = new Set([
    ...(page.content?.experience?.library?.hidden ?? []),
    ...(settings?.hidden_articles ?? []),
  ].filter((s): s is string => typeof s === 'string').map((s) => s.trim().toLowerCase()));
  const duplicate = page.content?.experience?.duplicate?.category;
  const query = duplicate || `${page.path} ${page.content?.hero?.headline ?? ''}`;
  const queryWords = words(query);
  const path = normalize(`${page.path} ${duplicate ?? ''}`);

  const rank = (posts: Post[], blog: boolean) => posts.flatMap((post, index) => {
    if (!post.title || !post.url) return [];
    const href = safeHref(resolve(post.url));
    if (!href || !href.startsWith('/') || href.startsWith('//')) return [];
    if (RESTRICTED.test(`${post.title} ${post.url} ${post.excerpt ?? ''}`) || /good for clicks/i.test(post.title)) return [];
    if (!isCanonicalIndexable(post.url, post.seo)) return [];
    if (hidden.has(href.toLowerCase()) || hidden.has(post.title.trim().toLowerCase())) return [];
    if (href === `/${page.path}`) return [];
    const title = normalize(dec(post.title));
    const body = normalize(`${post.excerpt ?? ''} ${post.category?.name ?? ''}`);
    let score = 0;
    if (topic.match.test(title)) score += 30;
    else if (topic.match.test(body)) score += 9;
    if (topic.related.test(title)) score += 7;
    if (topic.id === 'generic') {
      const titleWords = new Set(words(title));
      score += queryWords.filter((w) => titleWords.has(w)).length * 8;
    }
    if (topic.id === 'msds') {
      if (/amazon|marketplace/.test(path) && /amazon|marketplace/.test(title)) score += 15;
      if (/export|shipping/.test(path) && /export|ship|transport/.test(title)) score += 12;
    }
    if (topic.id === 'imei') {
      if (/import/.test(path) && /import|customs/.test(title)) score += 8;
      if (/manufacturer/.test(path) && /manufacturer/.test(title)) score += 8;
    }
    if (topic.id === 'battery' && /\bun ?38 ?3\b/.test(title)) score += 12;
    if (topic.id === 'lighting' && /\blm ?79\b/.test(title)) score += 12;
    if (topic.id === 'wpc' && /\bwpc\b/.test(title)) score += 10;
    if (topic.id === 'epr' && /\bepr\b/.test(title)) score += 5;
    if (topic.id === 'battery' && /\bepr\b|waste/.test(title)) score -= 20;
    if (topic.id === 'iso' && /iso 17025/.test(title)) score -= 25;
    if (topic.id === 'food') {
      if (/food packaging|food contact|migration testing/.test(title)) score += 20;
      if (/full form/.test(title)) score -= 15;
    }
    if (topic.id === 'nutrition' && /full form/.test(title)) score -= 15;
    if (topic.id === 'emc') {
      if (/railway|en 50121/.test(title)) score -= 8;
      if (/^(emi|emc)\b/.test(title)) score += 5;
    }
    if (topic.id === 'epr' && /major alert/.test(title)) score -= 12;
    if (score <= 0) return [];

    // Prefer broadly useful articles over location-specific or promotional posts.
    if (/\b(chennai|bangalore|bengaluru|kerala|vadodara|kalyan|mumbai|delhi consultant)\b/.test(title)) score -= 12;
    if (/\b(best|premium|ultimate|skyrocket|zero rejection)\b/.test(title)) score -= 5;
    if (/\b(what is|complete guide|explained|documents required)\b/.test(title)) score += 3;
    if (post.image) score += 1;
    if (blog) score += 2;
    const year = [...title.matchAll(/\b(20\d{2})\b/g)].map((m) => Number(m[1]));
    if (year.length && Math.max(...year) < 2026) score -= 3;
    return [{ post, href, score, index }];
  });

  const ranked = [...rank(blogs, true), ...rank([...news, ...updates], false)]
    .sort((a, b) => b.score - a.score || a.index - b.index);
  const selected: typeof ranked = [];
  const seen = new Set<string>();
  const chosen = (settings?.items ?? []).filter((s): s is string => typeof s === 'string' && !!s);
  for (const value of chosen) {
    const wanted = resolve(value) ?? value;
    const index = [...blogs, ...news, ...updates].findIndex((post) => {
      const href = post.url ? resolve(post.url) : undefined;
      return !!href && (href === wanted || post.url === value);
    });
    if (index < 0) continue;
    const post = [...blogs, ...news, ...updates][index];
    const href = safeHref(resolve(post.url));
    if (!post.title || !href || !href.startsWith('/') || href.startsWith('//') || seen.has(href)) continue;
    if (RESTRICTED.test(`${post.title} ${post.url} ${post.excerpt ?? ''}`)) continue;
    if (hidden.has(href.toLowerCase()) || hidden.has(post.title.trim().toLowerCase()) || hidden.has(value.toLowerCase())) continue;
    seen.add(href);
    selected.push({ post, href, score: 0, index });
    if (selected.length === 3) break;
  }
  if (settings?.mode === 'selected' && chosen.length) return selected;
  for (const item of ranked) {
    if (selected.length >= 3) break;
    if (seen.has(item.href)) continue;
    const titleWords = new Set(words(item.post.title));
    const similar = selected.some((other) => {
      const otherWords = new Set(words(other.post.title));
      const common = [...titleWords].filter((w) => otherWords.has(w)).length;
      return common / Math.max(1, Math.min(titleWords.size, otherWords.size)) > .8;
    });
    if (similar) continue;
    seen.add(item.href);
    selected.push(item);
    if (selected.length === 3) break;
  }
  return selected;
}

export async function addLandingArticles(root: N, page: LandingPageRecord) {
  const e = page.content?.experience;
  const hidden = new Set(e?.hidden_sections ?? []);
  const old = byId(root, 'wpc-guides');
  const id = old ? 'wpc-guides' : 'landing-articles';
  const settings = e?.articles;
  if (settings?.hidden || hidden.has('landing-articles') || hidden.has('wpc-guides') || old?.attributes['data-landing-hidden'] !== undefined) {
    if (old) markHidden(old);
    return;
  }
  const articles = await articlesForLanding(page);
  if (!articles.length) {
    // Do not restore the original WPC guides when the editor's article settings leave no articles.
    if (old && ((settings && (settings.items?.length || settings.hidden_articles?.length)) || e?.library?.hidden?.length)) markHidden(old);
    return;
  }
  const topic = landingTopic(page);

  const cards = await Promise.all(articles.map(async ({ post, href }) => {
    const title = displayText(plainText(dec(post.title)));
    let summary = displayText(excerpt(post.excerpt));
    if (RESTRICTED.test(summary)) summary = '';
    const img = await loadPhoto(post.image, [400, 760]) ?? await loadPhoto(topic.photos[0].src);
    const alt = post.imageAlt && !RESTRICTED.test(post.imageAlt) ? displayText(plainText(post.imageAlt)) : title;
    return `<li><a class="lv-article" href="${esc(href)}"><span class="lv-article-image">${img ? imageTag(img, alt, '(min-width: 1024px) 30vw, (min-width: 768px) 45vw, 100vw') : ''}</span><span class="lv-article-copy"><span class="lv-article-title" role="heading" aria-level="3">${esc(title)}</span>${summary ? `<span class="lv-article-text">${esc(summary)}</span>` : ''}<span class="lv-article-more">Read article <span aria-hidden="true">→</span></span></span></a></li>`;
  }));

  const oldHeading = old ? textOf(findNode(old, (n) => n.name === 'h2')) : '';
  const heading = settings?.heading || (oldHeading && oldHeading !== 'Read more about your type of product' ? oldHeading : 'Articles on related topics');
  const intro = settings?.intro || 'Practical guides to help you understand the requirements and prepare your next steps.';
  const markup = `<section id="${id}" class="lv-articles" aria-labelledby="landing-articles-heading"><div class="container-page"><div class="lv-articles-head"><h2 id="landing-articles-heading">${esc(displayText(heading))}</h2><p>${esc(displayText(plainText(intro)))}</p></div><ul class="lv-article-grid">${cards.join('')}</ul></div></section>`;

  let section: N | undefined;
  if (old?.parent) {
    const parent = old.parent;
    const nodes = fragment(markup, parent);
    parent.children!.splice(parent.children!.indexOf(old), 1, ...nodes);
    section = nodes.find((n) => n.type === 1);
  } else {
    // Keep further reading below the main service information and before the final enquiry.
    const children = elements(root);
    const target = children.find((n) => ['closing', 'emc-enquiry'].includes(keyOf(n) ?? ''))
      ?? children.find((n) => ['landing-related', 'landing-declaration'].includes(keyOf(n) ?? ''));
    section = beforeNode(root, target, markup).find((n) => n.type === 1);
    placeSection(root, section, page);
  }
  applyLateEdits(section, page);
}
