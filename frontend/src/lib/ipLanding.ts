export interface IpRating {
  code: string;
  title: string;
  category: string;
  standard: string;
  solids: string;
  water: string;
  conditions?: string[];
  applications?: string;
  note?: string;
  keywords?: string;
}

export interface IpOtherTest {
  key?: string;
  title: string;
  standard: string;
  category: string;
  text: string;
  points?: string[];
  keywords?: string;
}

export interface IpEnvironment {
  title: string;
  text?: string;
  rating: string;
  tests?: string[];
}

export interface IpLandingSettings {
  ratings_heading?: string;
  ratings_intro?: string;
  ratings?: IpRating[];
  other_heading?: string;
  other_intro?: string;
  other_tests?: IpOtherTest[];
  environments_heading?: string;
  environments?: IpEnvironment[];
  hide_environments?: boolean;
  hide_chart?: boolean;
  hide_other?: boolean;
}

export const ipRatingCategories: Record<string, string> = {
  indoor: 'Indoor & sheltered',
  outdoor: 'Rain, dust & water jets',
  immersion: 'Immersion',
  washdown: 'Hot washdown & vehicles',
};

export const ipTestCategories: Record<string, string> = {
  ingress: 'Ingress & impact',
  climate: 'Climate & corrosion',
  mechanical: 'Vibration & mechanical',
  defence: 'Defence & automotive',
  emc: 'EMI/EMC',
  safety: 'Safety & lighting',
};

const IEC = 'IEC 60529';
const dust5 = 'Dust protected: some dust may enter, but not enough to interfere with safe operation.';
const dust6 = 'Dust-tight: no dust enters the enclosure.';

