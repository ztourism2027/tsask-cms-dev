import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Calendar, Clock, ExternalLink, MapPin, Ticket } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { formatDisplayDate, getTravelZoneName } from '../../config/site';
import { sanitizeClientHtml } from '../../lib/sanitizeClientHtml';
import { SeoHead } from '../../components/public/SeoHead';
import { MediaImage } from '../../components/public/MediaImage';
import type { BusinessListing, EventListing } from '../../types/cms';

export function EventDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [item, setItem] = useState<EventListing | null>(null);
  const [isExpired, setIsExpired] = useState(false);
  const [relatedListing, setRelatedListing] = useState<BusinessListing | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setNotFound(false);
    apiFetch<{ item: EventListing; isExpired: boolean; relatedListing: BusinessListing | null }>(
      `/api/public/events/${encodeURIComponent(slug)}`
    )
      .then((res) => {
        setItem(res.item);
        setIsExpired(Boolean(res.isExpired));
        setRelatedListing(res.relatedListing || null);
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) return <div className="py-20 text-center text-sm text-slate-500">Loading event...</div>;

  if (notFound || !item) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <SeoHead title="Event Not Found" noindex />
        <h1 className="text-3xl font-extrabold text-[#003457] dark:text-white">Event Not Found</h1>
        <Link to="/trip-planning/experience-providers/events" className="mt-6 inline-block rounded-lg bg-[#00558C] px-5 py-2.5 text-sm font-bold text-white">
          Browse Events Calendar
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-[#081018]">
      <SeoHead
        title={item.seoTitle || item.title}
        description={item.seoDescription || item.shortDescription}
        canonicalPath={`/events/${item.slug}`}
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'Event',
          name: item.title,
          startDate: item.startDate,
          endDate: item.endDate,
          location: {
            '@type': 'Place',
            name: item.venueName || item.community,
            address: item.address || item.community,
          },
          description: item.shortDescription,
        }}
      />

      <section className="relative overflow-hidden bg-[#003457] text-white">
        <MediaImage
          src={item.primaryImageUrl}
          alt={item.primaryImageAlt || item.title}
          className="absolute inset-0 h-full w-full object-cover opacity-45"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#002138]/95 via-[#003457]/60 to-transparent" />
        <div className="relative z-10 mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20">
          <Link
            to="/trip-planning/experience-providers/events"
            className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#A5DCF4] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Events Calendar
          </Link>
          <p className="mt-4 text-xs font-bold uppercase tracking-wider text-sky-200">
            {item.category} • {getTravelZoneName(item.travelZone)}
          </p>
          <h1 className="mt-1 text-3xl font-extrabold sm:text-5xl">{item.title}</h1>
          <p className="mt-3 max-w-3xl text-base text-slate-100">{item.shortDescription}</p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 grid grid-cols-1 gap-10 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          {isExpired && (
            <div className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
              <p>
                <strong>Past Event Notice:</strong> This event concluded on {formatDisplayDate(item.endDate)}. Dates and schedule details below are shown for historical reference.
              </p>
            </div>
          )}

          <div
            className="ts-prose text-slate-800 dark:text-slate-200"
            dangerouslySetInnerHTML={{ __html: sanitizeClientHtml(item.fullDescriptionHtml) }}
          />

          {relatedListing && (
            <div className="rounded-xl border border-slate-200 bg-[#F8F9FA] p-5 dark:border-[#273E54] dark:bg-[#132232]">
              <p className="text-xs font-bold uppercase tracking-wider text-[#046A38] dark:text-[#41B6E6]">
                Host Venue / Experience Provider
              </p>
              <Link
                to={`/listings/${relatedListing.slug}`}
                className="mt-1 block text-lg font-bold text-[#003457] hover:underline dark:text-white"
              >
                {relatedListing.name} →
              </Link>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{relatedListing.shortDescription}</p>
            </div>
          )}
        </div>

        <aside className="rounded-2xl border border-slate-200 bg-[#F8F9FA] p-6 space-y-4 h-fit dark:border-[#273E54] dark:bg-[#132232]">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#003457] dark:text-[#41B6E6]">
            Event Details
          </h2>
          <div className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-200">
            <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#00558C] dark:text-[#41B6E6]" />
            <div>
              <p className="font-semibold">
                {formatDisplayDate(item.startDate)}
                {item.endDate !== item.startDate ? ` – ${formatDisplayDate(item.endDate)}` : ''}
              </p>
              {item.recurrenceInfo && <p className="text-xs text-slate-500">{item.recurrenceInfo}</p>}
            </div>
          </div>
          {(item.startTime || item.endTime) && (
            <div className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-200">
              <Clock className="h-4 w-4 shrink-0 text-[#00558C] dark:text-[#41B6E6]" />
              <span>{[item.startTime, item.endTime].filter(Boolean).join(' – ')}</span>
            </div>
          )}
          <div className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-200">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#00558C] dark:text-[#41B6E6]" />
            <div>
              {item.venueName && <p className="font-semibold">{item.venueName}</p>}
              <p className="text-xs text-slate-500">{item.address || item.community}</p>
            </div>
          </div>
          {item.organizerName && (
            <p className="text-xs text-slate-600 dark:text-slate-300">
              <strong>Organizer:</strong> {item.organizerName}
            </p>
          )}
          <div className="space-y-2 pt-2">
            {item.ticketUrl && (
              <a
                href={item.ticketUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#046A38] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#03552d]"
              >
                <Ticket className="h-4 w-4" />
                Tickets & Registration
              </a>
            )}
            {item.externalEventUrl && (
              <a
                href={item.externalEventUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#00558C] px-4 py-2 text-sm font-bold text-[#00558C] hover:bg-[#ECF8FD] dark:border-[#41B6E6] dark:text-[#41B6E6] dark:hover:bg-[#1A2D40]"
              >
                <ExternalLink className="h-4 w-4" />
                Official Event Website
              </a>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
