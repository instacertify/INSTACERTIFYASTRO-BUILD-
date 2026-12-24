/** Absolute URL for JSON-LD. Relative paths resolve against the public site origin. */
export function absoluteUrl(siteUrl: string, value: string | null | undefined): string | undefined {
  if (!value) return undefined;
  try {
    return new URL(value, siteUrl.endsWith('/') ? siteUrl : `${siteUrl}/`).href;
  } catch {
    return undefined;
  }
}

/** Plain text for JSON-LD answers and HowTo steps. */
export function schemaText(value: string | null | undefined): string {
  return String(value ?? '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function faqSchema(faqs: { q: string; a: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: schemaText(f.q),
      acceptedAnswer: { '@type': 'Answer', text: schemaText(f.a) },
    })),
  };
}

export function howToSchema(name: string, steps: { title: string; text?: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name,
    step: steps.map((step, i) => ({
      '@type': 'HowToStep',
      position: i + 1,
      name: schemaText(step.title),
      text: schemaText(step.text || step.title),
    })),
  };
}

export function reviewerPerson(seo?: { reviewer?: string; reviewerCredentials?: string; reviewerUrl?: string } | null) {
  if (!seo?.reviewer) return undefined;
  return {
    '@type': 'Person',
    name: seo.reviewer,
    ...(seo.reviewerCredentials ? { jobTitle: seo.reviewerCredentials } : {}),
    ...(seo.reviewerUrl ? { url: seo.reviewerUrl } : {}),
  };
}