export const defaultIpRatings: IpRating[] = [
  {
    code: 'IP20', title: 'Protection for dry indoor equipment', category: 'indoor', standard: IEC,
    solids: 'Prevents access with a finger and keeps out solid objects 12.5 mm and larger.',
    water: 'No protection against water.',
    conditions: ['Test finger and 12.5 mm object probe', 'No water test'],
    applications: 'Indoor control panels, LED drivers, power supplies and electrical cabinets',
    note: 'Use IP20 equipment in a dry location or inside a further protective enclosure.',
    keywords: 'finger touch indoor dry',
  },
  {
    code: 'IP21', title: 'Protection against vertical dripping water', category: 'indoor', standard: IEC,
    solids: 'Keeps out fingers and solid objects 12.5 mm and larger.',
    water: 'Vertically falling drops of water have no harmful effect.',
    conditions: ['Drip box', '1 mm of water per minute', '10 minutes'],
    applications: 'Indoor electrical equipment exposed to condensation',
    keywords: 'drip condensation IPX1',
  },
  {
    code: 'IP22', title: 'Dripping water on tilted equipment', category: 'indoor', standard: IEC,
    solids: 'Keeps out fingers and solid objects 12.5 mm and larger.',
    water: 'Protects against dripping water when the enclosure is tilted up to 15°.',
    conditions: ['Drip box', '3 mm of water per minute', 'Four tilted positions, 2.5 minutes each'],
    applications: 'Indoor appliances, instruments and electrical enclosures',
    keywords: 'drip tilt IPX2',
  },
  {
    code: 'IP33', title: 'Protection against tools and spraying water', category: 'indoor', standard: IEC,
    solids: 'Keeps out tools, thick wires and solid objects 2.5 mm and larger.',
    water: 'Protects against water sprayed up to 60° on either side of vertical.',
    conditions: ['2.5 mm probe', 'Oscillating tube or spray nozzle', '10 minutes with the oscillating tube'],
    applications: 'Indoor and sheltered motors, fans and electrical equipment',
    keywords: 'spray rain IPX3',
  },
  {
    code: 'IP44', title: 'Protection against small objects and splashes', category: 'indoor', standard: IEC,
    solids: 'Keeps out most wires, screws and solid objects 1 mm and larger.',
    water: 'Protects against water splashing from any direction.',
    conditions: ['1 mm wire probe', 'Splash test from all practical directions', '10 minutes with the oscillating tube'],
    applications: 'Bathroom lights, sockets, garden lights and sheltered equipment',
    keywords: 'splash bathroom IPX4',
  },
  {
    code: 'IP54', title: 'Dust and splash protection', category: 'indoor', standard: IEC,
    solids: dust5, water: 'Protects against water splashing from any direction.',
    conditions: ['Talc dust chamber, up to 8 hours depending on the enclosure', 'Splash test from all practical directions'],
    applications: 'Factory control boxes, indoor industrial lights, sensors and covered outdoor equipment',
    keywords: 'dust splash industrial IP5X IPX4',
  },
  {
    code: 'IP55', title: 'Dust protection and water jets', category: 'outdoor', standard: IEC,
    solids: dust5, water: 'Protects against water jets from any direction.',
    conditions: ['Talc dust chamber', '6.3 mm nozzle at 12.5 litres per minute', '2.5–3 m away, at least 3 minutes'],
    applications: 'Motors, machinery, industrial enclosures and outdoor equipment',
    keywords: 'dust jet hose',
  },
  {
    code: 'IP65', title: 'Dust-tight protection and water jets', category: 'outdoor', standard: IEC,
    solids: dust6, water: 'Protects against water jets from any direction.',
    conditions: ['Talc dust chamber with no dust ingress permitted', '6.3 mm nozzle at 12.5 litres per minute', '2.5–3 m away, at least 3 minutes'],
    applications: 'Street lights, flood lights, junction boxes, EV chargers and solar equipment',
    keywords: 'outdoor rain dust tight waterproof hose IP6X IPX5',
  },
  {
    code: 'IP66', title: 'Dust-tight protection and powerful water jets', category: 'outdoor', standard: IEC,
    solids: dust6, water: 'Protects against powerful water jets from any direction.',
    conditions: ['Talc dust chamber', '12.5 mm nozzle at 100 litres per minute', '2.5–3 m away, at least 3 minutes'],
    applications: 'Exposed outdoor enclosures, marine equipment and equipment cleaned with a hose',
    keywords: 'powerful jet heavy rain marine IPX6',
  },
  {
    code: 'IP67', title: 'Dust-tight protection and temporary immersion', category: 'immersion', standard: IEC,
    solids: dust6, water: 'Protects against temporary immersion in water.',
    conditions: ['Talc dust chamber', 'Immersion tank for 30 minutes', 'Typically 1 m to the bottom of a small enclosure; 15 cm above the top for taller enclosures'],
    applications: 'Portable electronics, connectors, battery packs and outdoor sensors',
    note: 'IP67 does not automatically cover water jets. Ask for a dual rating such as IP65/IP67 if both apply.',
    keywords: 'immersion submersible waterproof IPX7',
  },
  {
    code: 'IP68', title: 'Dust-tight protection and continuous immersion', category: 'immersion', standard: IEC,
    solids: dust6, water: 'Protects during continuous immersion under conditions agreed with the manufacturer.',
    conditions: ['Talc dust chamber', 'Depth and duration agreed before testing', 'Conditions more severe than IPX7'],
    applications: 'Underwater lights, pumps, buried equipment and submersible sensors',
    note: 'State the tested depth and duration when you publish an IP68 rating.',
    keywords: 'underwater submerged continuous immersion IPX8',
  },
  {
    code: 'IP69', title: 'High-pressure, high-temperature water jets', category: 'washdown', standard: IEC,
    solids: dust6, water: 'Protects against close-range, high-pressure and high-temperature water jets.',
    conditions: ['Water at about 80 °C', 'High pressure, approximately 80–100 bar', 'Small enclosures: 30 seconds at each of four spray angles'],
    applications: 'Food processing equipment, pharmaceutical equipment and industrial machinery',
    keywords: 'washdown hot water cleaning IPX9',
  },
  {
    code: 'IP69K', title: 'High-pressure washdown for vehicles and equipment', category: 'washdown', standard: 'ISO 20653',
    solids: dust6, water: 'Protects against high-pressure, high-temperature cleaning jets.',
    conditions: ['Water at about 80 °C', '80–100 bar, 14–16 litres per minute', 'Nozzle 100–150 mm from the sample'],
    applications: 'Commercial vehicles, agricultural machinery, cameras and washdown equipment',
    note: 'IP69K is commonly specified for vehicles. ISO 20653 also uses markings such as IP6K9K. Confirm the exact standard and marking required by your buyer.',
    keywords: 'IPX9K IP6K9K DIN 40050-9 steam jet automotive washdown',
  },
  {
    code: 'IP6K9K', title: 'Automotive dust-tight and washdown protection', category: 'washdown', standard: 'ISO 20653',
    solids: 'Dust-tight enclosure tested for road vehicle applications.',
    water: 'Protects against high-pressure and steam-jet cleaning.',
    conditions: ['Automotive dust test', 'Hot, high-pressure water jets', 'Vehicle-specific test conditions under ISO 20653'],
    applications: 'Vehicle lighting, electronic control units, EV components and automotive sensors',
    keywords: 'automotive IP4K IP6K IPX4K IPX6K IPX9K vehicle',
  },
];

