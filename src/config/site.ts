import type { ContentType, ListingCategory, SiteConfigPayload, TravelZoneSlug } from '../types/cms';

export const SITE_CONFIG = {
  brandName: 'Tourism Saskatchewan',
  tagline: 'Explore the Unexpected',
  basePath: (import.meta.env?.BASE_URL || '/').replace(/\/+$/, '') || '',
  defaultTitle: 'Tourism Saskatchewan | Explore the Unexpected',
  defaultDescription:
    'Plan your Saskatchewan trip across four travel zones: Northern Lights & Waterways, Unlimited Lakes & Parkland, Prairie Life & City Lights, and Living Skies & Badlands.',
};

/**
 * Authorized official Tourism Saskatchewan photography stored locally in /public/official-media/.
 */
export const DEMO_IMAGES = {
  // Homepage official hero, banners, and feature photography
  heroBanner: '/official-media/homepage-banner-winter2.jpg',
  heroLivingSkies: '/official-media/dark-skies-photography-saskatchewan1.png',
  winterBanner: '/official-media/pemiska-winter-2027.png',
  travelZonesBg: '/official-media/dark-skies-in-saskatchewan.png',
  ctaBannerBg: '/official-media/ss00281-large.jpg',

  // Homepage Get Inspired 6 cards (official vertical/box photography)
  boxUniqueStays: '/official-media/provincial-parks-summer-box.jpg',
  boxEvents: '/official-media/summer-events-box1.jpg',
  boxBirding: '/official-media/birdwatching-sask-summer-box.jpg',
  boxDarkSkies: '/official-media/stargazing-sask-summer-box.jpg',
  boxIndigenous: '/official-media/indigenous-experiences-box-summer.jpg',
  boxFoodDrink: '/official-media/food-and-drink-box-summer.jpg',

  // Travel Zones (portrait cards + landscape banners)
  zoneNorthernCard: '/official-media/oa03324-smallcard.jpg',
  zoneLakesCard: '/official-media/narrow-hills320x4001.jpg',
  zonePrairieCard: '/official-media/tz_card3.jpg',
  zoneBadlandsCard: '/official-media/tz_card41.jpg',

  northernAurora: '/official-media/oa03324-large.jpg',
  lakesParkland: '/official-media/np00071-large.jpg',
  prairieCities: '/official-media/ts_regina_july2024_0269_hr-large.jpg',
  badlandsSandhills: '/official-media/np00290-large.jpg',

  // Parks (official cards & banners)
  provincialParksCard: '/official-media/provincial-parks-summer-box1.jpg',
  nationalParksCard: '/official-media/national-parks-summer-box.jpg',
  regionalParksCard: '/official-media/regional-parks-summer-box.jpg',
  provincialParksHero: '/official-media/pp00004-large.jpg',
  nationalParksHero: '/official-media/tourism-saskatchewan_grasslands_astrophotography-2-large.jpg',

  // Experience Providers, Stories, and Passion Pursuits
  indigenousHeritage: '/official-media/co00148-large.jpg',
  lodgeResort: '/official-media/20190601_elkridge_summer_campaign_0595-small.jpg',
  golfParkland: '/official-media/oa02635-small.jpg',
  culinaryDining: '/official-media/fd00039-large.jpg',
  mineralSpa: '/official-media/ss00181-large.jpg',
  summerFestival: '/official-media/sasktel-centre-concert-events.jpg',
  winterSnowmobile: '/official-media/wt00511-large.jpg',
  birdingWetlands: '/official-media/boardwalk-into-the-light---braeden-mckay---buffalo-pound-pp-large.jpg',
  campgroundTwilight: '/official-media/familyfriendlycamping_thumbnail.jpg',
  artisanGallery: '/official-media/remai-modern-large.jpg',
  darkSkies: '/official-media/np00295-large.jpg',
  storiesBanner: '/official-media/pemiska-29-large.jpg',
  photoContestWinner: '/official-media/exploresask-photo-contest-grand-prize-winner-2024.jpg',
  sunriseSunsetStory: '/official-media/np00296-large.jpg',
  grasslandsNightStory: '/official-media/np00286-medium.jpg',
  travelOffersBanner: '/official-media/dsc07566-large.jpg',
};

