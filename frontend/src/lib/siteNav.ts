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

type NavCopy = {
  nav?: { id: string; label: string }[];
  navGroups?: { label: string; description?: string | null }[];
  navLinks?: { href: string; label: string; description?: string | null }[];
};

const fixedLink = (copy: NavCopy | undefined, href: string, label: string, description: string): NavLink => {
  const edited = copy?.navLinks?.find((item) => item.href === href);
  return {
    label: edited?.label?.trim() || label,
    href,
    description: edited?.description?.trim() || description,
  };
};

const navLabel = (copy: NavCopy | undefined, id: string, fallback: string) =>
  copy?.nav?.find((item) => item.id === id)?.label?.trim() || fallback;

const groupCopy = (copy: NavCopy | undefined, label: string, description: string) => {
  const index = [
    'Product Certification',
    'Testing Services',
    'Wireless & Telecom',
    'Regulatory Compliance',
    'Approvals by industry',
    'Product marks',
    'Wireless approvals',
    'Management systems',
    'Market programmes',
    'Responsible sourcing',
    'Instrument categories',
    'Guides and updates',
    'Fieldwork and events',
    'Company',
  ].indexOf(label);
  const edited = index >= 0 ? copy?.navGroups?.[index] : undefined;
  return {
    label: edited?.label?.trim() || label,
    description: edited?.description?.trim() || description,
  };
};

/** Header menu built only from published services, industries and existing site pages. */
export function buildSiteNav(services: Service[], industries: Industry[], equipment?: { enabled: boolean; categories: { name: string; url: string; summary?: string | null }[] }, copy?: NavCopy): NavItem[] {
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
    ['Product Certification', '/certification/india', 'Indian product approvals handled by our compliance team.', 'badge', productCerts],
    ['Testing Services', '/services/testing', 'Laboratory testing for products, materials and regulated goods.', 'flask', linksFrom(byPath, testingHubs)],
    ['Wireless & Telecom', '/certification/india/wpc-eta-approval', 'WPC, TEC, FCC and wireless testing support.', 'globe', linksFrom(byPath, wirelessPaths)],
    ['Regulatory Compliance', '/services/indian-registration-compliances', 'Registrations, EPR filings and quality assurance services.', 'file', linksFrom(byPath, compliance)],
  ].map(([label, href, description, icon, links]) => {
    const words = groupCopy(copy, label as string, description as string);
    return group(words.label, href as string, words.description, icon as NavGroup['icon'], links as NavLink[]);
  }).filter((item): item is NavGroup => !!item);

  const globalGroup = (label: string, href: string, description: string, icon: NavGroup['icon'], links: NavLink[]) => {
    const words = groupCopy(copy, label, description);
    return group(words.label, href, words.description, icon, links);
  };

  const globalGroups = [
    globalGroup(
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
    globalGroup(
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
    globalGroup(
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
    globalGroup(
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
    globalGroup(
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

  const equipmentWords = groupCopy(copy, 'Instrument categories', 'Testing, measurement and laboratory equipment sourced for quotation.');
  const equipmentItem: NavItem | null = equipment?.enabled
    ? {
        id: 'equipment',
        label: navLabel(copy, 'equipment', 'Equipment'),
        href: '/equipment',
        groups: [
          {
            label: equipmentWords.label,
            href: '/equipment',
            description: equipmentWords.description,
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

  const industryWords = groupCopy(copy, 'Approvals by industry', 'Certification and testing support for the sectors we serve.');
  const guidesWords = groupCopy(copy, 'Guides and updates', 'Practical articles, regulatory news and technical references.');
  const fieldworkWords = groupCopy(copy, 'Fieldwork and events', 'Audit notes and trade fairs listed on the website.');
  const companyWords = groupCopy(copy, 'Company', 'Who we are and how to reach the team.');

  return [
    { id: 'services', label: navLabel(copy, 'services', 'Services'), href: '/services', groups: serviceGroups },
    {
      id: 'industries',
      label: navLabel(copy, 'industries', 'Industries'),
      href: '/industries',
      groups: [
        {
          label: industryWords.label,
          href: '/industries',
          description: industryWords.description,
          icon: 'building',
          links: industryLinks,
        },
      ],
    },
    { id: 'global', label: navLabel(copy, 'global', 'Global Compliance'), href: '/certification', groups: globalGroups },
    ...(equipmentItem ? [equipmentItem] : []),
    {
      id: 'resources',
      label: navLabel(copy, 'resources', 'Resources'),
      href: '/resources',
      groups: [
        {
          label: guidesWords.label,
          href: '/resources',
          description: guidesWords.description,
          icon: 'file',
          links: [
            fixedLink(copy, '/resources/blogs', 'Blog', 'Certification and testing guides from our compliance team.'),
            fixedLink(copy, '/resources/news', 'Regulatory news', 'New rules, QCOs and deadlines that affect products.'),
            fixedLink(copy, '/resources/update', 'Regulatory updates', 'Short notes on changing requirements and procedures.'),
            fixedLink(copy, '/resources/standards', 'Standards library', 'Search Indian and international standards we track.'),
          ],
        },
        {
          label: fieldworkWords.label,
          href: '/resources/audits',
          description: fieldworkWords.description,
          icon: 'building',
          links: [
            fixedLink(copy, '/resources/audits', 'Audits & inspections', 'Factory audit and inspection case notes.'),
            fixedLink(copy, '/resources/events', 'Trade fairs & events', 'Upcoming and recent industry exhibitions.'),
          ],
        },
      ],
    },
    {
      id: 'about',
      label: navLabel(copy, 'about', 'About Us'),
      href: '/about',
      groups: [
        {
          label: companyWords.label,
          href: '/about',
          description: companyWords.description,
          icon: 'building',
          links: [
            fixedLink(copy, '/about', 'About Instacertify', 'Company background, team and approach.'),
            fixedLink(copy, '/trust', 'Trust Center', 'How we handle quality, security and client information.'),
            fixedLink(copy, '/careers', 'Careers', 'Open roles at Instacertify.'),
            fixedLink(copy, '/faq', 'FAQ', 'Answers to common certification questions.'),
            fixedLink(copy, '/contact', 'Contact', 'Speak with a specialist about your product.'),
          ],
        },
      ],
    },
  ].filter((item) => item.groups.some((entry) => entry.links.length > 0));
}