export const ipSolidChart = [
  ['0', 'No protection', 'No test required'],
  ['1', 'Objects 50 mm and larger', '50 mm sphere; protection against the back of the hand'],
  ['2', 'Objects 12.5 mm and larger', '12.5 mm sphere and jointed test finger'],
  ['3', 'Objects 2.5 mm and larger', '2.5 mm rod; tools and thick wires'],
  ['4', 'Objects 1 mm and larger', '1 mm wire; most wires and small screws'],
  ['5', 'Dust protected', 'Talc dust chamber; limited ingress permitted'],
  ['6', 'Dust-tight', 'Talc dust chamber; no dust ingress permitted'],
];

export const ipWaterChart = [
  ['0', 'No protection', 'No test required'],
  ['1', 'Vertical dripping water', 'Drip box, 10 minutes'],
  ['2', 'Dripping water, tilted up to 15°', 'Four tilted positions, 2.5 minutes each'],
  ['3', 'Spraying water', 'Spray up to 60° from vertical'],
  ['4', 'Splashing water', 'Splashes from any direction'],
  ['5', 'Water jets', '6.3 mm nozzle, 12.5 L/min'],
  ['6', 'Powerful water jets', '12.5 mm nozzle, 100 L/min'],
  ['7', 'Temporary immersion', 'Immersion for 30 minutes'],
  ['8', 'Continuous immersion', 'Depth and duration agreed with the manufacturer'],
  ['9', 'High-pressure, hot water jets', 'Close-range jets at about 80 °C'],
];

