import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ChevronDown,
  ExternalLink,
  Mail,
  MapPin,
  PlayCircle,
  Trophy,
  X,
} from 'lucide-react';
import type { OfficialFullPageData, OfficialImageItem } from '../../data/officialFullPagesData';
import { SeoHead } from './SeoHead';
import { MediaImage } from './MediaImage';
import { CrowdRiffGallery } from './CrowdRiffGallery';
import { OfficialLilyIcon } from '../layout/OfficialLogos';

interface OfficialFullPageRendererProps {
  page: OfficialFullPageData;
  eyebrow?: string;
  fallbackDescription?: string;
  extraSectionsAfter?: React.ReactNode;
}

const PHOTO_CONTEST_WINNERS_PREVIEW = [
  {
    category: 'Grand Prize & Wildlife',
    photographer: 'Scott Montgomery',
    location: 'Between Northside & Spruce Home, SK',
    imageUrl: '/official-media/photo-contest-photo-cont-riv09728-153cbfee93.jpg',
  },
  {
    category: 'People & Places',
    photographer: 'Chad Letain',
    location: 'Moose Jaw, SK',
    imageUrl: '/official-media/photo-contest-photo-cont-snowbirds1-f13236fa38.jpg',
  },
  {
    category: 'Prairie',
    photographer: 'John Krause',
    location: 'Grasslands National Park, SK',
    imageUrl: '/official-media/photo-contest-photo-cont-_jk_7790-5ee13b200e.jpg',
  },
  {
    category: 'Winter',
    photographer: 'Jeff Wizniak',
    location: 'Saskatoon, SK',
    imageUrl: '/official-media/photo-contest-photo-cont-nov27_10_winter-0520715998.jpg',
  },
  {
    category: 'Woods & Water',
    photographer: 'Lee Miller',
    location: 'Crooked Lake, SK',
    imageUrl: '/official-media/photo-contest-photo-cont-winding-river-crooked-lake-43368312ad.jpg',
  },
];

function ActionButton({
  href,
  label,
  variant = 'primary',
}: {
  href?: string;
  label?: string;
  variant?: 'primary' | 'white' | 'outline';
}) {
  if (!href || !label) return null;
  const cls =
    variant === 'white'
      ? 'inline-flex items-center gap-2 rounded-md bg-white px-5 py-2.5 text-sm font-bold text-[#003457] hover:bg-[#ECF8FD] transition-colors'
      : variant === 'outline'
      ? 'inline-flex items-center gap-1.5 rounded-md border border-[#00558C] px-4 py-2 text-sm font-bold text-[#00558C] hover:bg-[#ECF8FD] dark:border-[#41B6E6] dark:text-[#41B6E6] dark:hover:bg-[#13293D] transition-colors'
      : 'inline-flex items-center gap-2 rounded-md bg-[#00558C] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#003457] transition-colors';

  if (href.startsWith('http')) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={cls}>
        <span>{label}</span>
        <ExternalLink className="h-4 w-4" aria-hidden="true" />
      </a>
    );
  }
  return (
    <Link to={href} className={cls}>
      <span>{label}</span>
      <ArrowRight className="h-4 w-4" aria-hidden="true" />
    </Link>
  );
}

/**
 * Parses Sitecore CommonRichtext HTML that may contain <codeblock> CrowdRiff scripts
 * or YouTube <iframe> embeds, rendering each embedded widget cleanly inside React.
 */
