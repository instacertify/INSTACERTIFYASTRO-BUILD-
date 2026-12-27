import type { LandingContent } from './unifiedLanding';
import type { LandingPageRecord } from './types';

export interface Un38Test {
  code: string;
  title: string;
  text: string;
  conditions?: string;
  criteria?: string;
  sequence?: string;
}

export interface Un38Settings {
  heading?: string;
  intro?: string;
  tests?: Un38Test[];
  shipping_heading?: string;
  shipping_intro?: string;
  summary_heading?: string;
  summary_intro?: string;
  hide_shipping?: boolean;
  hide_summary?: boolean;
}

export type UnChemistry = 'ion' | 'metal' | 'sodium';

export const un38Tests: Un38Test[] = [
  {
    code: 'T.1', title: 'Altitude simulation',
    text: 'Simulates the low air pressure that cells and batteries experience during air transport.',
    conditions: 'Pressure of 11.6 kPa or less for at least six hours, at 20 ± 5 °C.',
    criteria: 'No leakage, venting, disassembly, rupture or fire. Voltage remains at least 90% of the value before the test, except for fully discharged samples.',
    sequence: 'First test in the T.1 to T.5 sequence.',
  },
  {
    code: 'T.2', title: 'Thermal test',
    text: 'Checks the seals and internal electrical connections through rapid changes between hot and cold temperatures.',
    conditions: 'Ten cycles between 72 ± 2 °C and −40 ± 2 °C, followed by 24 hours at ambient temperature. At least six hours at each extreme, or twelve for large cells and batteries.',
    criteria: 'No leakage, venting, disassembly, rupture or fire. Voltage remains at least 90% of the value before the test, except for fully discharged samples.',
    sequence: 'Uses the same samples as T.1, T.3, T.4 and T.5.',
  },
  {
    code: 'T.3', title: 'Vibration',
    text: 'Simulates the vibration that a battery experiences while being transported by road, rail, sea or air.',
    conditions: 'Sinusoidal vibration from 7 Hz to 200 Hz for three hours in each of three perpendicular directions.',
    criteria: 'No leakage, venting, disassembly, rupture or fire. The laboratory also checks the voltage after testing.',
    sequence: 'Third test in the T.1 to T.5 sequence.',
  },
  {
    code: 'T.4', title: 'Shock',
    text: 'Assesses how well cells and batteries withstand repeated mechanical shocks during handling and transport.',
    conditions: 'Eighteen shocks in total: three in each direction along three perpendicular axes. The severity depends on the type and mass of the sample.',
    criteria: 'No leakage, venting, disassembly, rupture or fire. Voltage remains at least 90% of the value before the test, except for fully discharged samples.',
    sequence: 'Fourth test in the T.1 to T.5 sequence.',
  },
  {
    code: 'T.5', title: 'External short circuit',
    text: 'Checks what happens if the positive and negative terminals are connected together outside the battery.',
    conditions: 'The sample is heated to 57 ± 4 °C and short-circuited through an external resistance below 0.1 ohm.',
    criteria: 'External temperature does not exceed 170 °C. No disassembly, rupture or fire during the test and for six hours afterwards.',
    sequence: 'Last test in the T.1 to T.5 sequence.',
  },
  {
    code: 'T.6', title: 'Impact or crush',
    text: 'Simulates mechanical damage to a cell that could cause an internal short circuit.',
    conditions: 'Cylindrical cells with a diameter of 18 mm or more generally undergo an impact test. Prismatic, pouch, coin and smaller cylindrical cells undergo a crush test, subject to the provisions for each chemistry.',
    criteria: 'External temperature does not exceed 170 °C. No disassembly or fire during the test and for six hours afterwards.',
    sequence: 'Uses separate cells that have not undergone other tests.',
  },
  {
    code: 'T.7', title: 'Overcharge',
    text: 'Evaluates whether a rechargeable battery can withstand charging beyond its normal limits.',
    conditions: 'Charging for 24 hours at twice the manufacturer’s recommended maximum continuous charge current, using the voltage specified in UN 38.3.',
    criteria: 'No disassembly or fire during the test and for seven days afterwards.',
    sequence: 'Applies to rechargeable batteries. Some batteries that rely on overcharge protection in the equipment have specific exceptions.',
  },
  {
    code: 'T.8', title: 'Forced discharge',
    text: 'Evaluates whether a lithium cell can withstand being discharged beyond its normal limit.',
    conditions: 'The cell is connected in series with a 12 V DC supply and discharged at the manufacturer’s maximum discharge current for a calculated period.',
    criteria: 'No disassembly or fire during the test and for seven days afterwards.',
    sequence: 'Uses separate lithium cells. This test does not apply to sodium-ion cells.',
  },
];

