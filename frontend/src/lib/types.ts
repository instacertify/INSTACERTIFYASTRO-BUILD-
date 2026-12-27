export interface Link {
  label: string;
  href: string;
  /** Header menu panel only: short note under a group link that has no links of its own. */
  description?: string;
  children?: Link[];
}

export interface SiteNavLink {
  label: string;
  href: string;
  description?: string | null;
}

export interface SiteNavGroup {
  label: string;
  href: string;
  description?: string | null;
  icon?: 'badge' | 'flask' | 'globe' | 'file' | 'building' | 'shield' | null;
  links: SiteNavLink[];
}

export interface SiteNavItem {
  id: string;
  label: string;
  href: string;
  groups: SiteNavGroup[];
}

export interface AutolinkRule {
  /** Comma-separated phrases; ALL-CAPS phrases (e.g. "REACH") match case-sensitively. */
  keywords: string;
  url: string;
}

export interface Office {
  name: string;
  type: string;
  typeLabel?: string | null;
  /** Street, city, state and PIN joined for display. */
  address: string;
  street: string;
  city?: string | null;
  region?: string | null;
  postalCode?: string | null;
  country: string;
  landmark?: string | null;
  phone?: string | null;
  email?: string | null;
  contactPerson?: string | null;
  hours?: string | null;
  mapEmbed: string;
  mapLink: string;
}

/** Site settings → Tracking & verification. Every value is optional; empty switches the tool off. */
export interface Integrations {
  gtm?: string | null;
  googleTag?: string | null;
  googleAds?: string | null;
  googleAdsLeadLabel?: string | null;
  googleAdsCallLabel?: string | null;
  googleAdsWhatsappLabel?: string | null;
  clarity?: string | null;
  metaPixel?: string | null;
  linkedinPartner?: string | null;
  linkedinLeadConversion?: string | null;
  microsoftAds?: string | null;
  /** Lets the publisher tell Bing, Yandex and other IndexNow engines about new and changed pages. */
  indexNowKey?: string | null;
  searchConsoleProperty?: string | null;
  blockTrainingCrawlers?: boolean | null;
  matomoSiteId?: string | number | null;
  googleVerification?: string | null;
  bingVerification?: string | null;
  yandexVerification?: string | null;
  pinterestVerification?: string | null;
  facebookVerification?: string | null;
  ahrefsVerification?: string | null;
  /** Files a tool asks to find at the top of the site, e.g. google1234abcd.html. */
  verificationFiles?: { name?: string | null; content?: string | null }[] | Record<string, { name?: string | null; content?: string | null }> | null;
  /** Admin → Conversion APIs: which platforms the server also reports enquiries to (ga4 holds the measurement ID). */
  serverSide?: { ga4?: string | null; uet?: boolean; linkedin?: boolean } | null;
}

export interface LegalEntity {
  name: string;
  market: string;
  country: string;
  registrationLabel: string | null;
  registrationNumber: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  primary: boolean;
  showOnWebsite: boolean;
}

export type HeroBackground = 'waves' | 'waves-only' | 'plain';
export type LandingPhotoDisplay = 'auto' | 'inline' | 'background' | 'hidden';

export interface HeroDesign {
  background?: HeroBackground | null;
  landingPhoto?: LandingPhotoDisplay | null;
  linkLabel?: string | null;
  linkIcon?: string | null;
  linkIconImage?: string | null;
  durationIcon?: string | null;
  durationIconImage?: string | null;
  productsLimit?: number | string | null;
  productsMoreLabel?: string | null;
  summaryVisible?: boolean | null;
  summary?: Partial<Record<'products' | 'mandatory' | 'upcoming' | 'sectors' | 'sections', {
    label?: string | null;
    icon?: string | null;
    iconImage?: string | null;
  }>> | null;
}

