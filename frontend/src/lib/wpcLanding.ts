export const wpcLandingPaths = ['wpc-certification', 'lp/wpc-certification'];

export const wpcDevices = {
  audio: { label: 'Headphones & speakers', short: 'Audio', radios: ['bluetooth'], note: 'We’ll check the Bluetooth or Wi-Fi module and match the RF test report to your audio product’s model number.', related: ['BIS CRS, where applicable', 'LMPC for retail packaging'] },
  router: { label: 'Routers & networking', short: 'Networking', radios: ['wifi'], note: 'Routers often use several frequency bands. We’ll check that your reports cover every band and the transmit power of each one.', related: ['BIS CRS, where applicable', 'TEC / MTCTE, where applicable'] },
  wearable: { label: 'Smartwatches & wearables', short: 'Wearables', radios: ['bluetooth', 'nfc'], note: 'Wearables can combine Bluetooth, NFC and other radios. We’ll review all wireless functions before preparing your declaration.', related: ['BIS CRS, where applicable', 'TEC / MTCTE for cellular models'] },
  iot: { label: 'Smart home & IoT', short: 'Smart home', radios: ['wifi', 'zigbee'], note: 'We’ll check each wireless module and whether an existing ETA can be used for your finished product.', related: ['BIS CRS, where applicable', 'LMPC for retail packaging'] },
  computing: { label: 'Laptops, phones & accessories', short: 'Computing', radios: ['wifi', 'bluetooth'], note: 'For devices with several radios, we’ll collect the reports for every RF module and check that the model details match.', related: ['BIS CRS, where applicable', 'TEC / MTCTE, where applicable'] },
  module: { label: 'Wireless modules & RFID', short: 'RF modules', radios: ['zigbee', 'rfid'], note: 'An ETA can cover an RF module. We’ll check the module specifications and how it will be integrated into your finished products.', related: ['BIS CRS for the finished product, where applicable'] },
  drone: { label: 'Drones & specialist equipment', short: 'Specialist', radios: ['wifi'], note: 'Drones and some specialist equipment need an individual assessment. We’ll check the applicable WPC route and any separate import requirements.', related: ['DGFT import requirements', 'Other product-specific approvals'] },
  other: { label: 'Another wireless product', short: 'Other device', radios: [], note: 'Send us the product name and datasheet. We’ll identify the wireless technologies and confirm which RF tests and GSR numbers apply.', related: ['Other approvals confirmed after reviewing your product'] },
};

export const wpcProducts: { name: string; device: keyof typeof wpcDevices; radios: string[]; keywords: string }[] = [
  { name: 'Bluetooth headphones', device: 'audio', radios: ['bluetooth'], keywords: 'headphones headphone headset earbuds earphones earpods audio' },
  { name: 'Bluetooth speaker', device: 'audio', radios: ['bluetooth'], keywords: 'speakers speaker soundbar audio music' },
  { name: 'Wi-Fi router', device: 'router', radios: ['wifi'], keywords: 'router routers networking modem access point wifi mesh extender' },
  { name: '4G / 5G router', device: 'router', radios: ['wifi', 'cellular'], keywords: 'cellular router mobile hotspot mifi 4g 5g lte modem' },
  { name: 'Smartwatch', device: 'wearable', radios: ['bluetooth', 'nfc'], keywords: 'smartwatch smartwatches watch watches wearable wearables fitness band tracker' },
  { name: 'Smart home device', device: 'iot', radios: ['wifi', 'zigbee'], keywords: 'smart home iot bulb plug switch sensor camera cctv light lighting lock' },
  { name: 'Laptop', device: 'computing', radios: ['wifi', 'bluetooth'], keywords: 'laptop laptops computer computers notebook tablet tablets computing pc' },
  { name: 'Mobile phone', device: 'computing', radios: ['wifi', 'bluetooth', 'nfc', 'cellular'], keywords: 'phone phones mobile smartphone smartphones cellular 4g 5g' },
  { name: 'Wireless keyboard or mouse', device: 'computing', radios: ['bluetooth'], keywords: 'keyboard mouse accessory accessories printer remote controller' },
  { name: 'Wireless RF module', device: 'module', radios: ['wifi', 'bluetooth'], keywords: 'module modules rf pcb chip' },
  { name: 'RFID device', device: 'module', radios: ['rfid'], keywords: 'rfid reader tag tags nfc' },
  { name: 'Drone', device: 'drone', radios: ['wifi'], keywords: 'drone drones uav quadcopter specialist' },
  { name: 'Walkie-talkie or satellite device', device: 'drone', radios: ['licensed'], keywords: 'walkie talkie satellite radio radar gps licensed' },
];

