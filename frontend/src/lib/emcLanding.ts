export type EmcTest = {
  id: string;
  title: string;
  group: 'Emissions' | 'Immunity' | 'Power quality' | 'Specialist';
  standard: string;
  description: string;
  keywords: string;
};

export const emcTests: EmcTest[] = [
  { id: 're', title: 'Radiated emission', group: 'Emissions', standard: 'CISPR 11, CISPR 32, CISPR 15', description: 'Measures electromagnetic interference transmitted through the air by your product.', keywords: 'emi radiated emissions electromagnetic interference' },
  { id: 'ce', title: 'Conducted emission', group: 'Emissions', standard: 'CISPR 11, CISPR 14-1, CISPR 32', description: 'Measures unwanted disturbances carried along power, signal and communication cables.', keywords: 'emi conducted emissions lisn' },
  { id: 'esd', title: 'Electrostatic discharge (ESD)', group: 'Immunity', standard: 'IEC 61000-4-2', description: 'Checks how your product responds to static electricity discharged onto it or nearby surfaces.', keywords: 'esd static electrostatic' },
  { id: 'rs', title: 'Radiated RF immunity', group: 'Immunity', standard: 'IEC 61000-4-3', description: 'Checks whether your product keeps working when exposed to radio-frequency fields.', keywords: 'radiated susceptibility rf immunity' },
  { id: 'cs', title: 'Conducted RF immunity', group: 'Immunity', standard: 'IEC 61000-4-6', description: 'Checks resistance to radio-frequency disturbances entering through connected cables.', keywords: 'conducted susceptibility rf' },
  { id: 'eft', title: 'Electrical fast transient (EFT / burst)', group: 'Immunity', standard: 'IEC 61000-4-4', description: 'Applies rapid electrical disturbances similar to those caused by switching.', keywords: 'eft burst transient' },
  { id: 'surge', title: 'Surge immunity', group: 'Immunity', standard: 'IEC 61000-4-5', description: 'Evaluates resistance to surges caused by switching events or indirect lightning.', keywords: 'surge lightning' },
  { id: 'magnetic', title: 'Power frequency magnetic field', group: 'Immunity', standard: 'IEC 61000-4-8', description: 'Checks product performance near magnetic fields from power lines, transformers and equipment.', keywords: 'magnetic field' },
  { id: 'dips', title: 'Voltage dips and interruptions', group: 'Immunity', standard: 'IEC 61000-4-11, IEC 61000-4-34', description: 'Evaluates how your product behaves when its AC power supply drops or is interrupted.', keywords: 'voltage dip interruption' },
  { id: 'harmonics', title: 'Harmonic current emission', group: 'Power quality', standard: 'IEC 61000-3-2, IEC 61000-3-12', description: 'Measures harmonic currents drawn from the mains supply. The standard depends on the equipment and its input current.', keywords: 'harmonics harmonic power quality' },
  { id: 'flicker', title: 'Voltage fluctuation and flicker', group: 'Power quality', standard: 'IEC 61000-3-3, IEC 61000-3-11', description: 'Measures supply-voltage fluctuations caused by changes in the current your product draws.', keywords: 'flicker fliker voltage fluctuation power quality' },
  { id: 'pulse', title: 'Pulse magnetic field', group: 'Immunity', standard: 'IEC 61000-4-9', description: 'Checks immunity to short magnetic-field pulses, where the product or installation standard requires it.', keywords: 'pulse magnetic' },
  { id: 'interharmonics', title: 'Harmonics and interharmonics immunity', group: 'Power quality', standard: 'IEC 61000-4-13', description: 'Checks immunity to distorted AC power containing harmonics and interharmonics.', keywords: 'harmonics interharmonics' },
  { id: 'fluctuation', title: 'Voltage fluctuation immunity', group: 'Immunity', standard: 'IEC 61000-4-14', description: 'Checks whether equipment continues to operate during variations in the supply voltage.', keywords: 'voltage fluctuation' },
  { id: 'ripple', title: 'DC power supply ripple', group: 'Immunity', standard: 'IEC 61000-4-17', description: 'Checks immunity to ripple voltage on DC power inputs.', keywords: 'dc ripple' },
  { id: 'wireless', title: 'Wireless and radio testing', group: 'Specialist', standard: 'ETSI EN 301 489, ETSI EN 300 328, TEC requirements', description: 'Covers EMC and applicable radio parameters for Wi-Fi, Bluetooth, cellular and other wireless devices.', keywords: 'wireless wifi wi-fi bluetooth telecom radio tec mtcte wpc' },
  { id: 'shielding', title: 'Shielding effectiveness', group: 'Specialist', standard: 'IEEE 299, IEEE 299.1, MIL-STD-188-125', description: 'Measures how effectively shielded rooms, MRI rooms, chambers and enclosures reduce electromagnetic fields.', keywords: 'shielding mri onsite enclosure' },
  { id: 'safety', title: 'Electrical product safety', group: 'Specialist', standard: 'IEC 62368-1, IEC 60601-1 or other product safety standards', description: 'A separate assessment covering electrical safety, which can be coordinated alongside your EMC tests.', keywords: 'safety medical' },
];

