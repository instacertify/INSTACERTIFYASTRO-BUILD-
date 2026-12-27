import type { LandingContent } from './unifiedLanding';
import type { IpOtherTest } from './ipLanding';

export interface LightingMeasurement {
  code: string;
  title: string;
  category: string;
  standard: string;
  unit: string;
  text: string;
  method: string;
  conditions?: string[];
  applications?: string;
  keywords?: string;
}

export interface LightingProduct {
  title: string;
  text?: string;
  rating: string;
  tests?: string[];
}

export interface LightingSettings {
  ratings_heading?: string;
  ratings_intro?: string;
  ratings?: LightingMeasurement[];
  other_heading?: string;
  other_intro?: string;
  other_tests?: IpOtherTest[];
  environments_heading?: string;
  environments?: LightingProduct[];
  hide_environments?: boolean;
  hide_chart?: boolean;
  hide_calculator?: boolean;
  hide_other?: boolean;
}

export const lightingMeasurementCategories: Record<string, string> = {
  light: 'Light output & distribution',
  colour: 'Colour & spectrum',
  electrical: 'Electrical performance',
};

export const lightingTestCategories: Record<string, string> = {
  safety: 'Lighting safety',
  ingress: 'IP & IK protection',
  emc: 'CISPR & EMC',
  lifetime: 'Lifetime & performance',
  environment: 'Environmental & other tests',
};

export const defaultLightingMeasurements: LightingMeasurement[] = [
  {
    code: 'Lumens', title: 'Total luminous flux', category: 'light', standard: 'ANSI/IES LM-79', unit: 'lm',
    text: 'Measures the total amount of visible light emitted by a lamp or luminaire in all directions.',
    method: 'Integrating sphere or goniophotometer',
    conditions: ['Mount the product in its intended operating position', 'Allow the light output to stabilise', 'Record optical and electrical readings together'],
    applications: 'LED bulbs, tube lights, panels, street lights and flood lights',
    keywords: 'LM79 LM-79 lumen luminous flux brightness photometric',
  },
  {
    code: 'lm/W', title: 'Luminous efficacy', category: 'light', standard: 'ANSI/IES LM-79', unit: 'lm/W',
    text: 'Shows how much light the product produces for each watt of electrical power it consumes.',
    method: 'Total luminous flux divided by input power',
    conditions: ['Measure luminous flux and input power under the same conditions', 'Include the driver or control gear as required by the test setup'],
    applications: 'Energy-efficiency claims, product labels and tender comparisons',
    keywords: 'efficacy efficiency lumens per watt energy',
  },
  {
    code: 'cd', title: 'Light distribution and beam angle', category: 'light', standard: 'ANSI/IES LM-79', unit: 'cd',
    text: 'Maps luminous intensity in different directions to show where the light goes and how wide the beam is.',
    method: 'Type C goniophotometer',
    conditions: ['Measure intensity at multiple angles', 'Determine beam angle for directional products', 'Request IES or LDT files if needed for lighting design'],
    applications: 'Street lights, spotlights, high bays, flood lights and downlights',
    keywords: 'goniophotometer candela beam angle IES LDT distribution polar',
  },
  {
    code: 'CCT', title: 'Correlated colour temperature', category: 'colour', standard: 'ANSI/IES LM-79', unit: 'K',
    text: 'Describes whether white light appears warm, neutral or cool. Chromaticity coordinates and Duv describe the colour more precisely.',
    method: 'Spectroradiometer',
    conditions: ['Measure the spectrum after stabilisation', 'Test each colour setting required for tunable products', 'Compare results with the declared colour specification'],
    applications: 'Warm white, neutral white, cool white and tunable lighting',
    keywords: 'CCT Kelvin chromaticity Duv warm cool white ANSI C78.377',
  },
  {
    code: 'CRI', title: 'Colour rendering', category: 'colour', standard: 'ANSI/IES LM-79', unit: 'Ra',
    text: 'Describes how faithfully colours appear under the light. The general colour rendering index is usually reported as CRI or Ra.',
    method: 'Calculated from the measured spectrum',
    conditions: ['Report general colour rendering index', 'Include additional colour indices such as R9 when requested', 'Ask separately if you need an IES TM-30 assessment'],
    applications: 'Retail, office, residential and architectural lighting',
    keywords: 'CRI Ra R9 colour rendering color TM-30',
  },
  {
    code: 'SPD', title: 'Spectral power distribution', category: 'colour', standard: 'ANSI/IES LM-79', unit: 'nm',
    text: 'Shows the relative amount of light emitted across the visible spectrum and supports colour measurements.',
    method: 'Spectroradiometer',
    conditions: ['Record spectral data for the selected operating mode', 'Specify any additional spectral measurements before booking'],
    applications: 'Coloured lighting, horticultural lighting and products with special spectral requirements',
    keywords: 'spectrum spectral wavelength SPD horticulture',
  },
  {
    code: 'Watts', title: 'Electrical power and power quality', category: 'electrical', standard: 'ANSI/IES LM-79', unit: 'W',
    text: 'Measures the electrical input of the lighting product alongside its light output.',
    method: 'Electrical power analyser',
    conditions: ['Voltage, current, frequency and active power', 'Power factor and total harmonic distortion of current', 'Specify supply voltage and dimming settings'],
    applications: 'Integrated LED lamps, luminaires and lights with external drivers',
    keywords: 'power voltage current power factor THD harmonics electrical watts',
  },
];