export const DEFAULT_SITE_CONFIG: SiteConfigPayload = {
  heroHeading: 'Explore the Unexpected',
  heroSubheading: 'From vast prairies to boreal forests, Saskatchewan’s beauty will surprise you.',
  heroLocationLabel: 'Elk Ridge Resort · Waskesiu Lake · Lakes Parkland',
  heroImageUrl: DEMO_IMAGES.heroBanner,
  heroImageAlt: 'Winter twilight overlooking Elk Ridge Resort near Waskesiu Lake in Saskatchewan Lakes Parkland',
  splitBannerHeading: 'Explore the Sask Winter 101',
  splitBannerBody:
    "We've rounded up 101 iconic winter experiences from across the province that showcase the many ways to embrace the season. Explore the full list or plan your winter getaway across Saskatchewan.",
  splitBannerCtaLabel: 'Start Planning Your Trip',
  splitBannerCtaUrl: '/campaigns/explore-sask-winter-101',
  splitBannerImageUrl: DEMO_IMAGES.winterBanner,
  splitBannerImageAlt: 'Saskatchewan winter outdoor adventure showcasing the Sask Winter 101 seasonal campaign',
  travelZonesHeading: 'Explore Saskatchewan Travel Zones',
  travelZonesSubheading: 'Here, every step is a story. Each zone is unique. What will you find?',
  ctaBannerHeading: 'Plan Your Saskatchewan Adventure',
  communityGalleryTitle: '#ExploreSask',
  newsletterHeading: 'Subscribe Now!',
  newsletterBody: "Get the latest on what's happening in Saskatchewan straight to your email.",
  newsletterButtonLabel: 'Subscribe',
  treatyLandAcknowledgement:
    'We respectfully acknowledge that we are on Treaty 2, 4, 5, 6, 8, and 10 territory, the traditional lands of the Cree, Saulteaux, Dakota, Lakota, Nakota, and home of the Métis. We honour the Treaties made on these lands and are committed to moving forward in the spirit of reconciliation and collaboration.',
  footerHelpfulLinks: [
    { label: 'Contact Us', href: '/contact-us' },
    { label: 'Provincial Parks', href: '/places-to-go/parks/provincial-parks' },
    {
      label: 'Fish & Hunt Saskatchewan',
      href: 'https://fishhunt.tourismsaskatchewan.com',
      external: true,
      requiresDiscretion: true,
    },
    { label: 'Travel Media', href: '/travel-media' },
    { label: 'Travel Trade', href: '/travel-trade' },
  ],
};

export interface TravelZoneMeta {
  slug: TravelZoneSlug;
  name: string;
  tagline: string;
  imageUrl: string;
  cardImageUrl: string;
  imageAlt: string;
  route: string;
}