export type EmcProduct = {
  id: string;
  short: string;
  label: string;
  examples: string;
  standards: string[];
  note: string;
  keywords: string;
  specialist?: { title: string; standard: string; description: string }[];
};

export const emcProducts: EmcProduct[] = [
  {
    id: 'medical', short: 'Medical devices', label: 'Medical devices and medical electrical equipment',
    examples: 'Patient monitors, ECG machines, ultrasound systems, infusion pumps, ventilators and diagnostic equipment',
    standards: ['IEC 60601-1-2', 'EN 60601-1-2'],
    note: 'The test plan considers the intended healthcare environment, essential performance and how the device will be monitored during testing. Electrical safety to IEC 60601-1 is assessed separately.',
    keywords: 'medical device devices medical equipment hospital healthcare ecg patient monitor ventilator ultrasound infusion diagnostic mri',
  },
  {
    id: 'multimedia', short: 'IT and electronics', label: 'IT, audio, video and multimedia equipment',
    examples: 'Computers, laptops, monitors, televisions, printers and consumer electronics',
    standards: ['CISPR 32', 'CISPR 35', 'EN 55032', 'EN 55035', 'IS 18112'],
    note: 'CISPR 32 covers emissions and CISPR 35 covers immunity. If your specification refers to the older CISPR 22 or EN 55022, we can check which current standard applies.',
    keywords: 'it computer laptop monitor tv television multimedia audio video electronics consumer cispr 22 en 55022',
  },
  {
    id: 'lighting', short: 'LED and lighting', label: 'LED lighting and luminaires',
    examples: 'LED lamps, LED drivers, street lights, panels and other luminaires',
    standards: ['CISPR 15', 'EN 55015', 'IEC 61547', 'IEC 61000-3-2', 'IEC 61000-3-3'],
    note: 'Lighting EMC testing covers emissions and immunity. Mains-powered lamps and drivers may also need harmonic current and flicker testing.',
    keywords: 'led lighting light lamp lamps luminaire driver streetlight',
  },
  {
    id: 'household', short: 'Home appliances', label: 'Household appliances and power tools',
    examples: 'Mixers, washing machines, refrigerators, motor-operated appliances and power tools',
    standards: ['CISPR 14-1', 'CISPR 14-2', 'EN 55014-1', 'EN 55014-2'],
    note: 'Tell us about motors, heating elements and operating modes so the laboratory can run the appliance under representative conditions.',
    keywords: 'household home appliance appliances tools power tools mixer washing machine refrigerator',
  },
  {
    id: 'industrial', short: 'Industrial equipment', label: 'Industrial, scientific and laboratory equipment',
    examples: 'Industrial machinery, laboratory instruments, measurement equipment and control systems',
    standards: ['CISPR 11', 'EN 55011', 'IEC 61326-1', 'IEC 61000-6-2', 'IEC 61000-6-4'],
    note: 'The applicable limits depend on the equipment and whether it will be used in an industrial, commercial or residential environment.',
    keywords: 'industrial machinery machine factory scientific laboratory instrument measurement control ism',
  },
  {
    id: 'telecom', short: 'Telecom and wireless', label: 'Telecom, wireless and IoT devices',
    examples: 'Routers, Wi-Fi and Bluetooth devices, cellular modules, IoT sensors and radio equipment',
    standards: ['ETSI EN 301 489-1', 'ETSI EN 301 489-17', 'ETSI EN 301 489-3', 'ETSI EN 301 489-52', 'ETSI EN 300 328', 'ETSI EN 300 220', 'ETSI EN 300 330', 'ETSI EN 301 893', 'ETSI EN 301 908', 'TEC EMC requirements'],
    note: 'Wireless products may need EMC testing together with radio tests such as output power, occupied bandwidth and transmitter emissions. For Indian telecom approvals, we check whether a TEC-designated laboratory is required.',
    keywords: 'telecom telecommunication wireless wifi wi-fi bluetooth router iot radio cellular 5g gsm mobile tec mtcte wpc etsi',
  },
  {
    id: 'automotive', short: 'Automotive and EV', label: 'Automotive electronics and vehicles',
    examples: 'Electronic control units, sensors, vehicle electronics, automotive components and complete vehicles',
    standards: ['CISPR 25', 'CISPR 12', 'AIS 004', 'ECE R10', 'ISO 11451-2', 'ISO 11451-4', 'ISO 11452-2', 'ISO 11452-4', 'ISO 10605'],
    note: 'Automotive testing differs for components and complete vehicles. Share the vehicle or customer specification and any OEM test requirements.',
    keywords: 'automotive automobile vehicle vehicles car ecu ev automotive electronics ais',
    specialist: [
      { title: 'Automotive emissions', standard: 'CISPR 25 / CISPR 12', description: 'Emission testing for vehicle components or complete vehicles, as applicable.' },
      { title: 'Automotive radiated immunity', standard: 'ISO 11452-2, ISO 11452-4 / ISO 11451-2, ISO 11451-4', description: 'Immunity methods for automotive components and vehicles.' },
      { title: 'Automotive ESD', standard: 'ISO 10605', description: 'Electrostatic discharge testing for vehicle electronic modules.' },
      { title: 'Vehicle or component EMC approval tests', standard: 'AIS 004 / ECE R10', description: 'Tests selected against the applicable vehicle, component or approval requirement.' },
    ],
  },
  {
    id: 'ev', short: 'EV chargers', label: 'EV charging equipment',
    examples: 'AC and DC electric vehicle chargers and charging stations',
    standards: ['IEC 61851-21-2', 'CISPR 11', 'IEC 61000 series'],
    note: 'Share the charger rating, input and output connections, and communication interfaces. We will confirm the charging-specific test requirements.',
    keywords: 'ev charger chargers charging electric vehicle station',
  },
  {
    id: 'power', short: 'Power supplies and UPS', label: 'Power supplies, UPS and inverters',
    examples: 'SMPS, adapters, chargers, uninterruptible power supplies and inverters',
    standards: ['CISPR 11', 'CISPR 32', 'IEC 62040-2', 'IEC 61000-3-2', 'IEC 61000-3-3'],
    note: 'The standard depends on the intended use of the power supply. Tell us its input and output ratings and the equipment it powers.',
    keywords: 'power supply supplies ups inverter smps adapter adaptor charger solar',
  },
  {
    id: 'railway', short: 'Railway equipment', label: 'Railway and rolling stock equipment',
    examples: 'Rolling stock electronics, signalling equipment, railway telecommunications and fixed power installations',
    standards: ['EN 50121-3-1', 'EN 50121-3-2', 'EN 50121-4', 'EN 50121-5', 'EN 50155', 'IEC 60571', 'IEC 62236-3-1', 'IEC 62236-3-2', 'IEC 62236-4', 'IEC 62236-5', 'RDSO specifications'],
    note: 'Send the railway tender or RDSO specification so we can match the required tests and report format.',
    keywords: 'railway rail rolling stock signalling signaling rdso train metro',
  },
  {
    id: 'defence', short: 'Defence and aerospace', label: 'Defence, military and aerospace equipment',
    examples: 'Defence electronics, military systems, avionics and airborne equipment',
    standards: ['MIL-STD-461', 'MIL-STD-464', 'RTCA DO-160', 'MIL-HDBK-704'],
    note: 'Defence and aerospace tests follow the revision, test levels and tailoring stated in your contract or specification.',
    keywords: 'defence defense military mil aerospace avionics aircraft do-160 do160',
    specialist: [
      { title: 'Conducted and radiated emissions', standard: 'MIL-STD-461 CE / RE; RTCA DO-160 Section 21', description: 'Emission tests selected from the applicable defence or aerospace specification.' },
      { title: 'Conducted and radiated susceptibility', standard: 'MIL-STD-461 CS / RS; RTCA DO-160 Section 20', description: 'Susceptibility testing, including bulk current injection where specified.' },
      { title: 'Electrostatic discharge', standard: 'RTCA DO-160 Section 25', description: 'ESD testing for airborne equipment where required.' },
      { title: 'Power supply tests', standard: 'RTCA DO-160 Sections 16 and 18; MIL-HDBK-704', description: 'Power input tests selected according to the equipment specification.' },
    ],
  },
  {
    id: 'control', short: 'Meters and relays', label: 'Energy meters, relays and protection equipment',
    examples: 'Smart meters, energy meters, protection relays and utility control equipment',
    standards: ['IEC 62052-11', 'IEC 60255-26', 'IEC 61326-1'],
    note: 'For utility and tender supplies, share the tender clauses and any additional test levels.',
    keywords: 'meter meters smart meter relay relays protection utility',
  },
  {
    id: 'shielding', short: 'Shielded rooms', label: 'Shielded rooms, MRI rooms and enclosures',
    examples: 'Shielded rooms, MRI rooms, anechoic chambers and test enclosures',
    standards: ['IEEE 299', 'IEEE 299.1', 'MIL-STD-188-125', 'IEC 61000-5-7', 'EN 50147-1'],
    note: 'Partner laboratories can carry out onsite shielding effectiveness measurements according to an agreed test plan.',
    keywords: 'shielding shielded mri room chamber enclosure onsite',
    specialist: [
      { title: 'Shielding effectiveness', standard: 'IEEE 299, IEEE 299.1 or specified standard', description: 'Onsite or enclosure measurements over the frequency range agreed in the test plan.' },
    ],
  },
  {
    id: 'generic', short: 'Other products', label: 'Other electrical and electronic products',
    examples: 'Products without a specific EMC product standard, or products you need help classifying',
    standards: ['IEC 61000-6-1', 'IEC 61000-6-2', 'IEC 61000-6-3', 'IEC 61000-6-4'],
    note: 'Generic EMC standards may apply when no product-specific standard covers the equipment. We first check for a product-specific standard.',
    keywords: 'other generic electrical electronic residential commercial',
  },
];

export const emcMarkets: Record<string, { label: string; note: string }> = {
  india: { label: 'India', note: 'For India, we check the applicable Indian Standards and any TEC, WPC, automotive, tender or buyer requirements.' },
  eu: { label: 'European Union (CE)', note: 'For the European Union, we plan testing around the applicable EN standards for the EMC Directive, or the Radio Equipment Directive for radio equipment. Medical devices follow their applicable medical requirements.' },
  uk: { label: 'United Kingdom (UKCA)', note: 'For the United Kingdom, we check the applicable UK requirements and the report needed for your technical file.' },
  us: { label: 'United States (FCC)', note: 'For the United States, we check applicable FCC emission requirements, such as FCC Part 15, along with any product-specific requirements.' },
  multiple: { label: 'Multiple markets', note: 'We compare the requirements of each market and combine tests where possible to reduce repeated testing.' },
  unsure: { label: 'Not sure yet', note: 'Our team will help you identify the requirements for your intended market.' },
};