export interface Site {
  heroDesign?: HeroDesign | null;
  sampleCertificates?: {
    path: string;
    heading?: string | null;
    description?: string | null;
    image?: string | null;
    imageAlt?: string | null;
  }[];
  name: string;
  tagline: string;
  description: string;
  url: string;
  /** Uploaded favicon (absolute URL); the bundled /favicon.png is used when empty. */
  favicon?: string | null;
  /** Uploaded header logo (absolute URL); the bundled logo is used when empty. */
  logo?: string | null;
  /** Light blue wash behind every page hero. Empty keeps the default light blue. */
  heroColor?: string | null;
  /** Watermark image, animated GIF or short video behind every page hero. Empty uses the quality lab photo. */
  heroWatermark?: string | null;
  /** When false, heroes keep the colour wash only. Defaults to shown. */
  heroWatermarkVisible?: boolean;
  /** Hue applied to the hero watermark. Defaults to ocean blue. */
  heroWatermarkHue?: string | null;
  /** Admin → Site settings → Branding. Tokens are CSS variables applied on every page. */
  colors?: {
    brand: string;
    accent: string;
    cta: string;
    heading: string;
    body: string;
    tokens?: Record<string, string>;
  };
  contact: {
    phone: string;
    phoneE164: string;
    whatsapp: string;
    email: string;
    address: string;
    hours: string;
    responseTime: string;
  };
  privacy?: { version: string; grievanceOfficer: string; grievanceEmail: string; applicationMonths?: number; consentLogMonths?: number; ipDays?: number };
  careers?: { headline: string; intro: string; perks: { title: string; text: string }[]; generalApplications: boolean };
  /** Admin → Settings → Equipment. Missing means the catalogue is shown. */
  equipment?: { enabled?: boolean };
  /** Admin → Settings → Payments; never carries the gateway keys. */
  payments?: {
    enabled: boolean;
    gateway: string | null;
    testMode: boolean;
    currency: string;
    minAmount: number;
    maxAmount: number;
    heading: string;
    intro: string;
  };
  /** Admin → Settings → Company entities: the companies sharing the brand, main company first. */
  entities?: LegalEntity[];
  integrations?: Integrations;
  offices?: Office[];
  social?: Partial<Record<'linkedin' | 'youtube' | 'instagram' | 'facebook' | 'twitter' | 'pinterest', string | null>>;
  rating?: { value?: number | string | null; count?: number | string | null; url?: string | null } | null;
  process: { title: string; text: string; icon?: string | null; iconImage?: string | null }[];
  home?: Partial<Home>;
  leadForm?: Partial<Record<
    | 'title' | 'subtitle' | 'button' | 'privacyNote'
    | 'nameLabel' | 'phoneLabel' | 'emailLabel' | 'productLabel' | 'productPlaceholder'
    | 'contactTitle' | 'contactSubtitle' | 'contactButton'
    | 'successTitle' | 'successText',
    string | null
  >>;
  popup?: {
    enabled?: boolean;
    title?: string | null;
    subtitle?: string | null;
    button?: string | null;
    delay?: number | string | null;
    image?: string | null;
    imageAlt?: string | null;
    imageFocus?: 'left' | 'center' | 'right' | null;
  };
  /** Admin → Website → Contact boxes, merged over the defaults by the API; read it through getContactBoxes(). */
  contactBoxes?: Record<string, Record<string, unknown> | undefined>;
  /** Admin → Website → Page wording, merged over the defaults by the API; read it through getPageCopy(). */
  pageCopy?: Record<string, Record<string, unknown> | undefined>;
  autolinksEnabled?: boolean;
  autolinksMax?: number | string | null;
  autolinks?: AutolinkRule[];
  taxonomy?: { groups?: Record<string, string>; testCategories?: TestCategory[]; testCategoryIconAlign?: IconAlign | null };
  nav: Link[] | SiteNavItem[];
  footer: {
    columns: { title: string; links: Link[] }[];
    portals: Link[];
    /** Links in the bottom bar next to "Cookie settings"; older data without it uses Privacy + Sitemap. */
    bottomLinks?: Link[];
    /** null when the admin switched the newsletter box off. */
    newsletter?: { title: string; text: string } | null;
    /** "{year}" is replaced with the current year. */
    copyright?: string;
  };
}

/** An industry on the Product testing page; a testing service can belong to several. */
export interface TestCategory {
  slug: string;
  label: string;
  icon: string;
  iconImage?: string | null;
  blurb: string;
}

/** A Google Material Symbols icon name, e.g. "verified". */
type IconName = string | null;
/** Where a section's icons sit in each card: see lib/iconAlign. */
type IconAlign = 'left' | 'center' | 'right';
type IconSize = 'small' | 'medium' | 'large' | 'full';
/** Landing-page photo layout from the admin: see lib/photoLayout. */
type PhotoAlign = 'left' | 'center' | 'right';
type PhotoSize = 'small' | 'medium' | 'large' | 'full';
type PhotoFocus = 'center' | 'top' | 'bottom' | 'left' | 'right';
type PhotoLayout = { image_align?: PhotoAlign | null; image_side?: PhotoAlign | null; image_size?: PhotoSize | null; image_focus?: PhotoFocus | null };
/** An icon uploaded in the admin (absolute URL); replaces the named icon. */
type IconImage = string | null;

interface HomeSection {
  visible: boolean;
  eyebrow?: string | null;
  heading?: string | null;
  linkLabel?: string | null;
  linkUrl?: string | null;
  /** "Icon position" for sections with icon cards. */
  iconAlign?: IconAlign | null;
}

export interface HomeTile {
  title: string;
  text: string;
  href?: string | null;
  icon?: IconName;
  iconImage?: IconImage;
}

