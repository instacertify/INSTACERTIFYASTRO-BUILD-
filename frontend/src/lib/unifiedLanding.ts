import type { LandingPageRecord } from '../lib/types';
import { landingSourcePath } from './landingTemplates';
import { isUn38Landing } from './un38Landing';

export type LandingContent = NonNullable<LandingPageRecord['content']>;

export interface LandingChoice {
  label: string;
  text?: string;
}

export interface LandingRoute {
  title: string;
  keywords?: string;
  description?: string;
  standards?: string;
  timeline?: string;
  points?: string[];
  link?: string;
}

export interface LandingExploreItem {
  badge?: string;
  title: string;
  text?: string;
  points?: string[];
  keywords?: string;
}

export interface LandingExperience {
  duplicate?: {
    source_path?: string;
    copied_from?: string;
    category?: string;
    subheadline?: string;
    replacements?: { original?: string; replacement?: string }[];
  };
  edited_fields?: string[];
  menu_changes?: string[];
  custom_order?: boolean;
  visibility_changes?: string[];
  dedicated_tracking?: boolean;
  legacy_fields?: string[];
  stable_extra_sections?: boolean;
  ip?: import('./ipLanding').IpLandingSettings;
  lm79?: import('./lm79Landing').LightingSettings;
  un38?: import('./un38Landing').Un38Settings;
  interactive?: import('./landingInteractiveEdits').InteractiveEdits;
  template?: 'auto' | 'unified' | 'previous' | '';
  hide_waves?: boolean;
  hide_hero_search?: boolean;
  hide_whatsapp?: boolean;
  hero_eyebrow?: string;
  search_label?: string;
  search_placeholder?: string;
  search_button?: string;
  popular_label?: string;
  popular?: string[];
  whatsapp?: string;
  planner?: {
    heading?: string;
    intro?: string;
    question?: string;
    product_label?: string;
    product_placeholder?: string;
    role_label?: string;
    roles?: LandingChoice[];
    stage_label?: string;
    stages?: LandingChoice[];
    result_label?: string;
    button?: string;
    note?: string;
    routes?: LandingRoute[];
  };
  explorer?: {
    heading?: string;
    intro?: string;
    items?: LandingExploreItem[];
    button?: string;
    note?: string;
    tool?: 'none' | 'ip' | 'imei' | 'nutrition' | 'epr' | 'shipment';
  };
  related_links?: {
    hidden?: boolean;
    heading?: string;
    intro?: string;
    button?: string;
    items?: { title?: string; text?: string; href?: string }[];
  };
  articles?: {
    hidden?: boolean;
    heading?: string;
    intro?: string;
    items?: string[];
    mode?: 'fill' | 'selected';
    hidden_articles?: string[];
  };
  directory?: {
    hidden?: boolean;
    heading?: string;
    intro?: string;
    mode?: 'related' | 'selected' | 'all';
    limit?: number | string;
    items?: { href?: string; title?: string; text?: string }[];
    hide_resources?: boolean;
    hidden_pages?: string[];
  };
  expanded_sections?: string[];
  testing_fees?: {
    hidden?: boolean;
    heading?: string;
    intro?: string;
    lab_title?: string;
    lab_text?: string;
    quote_title?: string;
    quote_text?: string;
    our_title?: string;
    our_text?: string;
    note?: string;
    call_button?: string;
    enquire_button?: string;
    image?: string;
    image_alt?: string;
  };
  library?: {
    heading?: string;
    intro?: string;
    items?: { title?: string; text?: string; category?: 'services' | 'standards' | 'guides' | 'updates'; href?: string }[];
    hidden?: string[];
  };
  closing?: { form_title?: string; form_subtitle?: string; form_button?: string };
  corrections?: { original?: string; replacement?: string; remove?: boolean; scope?: string; mode?: 'exact' | 'partial' }[];
  image_replacements?: { original_alt?: string; image?: string; alt?: string; hidden?: boolean }[];
  link_replacements?: { original?: string; href?: string }[];
  hidden_sections?: string[];
  hidden_elements?: import('./landingVisibility').VisibilityRule[];
  section_order?: { section?: string }[];
  extra_sections?: {
    id?: string;
    legacy_anchors?: string[];
    heading?: string;
    text?: string;
    image?: string;
    image_alt?: string;
    button?: string;
    href?: string;
    position?: 'top' | 'before-faq' | 'bottom';
    style?: 'light' | 'blue';
  }[];
}

export interface LandingTopic {
  name: string;
  eyebrow: string;
  search: string;
  product: string;
  popular: string[];
  plannerHeading: string;
  plannerIntro: string;
  question: string;
  roles: LandingChoice[];
  stages: LandingChoice[];
  routes: LandingRoute[];
  explorerHeading: string;
  explorerIntro: string;
  explorer: LandingExploreItem[];
  tool?: 'ip' | 'imei' | 'nutrition' | 'epr' | 'shipment' | 'iso';
}

