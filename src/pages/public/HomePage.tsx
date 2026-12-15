import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  Camera,
  ChevronRight,
  MapPin,
  Search,
  Tag,
} from 'lucide-react';
import { SeoHead } from '../../components/public/SeoHead';
import { MediaImage } from '../../components/public/MediaImage';
import { OfficialLilyIcon } from '../../components/layout/OfficialLogos';
import {
  DEMO_IMAGES,
  formatIsoDate,
  isSafeHref,
  SITE_CONFIG,
  TRAVEL_ZONES,
} from '../../config/site';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { fetchPublicEvents, fetchPublicOffers, fetchPublicPages } from '../../lib/api';
import type { PublicContentItem, PublicEventListing, PublicTravelOffer } from '../../types/cms';

// Exact 6 "Get Inspired" cards & official photography from tourismsaskatchewan.com homepage
const GET_INSPIRED_CARDS = [
  {
    title: 'Unique Places to Stay',
    to: '/blog/unique-places-to-stay-in-saskatchewan',
    imageUrl: DEMO_IMAGES.boxUniqueStays,
    imageAlt: 'Unique Places to Stay across Saskatchewan parks and lakefronts',
  },
  {
    title: 'Events & Festivals',
    to: '/trip-planning/experience-providers/events',
    imageUrl: DEMO_IMAGES.boxEvents,
    imageAlt: 'Summer events and festivals celebrating music and culture in Saskatchewan',
  },
  {
    title: 'Birding & Wildlife',
    to: '/get-inspired/passion-pursuits/birding',
    imageUrl: DEMO_IMAGES.boxBirding,
    imageAlt: 'Birdwatching and wildlife viewing across Saskatchewan wetlands and grasslands',
  },
  {
    title: 'Dark Skies',
    to: '/get-inspired/passion-pursuits/dark-skies',
    imageUrl: DEMO_IMAGES.boxDarkSkies,
    imageAlt: 'Stargazing under Saskatchewan Dark-Sky Preserves and northern lights',
  },
  {
    title: 'Indigenous Experiences',
    to: '/get-inspired/passion-pursuits/indigenous-experiences',
    imageUrl: DEMO_IMAGES.boxIndigenous,
    imageAlt: 'Indigenous cultural tourism experiences and heritage across Saskatchewan',
  },
  {
    title: 'Food & Drink',
    to: '/things-to-do/food-and-drink/restaurants',
    imageUrl: DEMO_IMAGES.boxFoodDrink,
    imageAlt: 'Saskatchewan food, restaurants, craft breweries, and distilleries',
  },
];

// Exact 3 "Parks" cards & official photography from tourismsaskatchewan.com homepage
const PARK_CARDS = [
  {
    title: 'Provincial Parks',
    description:
      'Camp, paddle, hike, and explore more than 35 provincial parks stretching from Cypress Hills to Lac La Ronge.',
    imageUrl: DEMO_IMAGES.provincialParksCard,
    imageAlt: 'Saskatchewan Provincial Parks shoreline and lakeside summer adventure',
    to: '/places-to-go/parks/provincial-parks',
  },
  {
    title: 'National Parks',
    description:
      'Discover Grasslands National Park’s ancient prairie badlands and Prince Albert National Park’s boreal lakes.',
    imageUrl: DEMO_IMAGES.nationalParksCard,
    imageAlt: 'Saskatchewan National Parks — Grasslands and Prince Albert National Park',
    to: '/places-to-go/parks/national-parks',
  },
  {
    title: 'Regional Parks',
    description:
      'Nearly 100 community-run regional parks across Saskatchewan offering family camping, beaches, golf, and lake access.',
    imageUrl: DEMO_IMAGES.regionalParksCard,
    imageAlt: 'Saskatchewan Regional Parks family camping and scenic lakes',
    to: '/places-to-go/parks/regional-parks',
  },
];