/** Everything on the home page, edited in Admin → Website → Home page. */
export interface Home {
  tickerUpdates?: boolean;
  seo: { title: string; description: string } & Pick<Seo, 'schemaMode' | 'schema'>;
  hero: {
    badge?: string | null;
    title: string;
    highlight?: string | null;
    intro?: string | null;
    buttonLabel?: string | null;
    buttonLink?: string | null;
    showPhone?: boolean;
    /** Site search under the headline instead of the main button and phone number. */
    showSearch?: boolean;
    /** Shown beside the headline when the enquiry form is off. */
    pillars?: { title: string; text?: string | null; icon?: string | null; iconImage?: string | null; image?: string | null }[];
    showForm?: boolean;
    formTitle?: string | null;
    formSubtitle?: string | null;
    image?: string | null;
    imageAlt?: string | null;
    imageAnimated?: boolean;
    /** Extra hero files that scroll on their own. Empty keeps the single hero image. */
    slides?: { image: string; imageAlt?: string | null; animated?: boolean }[];
    slideSeconds?: number | null;
    overlay?: 'light' | 'dark';
    position?: 'center' | 'top' | 'bottom' | 'left' | 'right';
  };
  clientLogosEnabled: boolean;
  /** Same strip under the hero of certification and testing service pages. */
  clientLogosOnServices?: boolean;
  clientLogosTitle?: string | null;
  clientLogos: { name: string; image: string | null; url?: string | null }[];
  stats: { visible: boolean; iconAlign?: IconAlign | null; items: { value: string; label: string; icon?: IconName; iconImage?: IconImage }[] };
  marks: { visible: boolean; title?: string | null; items?: { id: string; label: string; href: string }[] };
  popular: HomeSection & {
    items: { path: string; icon?: IconName; iconImage?: IconImage }[];
    featuredIcons?: { path: string; iconImage?: IconImage }[];
  };
  explore: HomeSection & { items: HomeTile[] };
  industries: HomeSection;
  whatWeDo?: HomeSection & { intro?: string | null; items: HomeTile[] };
  process: HomeSection & {
    intro?: string | null;
    items: HomeTile[];
  };
  testingProcess?: { items: HomeTile[] };
  whyUs: HomeSection & { intro?: string | null; items: HomeTile[] };
  testimonials: HomeSection;
  fieldwork?: HomeSection & {
    intro?: string | null;
    /** upcoming: soonest first, topped up with the latest past events; recent: newest published; picked: `events` in that order. */
    eventsShow?: 'upcoming' | 'recent' | 'picked';
    eventsCount?: number | string | null;
    /** Event slugs, used when eventsShow is "picked". */
    events?: string[];
    eventsHeading?: string | null;
  };
  /** One column per post type with its newest posts. */
  latest?: HomeSection & { intro?: string | null; types?: PostType[]; perType?: number | string | null };
  promos: { visible: boolean; items: (HomeTile & { eyebrow?: string | null; image?: string | null; imageAlt?: string | null })[] };
  faq: HomeSection & { intro?: string | null; items: { q: string; a: string }[] };
  /** Headings and lines on the current home page and header, edited under Website → Home page. */
  copy?: HomeCopy;
  /** True after Current page text has been saved, or while that text is being previewed. */
  copySaved?: boolean;
}

export interface HomeCopy {
  heroKicker?: string | null;
  heroTitle?: string | null;
  heroTitleLine2?: string | null;
  heroIntro?: string | null;
  heroPrimaryLabel?: string | null;
  heroPrimaryLink?: string | null;
  heroSecondaryLabel?: string | null;
  heroSecondaryLink?: string | null;
  heroSecondaryVisible?: boolean;
  heroImageVisible?: boolean;
  stripVisible?: boolean;
  strip?: { label: string; href: string }[];
  expertiseVisible?: boolean;
  expertiseKicker?: string | null;
  expertiseHeading?: string | null;
  expertiseText?: string | null;
  expertiseLink?: string | null;
  expertiseLinkUrl?: string | null;
  tickerVisible?: boolean;
  tickerLive?: string | null;
  tickerLabel?: string | null;
  tickerNewsKind?: string | null;
  tickerTipKind?: string | null;
  tickerTipsVisible?: boolean;
  tickerTips?: { title: string; href: string; publishedAt?: string | null }[];
  viewDetails?: string | null;
  industriesKicker?: string | null;
  industriesLinkHint?: string | null;
  whyKicker?: string | null;
  processKicker?: string | null;
  reachVisible?: boolean;
  reachKicker?: string | null;
  reachHeading?: string | null;
  reachText?: string | null;
  reachLink?: string | null;
  reachLinkUrl?: string | null;
  markets?: { path: string; mark: string; country: string }[];
  auditsHeading?: string | null;
  auditsLink?: string | null;
  eventsLink?: string | null;
  pastEvent?: string | null;
  eventsNote?: string | null;
  eventsNoteLink?: string | null;
  exploreIntro?: string | null;
  exploreSeeAll?: string | null;
  exploreMore?: string | null;
  latestKicker?: string | null;
  faqLink?: string | null;
  ctaVisible?: boolean;
  ctaHeading?: string | null;
  ctaText?: string | null;
  ctaButton?: string | null;
  ctaLink?: string | null;
  subscribed?: string | null;
  unsubscribed?: string | null;
  headerTalk?: string | null;
  headerSearch?: string | null;
  headerCall?: string | null;
  headerViewAll?: string | null;
  headerAll?: string | null;
  nav?: { id: string; label: string }[];
  navGroups?: { label: string; description?: string | null }[];
  navLinks?: { href: string; label: string; description?: string | null }[];
}

