export const msdsLandingPaths = [
  'msds-certification',
  'lp/msds-authoring',
  'lp/msds-for-amazon',
  'lp/msds-for-export',
  'msds-authoring',
  'msds-for-amazon',
  'msds-for-export',
];

export const sdsSections = [
  { title: 'Identification', text: 'Product name and grade, recommended uses, supplier details and emergency contact.' },
  { title: 'Hazard identification', text: 'Hazard classification, signal word, pictograms, hazard statements and precautionary statements.' },
  { title: 'Composition and ingredients', text: 'Chemical identity, relevant ingredients, CAS numbers and concentration ranges.' },
  { title: 'First-aid measures', text: 'What to do after inhalation, skin or eye contact, or swallowing, and when to seek medical help.' },
  { title: 'Fire-fighting measures', text: 'Suitable extinguishing media, hazards arising from the product and protection for firefighters.' },
  { title: 'Accidental release measures', text: 'Personal precautions, environmental protection, containment and clean-up after a spill.' },
  { title: 'Handling and storage', text: 'Safe handling, storage conditions and incompatible materials.' },
  { title: 'Exposure controls and personal protection', text: 'Occupational exposure limits, engineering controls and personal protective equipment.' },
  { title: 'Physical and chemical properties', text: 'Appearance, pH, flash point and other available physical and chemical properties.' },
  { title: 'Stability and reactivity', text: 'Chemical stability, conditions to avoid, incompatible materials and hazardous decomposition products.' },
  { title: 'Toxicological information', text: 'Routes of exposure, symptoms and acute or long-term health effects.' },
  { title: 'Ecological information', text: 'Available information on ecotoxicity, persistence, bioaccumulation and mobility.' },
  { title: 'Disposal considerations', text: 'Guidance on disposing of the product and its packaging in line with local requirements.' },
  { title: 'Transport information', text: 'UN number, proper shipping name, transport hazard class and packing group, where applicable.' },
  { title: 'Regulatory information', text: 'Safety, health and environmental regulations relevant to the product and destination.' },
  { title: 'Other information', text: 'Revision details, abbreviations and references used to prepare the document.' },
];

export const msdsProducts = {
  chemicals: { label: 'Chemicals and industrial raw materials', note: 'Share the ingredients, CAS numbers and concentrations, or the safety data sheets for your raw materials.' },
  paints: { label: 'Paints, coatings and adhesives', note: 'Include the formulation and any available flash point or physical property data.' },
  cleaning: { label: 'Cleaning products and disinfectants', note: 'Include active ingredients, concentrations and available pH information.' },
  lubricants: { label: 'Lubricants, oils and greases', note: 'Include the product grade, base oils, additives and supplier safety data sheets.' },
  batteries: { label: 'Batteries and battery-powered products', note: 'Tell us the battery chemistry and model. For lithium batteries, share any UN 38.3 test summary you have.' },
  cosmetics: { label: 'Cosmetics, fragrances and aerosols', note: 'Include the ingredients and packaging type. Tell us if the product is supplied under pressure.' },
  agro: { label: 'Pesticides and agricultural products', note: 'Include active ingredients, concentrations and any registration details for the destination.' },
  other: { label: 'Other products, including incense and minerals', note: 'Tell us what the product is made of and how it is used. We’ll help you identify the information needed.' },
};

export const msdsMarkets = {
  india: { label: 'India', standard: 'UN GHS and applicable Indian requirements', note: 'We’ll prepare the SDS for use in India, taking into account applicable Indian chemical safety requirements.' },
  eu: { label: 'European Union', standard: 'EU REACH and CLP', note: 'We’ll use EU CLP classification and the REACH Annex II format. Tell us which EU languages you need and share any REACH registration or supplier information.' },
  uk: { label: 'United Kingdom', standard: 'UK REACH and GB CLP', note: 'Great Britain has its own UK REACH and GB CLP requirements. We’ll check the requirements for your destination.' },
  us: { label: 'United States', standard: 'OSHA Hazard Communication Standard', note: 'We’ll prepare the SDS for the US OSHA Hazard Communication Standard, which adopts GHS for US workplaces.' },
  gcc: { label: 'GCC and Middle East', standard: 'Destination-country GHS requirements', note: 'Tell us the specific country. We’ll confirm its GHS requirements and whether you need an Arabic version.' },
  china: { label: 'China', standard: 'Chinese SDS requirements', note: 'We’ll check the applicable Chinese SDS requirements and confirm whether a Chinese-language version is needed.' },
  canada: { label: 'Canada', standard: 'WHMIS', note: 'We’ll check Canadian WHMIS requirements, including the need for English and French.' },
  other: { label: 'Another country or multiple markets', standard: 'UN GHS and destination-country requirements', note: 'Tell our team which countries you supply. Each country may adopt GHS differently, so we’ll confirm the formats and languages needed.' },
  unsure: { label: 'Not sure yet', standard: 'UN GHS', note: 'Our team will help you identify the requirements once you know where the product will be supplied.' },
};