const plain = (value?: string | null) => (value ?? '')
  .replace(/<br\s*\/?>|<\/p>|<\/li>/gi, ' ')
  .replace(/<[^>]*>/g, ' ')
  .replace(/&nbsp;/g, ' ')
  .replace(/&amp;/g, '&')
  .replace(/&quot;/g, '"')
  .replace(/&#0?39;|&apos;/g, "'")
  .replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>')
  .replace(/\s+/g, ' ')
  .trim();

export const plainText = plain;

const PRICE = /(?:₹|\bRs\.?|\bINR|\$|€|£)\s*\d|\b\d[\d,.]*\s*(?:rupees|INR)\b/i;
const RESTRICTED = /\bFMCS\b|foreign manufacturers? certification scheme/i;

/** Adjust displayed copy without changing anything saved by an administrator. */
export function displayText(value: string, governmentFees = false): string {
  let text = value
    .replace(/\s*\(\s*Scheme-I\s*[&/]\s*FMCS\s*\)/gi, ' (Scheme-I)')
    .replace(/\s*[&,/]\s*FMCS\b/gi, '')
    .replace(/\bFMCS\s+(?:licence|license)\b/gi, 'BIS ISI licence for foreign manufacturers')
    .replace(/\bFMCS\s*\(Scheme-I\)/gi, 'BIS ISI certification (Scheme-I)')
    .replace(/\bFMCS\b/gi, 'BIS certification for foreign manufacturers')
    .replace(/foreign manufacturers? certification scheme/gi, 'BIS certification for foreign manufacturers');

  text = text
    .replace(/^100% Accredited:/i, 'Accredited certification bodies:')
    .replace(/^100% Itemised Quotes:/i, 'Itemised Quotes:')
    .replace(/^Zero-delay customs clearance$/i, 'Documents prepared before customs clearance')
    .replace(/^100% compliance guaranteed$/i, 'Registration details checked before filing')
    .replace(/^Guaranteed Stage 1 & 2 support$/i, 'Support for Stage 1 and Stage 2 audits')
    .replace(/,\s*and 100% valid for/gi, ', and accepted for');

  if (!governmentFees && PRICE.test(text)) {
    // Keep the useful sentences around a price, and replace the priced sentence.
    if (/<[a-z][\s\S]*>/i.test(text)) {
      const cleaned = plain(text);
      const result = removePrices(cleaned);
      return result;
    }
    return removePrices(text);
  }
  return text;
}

function removePrices(text: string): string {
  const parts = text.split(/(?<=[.!?])\s+(?=[A-Z“"])/);
  const kept: string[] = [];
  let replaced = false;
  for (const part of parts) {
    if (!PRICE.test(part)) {
      kept.push(part);
      continue;
    }
    if (!replaced) {
      kept.push('Ask us for an itemised quote for your product.');
      replaced = true;
    }
  }
  return kept.join(' ');
}

const SKIP = new Set([
  'finder', 'image', 'iconImage', 'backdrop', 'link', 'href', 'url', 'id', 'type', 'icon',
  'experience', 'layout_id', 'redirect', 'posts', 'schemes', 'types',
]);

export function displayContent(content: LandingContent, governmentFees = false): LandingContent {
  const walk = (value: unknown, key = ''): unknown => {
    if (SKIP.has(key)) return value;
    if (typeof value === 'string') return displayText(value, governmentFees);
    if (Array.isArray(value)) return value.map((item) => walk(item, key));
    if (value && typeof value === 'object') {
      return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, walk(v, k)]));
    }
    return value;
  };
  const result = walk(content) as LandingContent;
  if (result.stats) {
    result.stats = result.stats.filter((s) => s && !PRICE.test(`${s.value} ${s.label}`));
  }
  if (result.hero?.price_note && !governmentFees && PRICE.test(content.hero?.price_note ?? '')) {
    delete result.hero.price_note;
  }
  if (result.options?.items) {
    result.options.items = result.options.items.map((item, i) => {
      const original = content.options?.items?.[i]?.price;
      return original && PRICE.test(original) ? { ...item, price: undefined } : item;
    });
  }
  if (result.benefits?.items) {
    result.benefits.items = result.benefits.items.map((item, i) => {
      const original = content.benefits?.items?.[i];
      if (original?.text && PRICE.test(original.text)) {
        return {
          ...item,
          title: /price|cost|fee/i.test(original.title) ? 'Clear itemised quotes' : item.title,
          text: 'We’ll send you a written quote for your product before any work begins.',
        };
      }
      return item;
    });
  }
  if (result.hero?.points) {
    result.hero.points = result.hero.points.map((point, i) => {
      const original = content.hero?.points?.[i] ?? '';
      if (/₹/.test(original) && original.includes(':')) {
        return `${original.split(':')[0]}: A written quote before you start`;
      }
      // Some stored hero points were cut off at the old character limit.
      if (original.length >= 88 && original.length <= 90 && original.includes(':') && !/[.!?)]$/.test(original)) {
        const [title, ...rest] = point.split(':');
        const detail = rest.join(':').trim();
        if (/(?:\b(?:and|or|the|of|to|for|with)|manufacturer|\bKa)$/i.test(detail)) return title.trim();
      }
      return point;
    });
  }
  if (result.checklist?.groups) {
    result.checklist.groups = result.checklist.groups.map((g) => ({
      ...g,
      items: (g.items ?? []).map((item) => {
        if (item.length >= 88 && item.length <= 90 && !/[.!?)…]$/.test(item)) {
          if (/we draft everythi$/i.test(item)) return item.replace(/we draft everythi$/i, 'we draft everything');
          if (/you’re targetin$/i.test(item)) return item.replace(/targetin$/i, 'targeting');
          if (/Countr$/i.test(item)) return item.replace(/Countr$/i, 'Country of origin');
        }
        return item;
      }),
    }));
  }
  return result;
}

export const isRestricted = (value: string) => RESTRICTED.test(value) || PRICE.test(value);

const domesticRoles: LandingChoice[] = [
  { label: 'Manufacturer in India', text: 'Share your factory details and product specifications so we can confirm the requirements for your products.' },
  { label: 'Importer', text: 'Share the manufacturer’s details and your import plans. We’ll help you complete the required steps before your goods arrive.' },
  { label: 'Foreign manufacturer', text: 'Tell us where your factory is located. We’ll explain which documents and Indian representation your application needs.' },
  { label: 'Brand owner or online seller', text: 'Share your brand and product details. We’ll check which approvals you need from your manufacturer and which are your responsibility.' },
];
const exportRoles: LandingChoice[] = [
  { label: 'Exporter or manufacturer', text: 'Share your product and destination details. We’ll coordinate the technical documents and work with your importer.' },
  { label: 'Importer in the destination country', text: 'Share your company details and the supplier’s documents. We’ll help you prepare the application.' },
  { label: 'Trading company', text: 'Share the manufacturer, importer and shipment details so we can match every document to the goods.' },
];
const standardStages: LandingChoice[] = [
  { label: 'I’m just starting', text: 'Send us a product description or datasheet. We’ll identify the applicable requirements and give you a checklist.' },
  { label: 'I have some documents or reports', text: 'We’ll review what you already have, reuse suitable documents and tell you what is still missing.' },
  { label: 'My application is delayed', text: 'Share the current status and any questions you received. We’ll review the file and help you prepare the next response.' },
  { label: 'I need a renewal or an update', text: 'Share your existing certificate and any changes to your product. We’ll check the renewal or amendment requirements.' },
];
const testingStages: LandingChoice[] = [
  { label: 'Product in development', text: 'We’ll help you choose suitable tests for your prototype so you can make changes before final production.' },
  { label: 'Ready to send a sample', text: 'We’ll confirm the test scope, sample requirements and schedule with a partner laboratory before you send your sample.' },
  { label: 'I have an existing test report', text: 'We’ll review your report against the requirements of your market or buyer and identify any additional tests.' },
  { label: 'I need retesting', text: 'Share the previous results. We’ll help you understand them and arrange retesting with a partner laboratory.' },
];

const item = (badge: string, title: string, text: string, points: string[], keywords = ''): LandingExploreItem => ({ badge, title, text, points, keywords });
const route = (title: string, keywords: string, description: string, standards: string, points: string[], timeline = ''): LandingRoute => ({ title, keywords, description, standards, points, timeline });