export type ServiceKind = 'certification' | 'testing' | 'registration' | 'quality';

export interface Seo {
  title?: string;
  description?: string;
  keyword?: string;
  ogTitle?: string;
  ogDescription?: string;
  image?: string;
  canonical?: string;
  robots?: string;
  reviewer?: string;
  reviewerCredentials?: string;
  reviewerUrl?: string;
  reviewedAt?: string;
  /** Admin "Rich snippets": add to the automatic structured data, or replace it. */
  schemaMode?: 'add' | 'replace';
  schema?: Record<string, unknown>[];
}

type SectionKey = 'body' | 'documents' | 'steps' | 'timeline' | 'costs' | 'validity' | 'faqs' | 'products';

export interface ServiceSummary {
  directAnswer?: string | null;
  price?: string | null;
  time?: string | null;
  authority?: string | null;
  validity?: string | null;
  documents?: string | null;
  projectTitle?: string | null;
  projectText?: string | null;
}

export interface ServiceDetail {
  summaryDetails?: ServiceSummary | null;
  heroBackground?: HeroBackground | null;
  heroStepsVisible?: boolean | null;
  heroStepsLinkLabel?: string | null;
  productsLimit?: number | string | null;
  productsMoreLabel?: string | null;
  productsMoreMode?: 'expand' | 'standards' | null;
  productsMoreCategory?: string | null;
  tipVisible?: boolean | null;
  sectionTabsVisible?: boolean | null;
  sectionTabLabels?: Partial<Record<'overview' | 'documents' | 'process' | 'products' | 'cost' | 'validity' | 'faq', string | null>> | null;
  hiddenSectionTabs?: Partial<Record<'overview' | 'documents' | 'process' | 'products' | 'cost' | 'validity' | 'faq', boolean | null>> | null;
  heroStepsLinkIcon?: string | null;
  heroStepsLinkIconImage?: string | null;
  heroStepsDurationIcon?: string | null;
  heroStepsDurationIconImage?: string | null;
  seoTitle?: string;
  seoDescription?: string;
  eyebrow?: string;
  headline?: string;
  lead?: string;
  keyFacts?: { label: string; value: string }[];
  includes?: string[];
  overview?: string[];
  /** Rich-text introduction (HTML, sanitised by the backend). */
  body?: string;
  sections?: { label?: string; heading: string; html: string }[];
  timeline?: { phase: string; duration: string }[];
  headings?: Partial<Record<SectionKey, string>>;
  intros?: Partial<Record<SectionKey, string>>;
  documents?: { title: string; items: string[] }[];
  steps?: { title: string; duration?: string; text: string; icon?: string | null; iconImage?: string | null }[];
  consequences?: { title: string; text: string; items: { title: string; text: string }[] };
  table?: { title: string; note?: string; columns: string[]; rows: string[][] };
  tip?: { title: string; text: string };
  costs?: { title: string; text: string }[];
  validity?: string[];
  faqs?: { q: string; a: string }[];
  related?: string[];
}

export interface Service {
  path: string;
  url: string;
  slug: string;
  title: string;
  kind: ServiceKind;
  region: string | null;
  group: string | null;
  testCategories?: string[];
  summary: string;
  featured: boolean;
  icon?: string | null;
  image?: string | null;
  detail?: ServiceDetail | null;
  updatedAt?: string | null;
  seo?: Seo;
  /** The "Trusted by" client logo strip after the content, ticked per page in the admin. */
  showClientLogos?: boolean;
}

