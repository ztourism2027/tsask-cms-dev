import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ChevronDown, MapPin } from 'lucide-react';
import { SeoHead } from '../../components/public/SeoHead';
import { MediaImage } from '../../components/public/MediaImage';
import { PageSectionRenderer } from '../../components/public/PageSectionRenderer';
import { OfficialLilyIcon } from '../../components/layout/OfficialLogos';
import { OFFICIAL_TRAVEL_ZONES_RICH } from '../../data/officialPagesData';
import { OFFICIAL_FULL_PAGES } from '../../data/officialFullPagesData';
import { OfficialFullPageRenderer } from '../../components/public/OfficialFullPageRenderer';
import { EXPERIENCE_PROVIDER_MAP, formatIsoDate, TRAVEL_ZONE_MAP } from '../../config/site';
import { fetchPublicListings, fetchPublicPageBySlug } from '../../lib/api';
import type { PublicBusinessListing, PublicContentItem, TravelZoneSlug } from '../../types/cms';
import { NotFoundPage } from './NotFoundPage';

type OfficialZoneKey = keyof typeof OFFICIAL_TRAVEL_ZONES_RICH;

export function DynamicContentPage() {
  const { slug } = useParams<{ slug: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const [item, setItem] = useState<PublicContentItem | null>(null);
  const [zoneListings, setZoneListings] = useState<PublicBusinessListing[]>([]);
  const [openAccordion, setOpenAccordion] = useState<number | null>(0);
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
    setZoneListings([]);
    setOpenAccordion(0);

    fetchPublicPageBySlug(slug)
      .then((page) => {
        if (!active) return;
        setItem(page);
        if (page.contentType === 'destination' && slug in TRAVEL_ZONE_MAP) {
          fetchPublicListings({ zone: slug as TravelZoneSlug, pageSize: 6 })
            .then((res) => {
              if (active) setZoneListings(res.items);
            })
            .catch(() => {});
        }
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

  function handleRichTextClick(e: React.MouseEvent<HTMLDivElement>) {
    const anchor = (e.target as HTMLElement).closest('a');
    if (!anchor) return;
    const href = anchor.getAttribute('href');
    if (href && href.startsWith('/') && !href.startsWith('//')) {
      e.preventDefault();
      navigate(href);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16">
        <div className="h-80 animate-pulse rounded-2xl bg-slate-100 dark:bg-[#0D1824]" />
      </div>
    );
  }
  if (notFound || !item) return <NotFoundPage />;

  const normalizedPath = location.pathname.replace(/\/+$/, '') || '/';
  const fullOfficialZone = OFFICIAL_FULL_PAGES[normalizedPath];
  if (fullOfficialZone) {
    const liveOperatorsSection =
      zoneListings.length > 0 ? (
        <section className="border-t border-slate-200 bg-white py-12 sm:py-16 dark:border-[#1E3246] dark:bg-[#081018]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#00558C] dark:text-[#41B6E6]">
                  Operator Directory
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold text-[#003457] sm:text-3xl dark:text-white">
                  Featured Operators in {fullOfficialZone.heroHeading}
                </h2>
              </div>
              <Link
                to={`/trip-planning/experience-providers/accommodations?zone=${slug}`}
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[#00558C] hover:underline dark:text-[#41B6E6]"
              >
                <span>Browse All Zone Operators</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {zoneListings.map((op) => (
                <Link
                  key={op.id}
                  to={`/listings/${op.slug}`}
                  className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs transition-all hover:border-[#00558C] dark:border-[#1E3246] dark:bg-[#0D1824]"
                >
                  <div className="aspect-[16/10] overflow-hidden bg-slate-100">
                    <MediaImage
                      src={op.primaryImageUrl}
                      alt={op.primaryImageAlt || op.name}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#00558C] dark:text-[#41B6E6]">
                      {EXPERIENCE_PROVIDER_MAP[op.listingType]?.label || op.listingType}
                    </span>
                    <h3 className="mt-1 font-display text-lg font-bold text-[#003457] group-hover:text-[#00558C] dark:text-white dark:group-hover:text-[#41B6E6]">
                      {op.name}
                    </h3>
                    {op.community && (
                      <p className="mt-1 flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                        <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{op.community}, SK</span>
                      </p>
                    )}
                    <p className="mt-2 line-clamp-2 flex-1 text-sm text-slate-600 dark:text-slate-300">
                      {op.shortDescription}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      ) : null;

    return (
      <OfficialFullPageRenderer
        page={fullOfficialZone}
        eyebrow="Travel Zones"
        fallbackDescription={item.excerpt}
        extraSectionsAfter={liveOperatorsSection}
      />
    );
  }

  const officialZone =
    slug && slug in OFFICIAL_TRAVEL_ZONES_RICH
      ? OFFICIAL_TRAVEL_ZONES_RICH[slug as OfficialZoneKey]
      : null;

  const backLink =
    item.contentType === 'article'
      ? { to: '/blog', label: 'All Sask Stories' }
      : item.contentType === 'destination'
        ? { to: '/places-to-go', label: 'All Travel Zones' }
        : { to: '/', label: 'Back to Home' };

  return (
    <>
      <SeoHead
        title={item.seoTitle || item.title}
        description={item.seoDescription || item.excerpt}
        pathname={location.pathname}
        ogType={item.contentType === 'article' ? 'article' : 'website'}
        structuredData={{
          '@type': item.contentType === 'article' ? 'Article' : 'WebPage',
          headline: item.title,
          description: item.excerpt,
          datePublished: item.publishedAt,
          dateModified: item.updatedAt,
        }}
      />

      <section className="relative overflow-hidden border-b border-slate-200 bg-[#003457] text-white dark:border-[#1E3246]">
        <div className="absolute inset-0">
          <MediaImage
            src={officialZone ? officialZone.heroImage : item.heroImageUrl}
            alt={officialZone ? officialZone.heroAlt : item.heroImageAlt || item.title}
            loading="eager"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#001F35]/92 via-[#002B49]/65 to-[#002B49]/35" />
        </div>
        <div className="relative mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
          <Link
            to={backLink.to}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A5DCF4] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{backLink.label}</span>
          </Link>
          <div className="mt-4 flex items-center gap-2.5">
            <OfficialLilyIcon className="h-7 w-7 text-white" />
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#A5DCF4]">
              {item.category || item.contentType} {item.region ? `· ${item.region}` : ''} &middot; Updated{' '}
              {formatIsoDate(item.publishedAt || item.updatedAt)}
            </p>
          </div>
          <h1 className="tsask-heading-1 mt-2 text-white">{item.title}</h1>
          <p className="mt-4 max-w-3xl text-base leading-relaxed text-slate-100 sm:text-lg">
            {item.excerpt}
          </p>
        </div>
      </section>

      <article className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <div
          onClick={handleRichTextClick}
          className="ts-prose text-slate-700 dark:text-slate-200"
          dangerouslySetInnerHTML={{ __html: item.bodyHtml }}
        />
      </article>

      {item.sections.length > 0 && (
        <div className="mx-auto max-w-6xl space-y-12 px-4 pb-12 sm:px-6 lg:px-8">
          <PageSectionRenderer sections={item.sections} />
        </div>
      )}

      {/* Official Travel Zone Rich Experience (ContentBanners, Highlights, Gallery, FAQs, CTA Cards) */}
      {officialZone && (
        <>
          {/* Official ContentBanners */}
          <section className="space-y-10 bg-[#F5F7FA] py-14 dark:bg-[#0A131C]">
            <div className="mx-auto max-w-7xl space-y-10 px-4 sm:px-6 lg:px-8">
              {officialZone.contentBanners.map((banner, idx) => (
                <div
                  key={banner.heading}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs lg:grid lg:grid-cols-12 dark:border-[#1E3246] dark:bg-[#0D1824]"
                >
                  <div
                    className={`aspect-[16/10] bg-slate-100 lg:col-span-6 lg:aspect-auto dark:bg-[#132232] ${
                      idx % 2 === 1 ? 'lg:order-2' : ''
                    }`}
                  >
                    <MediaImage src={banner.image} alt={banner.alt} className="h-full w-full object-cover" />
                  </div>
                  <div className="flex flex-col justify-center p-6 sm:p-10 lg:col-span-6">
                    <h2 className="font-display text-2xl font-bold text-[#003457] sm:text-3xl dark:text-white">
                      {banner.heading}
                    </h2>
                    <div
                      onClick={handleRichTextClick}
                      className="mt-4 text-sm leading-relaxed text-slate-700 sm:text-base dark:text-slate-300"
                      dangerouslySetInnerHTML={{ __html: banner.bodyHtml }}
                    />
                    <div className="mt-6">
                      <Link
                        to={banner.href}
                        className="inline-flex items-center gap-1.5 rounded-md bg-[#00558C] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#003457] dark:bg-[#41B6E6] dark:text-slate-950"
                      >
                        <span>{banner.ctaText}</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Official 3-Card Story Highlights + 2-Photo Gallery */}
          <section className="bg-white py-14 dark:bg-[#081018]">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-end">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#00558C] dark:text-[#41B6E6]">
                    Sask Stories &amp; Highlights
                  </p>
                  <h2 className="mt-1 font-display text-2xl font-bold text-[#003457] sm:text-3xl dark:text-white">
                    Featured Experiences in {item.title}
                  </h2>
                </div>
                <Link
                  to="/blog"
                  className="inline-flex items-center gap-1 text-sm font-semibold text-[#00558C] hover:underline dark:text-[#41B6E6]"
                >
                  <span>View all Sask Stories</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>

              <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
                {officialZone.highlightCards.map((card) => (
                  <Link
                    key={card.heading}
                    to={card.href}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all hover:-translate-y-0.5 hover:shadow-lg dark:border-[#1E3246] dark:bg-[#0D1824]"
                  >
                    <div className="aspect-[16/10] overflow-hidden bg-slate-100 dark:bg-[#132232]">
                      <MediaImage
                        src={card.image}
                        alt={card.alt}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                    <div className="flex flex-1 flex-col justify-between p-5">
                      <h3 className="font-display text-lg font-bold text-slate-900 group-hover:text-[#00558C] dark:text-white dark:group-hover:text-[#41B6E6]">
                        {card.heading}
                      </h3>
                      <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-[#00558C] dark:text-[#41B6E6]">
                        <span>{card.ctaText}</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>

              {/* 2-Photo Zone Gallery Showcase */}
              <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
                {officialZone.galleryImages.map((img) => (
                  <figure
                    key={img.src}
                    className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 dark:border-[#1E3246] dark:bg-[#0D1824]"
                  >
                    <div className="aspect-[16/10] overflow-hidden">
                      <MediaImage src={img.src} alt={img.alt} className="h-full w-full object-cover" />
                    </div>
                    <figcaption className="px-4 py-3 text-xs font-medium text-slate-600 dark:text-slate-300">
                      {img.alt}
                    </figcaption>
                  </figure>
                ))}
              </div>
            </div>
          </section>

          {/* Official Interactive Travel Zone FAQ Accordions */}
          <section className="border-t border-slate-200 bg-[#F5F7FA] py-14 dark:border-[#1E3246] dark:bg-[#0A131C]">
            <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#00558C] dark:text-[#41B6E6]">
                Plan Your Visit
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-[#003457] sm:text-3xl dark:text-white">
                Frequently Asked Questions
              </h2>
              <div className="mt-6 space-y-3">
                {officialZone.accordions.map((acc, idx) => {
                  const isOpen = openAccordion === idx;
                  return (
                    <div
                      key={acc.heading}
                      className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-[#1E3246] dark:bg-[#0D1824]"
                    >
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenAccordion(isOpen ? null : idx)}
                        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-display text-base font-bold text-slate-900 hover:bg-slate-50 dark:text-white dark:hover:bg-[#132232]"
                      >
                        <span>{acc.heading}</span>
                        <ChevronDown
                          className={`h-5 w-5 shrink-0 text-[#00558C] transition-transform dark:text-[#41B6E6] ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                      {isOpen && (
                        <div
                          onClick={handleRichTextClick}
                          className="border-t border-slate-100 px-5 py-4 text-sm leading-relaxed text-slate-700 dark:border-[#1E3246] dark:text-slate-300 [&_a]:font-semibold [&_a]:text-[#00558C] [&_a]:underline dark:[&_a]:text-[#41B6E6] [&_ol]:mt-2 [&_ol]:list-decimal [&_ol]:space-y-1.5 [&_ol]:pl-5 [&_p]:mb-3"
                          dangerouslySetInnerHTML={{ __html: acc.bodyHtml }}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Official 3-Card Trip Planning CTA Band */}
          <section className="border-t border-slate-200 bg-white py-14 dark:border-[#1E3246] dark:bg-[#081018]">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                {officialZone.ctaCards.map((ctaCard) => (
                  <Link
                    key={ctaCard.heading}
                    to={ctaCard.href}
                    className="group relative flex min-h-[220px] items-end overflow-hidden rounded-2xl bg-[#003457] p-6 text-white shadow-sm"
                  >
                    <MediaImage
                      src={ctaCard.image}
                      alt={ctaCard.heading}
                      className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent" />
                    <div className="relative">
                      <h3 className="font-display text-xl font-bold text-white">{ctaCard.heading}</h3>
                      <span className="mt-2 inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-[#A5DCF4]">
                        <span>{ctaCard.ctaText}</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        </>
      )}

      {/* Live Experience Providers inside this Travel Zone */}
      {zoneListings.length > 0 && (
        <section className="border-t border-slate-200 bg-[#F5F7FA] py-14 dark:border-[#1E3246] dark:bg-[#0D1824]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#00558C] dark:text-[#41B6E6]">
                  Experience Providers in {item.title}
                </p>
                <h2 className="mt-1 font-display text-2xl font-semibold text-slate-900 dark:text-white">
                  Where to Stay, Dine &amp; Explore in This Zone
                </h2>
              </div>
              <Link
                to={`/trip-planning/experience-providers/accommodations?zone=${encodeURIComponent(item.slug)}`}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#00558C] hover:underline dark:text-[#41B6E6]"
              >
                <span>Browse all listings in this zone</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {zoneListings.map((lst) => (
                <Link
                  key={lst.id}
                  to={`/listings/${lst.slug}`}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-shadow hover:shadow-lg dark:border-[#1E3246] dark:bg-[#132232]"
                >
                  <div className="aspect-[16/10] overflow-hidden bg-slate-100">
                    <MediaImage
                      src={lst.primaryImageUrl}
                      alt={lst.primaryImageAlt || lst.name}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#00558C] dark:text-[#41B6E6]">
                      {EXPERIENCE_PROVIDER_MAP[lst.listingType]?.label || lst.listingType}
                    </p>
                    <h3 className="mt-1 font-display text-lg font-semibold text-slate-900 group-hover:text-[#00558C] dark:text-white">
                      {lst.name}
                    </h3>
                    <p className="mt-1 flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                      <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{lst.community}</span>
                    </p>
                    <p className="mt-2 line-clamp-2 flex-1 text-sm text-slate-600 dark:text-slate-300">
                      {lst.shortDescription}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