function RichHtmlWithEmbeds({
  html,
  onLinkClick,
}: {
  html: string;
  onLinkClick: (e: React.MouseEvent<HTMLDivElement>) => void;
}) {
  // Split around <codeblock>...</codeblock>
  const parts = html.split(/(<codeblock>[\s\S]*?<\/codeblock>)/gi);

  return (
    <div className="space-y-6">
      {parts.map((part, i) => {
        if (!part.trim()) return null;
        if (/^<codeblock>/i.test(part)) {
          // Check for CrowdRiff script
          const crMatch = part.match(/cr-init__([A-Za-z0-9]+)/);
          if (crMatch) {
            return (
              <div key={i} className="-mx-4 sm:-mx-6">
                <CrowdRiffGallery code={crMatch[1]} title="" variant="photo-contest" />
              </div>
            );
          }
          // Check for YouTube iframe
          const ytMatch = part.match(/youtube\.com\/embed\/([A-Za-z0-9_-]{11})/);
          if (ytMatch) {
            return (
              <div
                key={i}
                className="my-6 overflow-hidden rounded-2xl border border-slate-200 bg-black shadow-sm dark:border-[#1E3246]"
              >
                <div className="relative aspect-video w-full">
                  <iframe
                    src={`https://www.youtube.com/embed/${ytMatch[1]}?rel=0`}
                    title="Tourism Saskatchewan Featured Video"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                    loading="lazy"
                    className="absolute inset-0 h-full w-full border-0"
                  />
                </div>
              </div>
            );
          }
          return null;
        }

        return (
          <div
            key={i}
            onClick={onLinkClick}
            className="ts-prose prose prose-slate max-w-none dark:prose-invert prose-headings:font-display prose-headings:text-[#003457] dark:prose-headings:text-white prose-a:font-semibold prose-a:text-[#00558C] dark:prose-a:text-[#41B6E6] prose-img:rounded-xl prose-img:mx-auto prose-img:max-h-[680px] prose-img:w-auto prose-img:object-contain prose-figure:my-6"
            dangerouslySetInnerHTML={{ __html: part }}
          />
        );
      })}
    </div>
  );
}

