import type { APIRoute } from 'astro';
import { getFaqs, getPageCopy, getServices, getSite } from '../lib/content';

/** Discovery file for answer engines and AI agents. Google Search ignores it; other systems may use it. */
export const GET: APIRoute = async () => {
  const [site, services, faqs, copy] = await Promise.all([getSite(), getServices(), getFaqs(), getPageCopy()]);
  const allowed = services.filter((s) => !/fmcs/i.test(`${s.title} ${s.path} ${s.summary}`));
  const featured = allowed.filter((s) => s.featured).slice(0, 20);
  const listed = (featured.length ? featured : allowed.slice(0, 20))
    .map((s) => `- [${s.title}](${site.url}${s.url}): ${s.summary}`)
    .join('\n');
  const questions = faqs.filter((f) => !/fmcs/i.test(`${f.question} ${f.answer}`)).slice(0, 12).map((f) => `- ${f.question}`).join('\n');

  const body = `# ${site.name}

> ${site.description}

${site.name} is a certification consultancy in ${site.contact.address}. It is not a government body. Government fees and lab testing are billed separately.

## Key pages
- [Home](${site.url}/): ${site.tagline}
- [Services](${site.url}/services)
- [Standards library](${site.url}/resources/standards)
- [FAQ](${site.url}/faq): ${copy.faq.seoDescription}
- [About](${site.url}/about)
- [Contact](${site.url}/contact)
- [Sitemap](${site.url}/sitemap.xml)

## Certification and testing
${listed}

## Common questions
${questions}

## Contact
- Phone: ${site.contact.phone}
- Email: ${site.contact.email}
- Hours: ${site.contact.hours}
`;

  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
