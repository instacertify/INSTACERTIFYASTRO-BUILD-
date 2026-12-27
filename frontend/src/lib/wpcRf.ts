import type { wpcRadios } from './wpcLanding';

type Radio = keyof typeof wpcRadios;
export type WpcBand = {
  label: string;
  band: string;
  gsr: string;
  date: string;
  standard: string;
  note: string;
  radio: Radio | '';
  special?: boolean;
};

export const wpcBands: Record<string, WpcBand> = {
  b24: {
    label: 'Bluetooth, Wi-Fi, Zigbee and Thread',
    band: '2400–2483.5 MHz',
    gsr: 'GSR 45(E)',
    date: '28 January 2005',
    standard: 'EN 300 328',
    note: 'Check transmitter power, radiated power, bandwidth and antenna details. Some short-range devices in this band fall under GSR 1047(E).',
    radio: 'bluetooth',
  },
  b5: {
    label: '5 GHz Wi-Fi',
    band: '5150–5350 MHz, 5470–5725 MHz, 5725–5875 MHz',
    gsr: 'GSR 1048(E)',
    date: '18 October 2018',
    standard: 'EN 301 893 or EN 302 502',
    note: 'Check each enabled 5 GHz range and the indoor or outdoor conditions for that range.',
    radio: 'wifi',
  },
  b6: {
    label: '6 GHz Wi-Fi',
    band: '5925–6425 MHz',
    gsr: 'GSR 47(E)',
    date: '20 January 2026',
    standard: 'EN 303 687',
    note: 'Check power spectral density and restrictions on use. Frequencies outside 5925–6425 MHz are outside this exemption.',
    radio: 'wifi',
  },
  nfc: {
    label: 'NFC and 13.56 MHz RFID',
    band: '13.553–13.567 MHz',
    gsr: 'GSR 884(E)',
    date: '4 November 2010',
    standard: 'EN 300 330',
    note: 'Check magnetic field strength and whether the device is intended for indoor use.',
    radio: 'nfc',
  },
  uhf: {
    label: 'UHF RFID and short-range devices',
    band: '865–868 MHz',
    gsr: 'GSR 853(E)',
    date: '10 December 2021',
    standard: 'EN 300 220',
    note: 'RFID equipment may also be covered by GSR 564(E) for 865–867 MHz. We’ll confirm which notification fits your device.',
    radio: 'rfid',
  },
  lf: {
    label: 'Low-frequency RFID',
    band: '50–200 kHz',
    gsr: 'GSR 90(E)',
    date: '10 February 2009',
    standard: 'EN 300 330',
    note: 'For RFID operating at 9–50 kHz, check GSR 83(E).',
    radio: 'rfid',
  },
  b433: {
    label: '433 MHz remotes and sensors',
    band: '433.05–434.79 MHz',
    gsr: 'GSR 347(E)',
    date: '9 May 2022',
    standard: 'EN 300 220',
    note: 'Check the output power and operating conditions for your short-range device.',
    radio: '',
  },
  srd: {
    label: 'Other low-power short-range devices',
    band: 'Several notified short-range bands',
    gsr: 'GSR 1047(E)',
    date: '18 October 2018',
    standard: 'EN 300 440 or EN 300 220',
    note: 'Check the specific device category and the amendment GSR 271(E), dated 9 May 2024.',
    radio: '',
  },
  uwb: {
    label: 'Ultra-wideband devices',
    band: 'Notified ultra-wideband frequencies',
    gsr: 'GSR 1046(E)',
    date: '18 October 2018',
    standard: 'EN 302 065 series',
    note: 'Check the type of ultra-wideband device and the limits for its intended use.',
    radio: '',
  },
  cellular: {
    label: '4G and 5G cellular',
    band: 'Mobile network frequencies',
    gsr: 'Confirm separately',
    date: '',
    standard: 'EN 301 908 series',
    note: 'Cellular bands are assigned to mobile network operators. We’ll check the cellular report and the requirements for your device separately.',
    radio: 'cellular',
    special: true,
  },
  licensed: {
    label: 'Licensed radio and satellite',
    band: 'Depends on the equipment',
    gsr: 'Licence check needed',
    date: '',
    standard: 'Depends on the radio equipment',
    note: 'We’ll check whether this equipment needs a WPC licence or another approval.',
    radio: 'licensed',
    special: true,
  },
};

export const wpcReportChecks = [
  { id: 'lab', title: 'Accredited laboratory', text: 'The report comes from a NABL-accredited laboratory in India or an ISO/IEC 17025 accredited foreign laboratory recognised through ILAC MRA.' },
  { id: 'scope', title: 'Accreditation covers the RF tests', text: 'The laboratory’s accreditation was valid when the product was tested and covers the RF standards and frequencies used.' },
  { id: 'standard', title: 'Suitable RF test standard', text: 'Each radio was tested to an appropriate RF standard, such as EN 300 328 for 2.4 GHz Wi-Fi and Bluetooth or EN 301 893 for 5 GHz Wi-Fi.' },
  { id: 'model', title: 'Matching make and model', text: 'The make, model number, wireless module and antenna in the report match the product you will declare.' },
  { id: 'complete', title: 'Every wireless function covered', text: 'You have complete, unaltered RF reports for every transmitter and every frequency band enabled on the product.' },
  { id: 'limits', title: 'Results meet the declared GSR', text: 'Frequency range, output power, radiated power and bandwidth are within the limits and conditions of each GSR number in your declaration.' },
];

export function bandsForRadio(radio: string, device: string): string[] {
  switch (radio) {
    case 'bluetooth':
    case 'zigbee':
      return ['b24'];
    case 'wifi':
      return ['router', 'computing', 'drone'].includes(device) ? ['b24', 'b5'] : ['b24'];
    case 'nfc':
      return ['nfc'];
    case 'rfid':
      return ['uhf'];
    case 'cellular':
      return ['cellular'];
    case 'licensed':
      return ['licensed'];
    default:
      return [];
  }
}
