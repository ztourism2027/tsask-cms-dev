import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Clock, ExternalLink, MapPin, Ticket, User } from 'lucide-react';
import { SeoHead } from '../../components/public/SeoHead';
import { MediaImage } from '../../components/public/MediaImage';
import { formatIsoDate, isSafeHref, TRAVEL_ZONE_MAP } from '../../config/site';
import { fetchPublicEventBySlug } from '../../lib/api';
import type { PublicBusinessListing, PublicEventListing } from '../../types/cms';
import { NotFoundPage } from './NotFoundPage';

export function EventDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [event, setEvent] = useState<PublicEventListing | null>(null);
  const [isExpired, setIsExpired] = useState(false);
  const [relatedListing, setRelatedListing] = useState<PublicBusinessListing | null>(null);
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
    fetchPublicEventBySlug(slug)
      .then((res) => {
        if (!active) return;
        setEvent(res.item);
        setIsExpired(res.isExpired);
        setRelatedListing(res.relatedListing);
      })
      .catch(() => {
        if (active) setNotFound(true);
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
      <div className="mx-auto max-w-5xl px-4 py-16">
        <div className="h-72 animate-pulse rounded-2xl bg-slate-100 dark:bg-[#0D1824]" />
      </div>
    );
  }
  if (notFound || !event) return <NotFoundPage />;

  return (
    <>
      <SeoHead
        title={event.seoTitle || `${event.title} | Events`}
        description={event.seoDescription || event.shortDescription}
        pathname={`/events/${event.slug}`}
        structuredData={{
          '@type': 'Event',
          name: event.title,
          startDate: event.startDate,
          endDate: event.endDate,
          description: event.shortDescription,
          location: {
            '@type': 'Place',
            name: event.venueName || event.community,
            address: {
              '@type': 'PostalAddress',
              streetAddress: event.address || undefined,
              addressLocality: event.community,
              addressRegion: 'SK',
              addressCountry: 'CA',
            },
          },
        }}
      />

      <section className="border-b border-slate-200 bg-[#F5F7FA] py-8 dark:border-[#1E3246] dark:bg-[#0D1824]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <Link
            to="/trip-planning/experience-providers/events"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#00558C] hover:underline dark:text-[#41B6E6]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>All Saskatchewan Events</span>
          </Link>

          {isExpired && (
            <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900 dark:border-amber-700/50 dark:bg-amber-950/40 dark:text-amber-200">
              This event took place on {formatIsoDate(event.endDate)} and is displayed for archival reference only.
            </div>
          )}

          <div className="mt-5 grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#00558C] dark:text-[#41B6E6]">
                {event.category} &middot; {TRAVEL_ZONE_MAP[event.travelZone]?.name || event.travelZone}
              </p>
              <h1 className="mt-2 font-display text-3xl font-semibold text-slate-900 sm:text-4xl dark:text-white">
                {event.title}
              </h1>
              <p className="mt-3 text-base text-slate-600 dark:text-slate-300">{event.shortDescription}</p>
            </div>
            <div className="lg:col-span-5">
              <div className="aspect-[16/10] overflow-hidden rounded-2xl border border-slate-200 dark:border-[#1E3246]">
                <MediaImage
                  src={event.primaryImageUrl}
                  alt={event.primaryImageAlt || event.title}
                  loading="eager"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-12">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="space-y-8 lg:col-span-8">
            <div
              className="ts-prose text-slate-700 dark:text-slate-200"
              dangerouslySetInnerHTML={{ __html: event.fullDescriptionHtml }}
            />

            {relatedListing && (
              <div className="rounded-2xl border border-slate-200 bg-[#F5F7FA] p-6 dark:border-[#1E3246] dark:bg-[#0D1824]">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#00558C] dark:text-[#41B6E6]">
                  Host Operator / Venue Listing
                </p>
                <h2 className="mt-1 font-display text-xl font-semibold text-slate-900 dark:text-white">
                  {relatedListing.name}
                </h2>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{relatedListing.shortDescription}</p>
                <Link
                  to={`/listings/${relatedListing.slug}`}
                  className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#00558C] hover:underline dark:text-[#41B6E6]"
                >
                  View operator listing &rarr;
                </Link>
              </div>
            )}
          </div>

          <aside className="lg:col-span-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#1E3246] dark:bg-[#0D1824]">
              <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">Event Details</h2>
              <dl className="mt-4 space-y-4 text-sm">
                <div className="flex items-start gap-3">
                  <Calendar className="mt-0.5 h-4 w-4 text-[#00558C] dark:text-[#41B6E6]" aria-hidden="true" />
                  <div>
                    <dt className="text-xs font-semibold uppercase text-slate-500">Dates</dt>
                    <dd className="text-slate-800 dark:text-slate-200">
                      {formatIsoDate(event.startDate)}
                      {event.endDate !== event.startDate ? ` – ${formatIsoDate(event.endDate)}` : ''}
                    </dd>
                  </div>
                </div>
                {(event.startTime || event.recurrenceInfo) && (
                  <div className="flex items-start gap-3">
                    <Clock className="mt-0.5 h-4 w-4 text-[#00558C] dark:text-[#41B6E6]" aria-hidden="true" />
                    <div>
                      <dt className="text-xs font-semibold uppercase text-slate-500">Schedule</dt>
                      <dd className="text-slate-800 dark:text-slate-200">
                        {event.startTime && `${event.startTime}${event.endTime ? ` – ${event.endTime}` : ''}`}
                        {event.recurrenceInfo && <span className="block text-xs text-slate-500">{event.recurrenceInfo}</span>}
                      </dd>
                    </div>
                  </div>
                )}
                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-4 w-4 text-[#00558C] dark:text-[#41B6E6]" aria-hidden="true" />
                  <div>
                    <dt className="text-xs font-semibold uppercase text-slate-500">Location</dt>
                    <dd className="text-slate-800 dark:text-slate-200">
                      {event.venueName && <span className="block font-medium">{event.venueName}</span>}
                      {event.address && <span className="block">{event.address}</span>}
                      <span>{event.community}, SK</span>
                    </dd>
                  </div>
                </div>
                {event.organizerName && (
                  <div className="flex items-start gap-3">
                    <User className="mt-0.5 h-4 w-4 text-[#00558C] dark:text-[#41B6E6]" aria-hidden="true" />
                    <div>
                      <dt className="text-xs font-semibold uppercase text-slate-500">Organizer</dt>
                      <dd className="text-slate-800 dark:text-slate-200">{event.organizerName}</dd>
                    </div>
                  </div>
                )}
              </dl>

              <div className="mt-6 space-y-2.5">
                {isSafeHref(event.ticketUrl) && (
                  <a
                    href={event.ticketUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#00558C] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#004878] dark:bg-[#41B6E6] dark:text-slate-950"
                  >
                    <Ticket className="h-4 w-4" aria-hidden="true" />
                    <span>Tickets &amp; Registration</span>
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  </a>
                )}
                {isSafeHref(event.externalEventUrl) && (
                  <a
                    href={event.externalEventUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-[#273E54] dark:text-slate-200"
                  >
                    <span>Official Event Website</span>
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
