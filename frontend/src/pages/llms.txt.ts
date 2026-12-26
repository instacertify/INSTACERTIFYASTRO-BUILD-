import type { APIRoute } from 'astro';
import { getEquipment, getFaqs, getPageCopy, getPosts, getServices, getSite } from '../lib/content';
import { isCanonicalIndexable } from '../lib/relatedContent';
import { schemaText } from '../lib/schema';

const clean = (value: string | null | undefined) => schemaText(value)
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'")
  .replace(/[\[\]]/g, '');

/** Discovery file for answer engines and AI agents. Google Search ignores it; other systems may use it. */
export const GET: APIRoute = async () => {
  const [site, services, faqs, copy, equipment, posts] = await Promise.all([
    getSite(), getServices(), getFaqs(), getPageCopy(), getEquipment(), getPosts('blog'),
  ]);
  const allowed = services.filter((s) =>
    !/fmcs/i.test(`${s.title} ${s.path} ${s.summary}`) && isCanonicalIndexable(s.url, s.seo),
  );
  const priority = [
    'services/indian-registration-compliances/business-licenses/lmpc-for-packaging',
    'certification/emea/saber-certification',
    'certification/emea/g-mark-lved',
    'certification/emea/g-mark-toys',
    'certification/india/bis-crs-mark-certification',
    'certification/india/wpc-eta-approval',
  ];
  const featured = [
    ...priority.flatMap((path) => allowed.filter((s) => s.path === path)),
    ...allowed.filter((s) => s.featured),
    ...allowed,
  ];
  const seen = new Set<string>();
  const unique = featured.filter((s) => !seen.has(s.url) && !!seen.add(s.url));

  const entry = (title: string, url: string, summary?: string | null) => {
    const text = clean(summary);
    const safe = text && !/₹|\b(?:INR|Rs\.?)\s*\d|\$\s*\d|our (?:NABL[- ]?)?accredited/i.test(text) && !/(?:…|\.\.\.)$/.test(text);
    return `- [${clean(title)}](${site.url}${url})${safe ? `: ${text}` : ''}`;
  };
  const section = (heading: string, items: typeof allowed) =>
    items.length ? `## ${heading}\n${items.map((s) => entry(s.title, s.url, s.summary)).join('\n')}` : '';

  const main = unique.slice(0, 30);
  const rest = unique.slice(30);
  const guides = posts
    .filter((p) => !/fmcs/i.test(`${p.title} ${p.url}`) && isCanonicalIndexable(p.url, p.seo))
    .slice(0, 30)
    .map((p) => entry(p.title, p.url));
  const questions = faqs.filter((f) => !/fmcs/i.test(`${f.question} ${f.answer}`)).slice(0, 12)
    .map((f) => {
      const answer = clean(f.answer);
      const safe = answer && !/₹|\b(?:INR|Rs\.?)\s*\d|\$\s*\d/i.test(answer);
      return `- **${clean(f.question)}**${safe ? ` ${answer}` : ''}`;
    }).join('\n');

  const body = `# ${site.name}

> ${site.description}

${site.name} is a TIC and regulatory consultancy in ${site.contact.address}. It brings testing, inspection, certification and quality solutions together through partner laboratories and certification bodies. It is not a government body, laboratory or certification body. Government fees and lab testing are billed separately.

## Key pages
- [Home](${site.url}/): ${site.tagline}
- [Services](${site.url}/services)
${equipment ? `- [Equipment](${site.url}/equipment): Testing instruments and laboratory equipment, quoted on request.` : ''}
- [Standards library](${site.url}/resources/standards)
- [Certification and testing guides](${site.url}/resources/blogs)
- [FAQ](${site.url}/faq): ${copy.faq.seoDescription}
- [About](${site.url}/about)
- [Contact](${site.url}/contact)
- [Sitemap](${site.url}/sitemap.xml)

${[
  section('Certification and testing', main),
  section('More certification services', rest.filter((s) => s.kind === 'certification')),
  section('Testing services', rest.filter((s) => s.kind === 'testing')),
  section('Registration and quality services', rest.filter((s) => s.kind !== 'certification' && s.kind !== 'testing')),
  guides.length ? `## Guides\n${guides.join('\n')}` : '',
].filter(Boolean).join('\n\n')}

## Common questions
${questions}

## Contact
- Phone: ${site.contact.phone}
- Email: ${site.contact.email}
- Hours: ${site.contact.hours}
`;

  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
