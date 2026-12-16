import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, CheckCircle2, ExternalLink, Tag } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { formatDisplayDate, getTravelZoneName } from '../../config/site';
import { sanitizeClientHtml } from '../../lib/sanitizeClientHtml';
import { SeoHead } from '../../components/public/SeoHead';
import { MediaImage } from '../../components/public/MediaImage';
import type { BusinessListing, TravelOffer } from '../../types/cms';

export function OfferDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [item, setItem] = useState<TravelOffer | null>(null);
  const [operatorListing, setOperatorListing] = useState<BusinessListing | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setNotFound(false);
    apiFetch<{ item: TravelOffer; operatorListing: BusinessListing | null }>(
      `/api/public/offers/${encodeURIComponent(slug)}`
    )
      .then((res) => {
        setItem(res.item);
        setOperatorListing(res.operatorListing || null);
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) return <div className="py-20 text-center text-sm text-slate-500">Loading offer...</div>;

  if (notFound || !item) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <SeoHead title="Travel Offer Unavailable" noindex />
        <h1 className="text-3xl font-extrabold text-[#003457] dark:text-white">Travel Offer Unavailable</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          This travel offer has expired or is no longer active.
        </p>
        <Link to="/trip-planning/travel-offers" className="mt-6 inline-block rounded-lg bg-[#00558C] px-5 py-2.5 text-sm font-bold text-white">
          View Active Offers
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-[#081018]">
      <SeoHead
        title={item.seoTitle || item.title}
        description={item.seoDescription || item.shortDescription}
        canonicalPath={`/travel-offers/${item.slug}`}
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'Offer',
          name: item.title,
          description: item.shortDescription,
          validThrough: item.validUntil,
          seller: { '@type': 'Organization', name: item.operatorName },
        }}
      />

      <section className="relative overflow-hidden bg-[#003457] text-white">
        <MediaImage
          src={item.promoImageUrl}
          alt={item.promoImageAlt || item.title}
          className="absolute inset-0 h-full w-full object-cover opacity-45"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#002138]/95 via-[#003457]/60 to-transparent" />
        <div className="relative z-10 mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20">
          <Link
            to="/trip-planning/travel-offers"
            className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#A5DCF4] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Travel Offers
          </Link>
          <p className="mt-4 text-xs font-bold uppercase tracking-wider text-sky-200">
            {item.offerCategory} • {getTravelZoneName(item.travelZone)}
          </p>
          <h1 className="mt-1 text-3xl font-extrabold sm:text-5xl">{item.title}</h1>
          <p className="mt-3 max-w-3xl text-base text-slate-100">{item.shortDescription}</p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 grid grid-cols-1 gap-10 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-8">
          <div
            className="ts-prose text-slate-800 dark:text-slate-200"
            dangerouslySetInnerHTML={{ __html: sanitizeClientHtml(item.fullDescriptionHtml) }}
          />

          {item.eligibility && (
            <div className="rounded-xl border border-slate-200 bg-[#F8F9FA] p-5 dark:border-[#273E54] dark:bg-[#132232]">
              <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-[#003457] dark:text-[#41B6E6]">
                <CheckCircle2 className="h-4 w-4 text-[#046A38]" />
                Eligibility & Booking Terms
              </h2>
              <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">{item.eligibility}</p>
            </div>
          )}

          {operatorListing && (
            <div className="rounded-xl border border-slate-200 p-5 dark:border-[#273E54]">
              <p className="text-xs font-bold uppercase tracking-wider text-[#046A38] dark:text-[#41B6E6]">
                Partner Operator Listing
              </p>
              <Link
                to={`/listings/${operatorListing.slug}`}
                className="mt-1 block text-lg font-bold text-[#003457] hover:underline dark:text-white"
              >
                {operatorListing.name} →
              </Link>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{operatorListing.shortDescription}</p>
            </div>
          )}
        </div>

        <aside className="rounded-2xl border border-slate-200 bg-[#F8F9FA] p-6 space-y-4 h-fit dark:border-[#273E54] dark:bg-[#132232]">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#003457] dark:text-[#41B6E6]">
            Offer Summary
          </h2>
          {item.priceOrSavings && (
            <div className="flex items-center gap-2 text-base font-extrabold text-[#046A38] dark:text-emerald-300">
              <Tag className="h-4 w-4" />
              {item.priceOrSavings}
            </div>
          )}
          <div className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-200">
            <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#00558C] dark:text-[#41B6E6]" />
            <div>
              <p className="font-semibold">
                {formatDisplayDate(item.validFrom)} – {formatDisplayDate(item.validUntil)}
              </p>
              <p className="text-xs text-slate-500">Travel & booking window</p>
            </div>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            <strong>Offered by:</strong> {item.operatorName}
          </p>
          {item.bookingUrl && (
            <a
              href={item.bookingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#046A38] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#03552d]"
            >
              <ExternalLink className="h-4 w-4" />
              Book Offer on Operator Site
            </a>
          )}
        </aside>
      </div>
    </div>
  );
}
