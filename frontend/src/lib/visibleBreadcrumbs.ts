const decode = (s: string) =>
  s
    .replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&');

/** Builds BreadcrumbList from the breadcrumb navigation rendered on the page. */
export function visibleBreadcrumbs(html: string, currentPath: string, resolve: (href: string | null | undefined) => string | undefined): Record<string, unknown> | null {
  const nav = html.match(/<nav\b[^>]*\baria-label="Breadcrumb"[^>]*>([\s\S]*?)<\/nav>/i);
  if (!nav) return null;
  const items: { label: string; href: string }[] = [];
  for (const li of nav[1].matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/gi)) {
    const link = li[1].match(/<a\b[^>]*\bhref="([^"]*)"[^>]*>([\s\S]*?)<\/a>/i);
    const current = li[1].match(/<span\b[^>]*\baria-current="page"[^>]*>([\s\S]*?)<\/span>/i);
    const raw = link ? link[2] : current ? current[1] : li[1].replace(/<svg\b[\s\S]*?<\/svg>/gi, '');
    const label = decode(raw.replace(/<[^>]*>/g, '')).replace(/\s+/g, ' ').trim();
    if (!label) continue;
    const href = link ? resolve(decode(link[1])) ?? currentPath : currentPath;
    items.push({ label, href });
  }
  if (!items.length) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => {
      const url = new URL(item.href, 'https://instacertify.com');
      return { '@type': 'ListItem', position: i + 1, name: item.label, item: url.href };
    }),
  };
}