export interface Industry {
  slug: string;
  url: string;
  name: string;
  icon: string;
  iconImage?: string | null;
  /** Uploaded photo (absolute URL); the bundled photo for the slug is used when empty. */
  image?: string | null;
  summary: string;
  intro: string;
  highlights: string[];
  /** Option 1: marks, approvals and registrations for the industry. */
  certification: { text?: string | null; services: Service[] };
  /** Option 2: lab tests, plus the product-testing industries that list every test. */
  testing: { text?: string | null; services: Service[]; categories: { slug: string; label: string; url: string; count: number }[] };
  seo?: Seo;
  /** The "Trusted by" client logo strip after the content, ticked per page in the admin. */
  showClientLogos?: boolean;
}

export interface Testimonial {
  id?: number;
  name: string;
  context: string;
  rating: number;
  quote: string;
  photo?: string | null;
}

export type PostType = 'blog' | 'news' | 'audit' | 'update';

export interface Author {
  name: string;
  slug: string;
  url: string;
  role?: string | null;
  company?: string | null;
  shortBio?: string | null;
  bio?: string | null;
  photo?: string | null;
  credentials?: string | null;
  experienceYears?: number | null;
  expertise?: string[];
  links?: Record<string, string>;
}

export interface Scheme {
  name: string;
  slug: string;
}

export type WorkType = 'audit' | 'inspection' | 'case_study';

export interface Post {
  type: PostType;
  slug: string;
  url: string;
  title: string;
  excerpt: string;
  image: string | null;
  imageAlt: string;
  imageWidth?: number | null;
  imageHeight?: number | null;
  category: { name: string; slug: string } | null;
  /** Industry the post is about; the resource lists filter by it. */
  industry?: { name: string; slug: string } | null;
  /** Certifications an audit covers (BIS ISI, MSDS…); the Audits list and landing pages filter by them. */
  schemes?: Scheme[];
  workType?: WorkType | null;
  workTypeLabel?: string | null;
  author: Author | null;
  readingTime: number | null;
  publishedAt: string | null;
  updatedAt: string | null;
  content?: string | null;
  faqs?: { q: string; a: string }[];
  seo?: Seo;
  /** The "Trusted by" client logo strip after the content, ticked per page in the admin. */
  showClientLogos?: boolean;
  notificationNumber?: string | null;
  governmentSource?: string | null;
  effectiveDate?: string | null;
  affectedProducts?: string[];
  technicalExplanation?: string | null;
  relatedServices?: { title: string; url: string; path: string }[];
}

export interface EventItem {
  slug: string;
  url: string;
  title: string;
  type: string;
  typeLabel?: string;
  startsAt: string;
  endsAt: string | null;
  location: string | null;
  industry?: { name: string; slug: string } | null;
  /** Certifications exhibitors usually need; the Events list filters by them. */
  schemes?: Scheme[];
  externalUrl: string | null;
  price: string | null;
  excerpt: string | null;
  image: string | null;
  imageAlt?: string | null;
  imageWidth?: number | null;
  imageHeight?: number | null;
  publishedAt?: string | null;
  updatedAt?: string | null;
  content?: string | null;
  seo?: Seo;
  /** The "Trusted by" client logo strip after the content, ticked per page in the admin. */
  showClientLogos?: boolean;
}

export type RegulationStatus = 'mandatory' | 'upcoming' | 'deferred' | 'cdsco' | 'voluntary' | 'rescinded';

/** One Indian Standard on a standards page, with the compliance data imported from the BIS / BEE library. */
export interface StandardProduct {
  is_number: string;
  name: string;
  image?: string;
  status?: RegulationStatus;
  since?: string;
  mandatory_from?: string;
  order?: string;
  hsn?: string;
  sector?: string;
  fee_large?: number;
  fee_medium?: number;
  fee_small?: number;
  fee_micro?: number;
  unit_fee?: string;
  test_min?: number;
  test_max?: number;
  labs?: number;
  lab_names?: string;
  note?: string;
  /** Superseded standard(s) still accepted during a transition, e.g. "IS 13252 (Part 1):2010". */
  replaces?: string;
}

/** One row of /resources/standards/products.json, behind the BIS fee finder. */
export interface FinderProduct {
  /** Product name */
  n: string;
  /** IS number, e.g. "IS 302 (Part 1) : 2024" */
  i: string;
  /** HSN code */
  h?: string;
  s: 'isi' | 'crs';
  /** "Mandatory since 3 Jul 2013" */
  w?: string;
  /** ISI minimum marking fee per year: micro, small, medium, large */
  f?: [number, number, number, number];
  /** ISI marking fee per unit, e.g. "₹2 per piece" */
  u?: string;
  /** Lowest lab testing charge */
  t?: number;
  /** Superseded IS number(s), so a search for the old number still finds the product */
  r?: string;
}