export const defaultLightingTests: IpOtherTest[] = [
  {
    key: 'ip', title: 'Ingress protection (IP) testing', standard: 'IEC 60529, ISO 20653', category: 'ingress',
    text: 'Check how well a light keeps out dust and water, from indoor IP20 fittings to IP54, IP65, IP66, IP67, IP68 and IP69K products.',
    points: ['Dust and solid object protection', 'Dripping, splashing, water jets and immersion', 'High-pressure hot-water washdown'],
    keywords: 'IP20 IP44 IP54 IP65 IP66 IP67 IP68 IP69 IP69K waterproof dustproof ingress',
  },
  {
    key: 'safety', title: 'Luminaire safety testing', standard: 'IEC 60598-1 and applicable IEC 60598-2 parts', category: 'safety',
    text: 'Evaluate protection against electric shock, excessive temperature, fire and mechanical hazards for complete luminaires.',
    points: ['Insulation, earthing and wiring', 'Temperature rise and abnormal operation', 'Construction, markings and mechanical strength'],
    keywords: 'safety lighting IS 10322 IEC60598 luminaire',
  },
  {
    key: 'ik', title: 'IK impact testing, up to IK10', standard: 'IEC 62262', category: 'ingress',
    text: 'Check the resistance of a lighting enclosure to mechanical impact. IK10 corresponds to 20 joules, such as a 5 kg mass dropped from 400 mm.',
    points: ['IK ratings from IK00 to IK10', 'Street lights, public-area lights and industrial fittings'],
    keywords: 'IK10 IK08 IK07 impact hammer vandal',
  },
  {
    key: 'cispr', title: 'CISPR 15 lighting emissions', standard: 'CISPR 15, EN 55015', category: 'emc',
    text: 'Measure electromagnetic disturbances emitted by lighting equipment and its control gear.',
    points: ['Conducted emissions', 'Radiated emissions', 'Operation in the modes required by the standard'],
    keywords: 'CISPR CISPR15 EMI EMC emissions radio interference',
  },
  {
    key: 'lamp-safety', title: 'LED lamp safety testing', standard: 'IEC 62560', category: 'safety',
    text: 'Assess the safety of self-ballasted LED lamps for general lighting, including protection against shock and overheating.',
    points: ['Lamp cap and interchangeability', 'Insulation and temperature', 'Fault conditions'],
    keywords: 'LED bulb lamp safety IS 16102',
  },
  {
    key: 'driver', title: 'LED driver and module safety', standard: 'IEC 61347-1, IEC 61347-2-13, IEC 62031', category: 'safety',
    text: 'Evaluate the safety of LED drivers, control gear and LED modules used in lighting products.',
    points: ['Driver insulation and protection', 'Abnormal and fault conditions', 'LED module construction and temperature'],
    keywords: 'driver controlgear control gear module IS 15885',
  },
  {
    key: 'immunity', title: 'Lighting EMC immunity and surge', standard: 'IEC 61547, IEC 61000-4 series', category: 'emc',
    text: 'Check whether lighting continues to operate correctly when exposed to electromagnetic disturbances.',
    points: ['Electrostatic discharge', 'Surge and electrical fast transients', 'Radiated and conducted immunity'],
    keywords: 'EMC immunity surge ESD IEC61547',
  },
  {
    key: 'harmonics', title: 'Harmonics and power supply disturbances', standard: 'IEC 61000-3-2, IEC 61000-3-3', category: 'emc',
    text: 'Measure disturbances that lighting equipment feeds back into the electrical supply.',
    points: ['Harmonic current emissions', 'Voltage fluctuations and flicker'],
    keywords: 'harmonics power quality CISPR EMC',
  },
  {
    key: 'lm80', title: 'LED lumen maintenance', standard: 'ANSI/IES LM-80', category: 'lifetime',
    text: 'Measure how the light output and colour of LED packages, arrays or modules change over time at specified temperatures.',
    points: ['Applies to LED sources rather than complete luminaires', 'Review existing LED source data where available'],
    keywords: 'LM80 LM-80 lifetime lumen maintenance',
  },
  {
    key: 'tm21', title: 'Projected lumen maintenance', standard: 'IES TM-21', category: 'lifetime',
    text: 'Use LM-80 data to project the long-term lumen maintenance of LED light sources within the limits of the method.',
    points: ['Based on LM-80 measurements', 'Supports lifetime information for lighting products'],
    keywords: 'TM21 TM-21 L70 lifetime',
  },
  {
    key: 'performance', title: 'Lighting performance standards', standard: 'IEC 62722-2-1, IEC 62612', category: 'lifetime',
    text: 'Assess LED luminaires and self-ballasted LED lamps against product performance requirements.',
    points: ['Light output and electrical performance', 'Endurance and other tests required by the product standard'],
    keywords: 'performance IS 16103 IS 16104 endurance',
  },
  {
    key: 'photobio', title: 'Photobiological safety', standard: 'IEC 62471, IEC 62778', category: 'safety',
    text: 'Assess optical radiation hazards from lamps and lighting systems, including blue light hazards.',
    points: ['Optical radiation assessment', 'Risk group classification where applicable'],
    keywords: 'blue light photobiological UV optical safety',
  },
  {
    key: 'flicker', title: 'Light flicker and stroboscopic effects', standard: 'IEC 61547-1, IEEE 1789', category: 'lifetime',
    text: 'Evaluate changes in light output over time that can cause visible flicker or stroboscopic effects.',
    points: ['Flicker measurements at full output and when dimmed', 'PstLM and SVM where required'],
    keywords: 'flicker stroboscopic Pst SVM temporal light modulation',
  },
  {
    key: 'emergency', title: 'Emergency lighting testing', standard: 'IEC 60598-2-22', category: 'safety',
    text: 'Check the safety and operation of luminaires intended to provide lighting when the normal supply fails.',
    points: ['Changeover to emergency operation', 'Emergency duration and battery operation'],
    keywords: 'emergency exit battery backup',
  },
  {
    key: 'salt', title: 'Salt spray and corrosion testing', standard: 'ISO 9227, ASTM B117', category: 'environment',
    text: 'Assess corrosion resistance of lighting housings, coatings and fasteners for coastal or corrosive environments.',
    points: ['Neutral salt spray', 'Inspection of housings and finishes'],
    keywords: 'salt fog corrosion coastal marine',
  },
  {
    key: 'climate', title: 'Temperature and humidity testing', standard: 'IEC 60068-2 series', category: 'environment',
    text: 'Check lighting performance and durability under heat, cold, humidity and changing temperatures.',
    points: ['High and low temperature', 'Damp heat', 'Thermal cycling'],
    keywords: 'temperature humidity thermal shock climate',
  },
  {
    key: 'vibration', title: 'Vibration and mechanical shock', standard: 'IEC 60068-2-6, IEC 60068-2-27, IEC 60068-2-64', category: 'environment',
    text: 'Assess whether lights, mountings and internal connections withstand vibration and shock during transport or use.',
    points: ['Sinusoidal and random vibration', 'Mechanical shock'],
    keywords: 'vibration shock transport',
  },
  {
    key: 'uv', title: 'UV and weathering testing', standard: 'ISO 4892, IEC 60068-2-5', category: 'environment',
    text: 'Assess changes to outdoor lighting housings, lenses and finishes caused by sunlight and weathering.',
    points: ['UV exposure', 'Discolouration and material degradation'],
    keywords: 'UV sunlight weathering solar',
  },
  {
    key: 'jss', title: 'JSS 55555 environmental testing', standard: 'JSS 55555', category: 'environment',
    text: 'Arrange environmental tests for lighting equipment supplied to Indian defence specifications.',
    points: ['Tests and severity selected from the equipment specification', 'Climate, dust, rain, vibration and shock as specified'],
    keywords: 'JSS55555 JS55555 defence military',
  },
  {
    key: 'rohs', title: 'RoHS restricted substances', standard: 'IEC 62321, RoHS', category: 'environment',
    text: 'Determine whether materials and components in lighting products contain restricted substances above permitted limits.',
    points: ['Electronic components and circuit boards', 'Cables, housings and finishes'],
    keywords: 'RoHS REACH chemical',
  },
  {
    key: 'wireless', title: 'Smart and wireless lighting', standard: 'Applicable radio and EMC requirements', category: 'emc',
    text: 'Identify radio and EMC tests for connected lights using Wi-Fi, Bluetooth or other wireless technologies.',
    points: ['Confirm the wireless module and destination market', 'Coordinate applicable radio testing and approvals'],
    keywords: 'smart wireless wifi bluetooth WPC radio',
  },
];

