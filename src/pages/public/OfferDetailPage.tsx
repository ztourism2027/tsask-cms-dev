import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, CheckCircle2, ExternalLink, Tag } from 'lucide-react';
import { SeoHead } from '../../components/public/SeoHead';
import { MediaImage } from '../../components/public/MediaImage';
import { formatIsoDate, isSafeHref, TRAVEL_ZONE_MAP } from '../../config/site';
import { fetchPublicOfferBySlug } from '../../lib/api';
import type { PublicBusinessListing, PublicTravelOffer } from '../../types/cms';
import { NotFoundPage } from './NotFoundPage';

export function OfferDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [offer, setOffer] = useState<PublicTravelOffer | null>(null);
  const [operatorListing, setOperatorListing] = useState<PublicBusinessListing | null>(null);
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
    fetchPublicOfferBySlug(slug)
      .then((res) => {
        if (!active) return;
        setOffer(res.item);
        setOperatorListing(res.operatorListing);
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
  if (notFound || !offer) return <NotFoundPage />;

  return (
    <>
      <SeoHead
        title={offer.seoTitle || `${offer.title} | Travel Offers`}
        description={offer.seoDescription || offer.shortDescription}
        pathname={`/travel-offers/${offer.slug}`}
        structuredData={{
          '@type': 'Offer',
          name: offer.title,
          description: offer.shortDescription,
          validFrom: offer.validFrom,
          validThrough: offer.validUntil,
          seller: { '@type': 'Organization', name: offer.operatorName },
        }}
      />

      <section className="border-b border-slate-200 bg-[#F5F7FA] py-8 dark:border-[#1E3246] dark:bg-[#0D1824]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <Link
            to="/trip-planning/travel-offers"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#00558C] hover:underline dark:text-[#41B6E6]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>All Travel Offers</span>
          </Link>

          <div className="mt-5 grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#996017] dark:text-amber-300">
                {offer.offerCategory} &middot; {TRAVEL_ZONE_MAP[offer.travelZone]?.name || offer.travelZone}
              </p>
              <h1 className="mt-2 font-display text-3xl font-semibold text-slate-900 sm:text-4xl dark:text-white">
                {offer.title}
              </h1>
              <p className="mt-3 text-base text-slate-600 dark:text-slate-300">{offer.shortDescription}</p>
            </div>
            <div className="lg:col-span-5">
              <div className="aspect-[16/10] overflow-hidden rounded-2xl border border-slate-200 dark:border-[#1E3246]">
                <MediaImage
                  src={offer.promoImageUrl}
                  alt={offer.promoImageAlt || offer.title}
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
              dangerouslySetInnerHTML={{ __html: offer.fullDescriptionHtml }}
            />

            {offer.eligibility && (
              <div className="rounded-2xl border border-slate-200 bg-[#F5F7FA] p-5 dark:border-[#1E3246] dark:bg-[#0D1824]">
                <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                  Eligibility &amp; Terms
                </h2>
                <p className="mt-2 flex items-start gap-2 text-sm text-slate-700 dark:text-slate-300">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#046A38] dark:text-emerald-400" aria-hidden="true" />
                  <span>{offer.eligibility}</span>
                </p>
              </div>
            )}

            {operatorListing && (
              <div className="rounded-2xl border border-[#D6EFFA] bg-[#ECF8FD] p-6 dark:border-[#1E3246] dark:bg-[#132232]">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#00558C] dark:text-[#41B6E6]">
                  Participating Experience Provider
                </p>
                <h2 className="mt-1 font-display text-xl font-semibold text-slate-900 dark:text-white">
                  {operatorListing.name}
                </h2>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{operatorListing.shortDescription}</p>
                <Link
                  to={`/listings/${operatorListing.slug}`}
                  className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#00558C] hover:underline dark:text-[#41B6E6]"
                >
                  View full operator profile &rarr;
                </Link>
              </div>
            )}
          </div>

          <aside className="lg:col-span-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#1E3246] dark:bg-[#0D1824]">
              <div className="flex items-center gap-2 text-[#996017] dark:text-amber-300">
                <Tag className="h-5 w-5" aria-hidden="true" />
                <span className="font-display text-2xl font-semibold">{offer.priceOrSavings || 'Special Offer'}</span>
              </div>

              <dl className="mt-5 space-y-3 text-sm">
                <div>
                  <dt className="text-xs font-semibold uppercase text-slate-500">Operator</dt>
                  <dd className="mt-0.5 font-medium text-slate-900 dark:text-white">{offer.operatorName}</dd>
                </div>
                <div className="flex items-start gap-2">
                  <Calendar className="mt-0.5 h-4 w-4 text-[#00558C] dark:text-[#41B6E6]" aria-hidden="true" />
                  <div>
                    <dt className="text-xs font-semibold uppercase text-slate-500">Validity Window</dt>
                    <dd className="text-slate-800 dark:text-slate-200">
                      {formatIsoDate(offer.validFrom)} &ndash; {formatIsoDate(offer.validUntil)}
                    </dd>
                  </div>
                </div>
              </dl>

              {isSafeHref(offer.bookingUrl) && (
                <a
                  href={offer.bookingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#00558C] px-4 py-3 text-sm font-semibold text-white hover:bg-[#004878] dark:bg-[#41B6E6] dark:text-slate-950"
                >
                  <span>Book With Operator</span>
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              )}
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
