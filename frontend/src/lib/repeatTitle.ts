function normalize(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function words(value: string): Set<string> {
  return new Set(normalize(value).split(' ').filter((word) => word.length > 2));
}

/** True when a kicker is the same wording as the page title. */
export function sameTitle(kicker?: string | null, ...titles: Array<string | null | undefined>): boolean {
  if (!kicker?.trim()) return false;
  const label = normalize(kicker);
  if (!label) return false;
  return titles.some((title) => {
    if (!title?.trim()) return false;
    const heading = normalize(title);
    return Boolean(heading) && (label === heading || label.includes(heading) || heading.includes(label));
  });
}

/** True when a hero kicker restates the page title, headline, or breadcrumb. */
export function repeatsTitle(kicker?: string | null, ...titles: Array<string | null | undefined>): boolean {
  if (!kicker?.trim()) return false;
  const label = normalize(kicker);
  const kickerWords = words(kicker);
  if (!label) return false;

  for (const title of titles) {
    if (!title?.trim()) continue;
    const heading = normalize(title);
    if (!heading) continue;
    if (label === heading || label.includes(heading) || heading.includes(label)) return true;

    const headingWords = words(title);
    if (!kickerWords.size || !headingWords.size) continue;
    let shared = 0;
    for (const word of kickerWords) if (headingWords.has(word)) shared += 1;
    if (shared / Math.min(kickerWords.size, headingWords.size) >= 0.5) return true;
  }

  return false;
}