export const defaultLightingProducts: LightingProduct[] = [
  {
    title: 'LED bulbs and tube lights', rating: 'Lumens',
    text: 'Measure light output, efficacy and colour, then check lamp safety and electromagnetic emissions.',
    tests: ['lamp-safety', 'cispr', 'harmonics', 'lm80'],
  },
  {
    title: 'Indoor panels and downlights', rating: 'CRI',
    text: 'For offices, homes and retail spaces where colour quality, comfort and safe installation matter.',
    tests: ['safety', 'driver', 'cispr', 'flicker'],
  },
  {
    title: 'Street lights and flood lights', rating: 'cd',
    text: 'For outdoor lighting exposed to rain, dust, sunlight and electrical surges. The distribution of light is important for road and area lighting.',
    tests: ['ip', 'safety', 'ik', 'cispr', 'immunity'],
  },
  {
    title: 'Industrial and high-bay lights', rating: 'lm/W',
    text: 'For factories and warehouses where efficiency, impact resistance and environmental durability are important.',
    tests: ['ip', 'ik', 'safety', 'cispr', 'vibration'],
  },
  {
    title: 'Coastal and washdown lights', rating: 'Lumens',
    text: 'For lights exposed to salt air or frequent cleaning. Confirm the required IP rating and corrosion test with your buyer.',
    tests: ['ip', 'salt', 'safety', 'climate'],
  },
  {
    title: 'Emergency and smart lights', rating: 'Watts',
    text: 'For connected lighting and lights that must operate during a power failure. Select the tests that apply to your product.',
    tests: ['emergency', 'wireless', 'driver', 'cispr'],
  },
];

