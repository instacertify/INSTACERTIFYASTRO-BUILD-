import type { APIRoute } from 'astro';
import { getSite } from '../lib/content';

const BASE = `# Every page is open to crawlers except the ones below, which add nothing to search results.
# Legal and policy pages are not listed here: they carry a noindex tag, which Google can only read if it may crawl them.
# Staging and other non-live hosts get "Disallow: /" from Caddy instead of this file.
User-agent: *
Allow: /

# Search and answer engines use the same public pages. Training-only crawlers follow the same rules.

# Admin and draft previews (the admin and API host blocks all crawling itself).
# /thank-you stays crawlable: it is noindex, and Google can only honour that tag if it may fetch the page.
Disallow: /admin
Disallow: /portal
Disallow: /preview/
Disallow: /_preview/

# Internal site search results
Disallow: /*?q=
Disallow: /*&q=
Disallow: /*?s=
Disallow: /*&s=
Disallow: /*?search=
Disallow: /*&search=

# Filtered and sorted listings, form pre-fills and session IDs: the same page under another URL
Disallow: /*?service=
Disallow: /*&service=
Disallow: /*?cert=
Disallow: /*&cert=
Disallow: /*?type=
Disallow: /*&type=
Disallow: /*?industry=
Disallow: /*&industry=
Disallow: /*?for=
Disallow: /*&for=
Disallow: /*?from=
Disallow: /*&from=
Disallow: /*?sort=
Disallow: /*&sort=
Disallow: /*?order=
Disallow: /*&order=
Disallow: /*?filter
Disallow: /*&filter
Disallow: /*?view=
Disallow: /*&view=
Disallow: /*?sessionid=
Disallow: /*&sessionid=
Disallow: /*?sid=
Disallow: /*&sid=
Disallow: /*?PHPSESSID=
Disallow: /*&PHPSESSID=
Disallow: /*;jsessionid=
`;

const TRAINING = ['GPTBot', 'Google-Extended', 'CCBot', 'anthropic-ai', 'Bytespider', 'ClaudeBot', 'Applebot-Extended'];

export const GET: APIRoute = async () => {
  const site = await getSite();
  const block = site.integrations?.blockTrainingCrawlers
    ? `\n# Training-only crawlers, switched on in Site settings.\n${TRAINING.map((agent) => `User-agent: ${agent}\nDisallow: /`).join('\n\n')}\n`
    : '';

  return new Response(`${BASE}${block}\nSitemap: https://instacertify.com/sitemap.xml\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