export const defaultIpOtherTests: IpOtherTest[] = [
  {
    key: 'ip', title: 'Ingress protection (IP) testing', standard: 'IEC 60529, ISO 20653', category: 'ingress',
    text: 'Check how well an enclosure keeps out solid objects, dust and water, from indoor IP20 equipment to IP68 immersion and IP69K washdown.',
    points: ['Dust and solid object tests', 'Drip, spray, jet and immersion tests'],
    keywords: 'waterproof dustproof IP20 IP54 IP65 IP67 IP68 IP69K',
  },
  {
    key: 'ik', title: 'IK impact testing, up to IK10', standard: 'IEC 62262', category: 'ingress',
    text: 'Measure how well an enclosure resists external mechanical impacts. IK10 corresponds to an impact energy of 20 joules, for example a 5 kg mass dropped from 400 mm.',
    points: ['IK00 to IK10', 'Street lights, public displays, EV chargers and control panels'],
    keywords: 'IK10 IK08 IK07 impact vandal hammer',
  },
  {
    key: 'jss', title: 'JSS 55555 environmental testing', standard: 'JSS 55555', category: 'defence',
    text: 'Environmental test methods for Indian defence electronic and electrical equipment. The equipment specification determines the tests, severity and acceptance criteria.',
    points: ['Temperature, damp heat, dust and driving rain', 'Salt fog, vibration, shock and mould growth'],
    keywords: 'JS55555 JSS55555 defence military joint services',
  },
  {
    key: 'salt', title: 'Salt spray and corrosion testing', standard: 'ISO 9227, ASTM B117, IEC 60068-2-11', category: 'climate',
    text: 'Assess the corrosion resistance of metals, coatings and finished products exposed to salty air or coastal conditions.',
    points: ['Neutral salt spray', 'Acetic acid and copper-accelerated salt spray', 'Cyclic corrosion testing where specified'],
    keywords: 'salt fog saline corrosion coastal marine NSS AASS CASS',
  },
  {
    key: 'emc', title: 'EMI/EMC testing', standard: 'CISPR 11, CISPR 15, CISPR 32, IEC 61000 series', category: 'emc',
    text: 'Check the electromagnetic interference a product emits and whether it continues to work when exposed to interference from other equipment.',
    points: ['Conducted and radiated emissions', 'ESD, surge, harmonics and flicker', 'Electromagnetic immunity'],
    keywords: 'EMI EMC electromagnetic compatibility interference',
  },
  {
    key: 'safety', title: 'Electrical safety testing', standard: 'IEC 62368-1', category: 'safety',
    text: 'Evaluate electrical, thermal, mechanical and fire hazards in audio, video, information and communication technology equipment.',
    points: ['Electric shock and insulation', 'Temperature rise and abnormal operation', 'Energy sources and safeguards'],
    keywords: 'safety IEC62368 electrical IT electronics',
  },
  {
    key: 'lm79', title: 'LM-79 lighting performance testing', standard: 'ANSI/IES LM-79', category: 'safety',
    text: 'Measure the electrical and photometric performance of LED lamps, luminaires and other solid-state lighting products.',
    points: ['Luminous flux and efficacy', 'Colour temperature and colour rendering', 'Power, voltage and light distribution'],
    keywords: 'LM79 LM-79 photometric LED lighting',
  },
  {
    key: 'temperature', title: 'High and low temperature testing', standard: 'IEC 60068-2-1, IEC 60068-2-2', category: 'climate',
    text: 'Check whether a product operates or survives storage in hot and cold conditions.',
    points: ['Dry heat', 'Cold testing', 'Operating and storage conditions'],
    keywords: 'heat cold thermal climatic',
  },
  {
    key: 'humidity', title: 'Humidity and damp heat testing', standard: 'IEC 60068-2-30, IEC 60068-2-78', category: 'climate',
    text: 'Assess the effects of prolonged or changing humidity, including condensation and moisture absorption.',
    points: ['Steady-state damp heat', 'Cyclic damp heat'],
    keywords: 'moisture damp condensation humidity',
  },
  {
    key: 'thermal', title: 'Thermal shock and temperature cycling', standard: 'IEC 60068-2-14', category: 'climate',
    text: 'Expose products to changes in temperature to find weaknesses in seals, joints, components and materials.',
    points: ['Gradual temperature changes', 'Rapid temperature changes'],
    keywords: 'thermal cycling shock',
  },
  {
    key: 'uv', title: 'UV, solar radiation and weathering', standard: 'IEC 60068-2-5, ISO 4892', category: 'climate',
    text: 'Assess fading, cracking and other changes caused by sunlight and outdoor weathering.',
    points: ['Solar radiation', 'UV exposure', 'Accelerated weathering'],
    keywords: 'sunlight UV weathering ageing',
  },
  {
    key: 'vibration', title: 'Vibration testing', standard: 'IEC 60068-2-6, IEC 60068-2-64', category: 'mechanical',
    text: 'Reproduce vibration during transport and use to check mountings, connections and internal components.',
    points: ['Sinusoidal vibration', 'Random vibration'],
    keywords: 'vibration transport resonance',
  },
  {
    key: 'shock', title: 'Mechanical shock and drop testing', standard: 'IEC 60068-2-27, IEC 60068-2-31', category: 'mechanical',
    text: 'Check how products withstand sudden shocks, drops and rough handling.',
    points: ['Mechanical shock', 'Free fall and handling tests'],
    keywords: 'drop shock fall transport',
  },
  {
    key: 'altitude', title: 'Altitude and low air pressure testing', standard: 'IEC 60068-2-13', category: 'climate',
    text: 'Assess equipment intended for high-altitude locations or exposed to low pressure during air transport.',
    points: ['Low air pressure', 'Operation and storage at altitude'],
    keywords: 'altitude pressure',
  },
  {
    key: 'mould', title: 'Mould growth testing', standard: 'IEC 60068-2-10', category: 'climate',
    text: 'Assess whether materials and equipment support fungal growth in warm, humid conditions.',
    points: ['Fungal exposure', 'Inspection after exposure'],
    keywords: 'fungus mould mold tropical',
  },
  {
    key: 'mil', title: 'MIL-STD-810 environmental testing', standard: 'MIL-STD-810', category: 'defence',
    text: 'Environmental tests tailored to the conditions equipment will meet during its service life.',
    points: ['Rain, sand and dust', 'Temperature, humidity and altitude', 'Shock and vibration'],
    keywords: 'military defence rugged',
  },
  {
    key: 'automotive', title: 'Automotive environmental testing', standard: 'ISO 16750, ISO 20653', category: 'defence',
    text: 'Assess electrical and electronic equipment for road vehicles against environmental, mechanical and electrical loads.',
    points: ['Climatic and mechanical loads', 'Electrical loads', 'Chemical loads'],
    keywords: 'vehicle automotive EV',
  },
  {
    key: 'lighting-safety', title: 'Luminaire and appliance safety', standard: 'IEC 60598, IEC 60335 series', category: 'safety',
    text: 'Evaluate the safety of lighting products and household or similar electrical appliances against the applicable product standard.',
    points: ['Luminaires', 'Household appliances', 'Insulation, earthing and heating'],
    keywords: 'luminaire appliance safety',
  },
  {
    key: 'led-life', title: 'LED lifetime and photobiological safety', standard: 'IES LM-80, TM-21, IEC 62471', category: 'safety',
    text: 'Assess how LED light sources maintain their output over time and evaluate optical radiation hazards from lamps and lighting systems.',
    points: ['LM-80 lumen maintenance', 'TM-21 lifetime projection', 'Photobiological safety'],
    keywords: 'LM80 TM21 blue light LED',
  },
  {
    key: 'battery', title: 'Battery safety testing', standard: 'IEC 62133, UN 38.3', category: 'safety',
    text: 'Assess portable battery safety and the transport tests required for lithium cells and batteries.',
    points: ['Electrical and mechanical abuse tests', 'Lithium battery transport testing'],
    keywords: 'battery lithium UN38.3',
  },
  {
    key: 'rohs', title: 'Restricted substances testing', standard: 'IEC 62321, RoHS', category: 'safety',
    text: 'Determine whether electrical and electronic products contain restricted substances above permitted limits.',
    points: ['Lead, mercury, cadmium and other restricted substances', 'Material and component testing'],
    keywords: 'RoHS chemical REACH',
  },
];

