import type { NavGroup, NavItem } from './siteNav';

export function normalizeNavPath(href: string | undefined | null, siteUrl?: string): string | null {
  if (!href) return null;
  let path = href.trim();
  if (/^https?:\/\//i.test(path)) {
    try {
      const url = new URL(path);
      const allowed = new Set(['instacertify.com', 'www.instacertify.com']);
      if (siteUrl) {
        try { allowed.add(new URL(siteUrl).hostname); } catch { /* Ignore an invalid site URL. */ }
      }
      if (!allowed.has(url.hostname)) return null;
      path = url.pathname;
    } catch {
      return null;
    }
  }
  if (!path.startsWith('/') || path.startsWith('//')) return null;
  path = path.split(/[?#]/, 1)[0];
  path = path.replace(/\.html$/, '').replace(/\/index$/, '').replace(/\/+$/, '') || '/';
  return path.replace(/^\/services\/qualitiy(?=\/|$)/, '/services/quality');
}

export function navMatchScore(current: string, href: string | undefined | null, siteUrl?: string): number {
  const path = normalizeNavPath(href, siteUrl);
  const page = normalizeNavPath(current, siteUrl);
  if (!path || !page) return -1;
  if (page === path) return path.length;
  if (path !== '/' && page.startsWith(`${path}/`)) return path.length;
  return -1;
}

export function activeNavGroup(current: string, groups: NavGroup[], siteUrl?: string): NavGroup | undefined {
  let best: NavGroup | undefined;
  let bestScore = -1;
  for (const group of groups) {
    const score = Math.max(
      navMatchScore(current, group.href, siteUrl),
      ...group.links.map((link) => navMatchScore(current, link.href, siteUrl)),
    );
    if (score > bestScore) {
      best = group;
      bestScore = score;
    }
  }
  return best;
}

/** Select one header section, preferring the most specific matching URL. */
export function activeNavItem(current: string, nav: NavItem[], siteUrl?: string): NavItem | undefined {
  let best: NavItem | undefined;
  let bestScore = -1;
  let bestRoot = -1;
  for (const item of nav) {
    const root = navMatchScore(current, item.href, siteUrl);
    const score = Math.max(
      root,
      ...item.groups.flatMap((group) => [
        navMatchScore(current, group.href, siteUrl),
        ...group.links.map((link) => navMatchScore(current, link.href, siteUrl)),
      ]),
    );
    if (score < 0) continue;
    if (score > bestScore || (score === bestScore && root > bestRoot)) {
      best = item;
      bestScore = score;
      bestRoot = root;
    }
  }
  return best;
}