export interface Standard {
  title: string;
  slug: string;
  path: string;
  url: string;
  category?: { title: string; slug: string; url: string } | null;
  summary: string;
  scheme: 'isi' | 'crs' | 'bee' | 'iso' | null;
  regulationStatus: RegulationStatus | null;
  statusLabel: string | null;
  mandatorySince: string | null;
  mandatoryFrom: string | null;
  sector: string | null;
  isNumbers: string[];
  isKeys: string[];
  productCount: number;
  feeMin: number | null;
  feeMax: number | null;
  testMin: number | null;
  description?: string | null;
  productsTitle?: string | null;
  products?: StandardProduct[];
  facts?: { label: string; value: string }[];
  technicalDetails?: {
    isNumber?: string | null;
    hsn?: string | null;
    qcoStatus?: string | null;
    qcoDate?: string | null;
    markingFee?: string | null;
    testingPrice?: string | null;
    recognisedLabs?: number | string | null;
    lastChecked?: string | null;
    officialOrder?: string | null;
  } | null;
  faqs?: { q: string; a: string }[];
  image?: string | null;
  imageAlt?: string | null;
  seo?: Seo;
  /** The "Trusted by" client logo strip after the content, ticked per page in the admin. */
  showClientLogos?: boolean;
  updatedAt?: string | null;
}

export interface StandardCategory {
  title: string;
  slug: string;
  group: 'mandatory' | 'voluntary' | 'bee' | 'management';
  groupLabel: string | null;
  url: string;
  description: string | null;
  image: string | null;
  seo: Seo;
  standards: Standard[];
}

export interface PageRecord {
  path: string;
  url: string;
  template: 'default' | 'policy' | 'landing' | 'hub' | 'about';
  title: string;
  excerpt: string | null;
  image: string | null;
  updatedAt: string | null;
  content?: string | null;
  blocks?: ({ sections?: Record<string, any>[]; summaryDetails?: ServiceSummary | null } & AboutBlocks) | null;
  seo?: Seo;
  /** The "Trusted by" client logo strip after the content, ticked per page in the admin. */
  showClientLogos?: boolean;
}

/** Sections of the "About us" page template; each is hidden when it has no items. */
export interface AboutBlocks {
  milestones?: { year: string; text: string }[];
  quality_standard?: string | null;
  quality_heading?: string | null;
  quality_text?: string | null;
  quality_points?: string[];
  quality_certificate_no?: string | null;
  quality_certified_by?: string | null;
  quality_image?: string | null;
  stats_heading?: string | null;
  stats?: { value: string; label: string }[];
  values_heading?: string | null;
  values_intro?: string | null;
  values_icon_align?: IconAlign | null;
  values?: { icon?: string | null; iconImage?: string | null; title: string; text: string }[];
  reasons_heading?: string | null;
  reasons_intro?: string | null;
  reasons_icon_align?: IconAlign | null;
  reasons?: { icon?: string | null; iconImage?: string | null; title: string; text: string }[];
}

