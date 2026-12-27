import type { UnChemistry } from './un38Landing';

export const un38Shipments = [
  { id: 'alone', title: 'Batteries or cells on their own', short: 'Shipped on its own' },
  { id: 'packed', title: 'Packed with equipment', short: 'Packed with equipment' },
  { id: 'contained', title: 'Installed inside equipment', short: 'Installed inside equipment' },
  { id: 'powerbank', title: 'Power bank', short: 'Power bank' },
];

export const un38Modes = [
  { id: 'air', title: 'Air freight' },
  { id: 'sea', title: 'Sea freight' },
  { id: 'road', title: 'Road or rail' },
];

const entries = {
  ion: { name: 'Lithium ion', alone: 'UN 3480', equipment: 'UN 3481', pi: ['965', '966', '967'] },
  metal: { name: 'Lithium metal', alone: 'UN 3090', equipment: 'UN 3091', pi: ['968', '969', '970'] },
  sodium: { name: 'Sodium ion', alone: 'UN 3551', equipment: 'UN 3552', pi: ['976', '977', '978'] },
};

export function un38Classification(chemistry: UnChemistry, shipment: string) {
  const e = entries[chemistry];
  const index = shipment === 'packed' ? 1 : shipment === 'contained' ? 2 : 0;
  const suffix = index === 1 ? ' packed with equipment' : index === 2 ? ' contained in equipment' : '';
  return {
    key: `${chemistry}-${shipment}`,
    un: index === 0 ? e.alone : e.equipment,
    name: `${e.name} batteries${chemistry === 'sodium' ? ' with organic electrolyte' : ''}${suffix}`,
    pi: `PI ${e.pi[index]}`,
  };
}

export function un38AirNote(chemistry: UnChemistry, shipment: string): string {
  if (shipment === 'alone' || shipment === 'powerbank') {
    if (chemistry === 'metal') return 'Standalone lithium metal batteries are generally forbidden as cargo on passenger aircraft. Check cargo aircraft and carrier requirements.';
    return 'Standalone batteries are generally forbidden as cargo on passenger aircraft. For air cargo, the state of charge must generally be 30% or less unless the required approvals are obtained.';
  }
  if (shipment === 'packed') {
    if (chemistry === 'ion') return 'From 2026, lithium-ion batteries packed with equipment must generally be offered for air transport at 30% state of charge or less. Check the exceptions for small cells and batteries and any required approvals.';
    if (chemistry === 'sodium') return 'A reduced state of charge is recommended for sodium-ion batteries packed with equipment. Confirm the current requirements with your carrier.';
    return 'Protect spare batteries from short circuits and keep them in packaging that meets the requirements for batteries packed with equipment.';
  }
  if (chemistry === 'metal') return 'Secure the battery inside the equipment and protect the equipment against accidental activation and damage.';
  return 'For batteries installed inside equipment, a reduced state of charge is generally recommended. Secure the battery and protect the equipment against accidental activation.';
}
