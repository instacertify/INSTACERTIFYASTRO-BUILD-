import type { APIRoute } from 'astro';
import { getStandardCategories } from '../../../lib/content';
import { isLabel } from '../../../lib/standards';

/** Compact index behind the search box on /resources/standards, fetched on first use. */
export const GET: APIRoute = async () => {
  const entries = (await getStandardCategories()).flatMap((c) =>
    c.standards.map((s) => {
      const products = s.products ?? [];
      const names = products.map((p) => p.name).filter(Boolean);
      const hsn = [...new Set(products.map((p) => p.hsn).filter(Boolean))];
      return {
        t: s.title,
        u: s.url,
        i: s.isNumbers.slice(0, 3).map(isLabel).join(' · '),
        s: s.regulationStatus,
        c: c.title,
        p: names.slice(0, 8).join(' '),
        h: hsn.join(' '),
      };
    }),
  );

  return new Response(JSON.stringify(entries), { headers: { 'Content-Type': 'application/json' } });
};
