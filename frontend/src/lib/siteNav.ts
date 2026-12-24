import type { Industry, Service } from './types';

export interface NavLink {
  label: string;
  href: string;
  description?: string;
}

export interface NavGroup {
  label: string;
  href: string;
  description?: string;
  icon?: 'badge' | 'flask' | 'globe' | 'file' | 'building' | 'shield';
  links: NavLink[];
}

export interface NavItem {
  id: string;
  label: string;
  href: string;
  groups: NavGroup[];
}

const SKIP = /fmcs/i;

const hrefOf = (path: string) => (path.startsWith('/') ? path : `/${path}`);

function clip(text: string | null | undefined, max = 88): string | undefined {
  const value = text?.replace(/\s+/g, ' ').trim();
  if (!value) return undefined;
  return value.length > max ? `${value.slice(0, max - 1).trimEnd()}…` : value;
}

function indexServices(services: Service[]) {
  return new Map(services.filter((s) => !SKIP.test(`${s.path} ${s.title}`)).map((s) => [s.path.replace(/^\//, ''), s]));
}

function linkFrom(services: Map<string, Service>, path: string, label?: string): NavLink | null {
  const service = services.get(path.replace(/^\//, ''));
  if (!service) return null;
  return { label: label || service.title, href: hrefOf(service.path), description: clip(service.summary) };
}

function linksFrom(services: Map<string, Service>, paths: string[]): NavLink[] {
  return paths.flatMap((path) => linkFrom(services, path) ?? []);
}

function group(label: string, href: string, description: string, icon: NavGroup['icon'], links: NavLink[]): NavGroup | null {
  return links.length ? { label, href, description, icon, links } : null;
}

/** Header menu built only from published services, industries and existing site pages. */
export function buildSiteNav(services: Service[], industries: Industry[], equipment?: { enabled: boolean; categories: { name: string; url: string; summary?: string | null }[] }): NavItem[] {
  const byPath = indexServices(services);
  const indiaCerts = [...byPath.values()].filter((s) => s.kind === 'certification' && s.region === 'india');
  const wirelessPaths = [
    'certification/india/wpc-eta-approval',
    'certification/india/tec-approval',
    'services/testing/wireless-testing',
    'certification/americas/fcc-certification',
    'certification/asia/mic-certificate',
    'certification/india/imei-icdr-registration',
    'certification/global-certifications/imei-registration',
    'certification/americas/anatel',
  ];
  const wireless = new Set(wirelessPaths);
  const productCerts = indiaCerts
    .filter((s) => !wireless.has(s.path.replace(/^\//, '')))
    .map((s) => ({ label: s.title, href: hrefOf(s.path), description: clip(s.summary) }));

  const testingHubs = [
    'services/testing/electronics-electricals-testing',
    'services/testing/environmental-testing',
    'services/testing/toys',
    'services/testing/food-beverages-testing',
    'services/testing/rohs-testing',
    'services/testing/reach-testing',
    'services/testing/cosmetics-testing',
    'services/testing/plastics-polymers-testing',
  ];

  const compliance = [
    'services/indian-registration-compliances/environment-compliance/epr-for-e-waste',
    'services/indian-registration-compliances/environment-compliance/epr-for-plastic-waste',
    'services/indian-registration-compliances/environment-compliance/epr-for-battery-waste',
    'services/indian-registration-compliances/business-licenses/lmpc-for-packaging',
    'services/indian-registration-compliances/import-export/import-export-code-iec',
    'services/indian-registration-compliances/business-licenses/fssai-central-license',
    'services/qualitiy/i-assurance',
    'services/qualitiy/m-assurance',
  ];

  const serviceGroups = [
    group('Product Certification', '/certification/india', 'Indian product approvals handled by our compliance team.', 'badge', productCerts),
    group('Testing Services', '/services/testing', 'Laboratory testing for products, materials and regulated goods.', 'flask', linksFrom(byPath, testingHubs)),
    group('Wireless & Telecom', '/certification/india/wpc-eta-approval', 'WPC, TEC, FCC and wireless testing support.', 'globe', linksFrom(byPath, wirelessPaths)),
    group('Regulatory Compliance', '/services/indian-registration-compliances', 'Registrations, EPR filings and quality assurance services.', 'file', linksFrom(byPath, compliance)),
  ].filter((item): item is NavGroup => !!item);

  const globalGroups = [
    group(
      'Product marks',
      '/certification',
      'Conformity marks used to place products on international markets.',
      'badge',
      linksFrom(byPath, [
        'certification/emea/ce-certification',
        'certification/emea/ukca-certification',
        'certification/asia/ccc',
        'certification/asia/pse-mark-certificate',
        'certification/asia/sni',
        'certification/americas/nom-certificate',
        'certification/emea/g-mark-toys',
        'certification/emea/g-mark-lved',
      ]),
    ),
    group(
      'Wireless approvals',
      '/certification',
      'Radio, telecom and connected-device approvals for export markets.',
      'globe',
      linksFrom(byPath, [
        'certification/americas/fcc-certification',
        'certification/asia/mic-certificate',
        'certification/americas/anatel',
        'certification/global-certifications/imei-registration',
        'certification/global-certifications/mac-address-registration',
        'certification/emea/eu-cybersecurity-compliance',
        'ipv6-ready-logo-test-lab',
      ]),
    ),
    group(
      'Management systems',
      '/certification/global-certifications',
      'International quality, safety and facility programmes.',
      'shield',
      linksFrom(byPath, [
        'certification/global-certifications/iso-certification',
        'certification/global-certifications/cb-iecee',
        'certification/global-certifications/haccp',
        'certification/global-certifications/halal-certification',
        'certification/global-certifications/esd-s20-20',
      ]),
    ),
    group(
      'Market programmes',
      '/certification',
      'Export, sector and documentation programmes for regulated goods.',
      'file',
      linksFrom(byPath, [
        'certification/emea/e-mark',
        'certification/emea/saber-certification',
        'certification/emea/sfda-cpg',
        'certification/emea/sfda-cosmetics',
        'certification/emea/soncap-certificate',
        'certification/global-certifications/easc-gost-eac-mark-certification',
        'certification/global-certifications/msds-authoring',
      ]),
    ),
    group(
      'Responsible sourcing',
      '/certification/global-certifications',
      'Ethical, environmental and supply-chain programmes.',
      'building',
      linksFrom(byPath, [
        'certification/global-certifications/sedex-certificate',
        'certification/global-certifications/leather-working-group-lwg',
        'certification/global-certifications/fairtrade-certification',
        'certification/global-certifications/sefa-certification',
        'certification/global-certifications/nature-compliance',
      ]),
    ),
  ].filter((item): item is NavGroup => !!item);

  const industryLinks = industries.map((industry) => ({
    label: industry.name,
    href: industry.url || `/industries/${industry.slug}`,
    description: clip(industry.summary),
  }));

  const equipmentItem: NavItem | null = equipment?.enabled
    ? {
        id: 'equipment',
        label: 'Equipment',
        href: '/equipment',
        groups: [
          {
            label: 'Instrument categories',
            href: '/equipment',
            description: 'Testing, measurement and laboratory equipment sourced for quotation.',
            icon: 'flask',
            links: (equipment.categories.length ? equipment.categories : [{ name: 'All equipment', url: '/equipment', summary: 'Browse categories and request a quotation.' }]).map((category) => ({
              label: category.name,
              href: category.url,
              description: clip(category.summary),
            })),
          },
        ],
      }
    : null;

  return [
    { id: 'services', label: 'Services', href: '/services', groups: serviceGroups },
    {
      id: 'industries',
      label: 'Industries',
      href: '/industries',
      groups: [
        {
          label: 'Approvals by industry',
          href: '/industries',
          description: 'Certification and testing support for the sectors we serve.',
          icon: 'building',
          links: industryLinks,
        },
      ],
    },
    { id: 'global', label: 'Global Compliance', href: '/certification', groups: globalGroups },
    ...(equipmentItem ? [equipmentItem] : []),
    {
      id: 'resources',
      label: 'Resources',
      href: '/resources',
      groups: [
        {
          label: 'Guides and updates',
          href: '/resources',
          description: 'Practical articles, regulatory news and technical references.',
          icon: 'file',
          links: [
            { label: 'Blog', href: '/resources/blogs', description: 'Certification and testing guides from our compliance team.' },
            { label: 'Regulatory news', href: '/resources/news', description: 'New rules, QCOs and deadlines that affect products.' },
            { label: 'Regulatory updates', href: '/resources/update', description: 'Short notes on changing requirements and procedures.' },
            { label: 'Standards library', href: '/resources/standards', description: 'Search Indian and international standards we track.' },
          ],
        },
        {
          label: 'Fieldwork and events',
          href: '/resources/audits',
          description: 'Audit notes and trade fairs listed on the website.',
          icon: 'building',
          links: [
            { label: 'Audits & inspections', href: '/resources/audits', description: 'Factory audit and inspection case notes.' },
            { label: 'Trade fairs & events', href: '/resources/events', description: 'Upcoming and recent industry exhibitions.' },
          ],
        },
      ],
    },
    {
      id: 'about',
      label: 'About Us',
      href: '/about',
      groups: [
        {
          label: 'Company',
          href: '/about',
          description: 'Who we are and how to reach the team.',
          icon: 'building',
          links: [
            { label: 'About Instacertify', href: '/about', description: 'Company background, team and approach.' },
            { label: 'Trust Center', href: '/trust', description: 'How we handle quality, security and client information.' },
            { label: 'Careers', href: '/careers', description: 'Open roles at Instacertify.' },
            { label: 'FAQ', href: '/faq', description: 'Answers to common certification questions.' },
            { label: 'Contact', href: '/contact', description: 'Speak with a specialist about your product.' },
          ],
        },
      ],
    },
  ].filter((item) => item.groups.some((entry) => entry.links.length > 0));
}