/** A Google Ads landing page; every section is optional and omitted when empty. */
export interface LandingPageRecord {
  path: string;
  url: string;
  updatedAt: string | null;
  servicePath?: string | null;
  content?: {
    /** Section order for this page. Missing means the original order. */
    interactive_layout?: boolean;
    layout?: ({
      type: string;
      enabled?: boolean;
      menu?: string;
      id?: string;
      heading?: string;
      intro?: string;
      text?: string;
      button?: string;
      points?: string[];
      image?: string;
      image_alt?: string;
      image_caption?: string;
      items?: ({
        title?: string;
        text?: string;
        image?: string;
        image_alt?: string;
        alt?: string;
        caption?: string;
        href?: string;
        icon?: string;
        iconImage?: string;
      } & PhotoLayout)[];
    } & PhotoLayout)[];
    header?: { quote?: string; menu_quote?: string; whatsapp?: string; call?: string; show_phone?: boolean };
    images?: { align?: PhotoAlign | null; size?: PhotoSize | null; focus?: PhotoFocus | null };
    showcase?: {
      hidden?: boolean;
      heading?: string;
      intro?: string;
      mode?: 'append' | 'replace';
      position?: 'top' | 'middle' | 'bottom';
      points?: { title?: string; text?: string }[];
      button?: string;
      photos?: { image?: string; alt?: string; caption?: string; image_focus?: string }[];
    };
    msds_regulations?: {
      hidden?: boolean;
      heading?: string;
      intro?: string;
    } & Partial<Record<'ghs' | 'reach' | 'transport', {
      heading?: string;
      text?: string;
      points?: string[];
      image?: string;
      image_alt?: string;
      image_focus?: PhotoFocus;
    }>>;
    disclaimer_heading?: string;
    experience?: import('./unifiedLanding').LandingExperience;
    hero?: {
      photo_display?: string;
      headline?: string;
      subheadline?: string;
      points?: string[];
      price_note?: string;
      price_align?: IconAlign | null;
      reply_note?: string;
      cta?: string;
      form_title?: string;
      form_subtitle?: string;
      form_note?: string;
      form_button?: string;
      form_success?: string;
      name_label?: string;
      phone_label?: string;
      email_label?: string;
      product_label?: string;
      product_placeholder?: string;
      company_label?: string;
      certification_label?: string;
      certification?: string;
      email_required?: boolean;
      show_company?: boolean;
      company_required?: boolean;
      show_certification?: boolean;
      optional_label?: string;
      image?: string;
      image_alt?: string;
      backdrop?: string;
      backdrop_alt?: string;
      hue?: string;
    } & PhotoLayout;
    stats?: { value: string; label: string; icon?: string; iconImage?: string }[];
    stats_icon_align?: IconAlign;
    footer_note?: string;
    trust?: { heading?: string; logos_title?: string; hide_logos?: boolean; hide_rating?: boolean; rating_caption?: string };
    intro?: { heading?: string; text?: string; why?: string; products?: string; authority?: string; why_label?: string; products_label?: string; authority_label?: string; points?: string[]; image?: string; image_alt?: string; image_caption?: string } & PhotoLayout;
    scope?: { heading?: string; intro?: string; items?: { title: string; text?: string }[] };
    /** `schemes` / `types`: show only audits with these certification tags and work types. */
    work?: { hidden?: boolean; heading?: string; intro?: string; schemes?: string[]; types?: WorkType[]; posts?: string[]; photos?: ({ image: string; alt: string; caption?: string } & PhotoLayout)[] };
    video?: { url?: string; heading?: string; title?: string; text?: string };
    /** Beside the card title: `image` (a mark or logo, e.g. the ISI mark), else `iconImage`, else the named `icon`. */
    options?: {
      heading?: string;
      intro?: string;
      price_label?: string;
      timeline_label?: string;
      /** When false, option cards hide the price column. Empty keeps the price column. */
      show_price?: boolean | null;
      /** Alignment of the timeline or price row when only one of them is shown. */
      meta_align?: IconAlign | null;
      icon_align?: IconAlign;
      icon_size?: IconSize;
      items?: ({ title: string; audience?: string; timeline?: string; price?: string; button?: string; link?: string; link_label?: string; points?: string[]; icon?: string; iconImage?: string; icon_size?: IconSize; image?: string; image_alt?: string; image_caption?: string } & PhotoLayout)[];
    };
    compare?: { heading?: string; intro?: string; bad_title?: string; bad?: string[]; good_title?: string; good?: string[] };
    checklist?: { heading?: string; intro?: string; groups?: { title?: string; items?: string[] }[]; note?: string; image?: string; image_alt?: string; image_caption?: string } & PhotoLayout;
    disclaimer?: string;
    steps?: { heading?: string; icon_align?: IconAlign; items?: { title: string; text?: string; icon?: string; iconImage?: string }[] };
    benefits?: { heading?: string; image?: string; image_alt?: string; icon_align?: IconAlign; items?: { icon?: string; iconImage?: string; title: string; text?: string }[] } & PhotoLayout;
    related?: {
      heading?: string; intro?: string; keywords?: (string | { text?: string; href?: string })[]; ask?: string; ask_prefix?: string;
      additional_mode?: 'auto' | 'custom' | 'none';
      additional_products?: (string | { text?: string; href?: string })[];
      more_button?: string; less_button?: string; product_note?: string; hide_product_note?: boolean;
    };
    /** The reviews themselves are the website-wide testimonials. */
    reviews?: { heading?: string; hidden?: boolean; link_label?: string; rating_caption?: string };
    faqs?: { heading?: string; intro?: string; help_title?: string; help_text?: string; items?: { question: string; answer: string }[] };
    /** The offices themselves come from Website → Offices. */
    offices?: { hidden?: boolean; heading?: string; intro?: string; directions?: string };
    closing?: { heading?: string; text?: string; call_label?: string; show_call?: boolean };
    finder?: {
      enabled?: boolean;
      heading?: string;
      intro?: string;
      search_by?: string;
      show_label?: string;
      more_label?: string;
      explore_label?: string;
      mode_name?: string;
      mode_is?: string;
      mode_hsn?: string;
      mode_name_hint?: string;
      mode_is_hint?: string;
      mode_hsn_hint?: string;
      suggestions?: string[];
      crs_fee_micro?: number | string;
      crs_fee_small?: number | string;
      crs_fee_medium?: number | string;
      crs_fee_large?: number | string;
      crs_test_from?: number | string;
      isi_application_fee?: number | string;
      isi_licence_fee?: number | string;
      isi_audit_fee?: number | string;
      consulting_note?: string;
    };
  };
  seo?: Seo;
}