export const defaultIpEnvironments: IpEnvironment[] = [
  {
    title: 'Dry indoor room', rating: 'IP20',
    text: 'For equipment installed indoors, away from water and heavy dust.',
    tests: ['safety', 'emc', 'lm79'],
  },
  {
    title: 'Factory or sheltered area', rating: 'IP54',
    text: 'For workshops and covered locations with dust and occasional splashes.',
    tests: ['ik', 'vibration', 'emc'],
  },
  {
    title: 'Open outdoor location', rating: 'IP65',
    text: 'For street lights, chargers and enclosures exposed to dust, rain and sunlight.',
    tests: ['ik', 'uv', 'temperature', 'lm79'],
  },
  {
    title: 'Coastal or marine area', rating: 'IP66',
    text: 'For equipment exposed to salty air, strong winds and powerful water jets.',
    tests: ['salt', 'humidity', 'uv', 'ik'],
  },
  {
    title: 'Underwater or flood-prone area', rating: 'IP68',
    text: 'For equipment that may remain underwater. Agree the depth and duration before testing.',
    tests: ['humidity', 'thermal', 'emc'],
  },
  {
    title: 'Food plant or washdown area', rating: 'IP69K',
    text: 'For equipment cleaned at close range with hot, high-pressure water.',
    tests: ['salt', 'thermal', 'ik'],
  },
  {
    title: 'Vehicle or defence equipment', rating: 'IP6K9K',
    text: 'For equipment exposed to road conditions or demanding field environments. Choose tests from the applicable specification.',
    tests: ['jss', 'automotive', 'vibration', 'emc'],
  },
];

export function isIpLanding(path: string): boolean {
  const p = path.toLowerCase().replace(/^\/+|\/+$/g, '').replace(/^lp\//, '');
  return p.includes('ingress-protection');
}

export function ipVisual(code: string): string {
  const c = code.toUpperCase().replace(/\s+/g, '');
  const m = c.match(/^IP([0-6X])K?([0-9X])K?/);
  if (!m) return 'none';
  const w = m[2];
  if (w === '1' || w === '2') return 'drip';
  if (w === '3' || w === '4') return 'splash';
  if (w === '5' || w === '6') return 'jet';
  if (w === '7' || w === '8') return 'immersion';
  if (w === '9') return 'wash';
  return 'dry';
}

export function resolveIpLanding(settings: IpLandingSettings = {}) {
  const list = <T,>(v: T[] | undefined, fallback: T[]) => Array.isArray(v) && v.length ? v : fallback;
  return {
    ratings: list(settings.ratings, defaultIpRatings).filter((r) => r?.code && r?.title),
    tests: list(settings.other_tests, defaultIpOtherTests).filter((t) => t?.title),
    environments: list(settings.environments, defaultIpEnvironments).filter((v) => v?.title),
  };
}
