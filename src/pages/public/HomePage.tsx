import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, Compass, MapPin, Sparkles, Tag } from 'lucide-react';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { EXPERIENCE_PROVIDER_CATEGORIES, TRAVEL_ZONES, formatDisplayDate, getTravelZoneName } from '../../config/site';
import { apiFetch } from '../../lib/api';
import { SeoHead } from '../../components/public/SeoHead';
import { MediaImage } from '../../components/public/MediaImage';
import { CrowdRiffGallery } from '../../components/public/CrowdRiffGallery';
import type { ContentItem, EventListing, TravelOffer } from '../../types/cms';

const PASSION_PURSUITS = [
  {
    title: 'Birding',
    description: 'Spot Whooping Cranes, Snowy Owls & 400+ species along the Central Flyway.',
    imageUrl: '/official-media/birdwatching-sask-summer-box.jpg',
    href: '/get-inspired/passion-pursuits/birding',
  },
  {
    title: 'Dark Skies',
    description: 'Certified Dark Sky Preserves and crystal-clear aurora borealis nights.',
    imageUrl: '/official-media/stargazing-sask-summer-box.jpg',
    href: '/get-inspired/passion-pursuits/dark-skies',
  },
  {
    title: 'Indigenous Experiences',
    description: 'Connect with living First Nations and Métis culture, art & land traditions.',
    imageUrl: '/official-media/indigenous-experiences-box-summer.jpg',
    href: '/get-inspired/passion-pursuits/indigenous-experiences',
  },
  {
    title: 'Snowmobiling',
    description: '10,000+ km of groomed forest trails, sheltered cabins & frozen boreal lakes.',
    imageUrl: '/official-media/get-inspired-passion-pur-hudson-bay-snowmobiling-24-large-d9b3887968.jpg',
    href: '/get-inspired/passion-pursuits/snowmobiling',
  },
];

const PARKS_CARDS = [
  {
    title: 'Provincial Parks',
    description: '35+ parks from Cypress Hills and Buffalo Pound to Duck Mountain and Lac La Ronge.',
    imageUrl: '/official-media/provincial-parks-summer-box.jpg',
    href: '/places-to-go/parks/provincial-parks',
  },
  {
    title: 'National Parks',
    description: 'Prince Albert National Park’s boreal lakes & Grasslands National Park’s mixed-grass prairie.',
    imageUrl: '/official-media/national-parks-summer-box.jpg',
    href: '/places-to-go/parks/national-parks',
  },
  {
    title: 'Regional Parks',
    description: 'Nearly 100 community-operated parks offering beaches, golf & family campgrounds.',
    imageUrl: '/official-media/regional-parks-summer-box.jpg',
    href: '/places-to-go/parks/regional-parks',
  },
];

