import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Accessibility,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Globe,
  Mail,
  MapPin,
  Phone,
  Tag,
} from 'lucide-react';
import { SeoHead } from '../../components/public/SeoHead';
import { MediaImage } from '../../components/public/MediaImage';
import { EXPERIENCE_PROVIDER_MAP, formatIsoDate, isSafeHref, TRAVEL_ZONE_MAP } from '../../config/site';
import { fetchPublicListingBySlug } from '../../lib/api';
import { OFFICIAL_FULL_PAGES } from '../../data/officialFullPagesData';
import type {
  PublicBusinessListing,
  PublicEventListing,
  PublicTravelOffer,
  TravelZoneSlug,
} from '../../types/cms';
import { NotFoundPage } from './NotFoundPage';

function resolveZoneSlug(zoneName?: string): TravelZoneSlug {
  const z = (zoneName || '').toLowerCase();
  if (z.includes('northern')) return 'northern-lights-and-waterways';
  if (z.includes('unlimited') || z.includes('parkland')) return 'unlimited-lakes-and-parkland';
  if (z.includes('badlands') || z.includes('skies')) return 'living-skies-and-badlands';
  return 'prairie-life-and-city-lights';
}

function findOfficialEmbeddedOperator(slug: string): PublicBusinessListing | null {
  const target = `/listings/${slug}`;
  for (const page of Object.values(OFFICIAL_FULL_PAGES)) {
    for (const sec of page.sections) {
      if (sec.type === 'card-grid') {
        const hit = sec.cards.find((c) => c.href === target);
        if (hit) {
          return {
            id: `embedded-${slug}`,
            slug,
            name: hit.title,
            listingType: page.path.includes('food-and-drink')
              ? 'food-and-entertainment'
              : page.path.includes('spas-and-wellness')
              ? 'spas-and-wellness'
              : page.path.includes('golf')
              ? 'golf'
              : page.path.includes('camping')
              ? 'camping'
              : page.path.includes('shopping')
              ? 'shopping'
              : page.path.includes('tours')
              ? 'tours-and-sightseeing'
              : page.path.includes('outdoor-activities')
              ? 'outdoor-adventure'
              : 'attractions',
            subcategories: [page.heroHeading || 'Saskatchewan Operator'],
            travelZone: resolveZoneSlug(hit.zone),
            community: hit.location || 'Saskatchewan',
            shortDescription: hit.description || `Explore ${hit.title} in Saskatchewan.`,
            fullDescriptionHtml: `<p>${hit.description || `Discover ${hit.title} as part of Saskatchewan’s official ${page.heroHeading} experiences.`}</p>`,
            primaryImageUrl: hit.imageUrl || page.heroImage,
            primaryImageAlt: hit.title,
            gallery: [],
            address: hit.location || '',
            postalCode: '',
            latitude: null,
            longitude: null,
            phone: '',
            email: '',
            websiteUrl: '',
            socialLinks: {},
            seasonalAvailability: 'Seasonal / Year-round',
            openingHours: '',
            amenities: [],
            activities: [page.heroHeading].filter(Boolean),
            accessibilityInfo: '',
            seoTitle: `${hit.title} | Tourism Saskatchewan`,
            seoDescription: hit.description || '',
            publishedAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
        }
      }
    }
  }
  return null;
}

export function ListingDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [listing, setListing] = useState<PublicBusinessListing | null>(null);
  const [relatedEvents, setRelatedEvents] = useState<PublicEventListing[]>([]);
  const [relatedOffers, setRelatedOffers] = useState<PublicTravelOffer[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!slug) {
      setNotFound(true);
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    setNotFound(false);
    fetchPublicListingBySlug(slug)
      .then((res) => {
        if (!active) return;
        setListing(res.item);
        setRelatedEvents(res.relatedEvents || []);
        setRelatedOffers(res.relatedOffers || []);
      })
      .catch(() => {
        if (!active) return;
        const embedded = findOfficialEmbeddedOperator(slug);
        if (embedded) {
          setListing(embedded);
          setRelatedEvents([]);
          setRelatedOffers([]);
        } else {
          setNotFound(true);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="h-80 animate-pulse rounded-2xl bg-slate-100 dark:bg-[#0D1824]" />
      </div>
    );
  }

  if (notFound || !listing) {
    return <NotFoundPage />;
  }

  const catMeta = EXPERIENCE_PROVIDER_MAP[listing.listingType];
  const zoneMeta = TRAVEL_ZONE_MAP[listing.travelZone];

  return (
    <>
      <SeoHead
        title={listing.seoTitle || `${listing.name} | ${catMeta?.label || 'Experience Provider'}`}
        description={listing.seoDescription || listing.shortDescription}
        pathname={`/listings/${listing.slug}`}
        structuredData={{
          '@type': 'LocalBusiness',
          name: listing.name,
          description: listing.shortDescription,
          telephone: listing.phone || undefined,
          email: listing.email || undefined,
          address: {
            '@type': 'PostalAddress',
            streetAddress: listing.address || undefined,
            addressLocality: listing.community || undefined,
            addressRegion: 'SK',
            postalCode: listing.postalCode || undefined,
            addressCountry: 'CA',
          },
          geo:
            listing.latitude != null && listing.longitude != null
              ? { '@type': 'GeoCoordinates', latitude: listing.latitude, longitude: listing.longitude }
              : undefined,
        }}
      />

      {/* Top Breadcrumb + Hero */}
      <section className="border-b border-slate-200 bg-[#F5F7FA] py-8 dark:border-[#1E3246] dark:bg-[#0D1824]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            <Link to="/" className="hover:text-[#00558C] hover:underline dark:hover:text-[#41B6E6]">Home</Link>
            <span>/</span>
            <Link to="/trip-planning" className="hover:text-[#00558C] hover:underline dark:hover:text-[#41B6E6]">Trip Planning</Link>
            <span>/</span>
            {catMeta && (
              <>
                <Link to={catMeta.route} className="hover:text-[#00558C] hover:underline dark:hover:text-[#41B6E6]">
                  {catMeta.label}
                </Link>
                <span>/</span>
              </>
            )}
            <span className="text-slate-900 dark:text-white">{listing.name}</span>
          </nav>

          <div className="mt-5 grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#00558C] dark:text-[#41B6E6]">
                {catMeta?.label || listing.listingType} &middot; {zoneMeta?.name || listing.travelZone}
              </p>
              <h1 className="mt-2 font-display text-3xl font-semibold text-slate-900 sm:text-4xl dark:text-white">
                {listing.name}
              </h1>
              <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-300">
                {listing.shortDescription}
              </p>
              {listing.subcategories.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {listing.subcategories.map((sub) => (
                    <span
                      key={sub}
                      className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-[#273E54] dark:bg-[#132232] dark:text-slate-200"
                    >
                      {sub}
                    </span>
                  ))}
                </div>
              )}
            </div>
            <div className="lg:col-span-5">
              <div className="aspect-[16/10] overflow-hidden rounded-2xl border border-slate-200 bg-slate-200 shadow-sm dark:border-[#1E3246]">
                <MediaImage
                  src={listing.primaryImageUrl}
                  alt={listing.primaryImageAlt || listing.name}
                  loading="eager"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content + Contact/Hours Sidebar */}
      <section className="py-12">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="space-y-10 lg:col-span-8">
            <article>
              <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">
                Overview
              </h2>
              <div
                className="ts-prose mt-4 text-slate-700 dark:text-slate-200"
                dangerouslySetInnerHTML={{ __html: listing.fullDescriptionHtml }}
              />
            </article>

            {(listing.amenities.length > 0 || listing.activities.length > 0) && (
              <div className="grid grid-cols-1 gap-6 rounded-2xl border border-slate-200 bg-[#F5F7FA] p-6 sm:grid-cols-2 dark:border-[#1E3246] dark:bg-[#0D1824]">
                {listing.amenities.length > 0 && (
                  <div>
                    <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                      Amenities
                    </h3>
                    <ul className="mt-3 space-y-2 text-sm text-slate-700 dark:text-slate-300">
                      {listing.amenities.map((a) => (
                        <li key={a} className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#046A38] dark:text-emerald-400" aria-hidden="true" />
                          <span>{a}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {listing.activities.length > 0 && (
                  <div>
                    <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                      Activities &amp; Experiences
                    </h3>
                    <ul className="mt-3 space-y-2 text-sm text-slate-700 dark:text-slate-300">
                      {listing.activities.map((a) => (
                        <li key={a} className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#00558C] dark:text-[#41B6E6]" aria-hidden="true" />
                          <span>{a}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {listing.accessibilityInfo && (
              <div className="rounded-2xl border border-[#D6EFFA] bg-[#ECF8FD] p-6 dark:border-[#1E3246] dark:bg-[#132232]">
                <div className="flex items-center gap-2 text-[#00558C] dark:text-[#41B6E6]">
                  <Accessibility className="h-5 w-5" aria-hidden="true" />
                  <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                    Accessibility Information
                  </h3>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  {listing.accessibilityInfo}
                </p>
              </div>
            )}

            {listing.gallery.length > 0 && (
              <div>
                <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">
                  Photo Gallery
                </h2>
                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {listing.gallery.map((g) => (
                    <figure key={g.id} className="overflow-hidden rounded-xl border border-slate-200 dark:border-[#1E3246]">
                      <div className="aspect-[4/3]">
                        <MediaImage src={g.imageUrl} alt={g.altText} className="h-full w-full object-cover" />
                      </div>
                      {g.caption && (
                        <figcaption className="px-3 py-2 text-xs text-slate-600 dark:text-slate-400">
                          {g.caption}
                        </figcaption>
                      )}
                    </figure>
                  ))}
                </div>
              </div>
            )}

            {/* Linked Active Offers & Upcoming Events */}
            {relatedOffers.length > 0 && (
              <div>
                <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">
                  Current Travel Offers from {listing.name}
                </h2>
                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {relatedOffers.map((off) => (
                    <Link
                      key={off.id}
                      to={`/travel-offers/${off.slug}`}
                      className="rounded-xl border border-amber-300/70 bg-amber-50/70 p-4 transition-colors hover:bg-amber-50 dark:border-amber-700/40 dark:bg-amber-950/25"
                    >
                      <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-[0.12em] text-[#996017] dark:text-amber-300">
                        <Tag className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{off.priceOrSavings}</span>
                      </span>
                      <h3 className="mt-1 font-display text-lg font-semibold text-slate-900 dark:text-white">
                        {off.title}
                      </h3>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                        Valid until {formatIsoDate(off.validUntil)}
                      </p>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {relatedEvents.length > 0 && (
              <div>
                <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">
                  Upcoming Events at {listing.name}
                </h2>
                <div className="mt-4 space-y-3">
                  {relatedEvents.map((ev) => (
                    <Link
                      key={ev.id}
                      to={`/events/${ev.slug}`}
                      className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 hover:border-[#00558C] dark:border-[#1E3246] dark:bg-[#0D1824]"
                    >
                      <div>
                        <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#00558C] dark:text-[#41B6E6]">
                          <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{formatIsoDate(ev.startDate)}</span>
                        </p>
                        <h3 className="mt-1 font-display text-base font-semibold text-slate-900 dark:text-white">
                          {ev.title}
                        </h3>
                      </div>
                      <span className="text-xs font-semibold text-[#00558C] dark:text-[#41B6E6]">View &rarr;</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Contact & Location Card */}
          <aside className="lg:col-span-4">
            <div className="sticky top-24 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-[#1E3246] dark:bg-[#0D1824]">
              <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
                Contact &amp; Location
              </h2>

              <dl className="mt-5 space-y-4 text-sm">
                {(listing.address || listing.community) && (
                  <div className="flex items-start gap-3">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#00558C] dark:text-[#41B6E6]" aria-hidden="true" />
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        Address
                      </dt>
                      <dd className="mt-0.5 text-slate-800 dark:text-slate-200">
                        {listing.address && <span className="block">{listing.address}</span>}
                        <span>
                          {listing.community}
                          {listing.postalCode ? `, SK ${listing.postalCode}` : ', SK'}
                        </span>
                      </dd>
                    </div>
                  </div>
                )}

                {listing.seasonalAvailability && (
                  <div className="flex items-start gap-3">
                    <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#00558C] dark:text-[#41B6E6]" aria-hidden="true" />
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        Season
                      </dt>
                      <dd className="mt-0.5 text-slate-800 dark:text-slate-200">{listing.seasonalAvailability}</dd>
                    </div>
                  </div>
                )}

                {listing.openingHours && (
                  <div className="flex items-start gap-3">
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#00558C] dark:text-[#41B6E6]" aria-hidden="true" />
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        Hours
                      </dt>
                      <dd className="mt-0.5 text-slate-800 dark:text-slate-200">{listing.openingHours}</dd>
                    </div>
                  </div>
                )}

                {listing.phone && (
                  <div className="flex items-start gap-3">
                    <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#00558C] dark:text-[#41B6E6]" aria-hidden="true" />
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        Phone
                      </dt>
                      <dd className="mt-0.5">
                        <a href={`tel:${listing.phone}`} className="font-medium text-[#00558C] hover:underline dark:text-[#41B6E6]">
                          {listing.phone}
                        </a>
                      </dd>
                    </div>
                  </div>
                )}

                {listing.email && (
                  <div className="flex items-start gap-3">
                    <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#00558C] dark:text-[#41B6E6]" aria-hidden="true" />
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        Email
                      </dt>
                      <dd className="mt-0.5">
                        <a href={`mailto:${listing.email}`} className="break-all font-medium text-[#00558C] hover:underline dark:text-[#41B6E6]">
                          {listing.email}
                        </a>
                      </dd>
                    </div>
                  </div>
                )}

                {listing.latitude != null && listing.longitude != null && (
                  <div className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:bg-[#132232] dark:text-slate-300">
                    GPS: {listing.latitude.toFixed(4)}&deg; N, {Math.abs(listing.longitude).toFixed(4)}&deg; W
                  </div>
                )}
              </dl>

              {isSafeHref(listing.websiteUrl) && (
                <a
                  href={listing.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#00558C] px-4 py-3 text-sm font-semibold text-white hover:bg-[#004878] dark:bg-[#41B6E6] dark:text-slate-950 dark:hover:bg-[#A5DCF4]"
                >
                  <Globe className="h-4 w-4" aria-hidden="true" />
                  <span>Visit Operator Website</span>
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              )}

              {catMeta && (
                <Link
                  to={catMeta.route}
                  className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-[#273E54] dark:text-slate-200 dark:hover:bg-[#132232]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Back to {catMeta.label}</span>
                </Link>
              )}

              <p className="mt-4 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                Demonstration operator listing for Tourism Saskatchewan platform showcase. Verify hours and rates
                directly with the operator before travelling.
              </p>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
