import type { ContentStatus, ListingType, TravelZoneSlug } from '../types/cms';

export const SITE_CONFIG = {
  brandName: 'Tourism Saskatchewan',
  tagline: 'Explore the Unexpected',
  tollFreePhone: '1-877-237-2273',
  reginaPhone: '306-787-2300',
  officeAddress: '189-1621 Albert Street, Regina, SK S4P 2S5',
};

export const TRAVEL_ZONES: Array<{
  slug: TravelZoneSlug;
  name: string;
  tagline: string;
  description: string;
  imageUrl: string;
  imageAlt: string;
}> = [
  {
    slug: 'northern-lights-and-waterways',
    name: 'Northern Lights & Waterways',
    tagline: 'Boreal wilderness, shield lakes & aurora skies',
    description:
      'Over 100,000 northern lakes, cascading rivers, Athabasca Sand Dunes, and unforgettable northern lights viewing.',
    imageUrl: '/official-media/places-to-go-travel-zone-blt_athabasca-1f543304d0.jpg',
    imageAlt: 'Northern Saskatchewan lakes and sand dunes',
  },
  {
    slug: 'unlimited-lakes-and-parkland',
    name: 'Unlimited Lakes & Parkland',
    tagline: 'Prince Albert National Park, resorts & trails',
    description:
      'Aspen parkland, sandy resort beaches, Waskesiu Lake, boreal golf courses, and four-season trail adventures.',
    imageUrl: '/official-media/places-to-go-travel-zone-bcmproject_trailsinpanp-40d437435e.jpg',
    imageAlt: 'Trails through Prince Albert National Park',
  },
  {
    slug: 'prairie-life-and-city-lights',
    name: 'Prairie Life & City Lights',
    tagline: 'Arts, culinary craft, spas & urban river valleys',
    description:
      'Saskatoon, Regina, Moose Jaw, and Manitou Beach—blending contemporary galleries, heritage sites, and mineral spas.',
    imageUrl: '/official-media/remai-modern-large.jpg',
    imageAlt: 'Remai Modern and Saskatoon riverfront',
  },
  {
    slug: 'living-skies-and-badlands',
    name: 'Living Skies & Badlands',
    tagline: 'Grasslands, Cypress Hills & dramatic coulees',
    description:
      'Castle Butte, Cypress Hills Dark Sky Preserve, Great Sand Hills, and sweeping mixed-grass prairie.',
    imageUrl: '/official-media/castle-butteaug-2024--11-large.jpg',
    imageAlt: 'Castle Butte rising in the Big Muddy Badlands',
  },
];

export const EXPERIENCE_PROVIDER_CATEGORIES: Array<{
  slug: ListingType;
  label: string;
  description: string;
  imageUrl: string;
}> = [
  {
    slug: 'accommodations',
    label: 'Accommodations',
    description: 'Resorts, boutique riverfront hotels, fly-in fishing lodges, cabins, and B&Bs.',
    imageUrl: '/official-media/20190601_elkridge_summer_campaign_0259-large.jpg',
  },
  {
    slug: 'attractions',
    label: 'Attractions',
    description: 'Galleries, museums, Indigenous heritage parks, natural wonders, and family fun.',
    imageUrl: '/official-media/remai-modern-large.jpg',
  },
  {
    slug: 'outdoor-adventure',
    label: 'Outdoor Adventure',
    description: 'Dog sledding, paddling, horseback ranching, skiing, and guided wilderness outings.',
    imageUrl: '/official-media/dogsledding_header.jpg',
  },
  {
    slug: 'camping',
    label: 'Camping',
    description: 'Provincial, national, and regional campgrounds, RV parks, and backcountry glamping.',
    imageUrl: '/official-media/familyfriendlycamping_thumbnail.jpg',
  },
  {
    slug: 'food-and-entertainment',
    label: 'Food & Entertainment',
    description: 'Prairie kitchens, craft breweries, micro-distilleries, meaderies, and live venues.',
    imageUrl: '/official-media/food-and-drink-box-summer.jpg',
  },
  {
    slug: 'golf',
    label: 'Golf',
    description: 'Championship parkland fairways, resort courses, and prairie links.',
    imageUrl: '/official-media/elkridge_gc_01_main.jpg',
  },
  {
    slug: 'shopping',
    label: 'Shopping',
    description: 'Farmers’ markets, Indigenous artisans, local makers, and prairie antique shops.',
    imageUrl: '/official-media/op-saskatoon_farmers_market4_gord_taylorsc41570p-7e128a1ec4.jpg',
  },
  {
    slug: 'spas-and-wellness',
    label: 'Spas & Wellness',
    description: 'Geothermal mineral pools, Little Manitou retreats, and holistic forest spas.',
    imageUrl: '/official-media/things-to-do-spas-and-we-winter_wellness-80a764d18f.jpg',
  },
  {
    slug: 'tours-and-sightseeing',
    label: 'Tours & Sightseeing',
    description: 'Excursion trains, birding guides, dark-sky photography tours, and cultural walks.',
    imageUrl: '/official-media/op-wheatland_express_2025_08_thumb-471467fea9.jpg',
  },
];

export function resolveAssetUrl(url?: string | null): string {
  if (!url) return '/official-media/homepage-banner-winter2.jpg';
  const clean = url.trim();
  if (!clean) return '/official-media/homepage-banner-winter2.jpg';
  if (clean.startsWith('http://') || clean.startsWith('https://')) return clean;
  const base = import.meta.env.BASE_URL || '/';
  if (clean.startsWith('/')) {
    return base === '/' ? clean : `${base.replace(/\/$/, '')}${clean}`;
  }
  return `${base}${clean}`;
}

export function getTravelZoneName(slug: string): string {
  return TRAVEL_ZONES.find((z) => z.slug === slug)?.name || slug;
}

export function getListingCategoryLabel(slug: string): string {
  return EXPERIENCE_PROVIDER_CATEGORIES.find((c) => c.slug === slug)?.label || slug;
}

export function formatDisplayDate(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-CA', { year: 'numeric', month: 'short', day: 'numeric' });
}

export function statusLabel(status: ContentStatus | string): string {
  switch (status) {
    case 'draft':
      return 'Draft';
    case 'in_review':
      return 'In Review';
    case 'approved':
      return 'Approved';
    case 'scheduled':
      return 'Scheduled';
    case 'published':
      return 'Published';
    case 'archived':
      return 'Archived';
    default:
      return status;
  }
}

export function statusBadgeClass(status: ContentStatus | string): string {
  switch (status) {
    case 'published':
      return 'bg-[#046A38]/15 text-[#046A38] dark:bg-emerald-900/40 dark:text-emerald-300 border border-[#046A38]/30';
    case 'approved':
      return 'bg-[#00558C]/15 text-[#00558C] dark:bg-sky-900/40 dark:text-sky-300 border border-[#00558C]/30';
    case 'scheduled':
      return 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300 border border-indigo-300 dark:border-indigo-700';
    case 'in_review':
      return 'bg-[#C5A900]/20 text-[#7A6300] dark:bg-amber-900/40 dark:text-amber-300 border border-[#C5A900]/40';
    case 'archived':
      return 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border border-slate-300 dark:border-slate-700';
    default:
      return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-600';
  }
}
