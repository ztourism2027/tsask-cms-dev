import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Clock, Globe, Mail, MapPin, Phone, ShieldCheck, Tag } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { formatDisplayDate, getListingCategoryLabel, getTravelZoneName } from '../../config/site';
import { sanitizeClientHtml } from '../../lib/sanitizeClientHtml';
import { SeoHead } from '../../components/public/SeoHead';
import { MediaImage } from '../../components/public/MediaImage';
import type { BusinessListing, EventListing, TravelOffer } from '../../types/cms';

export function ListingDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [item, setItem] = useState<BusinessListing | null>(null);
  const [relatedEvents, setRelatedEvents] = useState<EventListing[]>([]);
  const [relatedOffers, setRelatedOffers] = useState<TravelOffer[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setNotFound(false);
    apiFetch<{ item: BusinessListing; relatedEvents: EventListing[]; relatedOffers: TravelOffer[] }>(
      `/api/public/listings/${encodeURIComponent(slug)}`
    )
      .then((res) => {
        setItem(res.item);
        setRelatedEvents(res.relatedEvents || []);
        setRelatedOffers(res.relatedOffers || []);
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return <div className="py-20 text-center text-sm text-slate-500">Loading listing...</div>;
  }

  if (notFound || !item) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <SeoHead title="Listing Not Found" noindex />
        <h1 className="text-3xl font-extrabold text-[#003457] dark:text-white">Listing Not Found</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          This business listing is archived or unavailable.
        </p>
        <Link to="/trip-planning" className="mt-6 inline-block rounded-lg bg-[#00558C] px-5 py-2.5 text-sm font-bold text-white">
          Browse Directories
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-[#081018]">
      <SeoHead
        title={item.seoTitle || item.name}
        description={item.seoDescription || item.shortDescription}
        canonicalPath={`/listings/${item.slug}`}
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'LocalBusiness',
          name: item.name,
          description: item.shortDescription,
          telephone: item.phone || undefined,
          email: item.email || undefined,
          url: item.websiteUrl || undefined,
          address: item.address
            ? {
                '@type': 'PostalAddress',
                streetAddress: item.address,
                addressLocality: item.community,
                addressRegion: 'SK',
                postalCode: item.postalCode,
                addressCountry: 'CA',
              }
            : undefined,
        }}
      />

      <section className="relative overflow-hidden bg-[#003457] text-white">
        <MediaImage
          src={item.primaryImageUrl}
          alt={item.primaryImageAlt || item.name}
          className="absolute inset-0 h-full w-full object-cover opacity-45"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#002138]/95 via-[#003457]/60 to-transparent" />
        <div className="relative z-10 mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20">
          <Link
            to={`/trip-planning/experience-providers/${item.listingType}`}
            className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#A5DCF4] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {getListingCategoryLabel(item.listingType)}
          </Link>
          <p className="mt-4 text-xs font-bold uppercase tracking-wider text-sky-200">
            {getTravelZoneName(item.travelZone)} • {item.community}
          </p>
          <h1 className="mt-1 text-3xl font-extrabold sm:text-5xl">{item.name}</h1>
          <p className="mt-3 max-w-3xl text-base text-slate-100">{item.shortDescription}</p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 grid grid-cols-1 gap-10 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-10">
          <div
            className="ts-prose text-slate-800 dark:text-slate-200"
            dangerouslySetInnerHTML={{ __html: sanitizeClientHtml(item.fullDescriptionHtml) }}
          />

          {item.gallery && item.gallery.length > 0 && (
            <section>
              <h2 className="mb-4 text-xl font-extrabold text-[#003457] dark:text-white">Photo Gallery</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {item.gallery.map((photo, idx) => (
                  <figure key={idx} className="overflow-hidden rounded-xl border border-slate-200 dark:border-[#273E54]">
                    <MediaImage
                      src={photo.url}
                      alt={photo.alt || item.name}
                      className="aspect-[16/10] w-full object-cover"
                    />
                    {photo.caption && (
                      <figcaption className="bg-[#F8F9FA] px-3 py-2 text-xs text-slate-600 dark:bg-[#132232] dark:text-slate-300">
                        {photo.caption}
                      </figcaption>
                    )}
                  </figure>
                ))}
              </div>
            </section>
          )}

          {(item.amenities.length > 0 || item.activities.length > 0) && (
            <section className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              {item.amenities.length > 0 && (
                <div className="rounded-xl border border-slate-200 p-5 dark:border-[#273E54]">
                  <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#003457] dark:text-[#41B6E6]">
                    Amenities
                  </h2>
                  <ul className="mt-3 space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                    {item.amenities.map((a) => (
                      <li key={a}>• {a}</li>
                    ))}
                  </ul>
                </div>
              )}
              {item.activities.length > 0 && (
                <div className="rounded-xl border border-slate-200 p-5 dark:border-[#273E54]">
                  <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#003457] dark:text-[#41B6E6]">
                    Activities & Experiences
                  </h2>
                  <ul className="mt-3 space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                    {item.activities.map((a) => (
                      <li key={a}>• {a}</li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}

          {relatedOffers.length > 0 && (
            <section>
              <h2 className="mb-4 flex items-center gap-2 text-xl font-extrabold text-[#003457] dark:text-white">
                <Tag className="h-5 w-5 text-[#046A38]" />
                Active Travel Offers from this Operator
              </h2>
              <div className="space-y-3">
                {relatedOffers.map((off) => (
                  <Link
                    key={off.id}
                    to={`/travel-offers/${off.slug}`}
                    className="block rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 hover:border-[#046A38] dark:border-emerald-900 dark:bg-emerald-950/20"
                  >
                    <p className="text-xs font-bold text-[#046A38] dark:text-emerald-300">
                      {off.priceOrSavings} • Valid until {formatDisplayDate(off.validUntil)}
                    </p>
                    <p className="mt-1 font-bold text-[#003457] dark:text-white">{off.title}</p>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{off.shortDescription}</p>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {relatedEvents.length > 0 && (
            <section>
              <h2 className="mb-4 flex items-center gap-2 text-xl font-extrabold text-[#003457] dark:text-white">
                <Calendar className="h-5 w-5 text-[#00558C]" />
                Upcoming Hosted Events
              </h2>
              <div className="space-y-3">
                {relatedEvents.map((ev) => (
                  <Link
                    key={ev.id}
                    to={`/events/${ev.slug}`}
                    className="block rounded-xl border border-slate-200 p-4 hover:border-[#00558C] dark:border-[#273E54]"
                  >
                    <p className="text-xs font-bold text-[#00558C] dark:text-[#41B6E6]">
                      {formatDisplayDate(ev.startDate)}
                    </p>
                    <p className="mt-1 font-bold text-[#003457] dark:text-white">{ev.title}</p>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{ev.shortDescription}</p>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Contact & Practical Info Sidebar */}
        <aside className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-[#F8F9FA] p-6 space-y-4 dark:border-[#273E54] dark:bg-[#132232]">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#003457] dark:text-[#41B6E6]">
              Visitor Information
            </h2>
            {item.address && (
              <div className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-200">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#00558C] dark:text-[#41B6E6]" />
                <div>
                  <p>{item.address}</p>
                  <p className="text-xs text-slate-500">{item.community}, SK {item.postalCode}</p>
                </div>
              </div>
            )}
            {(item.seasonalAvailability || item.openingHours) && (
              <div className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-200">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#00558C] dark:text-[#41B6E6]" />
                <div>
                  {item.seasonalAvailability && <p className="font-semibold">{item.seasonalAvailability}</p>}
                  {item.openingHours && <p className="text-xs text-slate-500">{item.openingHours}</p>}
                </div>
              </div>
            )}
            {item.phone && (
              <div className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-200">
                <Phone className="h-4 w-4 shrink-0 text-[#00558C] dark:text-[#41B6E6]" />
                <a href={`tel:${item.phone}`} className="hover:underline">{item.phone}</a>
              </div>
            )}
            {item.email && (
              <div className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-200">
                <Mail className="h-4 w-4 shrink-0 text-[#00558C] dark:text-[#41B6E6]" />
                <a href={`mailto:${item.email}`} className="truncate hover:underline">{item.email}</a>
              </div>
            )}
            {item.websiteUrl && (
              <a
                href={item.websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#046A38] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#03552d]"
              >
                <Globe className="h-4 w-4" />
                Visit Operator Website
              </a>
            )}
            {item.accessibilityInfo && (
              <div className="border-t border-slate-200 pt-4 text-xs text-slate-600 dark:border-[#273E54] dark:text-slate-300">
                <p className="mb-1 flex items-center gap-1.5 font-bold text-[#003457] dark:text-white">
                  <ShieldCheck className="h-4 w-4 text-[#046A38]" />
                  Accessibility
                </p>
                <p>{item.accessibilityInfo}</p>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
