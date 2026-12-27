export const lmpcLandingPaths = ['lmpc-certificate', 'lp/lmpc-certificate'];

export const lmpcRoles = {
  importer: {
    label: 'Importer',
    title: 'LMPC registration for importers',
    description: 'You bring pre-packaged goods into India for sale, distribution or delivery.',
    route: 'Importer registration under Rule 27',
    authority: 'We’ll prepare your importer application and confirm the appropriate Legal Metrology authority before filing.',
    note: 'Complete your registration before your consignment arrives, and check that imported packs show the Indian importer’s details and country of origin.',
    documents: [
      'IEC (Import Export Code) certificate',
      'GST registration certificate',
      'PAN of the entity and the authorised signatory',
      'Incorporation, partnership or proprietorship proof',
      'Address proof of the registered premises',
      'List of products to be imported, with pack sizes',
      'Sample label or pack artwork',
      'Authorisation letter and ID of the signatory',
    ],
  },
  manufacturer: {
    label: 'Manufacturer',
    title: 'LMPC registration for manufacturers',
    description: 'You manufacture and pre-pack your own products for sale in India.',
    route: 'Manufacturer registration under Rule 27',
    authority: 'We’ll prepare your manufacturer application and confirm the appropriate Legal Metrology authority before filing.',
    note: 'List all the commodities you pack and check the declarations for each pack size before printing your labels.',
    documents: [
      'GST registration certificate',
      'PAN of the entity and the authorised signatory',
      'Incorporation, partnership or proprietorship proof',
      'Proof of the manufacturing premises',
      'Factory or trade licence, or Udyam registration, where applicable',
      'List of commodities packed, with net quantities',
      'Sample label for each product',
      'Authorisation letter and ID of the signatory',
    ],
  },
  packer: {
    label: 'Packer or private label',
    title: 'LMPC registration for packers and brands',
    description: 'You pack, re-pack or sell products under your own brand, including goods made by another manufacturer.',
    route: 'Packer registration under Rule 27',
    authority: 'We’ll confirm which business needs to register and the appropriate Legal Metrology authority before filing.',
    note: 'Tell us who manufactures the product and who packs it. The label should identify the relevant manufacturer and packer.',
    documents: [
      'GST registration certificate',
      'PAN of the entity and the authorised signatory',
      'Incorporation, partnership or proprietorship proof',
      'Proof of the packing premises',
      'Factory or trade licence, or Udyam registration, where applicable',
      'List of commodities packed, with net quantities',
      'Sample label for each product',
      'Authorisation letter and ID of the signatory',
    ],
  },
  unsure: {
    label: 'Seller or not sure',
    title: 'Let’s find out which registration you need',
    description: 'You sell packaged products online or through stores, or you’re unsure whether your business needs to register.',
    route: 'Applicability review',
    authority: 'A retailer selling goods already packed or imported by another registered business may not need its own Rule 27 registration.',
    note: 'Tell us who imports, manufactures and packs your products. We’ll help identify the responsible business and check the label requirements.',
    documents: [
      'Business registration details',
      'List of products and pack sizes',
      'Sample label or pack artwork',
      'Details of the manufacturer, packer or importer',
    ],
  },
};

export const lmpcProducts = {
  food: { label: 'Food and beverages', note: 'Food products may also need FSSAI labelling, such as the FSSAI licence number and other food-specific information.' },
  cosmetics: { label: 'Cosmetics and personal care', note: 'Cosmetics may also need declarations under the Cosmetics Rules, including product-specific licence and ingredient information.' },
  electronics: { label: 'Electronics and accessories', note: 'Include the model or dimensions where relevant, and check whether the product needs separate approvals such as BIS registration.' },
  toys: { label: 'Toys and household goods', note: 'Check each pack size and any combination packs. Toys and some household products may also have separate product safety requirements.' },
  chemicals: { label: 'Chemicals and cleaning products', note: 'Hazardous products may need additional safety information alongside the Legal Metrology declarations.' },
  fashion: { label: 'Clothing and accessories', note: 'For packaged garments and accessories, include relevant dimensions or sizes and check the declarations for each retail pack.' },
  other: { label: 'Other packaged products', note: 'Share your product list and pack sizes. We’ll check which declarations apply and whether any exemption is relevant.' },
};

export const lmpcLabels = [
  { id: 'business', title: 'Manufacturer, packer or importer', imported: 'Imported by: Example Imports, New Delhi, India', domestic: 'Manufactured and packed by: Example Foods, Noida, India', text: 'Show the name and address of the manufacturer. If a different business packs the product, include the packer’s details too. Imported packages must show the importer’s name and address.' },
  { id: 'generic', title: 'Common or generic product name', imported: 'Product: Roasted almonds', domestic: 'Product: Roasted almonds', text: 'Use the common or generic name of the commodity so buyers can identify what is inside the package. A brand name alone may not be enough.' },
  { id: 'quantity', title: 'Net quantity', imported: 'Net quantity: 200 g', domestic: 'Net quantity: 200 g', text: 'Declare the net quantity in standard units of weight, measure or number, such as g, kg, ml, l or pieces.' },
  { id: 'date', title: 'Month and year', imported: 'Month and year of import: 12/2026', domestic: 'Packed: 12/2026', text: 'Show the month and year of manufacture, pre-packing or import, as applicable to the product.' },
  { id: 'mrp', title: 'Maximum retail price', imported: 'MRP: ₹200 (inclusive of all taxes)', domestic: 'MRP: ₹200 (inclusive of all taxes)', text: 'Declare the maximum retail price in Indian rupees and make clear that it includes all taxes.' },
  { id: 'unit', title: 'Unit sale price', imported: 'Unit sale price: ₹1.00 per g', domestic: 'Unit sale price: ₹1.00 per g', text: 'Show the price per standard unit, such as per gram, kilogram, millilitre or piece. Some exceptions apply, including when the retail price equals the unit sale price and for certain combination or group packages.' },
  { id: 'origin', title: 'Country of origin', imported: 'Country of origin: Australia', domestic: 'Country of origin: India', text: 'Imported products must state the country of origin, manufacture or assembly. Make sure this information is also available on online product listings.' },
  { id: 'care', title: 'Consumer care details', imported: 'Consumer care: care@example.com', domestic: 'Consumer care: care@example.com', text: 'Provide the name, address, telephone number or email address of the person or office that consumers can contact with complaints.' },
];
