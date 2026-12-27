
const CLAIMS: [RegExp, string][] = [
  [/IAF-accredited bodies only\s*[—–-]\s*100% verifiable online/gi, 'IAF-accredited certification bodies — certificates can be checked online'],
  [/We offer the best costing in the market and deliver on time\./gi, 'We provide an itemised quotation and agree the timeline before testing begins.'],
  [/We aim to offer the best costing in the market for your required tests\./gi, 'We provide an itemised quotation for your required tests.'],
  [/Best costing in the market/gi, 'Clear, itemised quotations'],
  [/Submit your checklist files and pack artwork\. We review everything the same day and audit your labels against Rule 6\./gi, 'Submit your checklist files and pack artwork. We review your documents and check your labels against Rule 6.'],
  [/Reply in 30 mins!/gi, 'Contact our team for guidance.'],
  [/filed right first time/gi, 'with documents checked before filing'],
  [/handle the filing so it’s right first time/gi, 'check your documents before filing'],
  [/We file it correctly, first time\./gi, 'We check your documents before filing.'],
  [/IMEIs registered on the DoT portal, correctly first time\./gi, 'IMEIs registered on the DoT portal after checking the device details.'],
  [/fully compliant for supply orders/gi, 'prepared for supply orders'],
  [/100% compliance guaranteed/gi, 'Documents checked before filing'],
];

export function cleanLandingClaims(value: string): string {
  let out = value;
  for (const [pattern, replacement] of CLAIMS) out = out.replace(pattern, replacement);
  return out;
}