type TopicDefaults = Omit<LandingTopic, 'roles' | 'stages' | 'routes'> & Partial<Pick<LandingTopic, 'roles' | 'stages' | 'routes'>>;

const topics: Record<string, TopicDefaults> = {
  un38: {
    name: 'UN 38.3 battery testing',
    eyebrow: 'UN 38.3 battery transport testing',
    search: 'UN 38.3, lithium-ion, power bank, UN 3480…',
    product: 'For example, 11.1 V lithium-ion battery pack',
    popular: ['Lithium-ion', 'Sodium-ion', 'Power bank', 'UN 3480', 'Test summary'],
    plannerHeading: 'Plan the next step for your battery',
    plannerIntro: 'Choose the help you need, from testing a new battery to reviewing an existing report.',
    question: 'What do you need help with?',
    roles: [
      { label: 'Cell or battery manufacturer', text: 'Share your battery specifications and construction details. We’ll confirm the tests and samples for each model.' },
      { label: 'Importer or exporter', text: 'Share your supplier’s reports and shipping plans. We’ll check whether the documents cover your batteries.' },
      { label: 'Equipment manufacturer', text: 'Tell us which battery is installed in your equipment and whether you also ship spare batteries.' },
      { label: 'Brand owner or online seller', text: 'Share your product details and any documents requested by your buyer, marketplace or courier.' },
    ],
    stages: [
      { label: 'Battery in development', text: 'We’ll help you understand the tests and the special arrangements needed to transport prototypes.' },
      { label: 'Ready to send samples', text: 'We’ll confirm the test scope, sample quantities and shipping arrangements before you send your samples.' },
      { label: 'I have an existing test report', text: 'We’ll review the report and test summary against your battery model and specifications.' },
      { label: 'My battery design has changed', text: 'Share the previous report and the changes you made. We’ll check whether retesting is needed.' },
    ],
    routes: [
      route('Testing a new battery', 'UN 38.3 UN38.3 lithium-ion lithium metal sodium-ion battery cell power bank', 'Arrange UN 38.3 transport testing for a new cell or battery design.', 'UN 38.3', ['Review the battery specifications', 'Confirm tests and sample quantities', 'Coordinate testing with a partner laboratory', 'Review the test report and test summary']),
      route('Reviewing an existing report', 'UN 38.3 test summary supplier report', 'Check whether an existing UN 38.3 report covers the battery you plan to ship.', 'UN 38.3.5', ['Share the existing report and datasheet', 'Match the model and battery specifications', 'Check the test summary for missing information']),
      route('Retesting a changed battery', 'retest retesting design change BMS', 'Assess changes to your battery and arrange retesting where required.', 'UN 38.3', ['Compare the previous and current designs', 'Identify changes that affect transport safety', 'Arrange the required tests']),
      route('Testing and shipping documents', 'MSDS SDS safety data sheet IEC 62133 export', 'Coordinate UN 38.3 testing together with other documents for your battery.', 'UN 38.3, SDS, IEC 62133-2', ['List the documents requested by your carrier or buyer', 'Coordinate transport and safety tests', 'Prepare a safety data sheet if needed']),
    ],
    explorerHeading: 'Explore UN 38.3 battery tests',
    explorerIntro: 'Choose the type of battery you need help with.',
    explorer: [
      item('01', 'Lithium-ion batteries', 'Transport testing for rechargeable lithium-ion cells and batteries.', ['Individual cells', 'Battery packs and power banks'], 'lithium-ion li-ion LiFePO4'),
      item('02', 'Lithium metal batteries', 'Transport testing for lithium metal cells and batteries.', ['Coin cells', 'Primary lithium batteries'], 'lithium metal coin'),
      item('03', 'Sodium-ion batteries', 'Transport testing for sodium-ion cells and batteries with organic electrolyte.', ['Sodium-ion cells', 'Sodium-ion battery packs'], 'sodium-ion'),
    ],
  },
  lm79: {
    name: 'LM-79 lighting testing',
    eyebrow: 'LM-79 photometric and lighting tests',
    search: 'LM-79, lumens, IP65, IK10, CISPR 15…',
    product: 'For example, 100 W LED street light',
    popular: ['LM-79', 'Lumens', 'IP65', 'IK10', 'CISPR 15', 'Safety'],
    plannerHeading: 'Plan the tests for your lighting product',
    plannerIntro: 'Choose the main requirement for your light. You can combine several tests in your enquiry.',
    question: 'What do you need to test?',
    stages: testingStages,
    routes: [
      route('LM-79 photometric testing', 'lumens efficacy colour beam', 'Measure the optical and electrical performance of your LED lamp or luminaire.', 'ANSI/IES LM-79', ['Confirm the product and operating modes', 'Prepare complete samples', 'Measure light output, colour and electrical performance']),
      route('Lighting safety testing', 'IEC 60598 IEC 62560 driver', 'Assess the safety of lamps, luminaires, drivers and LED modules.', 'IEC 60598, IEC 62560, IEC 61347', ['Identify the applicable safety standard', 'Review product construction', 'Arrange testing with a partner laboratory']),
      route('Combined lighting tests', 'IP IK CISPR EMC environmental', 'Coordinate performance, protection, safety and EMC tests for your lighting product.', 'LM-79, IEC 60529, IEC 62262, CISPR 15', ['Select all required tests', 'Confirm sample quantities', 'Coordinate the laboratory test sequence']),
    ],
    explorerHeading: 'Explore lighting tests',
    explorerIntro: 'Choose the tests you need for your lighting product.',
    explorer: [
      item('LM-79', 'Lighting performance', 'Measure light output, efficacy and colour.', ['Lumens and efficacy', 'Colour and distribution']),
      item('IP', 'Ingress protection', 'Check protection against dust and water.', ['Dust protection', 'Water protection']),
      item('Safety', 'Lighting safety', 'Assess electrical, thermal and mechanical safety.', ['Luminaire safety', 'Lamp and driver safety']),
    ],
  },
  bis: {
    name: 'BIS certification',
    eyebrow: 'Bureau of Indian Standards · India',
    search: 'LED light, steel, toys, CRS, ISI…',
    product: 'For example, LED lamp or steel pipe',
    popular: ['LED lights', 'Steel', 'Toys', 'CRS', 'Solar'],
    plannerHeading: 'Which BIS certification does your product need?',
    plannerIntro: 'Enter your product or choose a certification route. We’ll show you what to prepare and how the process differs.',
    question: 'Choose a BIS certification route',
    routes: [
      route('ISI Mark (Scheme-I)', 'steel cement toys cables chemicals footwear appliances isi scheme i factory', 'For products covered by mandatory Indian Standards under Scheme-I. The process includes product testing and a factory inspection.', 'ISI Mark, Scheme-I, Indian Standard', ['Testing at a BIS-recognised laboratory', 'Factory inspection by BIS', 'Licence to use the ISI Mark']),
      route('CRS Registration (Scheme-II)', 'led lights charger electronics laptop power bank solar battery it crs scheme ii mobile', 'For notified electronics, IT products and other goods covered by the Compulsory Registration Scheme.', 'BIS CRS, Scheme-II', ['Product testing at a BIS-recognised laboratory', 'Technical file and online application', 'Indian representative for foreign manufacturers']),
    ],
    explorerHeading: 'Explore BIS requirements by product',
    explorerIntro: 'Choose a product category to see what we check first. If you’re unsure, send us the product details and we’ll identify the applicable standard.',
    explorer: [
      item('CRS', 'Electronics and IT', 'Many electronic products sold in India need CRS registration before they are manufactured or imported.', ['Chargers, LED lights and power banks', 'Laptops, tablets and other IT equipment', 'Model list and critical components'], 'mobile phone adapter electrical'),
      item('ISI', 'Steel and construction materials', 'Steel, cement and many construction products are covered by Scheme-I.', ['Identify the Indian Standard for each grade', 'Prepare factory and quality-control documents', 'Arrange testing and factory inspection'], 'iron metal cement building'),
      item('ISI', 'Toys and consumer products', 'Toys and several household products need BIS certification before sale.', ['Check the product’s age group and materials', 'Confirm the applicable safety standards', 'Prepare samples and product labels'], 'children kids domestic appliances'),
      item('CRS', 'Solar and batteries', 'Solar modules, inverters and many batteries may fall under CRS or other notified requirements.', ['Confirm the current order for your product', 'List models and series', 'Review existing specifications and reports'], 'renewable energy lithium inverter'),
      item('AIR', 'Foreign manufacturers', 'Foreign manufacturers need an Authorised Indian Representative for many BIS applications.', ['Appoint an Indian representative where required', 'Prepare manufacturer authorisation', 'Coordinate testing, inspection and filing'], 'import overseas abroad'),
    ],
  },
  epr: {
    name: 'EPR registration',
    eyebrow: 'Extended Producer Responsibility · India',
    search: 'Plastic packaging, battery, e-waste, tyres…',
    product: 'For example, packaged food or lithium batteries',
    popular: ['Plastic packaging', 'E-waste', 'Battery', 'Tyres', 'Used oil'],
    plannerHeading: 'Which EPR registration does your business need?',
    plannerIntro: 'Choose the category that matches your products or packaging. Add your quantities below if you handle more than one type of waste.',
    question: 'Choose an EPR category',
    roles: [
      { label: 'Producer or manufacturer', text: 'We’ll review what you manufacture and the quantities you place on the market.' },
      { label: 'Importer', text: 'We’ll review your imported products and packaging, including the packaging used for transport where relevant.' },
      { label: 'Brand owner', text: 'We’ll check the packaging and products sold under your brand and help organise your quantity records.' },
      { label: 'Recycler or waste processor', text: 'We’ll check which registration applies to your processing activity and which state or central authority handles it.' },
    ],
    stages: [
      { label: 'New registration', text: 'We’ll identify the applicable categories and prepare your registration on the relevant portal.' },
      { label: 'Annual return or renewal', text: 'Share your existing registration and quantity records. We’ll help prepare your return and track deadlines.' },
      { label: 'I received a notice', text: 'Share the notice and your registration details. We’ll review the issue and help prepare a response.' },
      { label: 'I’m not sure', text: 'Send us a list of your products and packaging. We’ll help determine which EPR rules apply.' },
    ],
    explorerHeading: 'Build a picture of your EPR obligations',
    explorerIntro: 'Select every category your business handles. Add approximate annual quantities to prepare a single enquiry for our team.',
    tool: 'epr',
    explorer: [
      item('01', 'Plastic packaging', 'Producers, importers and brand owners of plastic packaging register under the Plastic Waste Management Rules.', ['Rigid, flexible, multilayer and compostable packaging', 'Category-wise quantities', 'Annual returns and recycling obligations'], 'plastic wrapper pouch bottle'),
      item('02', 'Electrical and electronic waste', 'Manufacturers and producers of covered electrical and electronic equipment have responsibilities under the E-Waste Management Rules.', ['Equipment categories and quantities', 'Collection and recycling records', 'Annual reporting'], 'e-waste electronics electrical'),
      item('03', 'Batteries', 'Battery producers have obligations based on the types and quantities of batteries they place on the market.', ['Battery chemistry and type', 'Quantities placed on the market', 'Labelling and reporting'], 'lithium lead acid battery'),
      item('04', 'Used oil', 'Businesses covered by the used-oil provisions need to check registration and reporting requirements.', ['Base oil, lubricating oil or used oil', 'Production, import or collection quantities', 'Records of handling and disposal'], 'oil lubricant'),
      item('05', 'Waste tyres', 'Producers and importers covered by waste-tyre rules need to check their registration and recycling obligations.', ['Tyre types and quantities', 'Import and sales records', 'Recycling certificates and returns'], 'tyre tire rubber'),
    ],
  },
  imei: {
    name: 'IMEI registration',
    eyebrow: 'ICDR registration and GSMA TAC · India',
    search: 'Mobile phone, GPS tracker, TAC, ICDR, eSIM…',
    product: 'For example, 4G GPS tracker',
    popular: ['Mobile phone', 'GPS tracker', 'TAC', 'ICDR', 'Router'],
    plannerHeading: 'Find the IMEI registration for your devices',
    plannerIntro: 'Tell us about your device and whether it already has IMEI numbers. We’ll suggest the registration route.',
    question: 'Choose your IMEI registration route',
    explorerHeading: 'Understand the IMEI on your device',
    explorerIntro: 'Explore the parts of an IMEI, or enter a sample IMEI to check its format. The check runs in your browser.',
    tool: 'imei',
    explorer: [
      item('TAC', 'Type Allocation Code', 'The first eight digits of an IMEI identify the device type. GSMA allocates TACs to approved brand owners.', ['Digits 1–8', 'Associated with a device model', 'Allocated through GSMA'], 'gsma brand'),
      item('SNR', 'Serial number', 'The next six digits distinguish individual devices that share the same Type Allocation Code.', ['Digits 9–14', 'Unique within the TAC', 'Each SIM slot may have its own IMEI'], 'serial dual sim'),
      item('CD', 'Check digit', 'The final digit is calculated from the previous fourteen digits using the Luhn algorithm.', ['Digit 15', 'Helps detect typing errors', 'A valid format does not confirm government registration'], 'luhn checksum'),
      item('ICDR', 'ICDR registration in India', 'Devices with cellular connectivity generally need their IMEIs registered with the Department of Telecommunications before sale or import into India.', ['Match IMEIs to the device models', 'Prepare company and brand documents', 'Register before the devices enter the market'], 'dot customs import mobile phone smartphone cellular handset'),
    ],
  },
  iso: {
    name: 'ISO certification',
    eyebrow: 'ISO management system certification',
    search: 'ISO 9001, food safety, information security…',
    product: 'For example, manufacturing company',
    popular: ['ISO 9001', 'ISO 14001', 'ISO 45001', 'ISO 27001', 'ISO 22000'],
    plannerHeading: 'Plan your ISO certification',
    plannerIntro: 'Choose the standard you’re interested in and tell us where your organisation is today.',
    question: 'Choose an ISO certification',
    roles: [
      { label: 'Manufacturer', text: 'We’ll define the scope around your production sites, processes and products.' },
      { label: 'Service or IT company', text: 'We’ll define the scope around your services, offices and information systems.' },
      { label: 'Exporter', text: 'We’ll review your buyer’s requirements and include the relevant processes in your certification scope.' },
      { label: 'Tender bidder', text: 'Share the tender clause. We’ll check which standard and scope the tender requires.' },
    ],
    stages: [
      { label: 'First-time certification', text: 'We’ll start with a gap analysis, then prepare documentation and arrange audits through an independent certification body.' },
      { label: 'Renewal or surveillance audit', text: 'Share your current certificate and audit dates. We’ll help you prepare for the next audit.' },
      { label: 'Transfer or expand the scope', text: 'Tell us about new sites, services or your current certification body. We’ll plan the transfer or extension.' },
      { label: 'Not sure which standard', text: 'Use the standard selector below to combine the standards that match your business goals.' },
    ],
    explorerHeading: 'Combine the ISO standards your business needs',
    explorerIntro: 'Select your business goals. We’ll show the related standards and help you plan an integrated management system.',
    tool: 'iso',
    explorer: [
      item('9001', 'Improve quality', 'ISO 9001 sets requirements for a quality management system focused on consistent products and services.', ['ISO 9001', 'Customer requirements and process control', 'Continual improvement'], 'quality iso 9001 tender'),
      item('14001', 'Manage environmental impact', 'ISO 14001 helps organisations identify and manage their environmental responsibilities.', ['ISO 14001', 'Environmental aspects and compliance obligations', 'Resource use and waste'], 'environment green iso 14001'),
      item('45001', 'Protect employees', 'ISO 45001 covers occupational health and safety management.', ['ISO 45001', 'Workplace hazards and risks', 'Worker participation'], 'safety health iso 45001'),
      item('27001', 'Secure information', 'ISO 27001 sets requirements for an information security management system.', ['ISO 27001', 'Information security risk assessment', 'Security controls and access management'], 'cyber security data iso 27001'),
      item('22000', 'Ensure food safety', 'ISO 22000 covers food safety management throughout the food chain.', ['ISO 22000', 'Food safety hazards', 'Prerequisite programmes and traceability'], 'food haccp iso 22000'),
      item('13485', 'Medical device quality', 'ISO 13485 is the quality management standard for organisations involved in medical devices.', ['ISO 13485', 'Design, production and traceability', 'Regulatory documentation'], 'medical devices iso 13485'),
    ],
  },
  food: {
    name: 'Food packaging migration testing',
    eyebrow: 'Food-contact packaging testing',
    search: 'Plastic pouch, bottle, IS 9845, EU, FDA…',
    product: 'For example, multilayer food pouch',
    popular: ['Plastic', 'IS 9845', 'EU 10/2011', 'FDA', 'Heavy metals'],
    plannerHeading: 'Find the migration tests for your packaging',
    plannerIntro: 'Choose the market where your packaging will be used. We’ll confirm the test conditions with a partner laboratory.',
    question: 'Choose your target market',
    stages: testingStages,
    explorerHeading: 'Match the test to what your packaging holds',
    explorerIntro: 'The food, the packaging material and the way you fill and store it all affect the test plan.',
    explorer: [
      item('01', 'Water-based foods', 'Water-based foods such as juices and many beverages are tested with suitable aqueous food simulants.', ['Tell us the food type', 'Share filling and storage temperatures', 'Share the expected storage time'], 'water juice beverage liquid'),
      item('02', 'Acidic foods', 'Acidic foods such as pickles, sauces and fruit products may need an acidic food simulant.', ['Share the ingredients or pH if known', 'Identify every layer in contact with food', 'Confirm the destination standard'], 'acid pickle sauce fruit'),
      item('03', 'Fatty and oily foods', 'Oils, dairy products and fatty foods can transfer different substances from packaging.', ['Describe the fat or oil content', 'Share the packaging layer structure', 'Include any heating or cooking use'], 'oil fat dairy ghee'),
      item('04', 'Dry foods', 'Dry foods such as flour, grains and snacks are assessed according to their contact conditions.', ['Describe the dry food', 'Share shelf life and storage conditions', 'Send finished packaging samples'], 'dry flour grain snacks'),
      item('05', 'Hot-filled or heated foods', 'Hot filling, retorting and microwave use can change the conditions required for testing.', ['Give the maximum temperature', 'Give the heating or contact duration', 'Confirm whether the pack is single-use or reusable'], 'hot retort microwave heat'),
    ],
  },
  gmark: {
    name: 'G-Mark certification',
    eyebrow: 'Gulf Conformity Mark · GCC',
    search: 'Saudi Arabia, UAE, toys, appliances, ECAS…',
    product: 'For example, electric kettle',
    popular: ['Saudi Arabia', 'UAE', 'Toys', 'Appliances', 'ECAS'],
    plannerHeading: 'Find the approvals for your Gulf exports',
    plannerIntro: 'Choose an approval to see what it covers, then select the countries where you plan to sell.',
    question: 'Choose a Gulf approval',
    roles: exportRoles,
    explorerHeading: 'Plan your exports across the Gulf',
    explorerIntro: 'Select every destination country. We’ll check the Gulf Conformity Mark and any additional national requirements for your product.',
    tool: 'shipment',
    explorer: [
      item('SA', 'Saudi Arabia', 'Check G-Mark requirements together with the Saudi SABER system before shipping.', ['GSO technical regulations where applicable', 'SABER product and shipment certificates', 'Arabic labels and instructions'], 'ksa saudi saber'),
      item('AE', 'United Arab Emirates', 'The UAE may require ECAS registration in addition to Gulf conformity requirements.', ['Check the UAE regulated product list', 'Review G-Mark applicability', 'Prepare labels and technical documents'], 'uae dubai abu dhabi ecas'),
      item('KW', 'Kuwait', 'Check whether your product falls under the Gulf technical regulations and Kuwait’s import requirements.', ['Product category and HS code', 'Existing test reports', 'Arabic product information'], 'kuwait'),
      item('QA', 'Qatar', 'Review Gulf conformity requirements and any additional checks requested for Qatar.', ['Product category and HS code', 'Conformity documents', 'Importer requirements'], 'qatar'),
      item('BH', 'Bahrain', 'Confirm the Gulf technical regulation and the documents needed to import into Bahrain.', ['Product category and HS code', 'Test reports and labels', 'Importer requirements'], 'bahrain'),
      item('OM', 'Oman', 'Check G-Mark applicability and Omani import documentation before shipping.', ['Product category and HS code', 'Conformity certificate', 'Labels and manuals'], 'oman'),
      item('YE', 'Yemen', 'Confirm which Gulf requirements and local import documents apply to your shipment.', ['Product category and HS code', 'Existing conformity documents', 'Importer requirements'], 'yemen'),
    ],
  },
  ip: {
    name: 'IP testing',
    eyebrow: 'Ingress protection testing · IEC 60529',
    search: 'IP20, IP54, IP65, IP69K, IK10, salt spray…',
    product: 'For example, outdoor LED light',
    popular: ['IP20', 'IP54', 'IP65', 'IP69K', 'IK10', 'Salt spray'],
    plannerHeading: 'Find the ingress protection test for your product',
    plannerIntro: 'Choose the conditions your product will face. We’ll arrange testing with a partner laboratory whose scope covers those tests.',
    question: 'Choose the protection you need',
    stages: testingStages,
    explorerHeading: 'Build and understand your IP rating',
    explorerIntro: 'An IP code has two characteristic digits. The first describes protection against solid objects and dust; the second describes protection against water.',
    tool: 'ip',
    explorer: [
      item('IP54', 'Indoor and sheltered equipment', 'Limited dust ingress and protection against splashing water.', ['Dust protected', 'Splashing water', 'Suitable for many sheltered locations'], 'indoor splash'),
      item('IP65', 'Outdoor lights and enclosures', 'Dust-tight equipment tested against water jets.', ['Dust-tight', 'Water jets', 'Outdoor lighting and control boxes'], 'outdoor light jet'),
      item('IP67', 'Portable and handheld devices', 'Dust-tight equipment tested for temporary immersion in water.', ['Dust-tight', 'Temporary immersion', 'Immersion testing does not automatically cover water jets'], 'handheld wearable immersion'),
      item('IP68', 'Equipment used underwater', 'Dust-tight equipment tested for continuous immersion under conditions agreed with the manufacturer.', ['Dust-tight', 'Declared depth and duration', 'Agree test conditions before sending samples'], 'underwater submerged'),
      item('IP69K', 'High-pressure washdown equipment', 'Equipment exposed to high-pressure, high-temperature water cleaning.', ['Dust-tight', 'High-pressure hot water', 'Food processing and vehicle equipment'], 'washdown vehicle food ipx9'),
    ],
  },
  legal: {
    name: 'Legal Metrology registration',
    eyebrow: 'Legal Metrology · India',
    search: 'Packaged goods, label, weighing scale, importer…',
    product: 'For example, packaged snacks or weighing scale',
    popular: ['Packaged goods', 'Label', 'Weighing scale', 'Importer', 'Model approval'],
    plannerHeading: 'Which Legal Metrology approval do you need?',
    plannerIntro: 'Choose between registration for packaged goods and licences for weighing and measuring instruments.',
    question: 'Choose your Legal Metrology requirement',
    explorerHeading: 'Explore requirements for packages and instruments',
    explorerIntro: 'Select the items that apply to your business to see what our team will review.',
    explorer: [
      item('LMPC', 'Imported packaged goods', 'Importers of pre-packaged commodities generally register under Rule 27 before importing them for sale.', ['Importer registration', 'Importer name and address on the pack', 'Country of origin and other declarations'], 'import lmpc packaged'),
      item('LMPC', 'Manufactured or packed goods', 'Manufacturers and packers of pre-packaged commodities need to check registration and labelling requirements.', ['Manufacturer or packer registration', 'Net quantity and retail sale price', 'Consumer care details'], 'manufacturer packer label'),
      item('01', 'Weighing and measuring instruments', 'Manufacturers and importers of instruments may need model approval and licences.', ['Weighing scales and measuring devices', 'Model approval where applicable', 'Manufacturer or importer licence'], 'scale weight instrument'),
      item('02', 'Dealers and repairers', 'Businesses that sell or repair weighing and measuring instruments may need state licences.', ['Dealer licence', 'Repairer licence', 'State-specific application'], 'dealer repair repairer'),
      item('03', 'Online product listings', 'Online marketplaces and sellers need to display the required package declarations in their listings.', ['Match the listing to the package', 'Show net quantity and price', 'Show manufacturer, packer or importer details'], 'online ecommerce amazon'),
    ],
  },
  nutrition: {
    name: 'Nutritional value testing',
    eyebrow: 'Food nutrition testing and labelling',
    search: 'Protein, sugar, sodium, calories, FSSAI…',
    product: 'For example, protein bar or fruit juice',
    popular: ['Protein', 'Sugar', 'Sodium', 'Energy', 'Fibre'],
    plannerHeading: 'Choose the nutrition tests for your food',
    plannerIntro: 'Tell us where your food will be sold and why you need the report. We’ll coordinate testing with an independent partner laboratory.',
    question: 'Choose the purpose of testing',
    stages: testingStages,
    explorerHeading: 'Build your nutrition testing panel',
    explorerIntro: 'Select the nutrients you want to test. Use the serving-size converter to see how values per 100 g or 100 ml change for one serving.',
    tool: 'nutrition',
    explorer: [
      item('kcal', 'Energy and macronutrients', 'The core nutrition panel covers energy, protein, carbohydrates and fats.', ['Energy', 'Protein and carbohydrates', 'Total fat'], 'calories energy protein carbohydrate fat'),
      item('SUG', 'Total and added sugars', 'Sugar testing helps you declare total sugars and added sugars on your label.', ['Total sugars', 'Added sugars', 'Support for sugar-related claims'], 'sugar glucose sucrose'),
      item('FAT', 'Saturated fat, trans fat and cholesterol', 'Additional fat analysis provides the breakdown needed for many nutrition labels.', ['Saturated fatty acids', 'Trans fatty acids', 'Cholesterol'], 'saturated trans cholesterol'),
      item('Na', 'Sodium and salt', 'Sodium testing supports nutrition declarations and sodium-related claims.', ['Sodium content', 'Salt equivalent where required', 'Values per serving'], 'sodium salt'),
      item('FIB', 'Dietary fibre', 'Fibre testing is useful for fibre declarations and related nutrition claims.', ['Total dietary fibre', 'Soluble and insoluble fibre on request', 'Claim review'], 'fibre fiber'),
      item('VIT', 'Vitamins and minerals', 'Choose individual vitamins and minerals for fortified foods or specific label declarations.', ['Vitamins such as A, C and D', 'Minerals such as calcium and iron', 'Fortification checks'], 'vitamin mineral calcium iron'),
    ],
  },
  saber: {
    name: 'SABER certification',
    eyebrow: 'SABER · Saudi Arabia',
    search: 'PCoC, SCoC, HS code, Arabic label…',
    product: 'For example, household appliances',
    popular: ['PCoC', 'SCoC', 'HS code', 'Arabic label', 'Non-regulated'],
    plannerHeading: 'Which SABER certificate do you need?',
    plannerIntro: 'Choose your starting point. We’ll check your product’s Saudi HS code and the certificates required before shipping.',
    question: 'Choose a SABER requirement',
    roles: exportRoles,
    stages: [
      { label: 'First shipment to Saudi Arabia', text: 'We’ll check the HS code, arrange the product certificate where required, and prepare the shipment certificate with your importer.' },
      { label: 'I already have a product certificate', text: 'Share your existing PCoC. We’ll check its validity and prepare the certificate for your next shipment.' },
      { label: 'My certificate is expiring', text: 'We’ll review the existing certificate and any product changes before preparing the renewal.' },
      { label: 'My SABER application is delayed', text: 'Share the application status and any comments. We’ll help identify and resolve missing information.' },
    ],
    explorerHeading: 'Prepare your shipment to Saudi Arabia',
    explorerIntro: 'Select the documents and certificates involved in your shipment, and add your planned shipping date to keep the enquiry organised.',
    tool: 'shipment',
    explorer: [
      item('HS', 'Check the Saudi HS code', 'The HS code determines whether the product is regulated and which technical requirements apply.', ['Confirm the code with your Saudi importer', 'Check for additional prerequisites', 'Identify energy labelling requirements'], 'hs code classification'),
      item('PC', 'Product Certificate of Conformity', 'A PCoC shows that a regulated product meets the applicable Saudi technical requirements.', ['Technical file and test reports', 'Issued through an approved conformity assessment body', 'Usually valid for one year'], 'pcoc product certificate'),
      item('SD', 'Self-declaration for non-regulated goods', 'Products outside Saudi technical regulations may use a supplier self-declaration on SABER.', ['Confirm that the product is non-regulated', 'Register product details on SABER', 'Prepare the shipment certificate'], 'self declaration non regulated'),
      item('AR', 'Product labels and Arabic information', 'Check product markings and Arabic information before the goods are packed.', ['Product and model identification', 'Country of origin', 'Arabic warnings and instructions where required'], 'arabic label marking'),
      item('SC', 'Shipment Certificate of Conformity', 'An SCoC covers a specific consignment and links it to the commercial invoice.', ['Commercial invoice and packing list', 'Valid product certificate or self-declaration', 'Complete before the shipment arrives'], 'scoc shipment invoice'),
    ],
  },
  soncap: {
    name: 'SONCAP certification',
    eyebrow: 'SONCAP · Nigeria',
    search: 'Product Certificate, Form M, inspection, HS code…',
    product: 'For example, electrical appliances',
    popular: ['Product Certificate', 'SONCAP Certificate', 'Form M', 'Inspection', 'HS code'],
    plannerHeading: 'Find the SONCAP steps for your export',
    plannerIntro: 'Choose the certificate or service you need. We’ll help coordinate your product and shipment documents for Nigeria.',
    question: 'Choose a SONCAP requirement',
    roles: exportRoles,
    stages: [
      { label: 'First shipment to Nigeria', text: 'We’ll check your product and HS code, review test reports and coordinate the Product Certificate before the shipment certificate.' },
      { label: 'I already have a Product Certificate', text: 'Share your Product Certificate and shipment documents. We’ll help prepare the SONCAP Certificate for this consignment.' },
      { label: 'My certificate needs renewal', text: 'We’ll review your existing certificate and any changes to the product or factory.' },
      { label: 'My application is delayed', text: 'Share the current status and any comments. We’ll help prepare the missing documents or corrections.' },
    ],
    explorerHeading: 'Prepare your shipment to Nigeria',
    explorerIntro: 'Select the items you want us to review and add your planned shipping date.',
    tool: 'shipment',
    explorer: [
      item('HS', 'Product scope and HS code', 'Check whether your product is regulated and confirm the HS code used for the Nigerian import.', ['Product description and models', 'HS code matching the Form M', 'Applicable Nigerian standard'], 'hs code form m'),
      item('TR', 'Test reports', 'Test reports help the certification body assess whether the product meets the applicable standard.', ['Existing laboratory reports', 'Matching model numbers', 'Additional testing where required'], 'test report laboratory'),
      item('PC', 'Product Certificate', 'The Product Certificate covers a regulated product or product range.', ['Manufacturer and factory details', 'Product specifications', 'Certificate validity'], 'pc product certificate'),
      item('IN', 'Inspection before shipment', 'The certification body may require inspection or sampling before the goods are loaded.', ['Arrange inspection before loading', 'Keep goods and labels available', 'Match quantities to shipping documents'], 'inspection sampling'),
      item('SC', 'SONCAP Certificate', 'The SONCAP Certificate is issued for each shipment of regulated products.', ['Commercial invoice and packing list', 'Valid Product Certificate', 'Nigerian importer details'], 'sc shipment certificate'),
    ],
  },
};