export interface Vacancy {
  slug: string;
  url: string;
  title: string;
  department: string | null;
  employmentType: 'FULL_TIME' | 'PART_TIME' | 'CONTRACTOR' | 'TEMPORARY' | 'INTERN';
  employmentTypeLabel: string;
  workplace: 'onsite' | 'hybrid' | 'remote';
  workplaceLabel: string;
  city: string | null;
  region: string | null;
  country: string;
  location: string;
  experience: string | null;
  experienceMin: number | null;
  experienceMax: number | null;
  salary: { min: number | null; max: number | null; currency: 'INR'; unit: 'YEAR' } | null;
  openings: number;
  summary: string | null;
  description: string | null;
  skills: string[];
  postedAt: string | null;
  closesAt: string | null;
  updatedAt: string | null;
}

export interface EquipmentCategory {
  name: string;
  slug: string;
  url: string;
  heading?: string | null;
  summary: string | null;
  intro?: string | null;
  image: string | null;
  imageAlt: string | null;
  instrumentCount?: number;
  seo?: Seo;
}

export interface EquipmentInstrument {
  name: string;
  slug: string;
  url: string;
  category: { name: string; slug: string; url: string } | null;
  brand: string | null;
  manufacturer: string | null;
  modelNumber: string | null;
  subcategory: string | null;
  summary: string | null;
  productType: string | null;
  measurementRange: string | null;
  industry: string | null;
  industries: string[];
  availability: string | null;
  calibrationStatus: string | null;
  calibrationSource: string | null;
  calibrationDate: string | null;
  calibrationDetails: string | null;
  featured: boolean;
  image: string | null;
  imageAlt: string | null;
  images?: string[];
  features?: string[];
  specifications: { parameter: string; value: string }[];
  applications: string[];
  standards: string[];
  documents?: { label: string; url: string }[];
  description?: string | null;
  related?: {
    name: string;
    slug?: string;
    url: string;
    category?: { name: string; slug: string; url: string } | null;
    brand: string | null;
    modelNumber: string | null;
    summary: string | null;
    featured?: boolean;
    image: string | null;
    imageAlt?: string | null;
    specifications?: { parameter: string; value: string }[];
  }[];
  seo?: Seo;
}

export interface EquipmentPageCopy {
  kicker: string;
  heading: string;
  lead: string;
  heroImage?: string | null;
  heroImageAlt?: string | null;
  exploreButton?: string;
  heroQuoteButton?: string;
  searchHeading: string;
  searchCopy: string;
  searchButton?: string;
  featuredHeading: string;
  featuredCopy: string;
  categoriesHeading: string;
  categoriesCopy: string;
  brandsHeading?: string;
  industriesHeading: string;
  partnerHeading: string;
  partnerCopy: string;
  whyHeading: string;
  why: { title: string; text: string }[];
  quoteHeading: string;
  quoteCopy: string;
  quotePageHeading: string;
  quotePageCopy: string;
  quoteHeroImage?: string | null;
  quoteHeroImageAlt?: string | null;
  quoteSeoTitle?: string;
  quoteSeoDescription?: string;
  categorySearchCopy?: string;
  categoryFeaturedHeading?: string;
  categoryFeaturedCopy?: string;
  categoryInstrumentsHeading?: string;
  categoryInstrumentsCopy?: string;
  filterHeading?: string;
  requestPricingLabel?: string;
  viewDetailsButton?: string;
  requestQuoteButton?: string;
  instrumentDescriptionHeading?: string;
  instrumentFeaturesHeading?: string;
  instrumentCalibrationHeading?: string;
  instrumentSpecsHeading?: string;
  instrumentIndustriesHeading?: string;
  instrumentApplicationsHeading?: string;
  instrumentStandardsHeading?: string;
  instrumentDownloadsHeading?: string;
  instrumentRelatedHeading?: string;
  instrumentRelatedCopy?: string;
  instrumentFeaturedHeading?: string;
  instrumentFeaturedCopy?: string;
  instrumentQuoteButton?: string;
  instrumentAskButton?: string;
  missingTitle: string;
  missingCopy: string;
  missingButton: string;
  quoteProductName: string;
  quoteProductModel: string;
  quoteName: string;
  quoteCompany: string;
  quoteEmail: string;
  quotePhone: string;
  quoteCountry: string;
  quoteLocation: string;
  quoteQuantity: string;
  quoteRequirements: string;
  quoteAttachment: string;
  quoteButton: string;
  quoteDialogKicker: string;
  quoteDialogTitle: string;
  seoTitle: string;
  seoDescription: string;
}

export interface EquipmentCatalogue {
  enabled: boolean;
  categories: EquipmentCategory[];
  instruments: EquipmentInstrument[];
  brands: { name: string; slug: string; logo: string | null }[];
  industries?: string[];
  page?: EquipmentPageCopy;
}