export const un38Chemistries: { id: UnChemistry; title: string; text: string }[] = [
  { id: 'ion', title: 'Lithium-ion', text: 'Rechargeable batteries, including LiFePO4' },
  { id: 'metal', title: 'Lithium metal', text: 'Mainly non-rechargeable cells and batteries' },
  { id: 'sodium', title: 'Sodium-ion', text: 'Sodium-ion batteries with organic electrolyte' },
];

export const un38Levels = [
  { id: 'battery', title: 'Complete battery pack' },
  { id: 'cell', title: 'Individual cell shipped separately' },
  { id: 'component', title: 'Component cell shipped only inside a battery' },
];

export function un38Applicable(chemistry: UnChemistry, level: string, rechargeable = chemistry !== 'metal'): number[] {
  if (level === 'component') return chemistry === 'sodium' ? [6] : [6, 8];
  if (level === 'cell') return chemistry === 'sodium' ? [1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 5, 6, 8];
  return rechargeable ? [1, 2, 3, 4, 5, 7] : [1, 2, 3, 4, 5];
}

export const un38SummaryItems = [
  { title: 'Manufacturer details', text: 'Name, address, phone number, email address and website of the cell, battery or product manufacturer.' },
  { title: 'Testing laboratory', text: 'Name, address, phone number, email address and website of the laboratory that carried out the tests.' },
  { title: 'Report number and date', text: 'A unique test report identification number and the date of the test report.' },
  { title: 'Battery description', text: 'Chemistry, cell or battery type, mass, watt-hour rating or lithium content, physical description and model number.' },
  { title: 'Tests and results', text: 'The tests conducted and whether each one passed or failed, including any reference to assembled battery testing requirements.' },
  { title: 'Manual edition and responsible person', text: 'The edition of the UN Manual of Tests and Criteria used, and the name and title of the person responsible for the information.' },
];

export function isUn38Landing(path: string): boolean {
  const p = path.toLowerCase().replace(/^\/+|\/+$/g, '');
  return /^lp\/un-?38-?3(?:-battery)?(?:-testing)?$/.test(p) || p === 'un38-3-testing';
}

export function resolveUn38Tests(settings: Un38Settings = {}): Un38Test[] {
  return un38Tests.map((test) => {
    const custom = settings.tests?.find((t) => t?.code === test.code);
    if (!custom) return test;
    return {
      code: test.code,
      title: custom.title || test.title,
      text: custom.text || test.text,
      conditions: custom.conditions || test.conditions,
      criteria: custom.criteria || test.criteria,
      sequence: custom.sequence || test.sequence,
    };
  });
}