const generic: TopicDefaults = {
  name: 'Compliance services',
  eyebrow: 'Testing, certification and regulatory support',
  search: 'Search products, requirements or documents…',
  product: 'For example, product name or model',
  popular: [],
  plannerHeading: 'Find the requirements for your product',
  plannerIntro: 'Choose the service that matches your needs. We’ll prepare an initial plan that you can send to our team.',
  question: 'Choose your requirement',
  explorerHeading: 'Prepare for a smoother application',
  explorerIntro: 'Select the areas where you need help. We’ll include them in your enquiry.',
  explorer: [
    item('01', 'Identify the requirements', 'We’ll review your product and target market to identify the applicable requirements.', ['Product specifications', 'Target market', 'Applicable standards']),
    item('02', 'Review existing documents', 'We’ll check the documents and reports you already have.', ['Existing certificates', 'Test reports', 'Company documents']),
    item('03', 'Coordinate testing', 'Where testing is needed, we’ll arrange it with an independent partner laboratory.', ['Confirm the test scope', 'Prepare samples', 'Review the test report']),
    item('04', 'Prepare and submit', 'We’ll help prepare your application and follow up on questions.', ['Check application details', 'Submit through the applicable process', 'Track follow-up questions']),
  ],
};

export function topicKey(path: string): string {
  const p = path.toLowerCase().replace(/^lp\//, '');
  if (p.startsWith('bis-')) return 'bis';
  if (p.includes('epr')) return 'epr';
  if (p.includes('imei')) return 'imei';
  if (p.includes('iso-certification')) return 'iso';
  if (p.includes('food-packaging')) return 'food';
  if (p.includes('g-mark')) return 'gmark';
  if (p.includes('ingress-protection')) return 'ip';
  if (/^(lm-?79)(-lighting)?(-testing)?$/.test(p)) return 'lm79';
  if (isUn38Landing(path)) return 'un38';
  if (p.includes('legal-metrology') || p.includes('lmpc')) return 'legal';
  if (p.includes('nutrition')) return 'nutrition';
  if (p.includes('saber')) return 'saber';
  if (p.includes('soncap')) return 'soncap';
  return 'generic';
}

const CATEGORY_TOPICS: [string, RegExp][] = [
  ['epr', /\bepr\b|extended producer/i],
  ['bis', /\bbis\b|\bisi\b|\bcrs\b/i],
  ['imei', /\bimei\b|\bicdr\b/i],
  ['iso', /\biso\b/i],
  ['food', /food packaging|migration test/i],
  ['gmark', /\bg ?mark\b|\bgcc\b|\bgulf\b/i],
  ['ip', /\bingress\b|\bip ?(?:testing|rating|code|x?\d{1,2}k?)\b|\bwaterproof\b|\bdustproof\b/i],
  ['lm79', /\blm ?79\b|\blight(?:s|ing)?\b|\blamps?\b|\bluminaires?\b|\bleds?\b|photometric/i],
  ['un38', /\bun ?38 ?3\b|\blithium\b|\bbatter(?:y|ies)\b/i],
  ['legal', /legal metrology|\blmpc\b|packaged commodities/i],
  ['nutrition', /nutrition/i],
  ['saber', /\bsaber\b|\bsaso\b|\bsaudi\b/i],
  ['soncap', /\bsoncap\b|\bnigeria\b/i],
  ['emc', /\bemi\b|\bemc\b|electromagnetic/i],
  ['msds', /\bmsds\b|\bsds\b|safety data/i],
  ['wpc', /\bwpc\b|\bwireless\b/i],
];

/** A duplicate for another category uses that category's interactive content. */
export function changedDuplicateCategory(page: LandingPageRecord): { changed: boolean; key: string } {
  const source = landingSourcePath(page);
  const sourceKey = topicKey(source);
  const category = page.content?.experience?.duplicate?.category?.trim();
  if (!category) return { changed: false, key: sourceKey };
  const value = category.toLowerCase().replace(/[-_/]+/g, ' ');
  const sourceValue = source.toLowerCase().replace(/[-_/]+/g, ' ');
  const dedicated = CATEGORY_TOPICS.find(([key, re]) => ['emc', 'msds', 'wpc'].includes(key) && re.test(sourceValue))?.[0];
  const original = sourceKey !== 'generic' ? sourceKey : dedicated ?? 'generic';
  const matches = CATEGORY_TOPICS.filter(([, re]) => re.test(value)).map(([key]) => key);
  if (matches.includes(original)) return { changed: false, key: sourceKey };
  return { changed: true, key: matches[0] ?? 'generic' };
}

export function landingTopic(page: LandingPageRecord, c: LandingContent): LandingTopic {
  const sourcePath = landingSourcePath(page);
  const duplicate = changedDuplicateCategory(page);
  const key = duplicate.key;
  const base = topics[key] ?? generic;
  const cmsRoutes: LandingRoute[] = (c.options?.items ?? []).filter((o) => o?.title).map((o) => ({
    title: o.title,
    description: o.audience || '',
    timeline: o.timeline || '',
    points: (o.points ?? []).filter(Boolean),
    link: o.link,
    keywords: (base.routes ?? []).find((r) => r.title.split(' ')[0] === o.title.split(' ')[0])?.keywords ?? '',
  }));
  const fallbackRoutes = cmsRoutes.length ? cmsRoutes : base.routes?.length ? base.routes : [
    route(plain(c.hero?.headline) || base.name, '', plain(c.hero?.subheadline), '', []),
  ];
  const e = c.experience ?? {};
  const p = e.planner ?? {};
  const x = e.explorer ?? {};
  const name = e.duplicate?.category || (key === 'generic' ? plain(c.hero?.headline) || generic.name : base.name);

  let stages = base.stages ?? standardStages;
  let roles = base.roles ?? domesticRoles;
  if (!duplicate.changed && sourcePath.includes('imei-certificate-for-import')) {
    roles = [
      { label: 'Importer', text: 'Share your device models, IMEI list and shipping date. We’ll check ICDR and the other approvals needed before import.' },
      { label: 'Foreign manufacturer', text: 'Share your manufacturer details and the Indian importer’s information. We’ll coordinate the documents for both parties.' },
      { label: 'Brand owner', text: 'Tell us whether the devices use your brand and who manufactures them. We’ll check TAC and ICDR requirements.' },
    ];
  }

  return {
    ...base,
    name,
    eyebrow: e.hero_eyebrow || base.eyebrow,
    search: e.search_placeholder || base.search,
    product: p.product_placeholder || base.product,
    popular: e.popular?.length ? e.popular : base.popular.length ? base.popular : fallbackRoutes.slice(0, 4).map((r) => r.title),
    plannerHeading: p.heading || base.plannerHeading,
    plannerIntro: p.intro || base.plannerIntro,
    question: p.question || base.question,
    roles: p.roles?.length ? p.roles : roles,
    stages: p.stages?.length ? p.stages : stages,
    routes: p.routes?.length ? p.routes : fallbackRoutes,
    explorerHeading: x.heading || base.explorerHeading,
    explorerIntro: x.intro || base.explorerIntro,
    explorer: x.items?.length ? x.items : base.explorer,
    tool: x.tool ? (x.tool === 'none' ? undefined : x.tool) : base.tool,
  };
}