export const wpcRadios = {
  bluetooth: { label: 'Bluetooth', band: 'Typically 2.4 GHz' },
  wifi: { label: 'Wi-Fi', band: 'Typically 2.4 GHz, 5 GHz or 6 GHz' },
  nfc: { label: 'NFC', band: 'Typically 13.56 MHz' },
  zigbee: { label: 'Zigbee / Thread', band: 'Typically 2.4 GHz' },
  rfid: { label: 'RFID', band: 'Depends on the RFID system' },
  cellular: { label: '4G / 5G cellular', band: 'Mobile network frequencies' },
  licensed: { label: 'Licensed radio / satellite', band: 'Requires an individual frequency check' },
};

export const wpcApplicants = {
  importer: { label: 'Indian importer', text: 'We’ll prepare the declaration for your imported models and check the documents you need before shipment.' },
  manufacturer: { label: 'Indian manufacturer', text: 'If you manufacture in India, we’ll check whether your wireless module already has an ETA and whether your finished product needs a separate declaration.' },
  foreign: { label: 'Foreign manufacturer', text: 'We’ll help you work with an Indian importer or authorised Indian representative and prepare the manufacturer’s authorisation.' },
  seller: { label: 'Brand owner or seller', text: 'We’ll check whether your supplier’s existing ETA covers your product or whether a new declaration is needed.' },
};

export const wpcBlockers = [
  {
    id: 'report', label: 'I don’t have an RF test report', title: 'We’ll arrange the right RF testing',
    text: 'You can start your WPC enquiry with a product datasheet. We’ll identify the RF standards for your product and coordinate testing through independent accredited partner laboratories.',
    points: ['Identify the RF standards and GSR numbers for your product', 'Check whether an existing FCC, CE or other RF report can be used', 'Coordinate any additional RF testing needed for India'],
    action: 'Help me arrange RF testing',
  },
  {
    id: 'review', label: 'I want my RF report reviewed', title: 'We’ll check your RF report and GSR numbers',
    text: 'Send us your RF test report and product details. We’ll check the laboratory’s accreditation and match the results to the GSR numbers for your declaration.',
    points: ['Verify the laboratory’s accreditation and RF test scope', 'Compare the reported results with Indian frequency and power limits', 'Confirm the GSR numbers before your one-time declaration'],
    action: 'Review my RF report',
  },
  {
    id: 'foreign', label: 'My company is outside India', title: 'We’ll help you prepare your declaration from abroad',
    text: 'Tell us where your product is manufactured and who will import it. We’ll explain the Indian representative requirements and help prepare the authorisation documents.',
    points: ['Confirm who will make the ETA declaration', 'Prepare the manufacturer authorisation for review', 'Coordinate documents between your team and your Indian partner'],
    action: 'Help my company enter India',
  },
  {
    id: 'unsure', label: 'I don’t know which GSR applies', title: 'We’ll find the right requirements for your device',
    text: 'Share your product details, even if you don’t know its frequencies. We’ll review the wireless functions and explain the WPC requirements in plain language.',
    points: ['Identify the applicable ETA or licensing route', 'Check whether an existing ETA covers your product', 'List any separate approvals, such as BIS or TEC'],
    action: 'Find the requirements for my product',
  },
  {
    id: 'query', label: 'My declaration has a query', title: 'We’ll help you resolve the issue',
    text: 'Send us the details of the query or tell us what happened. We’ll compare your application, test reports and product information to identify what needs correcting.',
    points: ['Review the query and the documents already submitted', 'Identify missing information or mismatched model details', 'Prepare corrections and help with the response'],
    action: 'Get help with my declaration',
  },
  {
    id: 'urgent', label: 'My shipment or launch is approaching', title: 'We’ll prioritise preparing your declaration',
    text: 'Tell us your target date. We’ll check what you already have and prepare the documentation while any necessary testing is underway.',
    points: ['Start with the documents and reports available today', 'Prepare testing and documentation in parallel', 'Give you a clear list of the remaining actions'],
    action: 'Discuss my launch deadline',
  },
  {
    id: 'multiple', label: 'I have several models to declare', title: 'We’ll organise your products into one plan',
    text: 'Share your model list and wireless module details. We’ll check which products can use an existing approval and which need their own declaration.',
    points: ['Group models by product and wireless module', 'Identify reports that may support more than one model', 'Manage the declarations through one point of contact'],
    action: 'Plan WPC for multiple models',
  },
];