// Ordered to match the live tourismsaskatchewan.com Travel Zones spotlight section
export const TRAVEL_ZONES: TravelZoneMeta[] = [
  {
    slug: 'northern-lights-and-waterways',
    name: 'Northern Lights & Waterways',
    tagline: 'Boreal shield lakes, world-class aurora viewing, historic Churchill River canoe routes, and northern lodges.',
    imageUrl: DEMO_IMAGES.northernAurora,
    cardImageUrl: DEMO_IMAGES.zoneNorthernCard,
    imageAlt: 'Northern Lights & Waterways — boreal lakes and Canadian Shield waters in northern Saskatchewan',
    route: '/places-to-go/travel-zones/northern-lights-and-waterways',
  },
  {
    slug: 'unlimited-lakes-and-parkland',
    name: 'Unlimited Lakes & Parkland',
    tagline: 'Prince Albert National Park, Waskesiu, Candle Lake, Narrow Hills, boreal forest trails, and lakeside resorts.',
    imageUrl: DEMO_IMAGES.lakesParkland,
    cardImageUrl: DEMO_IMAGES.zoneLakesCard,
    imageAlt: 'Unlimited Lakes & Parkland — turquoise lakes and boreal forest in Saskatchewan parkland',
    route: '/places-to-go/travel-zones/unlimited-lakes-and-parkland',
  },
  {
    slug: 'prairie-life-and-city-lights',
    name: 'Prairie Life & City Lights',
    tagline: 'Saskatoon, Regina, Moose Jaw, Manitou Beach, Wanuskewin Heritage Park, festivals, and culinary experiences.',
    imageUrl: DEMO_IMAGES.prairieCities,
    cardImageUrl: DEMO_IMAGES.zonePrairieCard,
    imageAlt: 'Prairie Life & City Lights — vibrant city waterfront and urban prairie horizons in Saskatchewan',
    route: '/places-to-go/travel-zones/prairie-life-and-city-lights',
  },
  {
    slug: 'living-skies-and-badlands',
    name: 'Living Skies & Badlands',
    tagline: 'Grasslands National Park, Cypress Hills Dark-Sky Preserve, Great Sand Hills, and prehistoric badlands.',
    imageUrl: DEMO_IMAGES.badlandsSandhills,
    cardImageUrl: DEMO_IMAGES.zoneBadlandsCard,
    imageAlt: 'Living Skies & Badlands — dramatic badlands formations under wide Saskatchewan skies',
    route: '/places-to-go/travel-zones/living-skies-and-badlands',
  },
];

export const TRAVEL_ZONE_MAP: Record<TravelZoneSlug, TravelZoneMeta> = Object.fromEntries(
  TRAVEL_ZONES.map((z) => [z.slug, z])
) as Record<TravelZoneSlug, TravelZoneMeta>;

export interface ExperienceProviderCategoryMeta {
  slug: ListingCategory;
  label: string;
  route: string;
  description: string;
  heroImage: string;
  heroAlt: string;
}

export const EXPERIENCE_PROVIDER_CATEGORIES: ExperienceProviderCategoryMeta[] = [
  {
    slug: 'accommodations',
    label: 'Accommodations',
    route: '/trip-planning/experience-providers/accommodations',
    description: 'Hotels, resorts, lakeside cabins, historic inns, and boutique stays across Saskatchewan.',
    heroImage: '/official-media/20190601_elkridge_summer_campaign_0595-small.jpg',
    heroAlt: 'Elk Ridge Resort lodge nestled in Saskatchewan boreal parkland',
  },
  {
    slug: 'attractions',
    label: 'Attractions',
    route: '/trip-planning/experience-providers/attractions',
    description: 'Museums, cultural centres, heritage parks, galleries, and signature Saskatchewan landmarks.',
    heroImage: '/official-media/ch00586-large.jpg',
    heroAlt: 'Signature Saskatchewan cultural attraction and heritage landmark',
  },
  {
    slug: 'outdoor-adventure',
    label: 'Outdoor Adventure',
    route: '/trip-planning/experience-providers/outdoor-adventure',
    description: 'Guided canoeing, paddling, hiking, aurora expeditions, and four-season adventure outfitters.',
    heroImage: '/official-media/bcmproject_chadchicilopaddlingadventure_thumbnail.jpg',
    heroAlt: 'Guided canoeing and outdoor paddling expedition in Saskatchewan',
  },
  {
    slug: 'camping',
    label: 'Camping',
    route: '/trip-planning/experience-providers/camping',
    description: 'Campgrounds, RV parks, lakeside sites, and comfort camping across the province.',
    heroImage: '/official-media/tobin-lake-water-fight-family-camping.jpg',
    heroAlt: 'Family summer camping beside Tobin Lake in Saskatchewan',
  },
  {
    slug: 'food-and-entertainment',
    label: 'Food & Entertainment',
    route: '/trip-planning/experience-providers/food-and-entertainment',
    description: 'Prairie-to-plate restaurants, craft breweries, distilleries, theatres, and live music venues.',
    heroImage: '/official-media/fd00016-medium.jpg',
    heroAlt: 'Saskatchewan culinary dining and local craft hospitality experience',
  },
  {
    slug: 'golf',
    label: 'Golf',
    route: '/trip-planning/experience-providers/golf',
    description: 'Championship parkland, boreal forest, and prairie links golf courses throughout Saskatchewan.',
    heroImage: '/official-media/oa02635-small.jpg',
    heroAlt: 'Championship Saskatchewan golf course framed by pines and big skies',
  },
  {
    slug: 'shopping',
    label: 'Shopping',
    route: '/trip-planning/experience-providers/shopping',
    description: 'Local artisan studios, Indigenous art galleries, farmers markets, and independent boutiques.',
    heroImage: '/official-media/ev00158-small.jpg',
    heroAlt: 'Local Saskatchewan shopping market and artisan boutique',
  },
  {
    slug: 'spas-and-wellness',
    label: 'Spas & Wellness',
    route: '/trip-planning/experience-providers/spas-and-wellness',
    description: 'Mineral pools, Nordic spas, and restorative wellness retreats across Saskatchewan.',
    heroImage: '/official-media/ss00181-large.jpg',
    heroAlt: 'Restorative spa and wellness sanctuary in Saskatchewan',
  },
  {
    slug: 'tours-and-sightseeing',
    label: 'Tours & Sightseeing',
    route: '/trip-planning/experience-providers/tours-and-sightseeing',
    description: 'Guided wildlife safaris, dark-sky astronomy tours, Indigenous storytelling, and scenic excursions.',
    heroImage: '/official-media/at00430-large.jpg',
    heroAlt: 'Guided sightseeing tour through Saskatchewan landscapes',
  },
];

