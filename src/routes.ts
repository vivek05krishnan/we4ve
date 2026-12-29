export interface RouteMeta {
  path: string;
  title: string;
  description: string;
  canonical: string;
  ogType?: 'website';
  ogImage?: string;
  robots?: string;
  breadcrumb?: string;
}

export const SITE_ORIGIN = 'https://we4ve.in';
export const DEFAULT_OG_IMAGE = `${SITE_ORIGIN}/og-we4ve.png`;

export const PUBLIC_ROUTES: RouteMeta[] = [
  {
    path: '/',
    title: 'WE4VE — We build ideas into products',
    description:
      'WE4VE is a software product company from Kochi, India. We design, develop and bring useful digital products to life.',
    canonical: `${SITE_ORIGIN}/`,
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
    breadcrumb: 'Home',
  },
  {
    path: '/products',
    title: 'Products — WE4VE',
    description:
      'Explore digital products made at WE4VE, including SeatCue — seat-side food ordering designed for cinema guests.',
    canonical: `${SITE_ORIGIN}/products`,
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
    breadcrumb: 'Products',
  },
  {
    path: '/products/seatcue',
    title: 'SeatCue — Cinema food ordering from your seat | WE4VE',
    description:
      'Order snacks from your cinema seat at any point in the film. Choose seat-side delivery or express counter pickup with SeatCue by WE4VE.',
    canonical: `${SITE_ORIGIN}/products/seatcue`,
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
    breadcrumb: 'SeatCue',
  },
  {
    path: '/about',
    title: 'About — WE4VE',
    description:
      'WE4VE is a software product company in Kochi, Kerala combining design thinking, creativity and thoughtful engineering.',
    canonical: `${SITE_ORIGIN}/about`,
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
    breadcrumb: 'About',
  },
  {
    path: '/contact',
    title: 'Contact — WE4VE',
    description:
      'Get in touch with WE4VE in Kochi, India for SeatCue enquiries, product ideas or business enquiries. Email support@we4ve.in.',
    canonical: `${SITE_ORIGIN}/contact`,
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
    breadcrumb: 'Contact',
  },
];

export const NOT_FOUND_META: RouteMeta = {
  path: '/404',
  title: 'Page not found — WE4VE',
  description: 'The page you are looking for could not be found on WE4VE.',
  canonical: `${SITE_ORIGIN}/404`,
  ogType: 'website',
  ogImage: DEFAULT_OG_IMAGE,
  robots: 'noindex,follow',
};

export function getRouteMeta(pathname: string): RouteMeta {
  const normalized = pathname !== '/' ? pathname.replace(/\/+$/, '') : '/';
  return PUBLIC_ROUTES.find((r) => r.path === normalized) ?? NOT_FOUND_META;
}

export function buildStructuredData(meta: RouteMeta): Record<string, unknown>[] {
  const org = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'WE4VE',
    url: `${SITE_ORIGIN}/`,
    logo: `${SITE_ORIGIN}/apple-touch-icon.png`,
    email: 'support@we4ve.in',
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Kochi',
      addressRegion: 'Kerala',
      addressCountry: 'IN',
    },
    sameAs: ['https://www.instagram.com/we4ve.in/'],
  };

  if (meta.path === '/404') return [org];

  const website = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'WE4VE',
    url: `${SITE_ORIGIN}/`,
  };

  const breadcrumbs: Array<{ name: string; item: string }> = [
    { name: 'Home', item: `${SITE_ORIGIN}/` },
  ];
  if (meta.path === '/products/seatcue') {
    breadcrumbs.push({ name: 'Products', item: `${SITE_ORIGIN}/products` });
    breadcrumbs.push({ name: 'SeatCue', item: meta.canonical });
  } else if (meta.path !== '/') {
    breadcrumbs.push({ name: meta.breadcrumb ?? meta.title, item: meta.canonical });
  }

  const graph: Record<string, unknown>[] = [
    org,
    website,
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: breadcrumbs.map((b, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: b.name,
        item: b.item,
      })),
    },
  ];

  if (meta.path === '/products/seatcue') {
    graph.push({
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: 'SeatCue',
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      description: meta.description,
      url: meta.canonical,
      publisher: { '@type': 'Organization', name: 'WE4VE' },
    });
  }

  return graph;
}