// Official #ExploreSask gallery mosaic tiles using authentic Tourism Saskatchewan photography
const EXPLORE_SASK_GALLERY = [
  {
    imageUrl: '/official-media/exploresask-photo-contest-grand-prize-winner-2024.jpg',
    alt: 'ExploreSask Photo Contest Grand Prize Winner showcasing Saskatchewan nature',
    caption: 'ExploreSask Photo Contest',
    to: '/photo-contest',
  },
  {
    imageUrl: '/official-media/oa03324-large.jpg',
    alt: 'Northern Lights & Waterways boreal shield lakes',
    caption: 'Northern Lights & Waterways',
    to: '/places-to-go/travel-zones/northern-lights-and-waterways',
  },
  {
    imageUrl: '/official-media/np00290-large.jpg',
    alt: 'Living Skies & Badlands sandstone ridges in southwest Saskatchewan',
    caption: 'Living Skies & Badlands',
    to: '/places-to-go/travel-zones/living-skies-and-badlands',
  },
  {
    imageUrl: '/official-media/ts_regina_july2024_0269_hr-large.jpg',
    alt: 'Regina summer skyline and Wascana Lake',
    caption: 'Prairie Life & City Lights',
    to: '/places-to-go/travel-zones/prairie-life-and-city-lights',
  },
  {
    imageUrl: '/official-media/remai-modern-large.jpg',
    alt: 'Remai Modern contemporary art museum on the South Saskatchewan River',
    caption: 'Arts & Heritage',
    to: '/things-to-do/arts-and-heritage/art-galleries',
  },
  {
    imageUrl: '/official-media/wt00511-large.jpg',
    alt: 'Snowmobiling through northern Saskatchewan boreal powder',
    caption: 'Sask Winter 101',
    to: '/campaigns/explore-sask-winter-101',
  },
  {
    imageUrl: '/official-media/castle-butteaug-2024--11-large.jpg',
    alt: 'Castle Butte rising above the Big Muddy Badlands in southern Saskatchewan',
    caption: 'Natural Attractions',
    to: '/things-to-do/attractions-and-sightseeing/natural-attractions',
  },
  {
    imageUrl: '/official-media/np00295-large.jpg',
    alt: 'Stargazing beneath the Milky Way in Grasslands National Park',
    caption: 'Dark-Sky Preserves',
    to: '/get-inspired/passion-pursuits/dark-skies',
  },
];