export function OfficialFullPageRenderer({
  page,
  eyebrow,
  fallbackDescription,
  extraSectionsAfter,
}: OfficialFullPageRendererProps) {
  const navigate = useNavigate();
  const [openFaqMap, setOpenFaqMap] = useState<Record<string, number | null>>({});
  const [lightboxImg, setLightboxImg] = useState<OfficialImageItem | null>(null);

  const handleRichTextClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const anchor = (e.target as HTMLElement).closest('a');
    if (!anchor) return;
    const href = anchor.getAttribute('href');
    if (href && href.startsWith('/') && !href.startsWith('//')) {
      e.preventDefault();
      navigate(href);
    }
  };

  // Collect page photos to enrich any CrowdRiff fallback gallery on this specific page
  const pagePhotos = page.sections.flatMap((s) => {
    if (s.type === 'image') {
      return [{ src: s.imageUrl, alt: s.alt, location: s.location || page.heroHeading, credit: s.caption || page.heroHeading }];
    }
    if (s.type === 'two-column-images') {
      return s.items.map((it) => ({
        src: it.imageUrl,
        alt: it.alt,
        location: it.location || page.heroHeading,
        credit: it.caption || page.heroHeading,
      }));
    }
    if (s.type === 'content-block' && s.imageUrl) {
      return [{ src: s.imageUrl, alt: s.alt || s.heading || page.heroHeading, location: s.location || page.heroHeading, credit: s.heading || page.heroHeading }];
    }
    if (s.type === 'card-grid') {
      return s.cards
        .filter((c) => c.imageUrl)
        .map((c) => ({
          src: c.imageUrl!,
          alt: c.title,
          location: c.location || c.zone || page.heroHeading,
          credit: c.title,
        }));
    }
    return [];
  });

  const derivedEyebrow =
    eyebrow ||
    (page.path.startsWith('/things-to-do')
      ? 'Things to Do'
      : page.path.startsWith('/places-to-go')
      ? 'Places to Go'
      : page.path.startsWith('/get-inspired') || page.path.startsWith('/photo-contest')
      ? 'Get Inspired'
      : page.path.startsWith('/trip-planning')
      ? 'Trip Planning'
      : 'Tourism Saskatchewan');

  const metaDescription =
    page.heroSubheading ||
    fallbackDescription ||
    `Explore ${page.heroHeading} in Saskatchewan — official photos, videos, guides, and operator listings.`;

  const isPhotoContestPage = page.path === '/photo-contest';

  return (
    <>
      <SeoHead title={page.heroHeading} description={metaDescription} pathname={page.path} />

      {/* 1. Full-Bleed Official Tourism Saskatchewan HeroBanner */}
      <section className="relative flex min-h-[360px] items-center justify-center overflow-hidden border-b border-slate-200 bg-[#003457] text-white sm:min-h-[460px] dark:border-[#1E3246]">
        {page.heroImage && (
          <div className="absolute inset-0">
            <MediaImage
              src={page.heroImage}
              alt={page.heroAlt || page.heroHeading}
              loading="eager"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/35 to-black/70" />
          </div>
        )}
        <div className="relative mx-auto flex max-w-4xl flex-col items-center px-4 py-16 text-center sm:px-6 lg:px-8">
          <OfficialLilyIcon className="mb-3 h-10 w-10 text-white drop-shadow" />
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#A5DCF4]">
            {derivedEyebrow}
          </p>
          <h1 className="tsask-heading-1 mt-2 text-white drop-shadow">{page.heroHeading}</h1>
          {page.heroSubheading && (
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/95 sm:text-base">
              {page.heroSubheading}
            </p>
          )}
          <nav aria-label="Breadcrumb" className="mt-5 text-xs font-semibold text-white/85">
            <Link to="/" className="hover:text-white hover:underline">
              Home
            </Link>
            <span className="mx-2">/</span>
            <span>{derivedEyebrow}</span>
            <span className="mx-2">/</span>
            <span className="text-white">{page.heroHeading}</span>
          </nav>
        </div>

        {page.heroLocation && (
          <div className="absolute bottom-4 left-4 z-10 inline-flex items-center gap-1.5 rounded-md bg-black/60 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-xs">
            <MapPin className="h-3.5 w-3.5 text-[#41B6E6]" aria-hidden="true" />
            <span>
              {page.heroLocation}
              {page.heroZone ? ` · ${page.heroZone}` : ''}
            </span>
          </div>
        )}
      </section>

      {/* 2. Exact Ordered Official Sections */}
      {page.sections.map((section, idx) => {
        // TEXT BANNER
        if (section.type === 'text-banner') {
          return (
            <section
              key={`tb-${idx}`}
              className="bg-white py-12 text-center sm:py-16 dark:bg-[#081018]"
            >
              <div className="mx-auto max-w-3xl px-4 sm:px-6">
                {section.heading && (
                  <h2 className="font-display text-3xl font-bold text-[#003457] sm:text-4xl dark:text-white">
                    {section.heading}
                  </h2>
                )}
                {section.bodyHtml && (
                  <div
                    onClick={handleRichTextClick}
                    className="mt-4 space-y-3 text-base leading-relaxed text-slate-700 sm:text-lg dark:text-slate-300 [&_a]:font-semibold [&_a]:text-[#00558C] [&_a]:underline dark:[&_a]:text-[#41B6E6]"
                    dangerouslySetInnerHTML={{ __html: section.bodyHtml }}
                  />
                )}
              </div>
            </section>
          );
        }

        // FULL-WIDTH FEATURE PHOTOGRAPH
        if (section.type === 'image') {
          return (
            <section key={`img-${idx}`} className="bg-white py-6 sm:py-10 dark:bg-[#081018]">
              <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                <figure className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-xs dark:border-[#1E3246] dark:bg-[#0D1824]">
                  <button
                    type="button"
                    onClick={() => setLightboxImg(section)}
                    className="block w-full text-left focus:outline-none"
                  >
                    <div className="aspect-[16/9] max-h-[580px] w-full overflow-hidden">
                      <MediaImage
                        src={section.imageUrl}
                        alt={section.alt}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                      />
                    </div>
                  </button>
                  {(section.location || section.caption) && (
                    <figcaption className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 px-5 py-3 text-sm text-slate-700 dark:bg-[#0D1824] dark:text-slate-300">
                      <span>{section.caption || section.alt}</span>
                      {section.location && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#00558C] dark:text-[#41B6E6]">
                          <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>
                            {section.location}
                            {section.zone ? ` · ${section.zone}` : ''}
                          </span>
                        </span>
                      )}
                    </figcaption>
                  )}
                </figure>
              </div>
            </section>
          );
        }

        // TWO-COLUMN FEATURE PHOTOGRAPHS (e.g. Biking downhill & city e-bike photos)
        if (section.type === 'two-column-images') {
          return (
            <section key={`two-${idx}`} className="bg-white py-8 sm:py-12 dark:bg-[#081018]">
              <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  {section.items.map((item, cIdx) => (
                    <figure
                      key={`${item.imageUrl}-${cIdx}`}
                      className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-[#1E3246] dark:bg-[#0D1824]"
                    >
                      <button
                        type="button"
                        onClick={() => setLightboxImg(item)}
                        className="relative block aspect-[16/10] w-full overflow-hidden bg-slate-100 text-left focus:outline-none"
                      >
                        <MediaImage
                          src={item.imageUrl}
                          alt={item.alt}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                        {item.location && (
                          <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-md bg-black/65 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-xs">
                            <MapPin className="h-3 w-3 text-[#41B6E6]" aria-hidden="true" />
                            <span>{item.location}</span>
                          </span>
                        )}
                      </button>
                      {(item.caption || item.zone) && (
                        <figcaption className="flex items-center justify-between gap-3 px-5 py-3.5 text-sm text-slate-700 dark:text-slate-200">
                          <span className="font-medium">{item.caption || item.alt}</span>
                          {item.zone && (
                            <span className="shrink-0 text-xs font-semibold text-[#00558C] dark:text-[#41B6E6]">
                              {item.zone}
                            </span>
                          )}
                        </figcaption>
                      )}
                    </figure>
                  ))}
                </div>
              </div>
            </section>
          );
        }

        // CONTENT BLOCK (e.g. "Did You Know?" split photo + copy)
        if (section.type === 'content-block') {
          const reverse = idx % 2 === 1;
          return (
            <section
              key={`cb-${idx}`}
              className="bg-[#F5F7FA] py-12 sm:py-16 dark:bg-[#0A131C]"
            >
              <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs lg:grid lg:grid-cols-12 dark:border-[#1E3246] dark:bg-[#0D1824]">
                  {section.imageUrl && (
                    <div
                      className={`relative aspect-[16/10] bg-slate-100 lg:col-span-6 lg:aspect-auto ${
                        reverse ? 'lg:order-2' : ''
                      }`}
                    >
                      <MediaImage
                        src={section.imageUrl}
                        alt={section.alt || section.heading || page.heroHeading}
                        className="h-full w-full object-cover"
                      />
                      {section.location && (
                        <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-md bg-black/65 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-xs">
                          <MapPin className="h-3 w-3 text-[#41B6E6]" aria-hidden="true" />
                          <span>{section.location}</span>
                        </span>
                      )}
                    </div>
                  )}
                  <div
                    className={`flex flex-col justify-center p-6 sm:p-10 ${
                      section.imageUrl ? 'lg:col-span-6' : 'lg:col-span-12'
                    }`}
                  >
                    {section.heading && (
                      <h2 className="font-display text-2xl font-bold text-[#003457] sm:text-3xl dark:text-white">
                        {section.heading}
                      </h2>
                    )}
                    {section.bodyHtml && (
                      <div
                        onClick={handleRichTextClick}
                        className="mt-4 space-y-3 text-sm leading-relaxed text-slate-700 sm:text-base dark:text-slate-300 [&_a]:font-semibold [&_a]:text-[#00558C] [&_a]:underline dark:[&_a]:text-[#41B6E6] [&_ul]:list-disc [&_ul]:pl-5"
                        dangerouslySetInnerHTML={{ __html: section.bodyHtml }}
                      />
                    )}
                    {section.ctaHref && section.ctaLabel && (
                      <div className="mt-6">
                        <ActionButton href={section.ctaHref} label={section.ctaLabel} />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </section>
          );
        }

        // SPLIT BANNER (Tourism Saskatchewan signature #00558C blue 50/50 split)
        if (section.type === 'split-banner') {
          return (
            <section key={`sb-${idx}`} className="bg-white py-6 sm:py-10 dark:bg-[#081018]">
              <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="overflow-hidden rounded-2xl bg-[#00558C] text-white shadow-sm lg:grid lg:grid-cols-12">
                  {section.imageUrl && (
                    <div className="relative aspect-[16/10] bg-[#003457] lg:col-span-6 lg:aspect-auto">
                      <MediaImage
                        src={section.imageUrl}
                        alt={section.alt || section.heading || page.heroHeading}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  )}
                  <div
                    className={`flex flex-col justify-center p-7 sm:p-12 ${
                      section.imageUrl ? 'lg:col-span-6' : 'lg:col-span-12'
                    }`}
                  >
                    {section.heading && (
                      <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
                        {section.heading}
                      </h2>
                    )}
                    {section.bodyHtml && (
                      <div
                        onClick={handleRichTextClick}
                        className="mt-4 space-y-3 text-sm leading-relaxed text-white/90 sm:text-base [&_a]:font-bold [&_a]:text-[#A5DCF4] [&_a]:underline"
                        dangerouslySetInnerHTML={{ __html: section.bodyHtml }}
                      />
                    )}
                    {section.ctaHref && section.ctaLabel && (
                      <div className="mt-6">
                        <ActionButton
                          href={section.ctaHref}
                          label={section.ctaLabel}
                          variant="white"
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </section>
          );
        }

        // CONTENT BANNER (Full-width photo feature banner with overlay)
        if (section.type === 'content-banner') {
          return (
            <section key={`cban-${idx}`} className="bg-white py-6 sm:py-10 dark:bg-[#081018]">
              <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="relative overflow-hidden rounded-2xl bg-[#003457] text-white shadow-sm">
                  {section.imageUrl && (
                    <div className="absolute inset-0">
                      <MediaImage
                        src={section.imageUrl}
                        alt={section.alt || section.heading || page.heroHeading}
                        className="h-full w-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-r from-[#00233B]/92 via-[#00233B]/75 to-[#00233B]/35" />
                    </div>
                  )}
                  <div className="relative max-w-2xl px-6 py-12 sm:px-12 sm:py-16">
                    {section.location && (
                      <p className="mb-2 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#A5DCF4]">
                        <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {section.location}
                          {section.zone ? ` · ${section.zone}` : ''}
                        </span>
                      </p>
                    )}
                    {section.heading && (
                      <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
                        {section.heading}
                      </h2>
                    )}
                    {section.bodyHtml && (
                      <div
                        onClick={handleRichTextClick}
                        className="mt-4 space-y-2.5 text-sm leading-relaxed text-white/90 sm:text-base [&_a]:font-bold [&_a]:text-[#A5DCF4] [&_a]:underline"
                        dangerouslySetInnerHTML={{ __html: section.bodyHtml }}
                      />
                    )}
                    {section.ctaHref && section.ctaLabel && (
                      <div className="mt-6">
                        <ActionButton
                          href={section.ctaHref}
                          label={section.ctaLabel}
                          variant="white"
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </section>
          );
        }

        // YOUTUBE VIDEO PLAYER (e.g. Bikepacking Gap Road in Cypress Hills on /biking)
        if (section.type === 'video') {
          return (
            <section
              key={`vid-${idx}`}
              className="bg-white py-10 sm:py-14 dark:bg-[#081018]"
            >
              <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
                {section.heading && (
                  <h2 className="mb-5 text-center font-display text-2xl font-bold text-[#003457] sm:text-3xl dark:text-white">
                    {section.heading}
                  </h2>
                )}
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-black shadow-md dark:border-[#1E3246]">
                  <div className="relative aspect-video w-full">
                    <iframe
                      src={`https://www.youtube.com/embed/${section.youtubeId}?rel=0`}
                      title={section.caption || section.heading || `${page.heroHeading} video`}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      allowFullScreen
                      loading="lazy"
                      className="absolute inset-0 h-full w-full border-0"
                    />
                  </div>
                  {section.caption && (
                    <div className="flex items-center gap-2 bg-[#0D1824] px-5 py-3.5 text-sm text-slate-200">
                      <PlayCircle className="h-4 w-4 shrink-0 text-[#41B6E6]" aria-hidden="true" />
                      <span>{section.caption}</span>
                    </div>
                  )}
                </div>
              </div>
            </section>
          );
        }

        // CARD GRIDS: CTA Banner ("Start planning your trip"), Featured Operators, Spotlights, Offers, Cards
        if (section.type === 'card-grid') {
          // Style 1: Full-width CardBanner with background photo ("Start planning your trip")
          if (section.style === 'cta-banner' && section.backgroundImage) {
            return (
              <section
                key={`cg-${idx}`}
                className="relative overflow-hidden bg-[#003457] py-14 sm:py-20 text-white"
              >
                <div className="absolute inset-0">
                  <MediaImage
                    src={section.backgroundImage}
                    alt={section.heading || 'Start planning your trip'}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-[#00233B]/72" />
                </div>
                <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                  <div className="mb-8 text-center">
                    {section.heading && (
                      <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">
                        {section.heading}
                      </h2>
                    )}
                    {section.subheading && (
                      <p className="mt-2 text-base text-white/85">{section.subheading}</p>
                    )}
                  </div>
                  <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                    {section.cards.map((card, cIdx) => {
                      const href = card.href || '/trip-planning';
                      const isExt = href.startsWith('http');
                      const body = (
                        <div className="group flex h-full flex-col overflow-hidden rounded-xl bg-white text-slate-900 shadow-lg transition-transform hover:-translate-y-1 dark:bg-[#0D1824] dark:text-white">
                          {card.imageUrl && (
                            <div className="aspect-[16/10] overflow-hidden bg-slate-100">
                              <MediaImage
                                src={card.imageUrl}
                                alt={card.title}
                                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                              />
                            </div>
                          )}
                          <div className="flex flex-1 items-center justify-between gap-2 p-5">
                            <h3 className="font-display text-lg font-bold text-[#003457] group-hover:text-[#00558C] dark:text-white dark:group-hover:text-[#41B6E6]">
                              {card.title}
                            </h3>
                            <ArrowRight
                              className="h-4 w-4 shrink-0 text-[#00558C] dark:text-[#41B6E6]"
                              aria-hidden="true"
                            />
                          </div>
                        </div>
                      );
                      return isExt ? (
                        <a
                          key={cIdx}
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block"
                        >
                          {body}
                        </a>
                      ) : (
                        <Link key={cIdx} to={href} className="block">
                          {body}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </section>
            );
          }

          // Style 2: Standard / Operators / Spotlights / Offers Card Grid
          return (
            <section
              key={`cg-${idx}`}
              className="border-t border-slate-200 bg-[#F5F7FA] py-12 sm:py-16 dark:border-[#1E3246] dark:bg-[#0A131C]"
            >
              <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                {(section.heading || section.ctaHref) && (
                  <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
                    <div>
                      {section.heading && (
                        <h2 className="font-display text-2xl font-bold text-[#003457] sm:text-3xl dark:text-white">
                          {section.heading}
                        </h2>
                      )}
                      {section.subheading && (
                        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
                          {section.subheading}
                        </p>
                      )}
                    </div>
                    {section.ctaHref && section.ctaLabel && (
                      <ActionButton
                        href={section.ctaHref}
                        label={section.ctaLabel}
                        variant="outline"
                      />
                    )}
                  </div>
                )}

                <div
                  className={`grid grid-cols-1 gap-6 sm:grid-cols-2 ${
                    section.style === 'spotlights' ? 'lg:grid-cols-4' : 'lg:grid-cols-3'
                  }`}
                >
                  {section.cards.map((card, cIdx) => {
                    const href = card.href || '/search';
                    const isExt = href.startsWith('http');
                    const content = (
                      <div className="group flex h-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs transition-all hover:border-[#00558C] hover:shadow-md dark:border-[#1E3246] dark:bg-[#0D1824]">
                        {card.imageUrl && (
                          <div
                            className={`relative overflow-hidden bg-slate-100 dark:bg-[#132232] ${
                              section.style === 'spotlights' ? 'aspect-[4/5]' : 'aspect-[16/10]'
                            }`}
                          >
                            <MediaImage
                              src={card.imageUrl}
                              alt={card.title}
                              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                            {card.zone && (
                              <span className="absolute left-3 top-3 rounded bg-[#00558C]/90 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                                {card.zone}
                              </span>
                            )}
                          </div>
                        )}
                        <div className="flex flex-1 flex-col p-5">
                          <h3 className="font-display text-lg font-bold text-[#003457] group-hover:text-[#00558C] dark:text-white dark:group-hover:text-[#41B6E6]">
                            {card.title}
                          </h3>
                          {card.location && (
                            <p className="mt-1 flex items-start gap-1 text-xs text-slate-500 dark:text-slate-400">
                              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#00558C] dark:text-[#41B6E6]" />
                              <span className="line-clamp-2">{card.location}</span>
                            </p>
                          )}
                          {card.description && (
                            <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                              {card.description}
                            </p>
                          )}
                          <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-[#00558C] dark:text-[#41B6E6]">
                            <span>{card.ctaLabel || 'Explore'}</span>
                            {isExt ? (
                              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                          </span>
                        </div>
                      </div>
                    );

                    return isExt ? (
                      <a
                        key={cIdx}
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block h-full"
                      >
                        {content}
                      </a>
                    ) : (
                      <Link key={cIdx} to={href} className="block h-full">
                        {content}
                      </Link>
                    );
                  })}
                </div>
              </div>
            </section>
          );
        }

        // RICH TEXT (including embedded Photo Contest Winner photos, YouTube videos & CrowdRiff galleries!)
        if (section.type === 'richtext') {
          return (
            <section
              key={`rt-${idx}`}
              className="bg-white py-10 sm:py-14 dark:bg-[#081018]"
            >
              <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
                <RichHtmlWithEmbeds html={section.html} onLinkClick={handleRichTextClick} />
              </div>

              {/* Photo Contest Page: Showcase 2026 Winning Photographs right beneath contest overview */}
              {isPhotoContestPage && idx === 0 && (
                <div className="mx-auto mt-12 max-w-7xl px-4 sm:px-6 lg:px-8">
                  <div className="rounded-2xl border border-slate-200 bg-[#F5F7FA] p-6 sm:p-8 dark:border-[#1E3246] dark:bg-[#0D1824]">
                    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
                      <div>
                        <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.16em] text-[#00558C] dark:text-[#41B6E6]">
                          <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>2026 ExploreSask Photo Contest</span>
                        </p>
                        <h2 className="mt-1 font-display text-2xl font-bold text-[#003457] sm:text-3xl dark:text-white">
                          2026 Category &amp; Grand Prize Winners
                        </h2>
                      </div>
                      <Link
                        to="/photo-contest/photo-contest-winners"
                        className="inline-flex items-center gap-1.5 rounded-md bg-[#00558C] px-4 py-2 text-xs font-bold text-white hover:bg-[#003457]"
                      >
                        <span>View All Winners &amp; Video</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5">
                      {PHOTO_CONTEST_WINNERS_PREVIEW.map((w) => (
                        <button
                          key={w.category}
                          type="button"
                          onClick={() =>
                            setLightboxImg({
                              imageUrl: w.imageUrl,
                              alt: `${w.category} Winner by ${w.photographer}`,
                              caption: `${w.category} — ${w.photographer}`,
                              location: w.location,
                            })
                          }
                          className="group overflow-hidden rounded-xl border border-slate-200 bg-white text-left shadow-xs transition-all hover:border-[#00558C] dark:border-[#1E3246] dark:bg-[#101C28]"
                        >
                          <div className="aspect-[4/3] overflow-hidden bg-slate-100">
                            <MediaImage
                              src={w.imageUrl}
                              alt={`${w.category} Winner — ${w.photographer}`}
                              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                          </div>
                          <div className="p-3.5">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-[#00558C] dark:text-[#41B6E6]">
                              {w.category}
                            </p>
                            <p className="mt-0.5 font-display text-sm font-bold text-slate-900 dark:text-white">
                              {w.photographer}
                            </p>
                            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                              {w.location}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </section>
          );
        }

        // INTERACTIVE FAQ ACCORDION
        if (section.type === 'accordion') {
          const mapKey = `acc-${idx}`;
          const openIdx = openFaqMap[mapKey] === undefined ? 0 : openFaqMap[mapKey];
          return (
            <section
              key={mapKey}
              className="border-t border-slate-200 bg-white py-12 sm:py-16 dark:border-[#1E3246] dark:bg-[#081018]"
            >
              <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
                <h2 className="font-display text-2xl font-bold text-[#003457] sm:text-3xl dark:text-white">
                  {section.heading}
                </h2>
                <div className="mt-6 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white dark:divide-[#1E3246] dark:border-[#1E3246] dark:bg-[#0D1824]">
                  {section.items.map((faq, fIdx) => {
                    const isOpen = openIdx === fIdx;
                    return (
                      <div key={fIdx}>
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          onClick={() =>
                            setOpenFaqMap((prev) => ({
                              ...prev,
                              [mapKey]: isOpen ? null : fIdx,
                            }))
                          }
                          className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-display text-base font-bold text-[#003457] hover:bg-slate-50 dark:text-white dark:hover:bg-[#132232]"
                        >
                          <span>{faq.question}</span>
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
                            className="px-5 pb-5 text-sm leading-relaxed text-slate-700 dark:text-slate-300 [&_a]:font-semibold [&_a]:text-[#00558C] [&_a]:underline dark:[&_a]:text-[#41B6E6] [&_ul]:list-disc [&_ul]:pl-5 space-y-2"
                            dangerouslySetInnerHTML={{ __html: faq.answerHtml }}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          );
        }

        // STAFF PROFILES (Travel Media & Travel Trade teams)
        if (section.type === 'staff-profiles') {
          return (
            <section
              key={`staff-${idx}`}
              className="border-t border-slate-200 bg-[#F5F7FA] py-12 sm:py-16 dark:border-[#1E3246] dark:bg-[#0A131C]"
            >
              <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                <h2 className="font-display text-2xl font-bold text-[#003457] sm:text-3xl dark:text-white">
                  {section.heading}
                </h2>
                <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
                  {section.profiles.map((p, pIdx) => (
                    <div
                      key={pIdx}
                      className="flex flex-col sm:flex-row gap-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-[#1E3246] dark:bg-[#0D1824]"
                    >
                      {p.imageUrl && (
                        <div className="h-28 w-28 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                          <MediaImage
                            src={p.imageUrl}
                            alt={p.name}
                            className="h-full w-full object-cover"
                          />
                        </div>
                      )}
                      <div>
                        <h3 className="font-display text-lg font-bold text-[#003457] dark:text-white">
                          {p.name}
                        </h3>
                        <p className="text-xs font-semibold text-[#00558C] dark:text-[#41B6E6]">
                          {p.role}
                        </p>
                        {p.bio && (
                          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                            {p.bio}
                          </p>
                        )}
                        {p.email && (
                          <a
                            href={`mailto:${p.email}`}
                            className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-[#00558C] hover:underline dark:text-[#41B6E6]"
                          >
                            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{p.email}</span>
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          );
        }

        // CROWDRIFF LIVE PHOTO GALLERY (#ExploreSask / Photo Contest)
        if (section.type === 'crowdriff') {
          return (
            <CrowdRiffGallery
              key={`cr-${idx}-${section.code}`}
              code={section.code}
              title={
                section.title ||
                (isPhotoContestPage ? 'ExploreSask Photo Contest Entries & Gallery' : '#ExploreSask')
              }
              variant={isPhotoContestPage ? 'photo-contest' : 'default'}
              extraPhotos={isPhotoContestPage ? undefined : pagePhotos.slice(0, 8)}
            />
          );
        }

        return null;
      })}

      {extraSectionsAfter}

      {/* Full-Size Photo Lightbox Modal */}
      {lightboxImg && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxImg.alt}
          onClick={() => setLightboxImg(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[90vh] w-full max-w-4xl overflow-hidden rounded-2xl bg-[#0D1824] shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setLightboxImg(null)}
              aria-label="Close photo preview"
              className="absolute right-3 top-3 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/70 text-white hover:bg-black"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="flex max-h-[75vh] items-center justify-center bg-black">
              <MediaImage
                src={lightboxImg.imageUrl}
                alt={lightboxImg.alt}
                className="max-h-[75vh] w-auto object-contain"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4 text-white">
              <p className="text-sm font-medium">{lightboxImg.caption || lightboxImg.alt}</p>
              {lightboxImg.location && (
                <span className="inline-flex items-center gap-1 rounded-md bg-white/10 px-2.5 py-1 text-xs font-medium text-[#A5DCF4]">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  {lightboxImg.location}
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