export function isLm79Landing(path: string): boolean {
  const p = path.toLowerCase().replace(/^\/+|\/+$/g, '').replace(/^lp\//, '');
  return /^(lm-?79)(-lighting)?(-testing)?$/.test(p);
}

export function resolveLighting(settings: LightingSettings = {}) {
  const list = <T,>(v: T[] | undefined, fallback: T[]) => Array.isArray(v) && v.length ? v : fallback;
  return {
    ratings: list(settings.ratings, defaultLightingMeasurements).filter((r) => r?.code && r?.title),
    tests: list(settings.other_tests, defaultLightingTests).filter((t) => t?.title),
    environments: list(settings.environments, defaultLightingProducts).filter((v) => v?.title),
  };
}

export const lm79DefaultContent: LandingContent = {
  hero: {
    headline: 'LM-79 Lighting Testing for LED Lamps and Luminaires',
    subheadline: 'Find out how much light your product produces, how efficiently it uses power and how its light looks. Instacertify coordinates LM-79 and other lighting tests with independent partner laboratories.',
    points: [
      'Light performance: Lumens, efficacy, colour and beam distribution',
      'More lighting tests: Safety, IP, IK, CISPR and environmental testing',
      'One coordinated plan: Samples, partner laboratories and reports',
    ],
    cta: 'Get my lighting test quote',
    form_title: 'Get your LM-79 testing quote',
    form_subtitle: 'Tell us about your light and the tests you need. We’ll confirm the test scope and next steps.',
    product_placeholder: 'For example, 100 W LED street light',
  },
  intro: {
    heading: 'What is LM-79 testing?',
    text: 'ANSI/IES LM-79 is the approved method for measuring the optical and electrical performance of solid-state lighting products, including integrated LED lamps, LED luminaires and light engines.\n\nThe laboratory measures the product after it has stabilised under controlled conditions. The resulting report can support datasheets, buyer requirements and tenders. LM-79 measures performance; it does not by itself establish that a product is safe or determine its lifetime.',
    points: [
      'Complete LED lamps and luminaires',
      'Indoor, outdoor and industrial lighting',
      'Integrated lights and lights tested with their designated drivers',
      'Reports for buyers, tenders and product specifications',
    ],
  },
  steps: {
    heading: 'How we arrange your lighting tests',
    items: [
      { title: 'Share your product details', text: 'Send the model, datasheet, power rating and any requirements from your buyer or tender.' },
      { title: 'Confirm the test plan', text: 'We’ll confirm the standards, number of samples, operating modes and partner laboratory.' },
      { title: 'Prepare your samples', text: 'Send complete samples with the drivers, accessories and mounting instructions needed for testing.' },
      { title: 'Laboratory testing', text: 'The partner laboratory carries out the agreed measurements and other lighting tests.' },
      { title: 'Review the reports', text: 'We’ll share the reports and help you check that your product claims match the results.' },
    ],
  },
  checklist: {
    heading: 'Prepare your lights for testing',
    intro: 'Tick off what you already have. Contact us if you’re unsure how many samples to send.',
    groups: [{
      title: 'Your lighting test checklist',
      items: [
        'Product name, model number and datasheet',
        'Rated voltage, frequency, power and colour temperature',
        'Complete samples with the designated driver and accessories',
        'Mounting instructions and intended operating position',
        'Dimming, colour-changing or other operating modes to be tested',
        'Dimensions and weight of the product',
        'Buyer, tender or certification requirements',
        'Existing LM-80, safety or other test reports, if available',
      ],
    }],
  },
  benefits: {
    heading: 'How Instacertify helps with lighting tests',
    items: [
      { icon: 'science', title: 'Choose the right tests', text: 'We’ll match the tests to your lighting product, its installation and the requirements of your buyer.' },
      { icon: 'verified', title: 'Find a suitable laboratory', text: 'We’ll check the partner laboratory’s scope and whether it can accommodate your product.' },
      { icon: 'layers', title: 'Combine several tests', text: 'Coordinate photometric, safety, ingress protection, impact and EMC tests through one team.' },
      { icon: 'description', title: 'Understand your reports', text: 'We’ll help you review the results before you use them in datasheets or submissions.' },
    ],
  },
  related: {
    heading: 'Lights we arrange testing for',
    keywords: ['LED bulbs', 'LED tube lights', 'LED panel lights', 'Downlights', 'Street lights', 'Flood lights', 'High-bay lights', 'Spotlights', 'Garden lights', 'Emergency lights', 'Solar street lights', 'Smart lights'],
  },
  faqs: {
    heading: 'Questions about LM-79 and lighting tests',
    items: [
      { question: 'What is the difference between LM-79, LM-80 and TM-21?', answer: 'LM-79 measures the optical and electrical performance of complete solid-state lighting products. LM-80 measures lumen maintenance of LED packages, arrays and modules over time. TM-21 uses LM-80 data to project long-term lumen maintenance.' },
      { question: 'Does LM-79 apply to all types of lights?', answer: 'LM-79 covers solid-state lighting products such as LED and OLED lamps and luminaires. For conventional lamps or components outside its scope, tell us about your product and we’ll help identify a suitable test method.' },
      { question: 'When do I need an integrating sphere or a goniophotometer?', answer: 'An integrating sphere measures total light output and colour, usually for lamps and smaller luminaires. A goniophotometer measures how light is distributed in different directions and is useful when you need beam angles or lighting design files.' },
      { question: 'How many samples should I send?', answer: 'The number depends on the product, the tests selected and the laboratory’s requirements. Safety, ingress protection and impact tests may require separate samples. We’ll confirm the quantity before you send anything.' },
      { question: 'Can I combine LM-79 with safety, IP, IK and CISPR tests?', answer: 'Yes. Select the tests on this page and send one enquiry. We’ll coordinate the test plan and suitable partner laboratories.' },
      { question: 'Does an LM-79 report certify my light?', answer: 'No. An LM-79 report records measured performance. Safety certification, registration or other approvals may require additional tests and assessments depending on the product and market.' },
      { question: 'What does LM-79 testing cost?', answer: 'The cost depends on the size and type of light, the operating modes and the measurements you need. Share your product details and we’ll send you an itemised quote.' },
    ],
  },
  closing: {
    heading: 'Tell us which lights you need to test',
    text: 'Send your product details and selected tests. We’ll help you confirm the requirements and arrange testing with a suitable partner laboratory.',
  },
};
