// @ts-check
import { defineConfig } from 'astro/config';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';

const SITE = 'https://instacertify.com';

/**
 * The sitemap integration runs after pages are written, so each URL's built HTML can be inspected.
 * @param {string} url
 */
function builtHead(url) {
  const path = new URL(url).pathname.replace(/\/$/, '') || '/index';
  const file = `./dist${path}.html`;
  return existsSync(file) ? readFileSync(file, 'utf8').split('</head>')[0] : '';
}

export default defineConfig({
  site: SITE,
  trailingSlash: 'never',
  build: {
    format: 'file',
    // The shared stylesheet (~90 KB) is cached once instead of being repeated in every page.
    inlineStylesheets: 'auto',
  },
  prefetch: {
    prefetchAll: true,
    defaultStrategy: 'hover',
  },
  image: {
    responsiveStyles: true,
    // CMS uploads (hero etc.) are optimised at build time from the API's media host.
    remotePatterns: [{ protocol: 'https' }, { protocol: 'http', hostname: 'localhost' }, { protocol: 'http', hostname: '127.0.0.1' }, { protocol: 'http', hostname: 'app' }],
  },
  vite: {
    plugins: [tailwindcss()],
  },
  integrations: [
    {
      name: 'instacertify-image-manifest',
      hooks: {
        'astro:build:start': () => {
          const dir = resolve('.astro');
          mkdirSync(dir, { recursive: true });
          writeFileSync(resolve(dir, 'image-avif.jsonl'), '');
        },
      },
    },
    sitemap({
      // Only pages that are their own canonical URL: duplicates such as the old root-level industry pages are left out.
      filter: (url) => {
        if (/\/(404|gone|redirects\.caddy)$|\/page\/\d+$|\.(html|txt|xml|json)$/.test(url)) return false;
        const head = builtHead(url);
        const canonicals = [...head.matchAll(/<link rel="canonical" href="([^"]+)"/g)].map((m) => m[1]);
        const robots = [...head.matchAll(/<meta name="(?:robots|googlebot)" content="([^"]*)"/gi)].map((m) => m[1]).join(',');
        return canonicals.length === 1 && canonicals[0] === url && !/\b(?:noindex|none)\b/i.test(robots);
      },
      serialize(item) {
        const modified = builtHead(item.url).match(/<meta property="article:modified_time" content="([^"]+)"/)?.[1];
        const { lastmod: _previous, ...rest } = item;
        const date = modified ? new Date(modified) : null;
        return date && !Number.isNaN(date.getTime()) ? { ...rest, lastmod: date.toISOString() } : rest;
      },
    }),
  ],
});