export function HomePage() {
  const { config } = useSiteConfig();
  const [stories, setStories] = useState<ContentItem[]>([]);
  const [events, setEvents] = useState<EventListing[]>([]);
  const [offers, setOffers] = useState<TravelOffer[]>([]);

  useEffect(() => {
    apiFetch<{ items: ContentItem[] }>('/api/public/stories?pageSize=3')
      .then((res) => setStories(res.items || []))
      .catch(() => {});
    apiFetch<{ items: EventListing[] }>('/api/public/events?pageSize=3')
      .then((res) => setEvents(res.items || []))
      .catch(() => {});
    apiFetch<{ items: TravelOffer[] }>('/api/public/offers?pageSize=3')
      .then((res) => setOffers(res.items || []))
      .catch(() => {});
  }, []);

  return (
    <div>
      <SeoHead
        title="Tourism Saskatchewan | Official Travel & Adventure Guide"
        description={config.heroSubheading}
        canonicalPath="/"
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'TouristDestination',
          name: 'Saskatchewan',
          description: config.heroSubheading,
          url: typeof window !== 'undefined' ? window.location.origin : '',
        }}
      />

      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-[#003457] text-white">
        <MediaImage
          src={config.heroImageUrl}
          alt={config.heroImageAlt}
          className="absolute inset-0 h-full w-full object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#002138]/90 via-[#003457]/65 to-transparent" />
        <div className="relative z-10 mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:py-32">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold uppercase tracking-widest text-[#A5DCF4] backdrop-blur-xs">
              <MapPin className="h-3.5 w-3.5" />
              {config.heroLocationTag}
            </span>
            <h1 className="mt-4 text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
              {config.heroHeading}
            </h1>
            <p className="mt-4 text-base leading-relaxed text-slate-100 sm:text-lg">
              {config.heroSubheading}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/places-to-go"
                className="inline-flex items-center gap-2 rounded-lg bg-[#046A38] px-6 py-3 text-sm font-bold text-white shadow-md hover:bg-[#03552d]"
              >
                Explore Travel Zones
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/trip-planning"
                className="inline-flex items-center gap-2 rounded-lg border border-white/40 bg-white/10 px-6 py-3 text-sm font-bold text-white backdrop-blur-xs hover:bg-white/20"
              >
                Plan Your Trip
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Campaign Split Banner */}
      <section className="bg-white py-14 dark:bg-[#081018]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid grid-cols-1 overflow-hidden rounded-2xl border border-slate-200 bg-[#ECF8FD] shadow-sm lg:grid-cols-2 dark:border-[#273E54] dark:bg-[#132232]">
            <div className="flex flex-col justify-center p-8 sm:p-12">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#046A38] dark:text-[#41B6E6]">
                <Sparkles className="h-3.5 w-3.5" />
                {config.splitBannerEyebrow}
              </span>
              <h2 className="mt-2 text-3xl font-extrabold text-[#003457] dark:text-white">
                {config.splitBannerHeading}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {config.splitBannerBody}
              </p>
              <div className="mt-6">
                <Link
                  to={config.splitBannerCtaHref}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#00558C] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#003457] dark:bg-[#41B6E6] dark:text-[#081018]"
                >
                  {config.splitBannerCtaLabel}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
            <div className="min-h-[260px] bg-slate-200 dark:bg-[#1A2D40]">
              <MediaImage
                src={config.splitBannerImageUrl}
                alt={config.splitBannerImageAlt}
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Passion Pursuits */}
      <section className="bg-[#F8F9FA] py-16 dark:bg-[#0D1824]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#046A38] dark:text-[#41B6E6]">
                Passion Pursuits
              </p>
              <h2 className="mt-1 text-3xl font-extrabold text-[#003457] dark:text-white">
                Follow What Moves You
              </h2>
            </div>
            <Link to="/get-inspired" className="text-sm font-bold text-[#00558C] hover:underline dark:text-[#41B6E6]">
              All Inspiration Guides →
            </Link>
          </div>
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {PASSION_PURSUITS.map((item) => (
              <Link
                key={item.href}
                to={item.href}
                className="group overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs transition hover:border-[#00558C] hover:shadow-md dark:border-[#273E54] dark:bg-[#132232]"
              >
                <div className="aspect-[4/3] overflow-hidden bg-slate-200 dark:bg-[#1A2D40]">
                  <MediaImage
                    src={item.imageUrl}
                    alt={item.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="p-5">
                  <h3 className="text-lg font-bold text-[#003457] group-hover:text-[#00558C] dark:text-white dark:group-hover:text-[#41B6E6]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">{item.description}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Four Travel Zones */}
      <section className="bg-white py-16 dark:bg-[#081018]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-widest text-[#046A38] dark:text-[#41B6E6]">
              Places to Go
            </p>
            <h2 className="mt-1 text-3xl font-extrabold text-[#003457] dark:text-white">
              {config.zonesHeading}
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{config.zonesSubheading}</p>
          </div>
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {TRAVEL_ZONES.map((zone) => (
              <Link
                key={zone.slug}
                to={`/places-to-go/travel-zones/${zone.slug}`}
                className="group relative flex min-h-[300px] flex-col justify-end overflow-hidden rounded-2xl bg-[#003457] p-6 text-white shadow-sm"
              >
                <MediaImage
                  src={zone.imageUrl}
                  alt={zone.imageAlt}
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/40 to-transparent" />
                <div className="relative z-10">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#A5DCF4]">{zone.tagline}</p>
                  <h3 className="mt-1 text-xl font-extrabold">{zone.name}</h3>
                  <p className="mt-1.5 line-clamp-2 text-xs text-slate-200">{zone.description}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Parks */}
      <section className="bg-[#F8F9FA] py-16 dark:bg-[#0D1824]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#046A38] dark:text-[#41B6E6]">
                Protected Landscapes
              </p>
              <h2 className="mt-1 text-3xl font-extrabold text-[#003457] dark:text-white">
                Saskatchewan Parks
              </h2>
            </div>
            <Link to="/places-to-go" className="text-sm font-bold text-[#00558C] hover:underline dark:text-[#41B6E6]">
              View All Places to Go →
            </Link>
          </div>
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {PARKS_CARDS.map((park) => (
              <Link
                key={park.href}
                to={park.href}
                className="group overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs transition hover:border-[#00558C] hover:shadow-md dark:border-[#273E54] dark:bg-[#132232]"
              >
                <div className="aspect-[16/10] overflow-hidden bg-slate-200 dark:bg-[#1A2D40]">
                  <MediaImage
                    src={park.imageUrl}
                    alt={park.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="p-5">
                  <h3 className="text-lg font-bold text-[#003457] group-hover:text-[#00558C] dark:text-white dark:group-hover:text-[#41B6E6]">
                    {park.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">{park.description}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Plan Your Adventure CTA Banner + Live Events & Offers */}
      <section className="relative overflow-hidden bg-[#003457] py-16 text-white">
        <MediaImage
          src={config.ctaBannerImageUrl}
          alt={config.ctaBannerImageAlt}
          className="absolute inset-0 h-full w-full object-cover opacity-30"
        />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#A5DCF4]">
                <Compass className="h-4 w-4" />
                Trip Planning & Directory
              </span>
              <h2 className="mt-1 text-3xl font-extrabold sm:text-4xl">{config.ctaBannerHeading}</h2>
              <p className="mt-2 text-sm text-sky-100">
                Explore 9 categories of verified experience providers, seasonal festivals, and partner travel offers.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/trip-planning"
                className="rounded-lg bg-[#046A38] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#03552d]"
              >
                Browse Directories
              </Link>
              <Link
                to="/trip-planning/travel-offers"
                className="rounded-lg border border-white/40 bg-white/10 px-5 py-2.5 text-sm font-bold text-white hover:bg-white/20"
              >
                View Travel Offers
              </Link>
            </div>
          </div>

          {/* 9 Category Quick Grid */}
          <div className="mt-8 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
            {EXPERIENCE_PROVIDER_CATEGORIES.map((cat) => (
              <Link
                key={cat.slug}
                to={`/trip-planning/experience-providers/${cat.slug}`}
                className="rounded-lg border border-white/20 bg-white/10 px-3.5 py-2.5 text-xs font-bold text-white backdrop-blur-xs transition hover:bg-white/20"
              >
                {cat.label} →
              </Link>
            ))}
            <Link
              to="/trip-planning/experience-providers/events"
              className="rounded-lg border border-[#C5A900]/60 bg-[#C5A900]/20 px-3.5 py-2.5 text-xs font-bold text-white transition hover:bg-[#C5A900]/30"
            >
              Events Calendar →
            </Link>
          </div>
        </div>
      </section>

      {/* Live Upcoming Events & Active Travel Offers */}
      {(events.length > 0 || offers.length > 0) && (
        <section className="bg-white py-16 dark:bg-[#081018]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 grid grid-cols-1 gap-10 lg:grid-cols-2">
            <div>
              <div className="mb-5 flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-2xl font-extrabold text-[#003457] dark:text-white">
                  <Calendar className="h-5 w-5 text-[#046A38] dark:text-[#41B6E6]" />
                  Upcoming Events
                </h2>
                <Link
                  to="/trip-planning/experience-providers/events"
                  className="text-xs font-bold text-[#00558C] hover:underline dark:text-[#41B6E6]"
                >
                  All Events →
                </Link>
              </div>
              <div className="space-y-3">
                {events.map((ev) => (
                  <Link
                    key={ev.id}
                    to={`/events/${ev.slug}`}
                    className="flex gap-4 rounded-xl border border-slate-200 bg-white p-3.5 transition hover:border-[#00558C] dark:border-[#273E54] dark:bg-[#132232]"
                  >
                    <MediaImage
                      src={ev.primaryImageUrl}
                      alt={ev.primaryImageAlt || ev.title}
                      className="h-20 w-24 shrink-0 rounded-lg object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-[#046A38] dark:text-[#41B6E6]">
                        {formatDisplayDate(ev.startDate)} • {ev.community}
                      </p>
                      <h3 className="mt-0.5 truncate text-base font-bold text-[#003457] dark:text-white">
                        {ev.title}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-xs text-slate-600 dark:text-slate-300">
                        {ev.shortDescription}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-5 flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-2xl font-extrabold text-[#003457] dark:text-white">
                  <Tag className="h-5 w-5 text-[#046A38] dark:text-[#41B6E6]" />
                  Active Travel Offers
                </h2>
                <Link
                  to="/trip-planning/travel-offers"
                  className="text-xs font-bold text-[#00558C] hover:underline dark:text-[#41B6E6]"
                >
                  All Travel Offers →
                </Link>
              </div>
              <div className="space-y-3">
                {offers.map((off) => (
                  <Link
                    key={off.id}
                    to={`/travel-offers/${off.slug}`}
                    className="flex gap-4 rounded-xl border border-slate-200 bg-white p-3.5 transition hover:border-[#00558C] dark:border-[#273E54] dark:bg-[#132232]"
                  >
                    <MediaImage
                      src={off.promoImageUrl}
                      alt={off.promoImageAlt || off.title}
                      className="h-20 w-24 shrink-0 rounded-lg object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-[#046A38] dark:text-[#41B6E6]">
                        {off.priceOrSavings || off.offerCategory} • Valid until {formatDisplayDate(off.validUntil)}
                      </p>
                      <h3 className="mt-0.5 truncate text-base font-bold text-[#003457] dark:text-white">
                        {off.title}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-xs text-slate-600 dark:text-slate-300">
                        {off.shortDescription}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Featured Sask Stories */}
      {stories.length > 0 && (
        <section className="border-t border-slate-200 bg-white py-16 dark:border-[#273E54] dark:bg-[#081018]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-[#046A38] dark:text-[#41B6E6]">
                  Editorial Journal
                </p>
                <h2 className="mt-1 text-3xl font-extrabold text-[#003457] dark:text-white">
                  Featured Sask Stories
                </h2>
              </div>
              <Link to="/blog" className="text-sm font-bold text-[#00558C] hover:underline dark:text-[#41B6E6]">
                Read All Stories →
              </Link>
            </div>
            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
              {stories.map((story) => (
                <Link
                  key={story.id}
                  to={`/blog/${story.slug}`}
                  className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs transition hover:border-[#00558C] hover:shadow-md dark:border-[#273E54] dark:bg-[#132232]"
                >
                  <div className="aspect-[16/10] overflow-hidden bg-slate-200 dark:bg-[#1A2D40]">
                    <MediaImage
                      src={story.heroImageUrl}
                      alt={story.heroImageAlt || story.title}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#046A38] dark:text-[#41B6E6]">
                      {story.category} • {getTravelZoneName(story.region)}
                    </span>
                    <h3 className="mt-1.5 text-lg font-bold text-[#003457] group-hover:text-[#00558C] dark:text-white dark:group-hover:text-[#41B6E6]">
                      {story.title}
                    </h3>
                    <p className="mt-2 line-clamp-3 text-sm text-slate-600 dark:text-slate-300">
                      {story.excerpt}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <CrowdRiffGallery
        title={config.exploreSaskTitle}
        subtitle={config.exploreSaskSubtitle}
        embedId={config.crowdRiffEmbedId}
      />
    </div>
  );
}