export const un38DefaultContent: LandingContent = {
  hero: {
    headline: 'UN 38.3 Battery Transport Testing',
    subheadline: 'Prepare your lithium-ion, lithium metal or sodium-ion batteries for shipping by air, sea, road or rail. Instacertify coordinates UN 38.3 testing with independent partner laboratories and helps you review your test summary.',
    points: [
      'Tests for your battery: Individual cells, battery packs and batteries in equipment',
      'Partner laboratories: Testing coordinated with independent laboratories',
      'Shipping documents: Test reports, test summaries and safety data sheets',
    ],
    cta: 'Get my battery test quote',
    form_title: 'Get your UN 38.3 testing quote',
    form_subtitle: 'Tell us about your battery and how you plan to ship it. We’ll confirm the tests and samples needed.',
    product_placeholder: 'For example, lithium battery pack',
  },
  intro: {
    heading: 'What is UN 38.3 testing?',
    text: 'UN 38.3 is subsection 38.3 of the UN Manual of Tests and Criteria. It sets out transport tests for lithium metal, lithium-ion and sodium-ion cells and batteries. Each battery type generally needs to pass the applicable tests before it is transported.\n\nThe laboratory records the results in a test report. Manufacturers and subsequent distributors make a UN 38.3 test summary available to others in the supply chain. Product safety testing and market registrations are separate requirements.',
    points: [
      'Lithium-ion cells, including lithium iron phosphate (LiFePO4)',
      'Lithium metal cells and coin batteries',
      'Sodium-ion cells and batteries with organic electrolyte',
      'Power banks, battery packs and batteries installed in equipment',
    ],
  },
  scope: {
    heading: 'UN 38.3 and other battery requirements',
    intro: 'Each document serves a different purpose. We’ll help you identify which ones your carrier, buyer or destination market requires.',
    items: [
      { title: 'UN 38.3 test report and summary', text: 'Record how a cell or battery design performed in transport tests and identify the tested model and laboratory.' },
      { title: 'MSDS or SDS', text: 'Describes hazards, handling, storage and emergency measures. A safety data sheet does not replace UN 38.3 testing.' },
      { title: 'Portable battery safety', text: 'IEC 62133-2 and IS 16046 (Part 2) cover the safety of portable lithium cells and batteries during use.' },
      { title: 'Industrial battery safety', text: 'IEC 62619 and IS 16805 cover the safety of secondary lithium cells and batteries used in industrial applications.' },
    ],
  },
  steps: {
    heading: 'How we arrange your UN 38.3 tests',
    items: [
      { title: 'Share your battery details', text: 'Send the datasheet, chemistry, voltage, capacity and model number, along with any existing test reports.' },
      { title: 'Confirm the test plan', text: 'We’ll review your design and confirm the applicable tests, sample quantities and partner laboratory.' },
      { title: 'Send your samples', text: 'Agree the shipping arrangements with us before sending samples. Prototypes and untested batteries need special transport arrangements.' },
      { title: 'Laboratory testing', text: 'The partner laboratory carries out the tests. If a sample fails, we’ll share the findings so you can correct the design before retesting.' },
      { title: 'Review your documents', text: 'We’ll help you check that the test report and test summary match the battery you intend to ship.' },
    ],
  },
  checklist: {
    heading: 'Prepare your battery for testing',
    intro: 'Tick off what you already have. We’ll confirm the number of samples with the laboratory before you send anything.',
    groups: [
      {
        title: 'Battery information',
        items: [
          'Manufacturer name and address',
          'Cell and battery model numbers and datasheets',
          'Battery chemistry, nominal voltage and capacity',
          'Watt-hour rating or lithium content',
          'Dimensions, weight and photographs of the battery',
        ],
      },
      {
        title: 'Construction and shipping',
        items: [
          'Cell configuration and battery pack drawing',
          'Charging and discharging limits',
          'Battery management system or protection circuit details',
          'Existing cell and battery test reports, if available',
          'Destination country and planned transport method',
        ],
      },
    ],
  },
  benefits: {
    heading: 'How Instacertify helps with battery transport',
    items: [
      { icon: 'science', title: 'Identify the applicable tests', text: 'We’ll review your chemistry, cell or battery construction and shipping plans to define the test scope.' },
      { icon: 'verified', title: 'Coordinate a partner laboratory', text: 'We’ll check the laboratory’s capabilities and confirm the samples and information it needs.' },
      { icon: 'layers', title: 'Review existing reports', text: 'Send us your supplier’s reports. We’ll check whether they cover your model and identify any gaps.' },
      { icon: 'description', title: 'Prepare related documents', text: 'Coordinate a test summary review, safety data sheet or battery safety testing through one team.' },
    ],
  },
  related: {
    heading: 'Batteries and products we help with',
    keywords: [
      { text: 'Lithium-ion cells', href: '#service-explorer' },
      'Lithium metal and coin cells',
      'Sodium-ion batteries',
      'Power banks',
      'Laptop and mobile phone batteries',
      'Medical device batteries',
      'Drone batteries',
      'Power tool batteries',
      { text: 'EV battery packs', href: '/services/testing/automotive/ev-battery-ais-156-testing' },
      'Energy storage batteries',
    ],
  },
  faqs: {
    heading: 'Questions about UN 38.3 battery testing',
    items: [
      { question: 'Is UN 38.3 a certificate or a test report?', answer: 'People often call it a UN 38.3 certificate. The laboratory issues a test report, and a test summary containing the information required by subsection 38.3.5 is made available to the supply chain. The United Nations does not issue individual certificates for batteries.' },
      { question: 'Do I need to test a battery pack if its cells already passed UN 38.3?', answer: 'Generally, yes. A battery pack is tested as its own type, even when it uses previously tested cells, and this also applies to batteries installed in equipment. There are specific provisions for certain single-cell batteries, assembled batteries and batteries integrated into equipment, which we’ll check against your design.' },
      { question: 'Does a UN 38.3 test report expire?', answer: 'UN 38.3 does not set a fixed expiry date. The report applies to the tested design. Changes to materials, energy, voltage, protection circuits, cell connections or other safety features can require retesting. Some carriers or buyers may also ask for updated documents.' },
      { question: 'How many battery samples should I send?', answer: 'The quantity depends on whether you are testing cells or batteries, the chemistry, the size and the condition of the samples. Some tests require new samples and others require cycled samples. We’ll confirm the quantity and required state of charge before you ship them.' },
      { question: 'Can I send untested prototype batteries to the laboratory?', answer: 'Prototypes and batteries that have not yet passed UN 38.3 may only be transported under specific provisions, which can include approvals. Contact us before sending samples so we can agree a suitable shipping arrangement with the laboratory and carrier.' },
      { question: 'Can I use the UN 38.3 report from my supplier?', answer: 'You can use an existing report if it covers the exact cell or battery design you are shipping and the design has not changed in a way that requires retesting. Share the report and your product details, and we’ll help you compare them.' },
      { question: 'Is an MSDS enough to ship lithium batteries?', answer: 'A safety data sheet describes hazards and handling precautions. It does not replace UN 38.3 testing or the test summary. Carriers may request both documents, depending on the shipment.' },
      { question: 'What affects the cost and time for UN 38.3 testing?', answer: 'The battery type, size, number of models, sample preparation and laboratory schedule all affect the cost and timeline. Share your battery details and planned shipping date, and we’ll send you an itemised quote and an estimated schedule.' },
    ],
  },
  closing: {
    heading: 'Tell us which batteries you need to ship',
    text: 'Send your battery details or existing report. We’ll help you confirm the UN 38.3 tests and arrange testing with a suitable partner laboratory.',
  },
};

export function un38Fallback(path = 'lp/un38-3-testing'): LandingPageRecord {
  return {
    path,
    url: `/${path}`,
    updatedAt: null,
    servicePath: 'un38-3-testing-and-certification',
    content: structuredClone(un38DefaultContent),
    seo: {
      title: 'UN 38.3 Battery Transport Testing | Instacertify',
      description: 'Arrange UN 38.3 testing for lithium-ion, lithium metal and sodium-ion batteries. Find the tests, shipping classification and documents for your battery.',
      keyword: 'UN 38.3 battery testing',
      robots: 'noindex,follow',
    },
  } as LandingPageRecord;
}