export function HomePage() {
  const navigate = useNavigate();
  const { siteConfig } = useSiteConfig();
  const [searchQuery, setSearchQuery] = useState('');
  const [stories, setStories] = useState<PublicContentItem[]>([]);
  const [events, setEvents] = useState<PublicEventListing[]>([]);
  const [offers, setOffers] = useState<PublicTravelOffer[]>([]);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchPublicPages({ type: 'article' }).catch(() => []),
      fetchPublicEvents({ pageSize: 3 }).catch(() => ({ items: [] })),
      fetchPublicOffers({ pageSize: 2 }).catch(() => ({ items: [] })),
    ]).then(([storyRows, eventRes, offerRes]) => {
      if (!active) return;
      setStories(storyRows.slice(0, 3));
      setEvents(eventRes.items.slice(0, 3));
      setOffers(offerRes.items.slice(0, 2));
    });
    return () => {
      active = false;
    };
  }, []);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/search?q=${encodeURIComponent(q)}` : '/search');
  }

  const splitCtaHref = isSafeHref(siteConfig.splitBannerCtaUrl)
    ? siteConfig.splitBannerCtaUrl
    : '/campaigns/explore-sask-winter-101';

  return (
    <>
      <SeoHead
        title={SITE_CONFIG.defaultTitle}
        description={SITE_CONFIG.defaultDescription}
        pathname="/"
        structuredData={{
          '@type': 'WebSite',
          name: 'Tourism Saskatchewan',
          potentialAction: {
            '@type': 'SearchAction',
            target: `${typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000'}/search?q={search_term_string}`,
            'query-input': 'required name=search_term_string',
          },
        }}
      />

      {/* 1. Official HeroBanner — Centered Official Lily + "Explore the Unexpected" + Location Tag */}
      <section className="relative flex min-h-[540px] items-center justify-center overflow-hidden bg-[#003457] text-white sm:min-h-[600px] lg:min-h-[640px]">
        <div className="absolute inset-0">
          <MediaImage
            src={siteConfig.heroImageUrl || DEMO_IMAGES.heroBanner}
            alt={siteConfig.heroImageAlt || 'Elk Ridge Resort in Saskatchewan Lakes Parkland'}
            loading="eager"
            className="h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/35 to-black/60" />
        </div>

        <div className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-col items-center px-4 py-20 text-center sm:px-6 lg:px-16">
          <OfficialLilyIcon className="h-11 w-11 text-white drop-shadow" />

          <h1 className="tsask-heading-1 mt-5 max-w-4xl text-white drop-shadow-sm">
            {siteConfig.heroHeading}
          </h1>

          <p className="mt-4 max-w-2xl text-lg font-normal leading-relaxed text-white/95 sm:text-xl drop-shadow-xs">
            {siteConfig.heroSubheading}
          </p>

          {/* Clean integrated site search */}
          <form
            onSubmit={handleSearch}
            role="search"
            aria-label="Search destinations, listings, events, and offers"
            className="mt-8 flex w-full max-w-2xl flex-col gap-2 rounded-lg bg-white/95 p-1.5 shadow-xl backdrop-blur-sm sm:flex-row dark:bg-[#0D1824]/95"
          >
            <label htmlFor="home-search-input" className="sr-only">
              Find activities, events, places, and more
            </label>
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
                aria-hidden="true"
              />
              <input
                id="home-search-input"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Find activities, events, places, and more"
                className="w-full rounded-md bg-transparent py-2.5 pl-10 pr-4 text-sm text-[#212529] placeholder:text-gray-500 focus:outline-none dark:text-white dark:placeholder:text-slate-400"
              />
            </div>
            <button
              type="submit"
              className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md bg-[#00558C] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#004878] dark:bg-[#41B6E6] dark:text-slate-950 dark:hover:bg-[#A5DCF4]"
            >
              <span>Search</span>
              <Search className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </div>

        {/* Bottom-right official photo location tag matching tourismsaskatchewan.com HeroBanner */}
        {siteConfig.heroLocationLabel && (
          <div className="absolute bottom-4 right-4 z-10 inline-flex items-center gap-1.5 rounded bg-black/55 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-xs lg:right-16">
            <MapPin className="h-3.5 w-3.5 text-[#41B6E6]" aria-hidden="true" />
            <span>{siteConfig.heroLocationLabel}</span>
          </div>
        )}
      </section>

      {/* 2. Official SplitBanner — "Explore the Sask Winter 101" */}
      <section className="bg-white py-14 lg:py-20 dark:bg-[#081018]">
        <div className="mx-auto max-w-[1440px] px-4 lg:px-16">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-lg bg-[#F8F9FA] shadow-md dark:bg-[#0D1824]">
                <MediaImage
                  src={siteConfig.splitBannerImageUrl || DEMO_IMAGES.winterBanner}
                  alt={siteConfig.splitBannerImageAlt || 'Explore the Sask Winter 101'}
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
            <div className="lg:col-span-6 lg:pl-6">
              <h2 className="tsask-heading-2 text-[#212529] dark:text-white">
                {siteConfig.splitBannerHeading}
              </h2>
              <p className="mt-4 text-base leading-relaxed text-gray-700 sm:text-lg dark:text-slate-300">
                {siteConfig.splitBannerBody}
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-4">
                <Link
                  to={splitCtaHref}
                  className="inline-flex items-center gap-2 rounded-md bg-[#00558C] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#004878] dark:bg-[#41B6E6] dark:text-slate-950 dark:hover:bg-[#A5DCF4]"
                >
                  <span>{siteConfig.splitBannerCtaLabel}</span>
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/get-inspired/passion-pursuits/snowmobiling"
                  className="inline-flex items-center gap-1.5 rounded-md border-2 border-[#00558C] px-5 py-2.5 text-sm font-semibold text-[#00558C] transition-colors hover:bg-[#00558C] hover:text-white dark:border-[#41B6E6] dark:text-[#41B6E6] dark:hover:bg-[#41B6E6] dark:hover:text-slate-950"
                >
                  <span>Snowmobiling Trails</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Official CardCarousel — "Get Inspired" (Exact 6 Official Photo Cards) */}
      <section className="bg-[#F8F9FA] py-16 lg:py-20 dark:bg-[#0D1824]">
        <div className="mx-auto max-w-[1440px] px-4 lg:px-16">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <h2 className="tsask-heading-2 text-[#212529] dark:text-white">
              Get Inspired
            </h2>
            <Link
              to="/blog"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#00558C] hover:underline dark:text-[#41B6E6]"
            >
              <span>Browse Sask Stories</span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {GET_INSPIRED_CARDS.map((item) => (
              <Link
                key={item.title}
                to={item.to}
                className="group relative flex aspect-[4/5] sm:aspect-[4/4.3] flex-col justify-end overflow-hidden rounded-lg bg-slate-900 shadow-sm transition-shadow hover:shadow-xl"
              >
                <MediaImage
                  src={item.imageUrl}
                  alt={item.imageAlt}
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                <div className="relative z-10 flex items-end justify-between p-6 text-white">
                  <h3 className="text-xl font-semibold text-white group-hover:underline underline-offset-4">
                    {item.title}
                  </h3>
                  <ChevronRight
                    className="h-5 w-5 shrink-0 text-white transition-transform group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Official CardBanner — "Explore Saskatchewan Travel Zones" over dark-skies-in-saskatchewan.png */}
      <section className="relative overflow-hidden bg-[#0A1624] py-16 text-white lg:py-24">
        <div className="absolute inset-0">
          <MediaImage
            src={DEMO_IMAGES.travelZonesBg}
            alt="Dark starry night sky over Saskatchewan"
            className="h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-[#05101C]/72" />
        </div>

        <div className="relative z-10 mx-auto max-w-[1440px] px-4 lg:px-16">
          <div className="mx-auto max-w-3xl text-center">
            <h2 className="tsask-heading-2 text-white">
              {siteConfig.travelZonesHeading}
            </h2>
            <p className="mt-3 text-base text-white/90 sm:text-lg">
              {siteConfig.travelZonesSubheading}
            </p>
            <div className="mt-5">
              <Link
                to="/places-to-go/travel-zones/learn-about-travel-zones"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#A5DCF4] hover:text-white hover:underline"
              >
                <span>Learn about Travel Zones</span>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Exact 4 Official Vertical Portrait SpotlightCards */}
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {TRAVEL_ZONES.map((zone) => (
              <Link
                key={zone.slug}
                to={zone.route}
                className="group relative flex aspect-[4/5] flex-col justify-end overflow-hidden rounded-lg bg-slate-900 shadow-lg ring-1 ring-white/15"
              >
                <MediaImage
                  src={zone.cardImageUrl}
                  alt={zone.imageAlt}
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
                <div className="relative z-10 p-5 text-white">
                  <h3 className="text-xl font-semibold leading-snug text-white">
                    {zone.name}
                  </h3>
                  <span className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-[#A5DCF4] group-hover:text-white group-hover:underline">
                    <span>Explore</span>
                    <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Official CardGrid — "Parks" (Provincial, National, Regional with exact official photography) */}
      <section className="bg-white py-16 lg:py-20 dark:bg-[#081018]">
        <div className="mx-auto max-w-[1440px] px-4 lg:px-16">
          <h2 className="tsask-heading-2 text-[#212529] dark:text-white">
            Parks
          </h2>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {PARK_CARDS.map((park) => (
              <Link
                key={park.title}
                to={park.to}
                className="group relative flex aspect-[4/4.6] flex-col justify-end overflow-hidden rounded-lg bg-slate-900 shadow-sm transition-shadow hover:shadow-xl"
              >
                <MediaImage
                  src={park.imageUrl}
                  alt={park.imageAlt}
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
                <div className="relative z-10 p-6 text-white">
                  <h3 className="text-2xl font-semibold text-white group-hover:underline underline-offset-4">
                    {park.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-white/90">
                    {park.description}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Official CTABanner — "Plan Your Saskatchewan Adventure" over ss00281-large.jpg */}
      <section className="relative overflow-hidden bg-[#003457] py-16 text-white lg:py-24">
        <div className="absolute inset-0">
          <MediaImage
            src={DEMO_IMAGES.ctaBannerBg}
            alt="Saskatchewan adventure landscape"
            className="h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-[#00243D]/75" />
        </div>

        <div className="relative z-10 mx-auto max-w-[1440px] px-4 lg:px-16">
          <div className="mx-auto max-w-3xl text-center">
            <h2 className="tsask-heading-2 text-white">
              {siteConfig.ctaBannerHeading}
            </h2>
            <p className="mt-3 text-base text-white/90">
              Explore sky-watching itineraries, upcoming provincial events, verified accommodations, and seasonal travel deals.
            </p>

            {/* Exact 3 verified CTABanner actions from tourismsaskatchewan.com */}
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row sm:flex-wrap">
              <Link
                to="/explore-living-skies"
                className="inline-flex items-center justify-center gap-2 rounded-md bg-[#00558C] px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#004878] dark:bg-[#41B6E6] dark:text-slate-950 dark:hover:bg-[#A5DCF4]"
              >
                <span>Explore our Living Skies</span>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/trip-planning/experience-providers/events"
                className="inline-flex items-center justify-center gap-2 rounded-md bg-white px-6 py-3 text-sm font-semibold text-[#00558C] shadow-sm transition-colors hover:bg-gray-100"
              >
                <span>Find Upcoming Events</span>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/trip-planning/experience-providers/accommodations"
                className="inline-flex items-center justify-center gap-2 rounded-md border-2 border-white bg-black/25 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-white hover:text-[#00558C]"
              >
                <span>View Accommodations</span>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Live CMS-Driven Upcoming Events & Active Travel Offers Strip */}
          <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-lg border border-white/20 bg-black/35 p-6 backdrop-blur-sm">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#A5DCF4]">
                  <Calendar className="h-4 w-4" aria-hidden="true" />
                  <span>Upcoming Events</span>
                </span>
                <Link to="/trip-planning/experience-providers/events" className="text-xs font-semibold text-white hover:underline">
                  View all &rarr;
                </Link>
              </div>
              <div className="mt-4 space-y-3">
                {events.length === 0 ? (
                  <p className="text-sm text-white/85">Check the Events directory for upcoming dates.</p>
                ) : (
                  events.map((ev) => (
                    <Link
                      key={ev.id}
                      to={`/events/${ev.slug}`}
                      className="block rounded-md bg-white/10 p-3.5 transition-colors hover:bg-white/20"
                    >
                      <p className="text-xs font-semibold text-[#A5DCF4]">
                        {formatIsoDate(ev.startDate)} &middot; {ev.community}
                      </p>
                      <p className="mt-0.5 text-sm font-semibold text-white">{ev.title}</p>
                    </Link>
                  ))
                )}
              </div>
            </div>

            <div className="rounded-lg border border-white/20 bg-black/35 p-6 backdrop-blur-sm">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#FFE363]">
                  <Tag className="h-4 w-4" aria-hidden="true" />
                  <span>Active Travel Offers</span>
                </span>
                <Link to="/trip-planning/travel-offers" className="text-xs font-semibold text-white hover:underline">
                  View all &rarr;
                </Link>
              </div>
              <div className="mt-4 space-y-3">
                {offers.length === 0 ? (
                  <p className="text-sm text-white/85">Browse seasonal Saskatchewan packages and deals.</p>
                ) : (
                  offers.map((off) => (
                    <Link
                      key={off.id}
                      to={`/travel-offers/${off.slug}`}
                      className="block rounded-md bg-white/10 p-3.5 transition-colors hover:bg-white/20"
                    >
                      <p className="text-xs font-semibold text-[#FFE363]">
                        {off.priceOrSavings} &middot; Valid until {formatIsoDate(off.validUntil)}
                      </p>
                      <p className="mt-0.5 text-sm font-semibold text-white">{off.title}</p>
                      <p className="mt-0.5 text-xs text-white/80">{off.operatorName}</p>
                    </Link>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. Official CardGrid — "Featured Stories" */}
      <section className="bg-white py-16 lg:py-20 dark:bg-[#081018]">
        <div className="mx-auto max-w-[1440px] px-4 lg:px-16">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <h2 className="tsask-heading-2 text-[#212529] dark:text-white">
              Featured Stories
            </h2>
            <Link
              to="/blog"
              className="inline-flex items-center gap-1.5 rounded-md border-2 border-[#00558C] px-5 py-2 text-sm font-semibold text-[#00558C] transition-colors hover:bg-[#00558C] hover:text-white dark:border-[#41B6E6] dark:text-[#41B6E6] dark:hover:bg-[#41B6E6] dark:hover:text-slate-950"
            >
              <span>View More Stories</span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-3">
            {stories.map((story) => (
              <Link
                key={story.id}
                to={`/blog/${story.slug}`}
                className="group flex flex-col overflow-hidden rounded-lg border border-gray-200 bg-white transition-shadow hover:shadow-lg dark:border-[#1E3246] dark:bg-[#0D1824]"
              >
                <div className="aspect-[16/10] overflow-hidden bg-gray-100 dark:bg-[#132232]">
                  <MediaImage
                    src={story.heroImageUrl}
                    alt={story.heroImageAlt || story.title}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#00558C] dark:text-[#41B6E6]">
                    {story.region || 'Saskatchewan'} &middot; {formatIsoDate(story.publishedAt)}
                  </p>
                  <h3 className="mt-2 text-xl font-semibold text-[#212529] group-hover:text-[#00558C] group-hover:underline underline-offset-4 dark:text-white dark:group-hover:text-[#41B6E6]">
                    {story.title}
                  </h3>
                  <p className="mt-2.5 line-clamp-3 flex-1 text-sm leading-relaxed text-gray-600 dark:text-slate-300">
                    {story.excerpt}
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#00558C] dark:text-[#41B6E6]">
                    <span>Read more</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 8. Official "#ExploreSask" Community Gallery */}
      <section className="border-t border-gray-200 bg-[#F8F9FA] py-16 dark:border-[#1E3246] dark:bg-[#0A131C]">
        <div className="mx-auto max-w-[1440px] px-4 lg:px-16">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#00558C] dark:text-[#41B6E6]">
                <Camera className="h-4 w-4" aria-hidden="true" />
                <span>Share Your Saskatchewan Moments</span>
              </div>
              <h2 className="tsask-heading-2 mt-1.5 text-[#212529] dark:text-white">
                {siteConfig.communityGalleryTitle}
              </h2>
            </div>
            <Link
              to="/photo-contest"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#00558C] hover:underline dark:text-[#41B6E6]"
            >
              <span>ExploreSask Photo Contest</span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {EXPLORE_SASK_GALLERY.map((photo) => (
              <Link
                key={photo.caption}
                to={photo.to}
                className="group relative aspect-square overflow-hidden rounded-lg bg-slate-900"
              >
                <MediaImage
                  src={photo.imageUrl}
                  alt={photo.alt}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-3.5">
                  <span className="text-xs font-semibold text-white">{photo.caption}</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