export const EXPERIENCE_PROVIDER_MAP: Record<ListingCategory, ExperienceProviderCategoryMeta> = Object.fromEntries(
  EXPERIENCE_PROVIDER_CATEGORIES.map((c) => [c.slug, c])
) as Record<ListingCategory, ExperienceProviderCategoryMeta>;

export function resolveAssetUrl(rawUrl: string | undefined | null): string {
  if (!rawUrl) return '';
  const trimmed = rawUrl.trim();
  if (/^https?:\/\//i.test(trimmed) || /^data:image\//i.test(trimmed)) return trimmed;
  const base = SITE_CONFIG.basePath;
  if (trimmed.startsWith('/')) {
    if (base && (trimmed === base || trimmed.startsWith(`${base}/`))) {
      return trimmed;
    }
    return `${base}${trimmed}`;
  }
  return `${base}/${trimmed.replace(/^\.\//, '')}`;
}

export function getCanonicalUrl(pathname: string): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
  const normalizedPath = pathname.startsWith('/') ? pathname : `/${pathname}`;
  const base = SITE_CONFIG.basePath;
  if (base && (normalizedPath === base || normalizedPath.startsWith(`${base}/`))) {
    return `${origin}${normalizedPath}`;
  }
  return `${origin}${base}${normalizedPath}`;
}

export function getPublicPathForContent(contentType: ContentType, slug: string): string {
  switch (contentType) {
    case 'destination':
      return `/places-to-go/travel-zones/${slug}`;
    case 'article':
      return `/blog/${slug}`;
    case 'campaign':
      return `/campaigns/${slug}`;
    case 'experience':
      return `/things-to-do/${slug}`;
    default:
      return `/page/${slug}`;
  }
}

export function isSafeHref(url: string | undefined | null): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  try {
    const parsed = new URL(trimmed);
    return ['http:', 'https:', 'mailto:', 'tel:'].includes(parsed.protocol);
  } catch {
    return false;
  }
}

export function formatIsoDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('en-CA', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  }
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-CA', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatIsoDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-CA', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function todayYmdLocal(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
