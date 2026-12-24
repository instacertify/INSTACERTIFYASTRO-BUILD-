import type { APIRoute } from 'astro';
import { getRedirects } from '../lib/content';

/**
 * Redirects managed in the admin, emitted as Caddy directives and imported by infra/caddy/Caddyfile.
 * "Same page" entries (status 200) become internal rewrites: the old URL answers with the target page, no redirect.
 * Gone entries (status 410) raise a 410 so Caddy can serve /gone.html.
 */
export const GET: APIRoute = async () => {
  const lines = (await getRedirects())
    .filter((r) => /^\/[\w\-./]*$/.test(r.from))
    .filter((r) => r.status === 410 || (r.from !== r.to && /^(?:\/(?!\/)[^\s"'<>\\]*|https?:\/\/[^\s"'<>\\]+)$/.test(r.to)))
    .filter((r) => r.status === 410 || r.status !== 200 || r.to.startsWith('/'))
    .map((r) =>
      r.status === 410
        ? `error ${r.from} 410`
        : r.status === 200
          ? `rewrite ${r.from} ${r.to.split(/[?#]/)[0]}`
          : `redir ${r.from} ${r.to} ${r.status === 302 ? 'temporary' : 'permanent'}`,
    );

  return new Response(lines.join('\n') + '\n', { headers: { 'Content-Type': 'text/plain' } });
};
