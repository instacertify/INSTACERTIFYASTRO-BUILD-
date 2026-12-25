/** Repair generated standard snippets that were cut mid-sentence, then keep Google's ~160 character window. */
export function tidyMetaDescription(raw: string): string {
  let description = raw.trim().replace(/\.\s+See(?:…|\.\.\.)?$/, '.');
  const generated = /\.\s+See the (?:yearly fee|test standard)\b/;
  if (generated.test(description) && (description.length > 160 || !/how to apply\.?$/i.test(description.replace(/…$/, '').trim()))) {
    description = description.replace(/\.\s+See the (?:yearly fee|test standard)[\s\S]*$/, '.');
  }
  if (description.length > 160) description = description.slice(0, 157).replace(/\s+\S*$/, '') + '…';
  return description;
}
