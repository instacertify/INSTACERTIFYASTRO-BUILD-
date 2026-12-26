import { GROUPS, REGIONS, groups, regions, type PageCopy } from './content';

const SEGMENT_LABELS: Record<string, string> = {
  certification: 'Certifications',
  services: 'Services',
  testing: 'Product testing',
  'indian-registration-compliances': 'Indian registrations',
  quality: 'Quality assurance',
  qualitiy: 'Quality assurance',
  'global-certifications': 'Global',
  industries: 'Industries',
  ...Object.fromEntries(Object.entries(REGIONS).map(([k, r]) => [k, r.label])),
  ...Object.fromEntries(Object.entries(GROUPS).map(([k, g]) => [k, g.label])),
};

function labels(copy?: PageCopy): Record<string, string> {
  if (!copy) return SEGMENT_LABELS;
  return {
    ...SEGMENT_LABELS,
    certification: copy.kinds.certificationLabel,
    testing: copy.kinds.testingLabel,
    'indian-registration-compliances': copy.kinds.registrationLabel,
    quality: copy.kinds.qualityLabel,
    qualitiy: copy.kinds.qualityLabel,
    'global-certifications': copy.listings.globalLabel,
    ...Object.fromEntries(Object.entries(regions(copy)).map(([k, r]) => [k, r.label])),
    ...Object.fromEntries(Object.entries(groups(copy)).map(([k, g]) => [k, g.label])),
  };
}

export function segmentLabel(segment: string, copy?: PageCopy): string {
  return labels(copy)[segment] ?? segment;
}

export function trailFor(path: string, currentLabel: string, copy?: PageCopy) {
  const parts = path.split('/');
  const map = labels(copy);
  return parts.map((part, i) => ({
    label: i === parts.length - 1 ? currentLabel : (map[part] ?? part),
    href: i === parts.length - 1 ? undefined : '/' + parts.slice(0, i + 1).join('/'),
  }));
}

export function breadcrumbSchema(siteUrl: string, trail: { label: string; href?: string }[], currentPath: string) {
  const items = [{ label: 'Home', href: '/' }, ...trail];
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.label,
      item: (() => {
        const path = item.href ?? '/' + currentPath;
        return path === '/' ? 'https://instacertify.com/' : `https://instacertify.com${path.startsWith('/') ? path : '/' + path}`.replace(/\/$/, '');
      })(),
    })),
  };
}
