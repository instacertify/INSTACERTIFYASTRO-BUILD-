import type { APIRoute } from 'astro';
import { getSiteRedirects, splitUrl } from '../lib/redirects';

/** Keep campaign parameters such as gclid and utm_* when sending visitors to the new address. */
function withQuery(to: string): string {
  const { path, query, hash } = splitUrl(to);
  if (!query) return `${path}{?query}${hash}`;
  // The destination defines its own query; retain it as configured.
  return to;
}

/**
 * Redirects managed in the admin, emitted as Caddy directives and imported by infra/caddy/Caddyfile.
 * "Same page" entries (status 200) become internal rewrites: the old URL answers with the target page, no redirect.
 * Gone entries (status 410) raise a 410 so Caddy can serve /gone.html.
 */
export const GET: APIRoute = async () => {
  const redirects = await getSiteRedirects();
  const used = new Set(redirects.map((r) => r.from.toLowerCase()));
  const lines: string[] = [];
  for (const r of redirects) {
    if (r.status === 410) {
      lines.push(`error ${r.from} 410`);
    } else if (r.status === 200) {
      lines.push(`rewrite ${r.from} ${r.to.split(/[?#]/)[0]}`);
    } else {
      const code = r.status === 302 ? 'temporary' : 'permanent';
      const target = withQuery(r.to);
      lines.push(`redir ${r.from} ${target} ${code}`);
      // Send the trailing-slash and .html variants straight to the final page.
      if (r.from !== '/' && !r.from.endsWith('/')) {
        for (const alias of [`${r.from}/`, `${r.from}.html`]) {
          if (alias.endsWith('.html') && r.from.endsWith('.html')) continue;
          if (used.has(alias.toLowerCase())) continue;
          used.add(alias.toLowerCase());
          lines.push(`redir ${alias} ${target} ${code}`);
        }
      }
    }
  }
  return new Response(lines.join('\n') + '\n', { headers: { 'Content-Type': 'text/plain' } });
};
