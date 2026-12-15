import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import type { PageSection, PublicContentItem } from '../../types/cms';
import { getPublicPathForContent, isSafeHref, formatIsoDate } from '../../config/site';
import { MediaImage } from './MediaImage';

interface PageSectionRendererProps {
  sections: PageSection[];
  relatedArticles?: PublicContentItem[];
  isPreview?: boolean;
}

function SmartLink({
  href,
  children,
  className,
}: {
  href?: string;
  children: React.ReactNode;
  className?: string;
}) {
  if (!href || !isSafeHref(href)) {
    return <span className={className}>{children}</span>;
  }
  if (href.startsWith('/')) {
    return (
      <Link to={href} className={className}>
        {children}
      </Link>
    );
  }
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
    </a>
  );
}

export function PageSectionRenderer({
  sections,
  relatedArticles = [],
}: PageSectionRendererProps) {
  if (!sections || sections.length === 0) return null;

  return (
    <div className="space-y-16 md:space-y-20">
      {sections.map((section) => {
        if (section.type === 'hero') {
          return (
            <section
              key={section.id}
              className="relative overflow-hidden rounded-2xl border border-stone-200 dark:border-[#22303C] min-h-[340px] flex items-end"
            >
              <div className="absolute inset-0">
                <MediaImage
                  src={section.imageUrl}
                  alt={section.imageAlt || section.heading || 'Saskatchewan landscape'}
                  className="w-full h-full object-cover"
                  loading="eager"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/45 to-black/15" />
              </div>
              <div className="relative z-10 p-8 md:p-12 max-w-3xl text-white">
                {section.heading && (
                  <h2 className="font-display text-3xl md:text-4xl font-semibold tracking-tight leading-tight">
                    {section.heading}
                  </h2>
                )}
                {section.subheading && (
                  <p className="mt-3 text-base md:text-lg text-stone-100 leading-relaxed max-w-2xl">
                    {section.subheading}
                  </p>
                )}
                {section.ctaLabel && section.ctaUrl && (
                  <div className="mt-6">
                    <SmartLink
                      href={section.ctaUrl}
                      className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-stone-900 hover:bg-stone-100 transition-colors whitespace-nowrap"
                    >
                      {section.ctaLabel}
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </SmartLink>
                  </div>
                )}
              </div>
            </section>
          );
        }

        if (section.type === 'text_image') {
          const isImageLeft = section.alignment === 'left';
          return (
            <section
              key={section.id}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center"
            >
              <div className={`lg:col-span-6 ${isImageLeft ? 'lg:order-2' : 'lg:order-1'}`}>
                {section.heading && (
                  <h2 className="font-display text-2xl md:text-3xl font-semibold text-stone-900 dark:text-stone-50 tracking-tight">
                    {section.heading}
                  </h2>
                )}
                {section.subheading && (
                  <p className="mt-2 text-base text-stone-600 dark:text-stone-300">
                    {section.subheading}
                  </p>
                )}
                {section.bodyHtml && (
                  <div
                    className="ts-prose mt-5 text-stone-700 dark:text-stone-300"
                    dangerouslySetInnerHTML={{ __html: section.bodyHtml }}
                  />
                )}
                {section.ctaLabel && section.ctaUrl && (
                  <div className="mt-6">
                    <SmartLink
                      href={section.ctaUrl}
                      className="inline-flex items-center gap-2 text-sm font-semibold text-[#14532D] dark:text-emerald-400 hover:underline underline-offset-4"
                    >
                      {section.ctaLabel}
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </SmartLink>
                  </div>
                )}
              </div>
              <figure className={`lg:col-span-6 ${isImageLeft ? 'lg:order-1' : 'lg:order-2'}`}>
                <div className="aspect-[4/3] overflow-hidden rounded-xl border border-stone-200 dark:border-[#22303C]">
                  <MediaImage
                    src={section.imageUrl}
                    alt={section.imageAlt || section.heading || 'Saskatchewan feature'}
                    className="w-full h-full object-cover"
                  />
                </div>
                {section.imageCaption && (
                  <figcaption className="mt-2.5 text-xs text-stone-500 dark:text-stone-400">
                    {section.imageCaption}
                  </figcaption>
                )}
              </figure>
            </section>
          );
        }

        if (section.type === 'destination_cards') {
          const items = section.items || [];
          return (
            <section key={section.id} className="space-y-6">
              <div>
                {section.heading && (
                  <h2 className="font-display text-2xl md:text-3xl font-semibold text-stone-900 dark:text-stone-50">
                    {section.heading}
                  </h2>
                )}
                {section.subheading && (
                  <p className="mt-2 text-stone-600 dark:text-stone-300 max-w-2xl">
                    {section.subheading}
                  </p>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {items.map((card) => (
                  <article
                    key={card.id}
                    className="group flex flex-col overflow-hidden rounded-xl border border-stone-200 bg-white dark:border-[#22303C] dark:bg-[#111A22] transition-colors hover:border-stone-300 dark:hover:border-[#344859]"
                  >
                    <div className="aspect-[4/3] overflow-hidden">
                      <MediaImage
                        src={card.imageUrl}
                        alt={card.imageAlt || card.title}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    </div>
                    <div className="flex flex-1 flex-col p-5">
                      {card.subtitle && (
                        <p className="text-xs font-medium text-stone-500 dark:text-stone-400">
                          {card.subtitle}
                        </p>
                      )}
                      <h3 className="mt-1 font-display text-xl font-semibold text-stone-900 dark:text-stone-50">
                        {card.title}
                      </h3>
                      <p className="mt-2 text-sm text-stone-600 dark:text-stone-300 leading-relaxed flex-1">
                        {card.description}
                      </p>
                      {card.linkUrl && (
                        <div className="mt-4 pt-3 border-t border-stone-100 dark:border-[#1E2C38]">
                          <SmartLink
                            href={card.linkUrl}
                            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#14532D] dark:text-emerald-400 hover:underline underline-offset-4"
                          >
                            {card.linkLabel || 'Explore'}
                            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </SmartLink>
                        </div>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          );
        }

        if (section.type === 'feature_grid') {
          const items = section.items || [];
          return (
            <section key={section.id} className="space-y-6">
              <div>
                {section.heading && (
                  <h2 className="font-display text-2xl md:text-3xl font-semibold text-stone-900 dark:text-stone-50">
                    {section.heading}
                  </h2>
                )}
                {section.subheading && (
                  <p className="mt-2 text-stone-600 dark:text-stone-300 max-w-2xl">
                    {section.subheading}
                  </p>
                )}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {items.map((item, idx) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-stone-200 bg-white p-6 dark:border-[#22303C] dark:bg-[#111A22]"
                  >
                    <p className="font-mono text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                      0{idx + 1}.
                    </p>
                    <h3 className="mt-2 font-display text-lg font-semibold text-stone-900 dark:text-stone-50">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          );
        }

        if (section.type === 'gallery') {
          const gallery = section.gallery || [];
          return (
            <section key={section.id} className="space-y-6">
              {section.heading && (
                <h2 className="font-display text-2xl md:text-3xl font-semibold text-stone-900 dark:text-stone-50">
                  {section.heading}
                </h2>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {gallery.map((img) => (
                  <figure key={img.id} className="space-y-2">
                    <div className="aspect-[4/3] overflow-hidden rounded-xl border border-stone-200 dark:border-[#22303C]">
                      <MediaImage
                        src={img.imageUrl}
                        alt={img.altText || 'Gallery photograph'}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    {img.caption && (
                      <figcaption className="text-xs text-stone-500 dark:text-stone-400">
                        {img.caption}
                      </figcaption>
                    )}
                  </figure>
                ))}
              </div>
            </section>
          );
        }

        if (section.type === 'editorial_highlight') {
          return (
            <section
              key={section.id}
              className="rounded-2xl border border-stone-200 bg-stone-100/70 p-8 md:p-10 dark:border-[#22303C] dark:bg-[#111A22]"
            >
              {section.heading && (
                <h2 className="font-display text-2xl md:text-3xl font-semibold text-stone-900 dark:text-stone-50">
                  {section.heading}
                </h2>
              )}
              {section.bodyHtml && (
                <div
                  className="ts-prose mt-4 text-lg text-stone-700 dark:text-stone-200 max-w-3xl"
                  dangerouslySetInnerHTML={{ __html: section.bodyHtml }}
                />
              )}
              {section.quoteAttribution && (
                <p className="mt-4 text-xs font-medium text-stone-500 dark:text-stone-400">
                  {section.quoteAttribution}
                </p>
              )}
            </section>
          );
        }

        if (section.type === 'cta') {
          return (
            <section
              key={section.id}
              className="rounded-2xl bg-[#14532D] px-8 py-10 md:px-12 md:py-12 text-white dark:bg-[#0F3F23] border border-emerald-900/20 dark:border-emerald-800/40"
            >
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
                <div className="max-w-2xl">
                  {section.heading && (
                    <h2 className="font-display text-2xl md:text-3xl font-semibold text-white">
                      {section.heading}
                    </h2>
                  )}
                  {section.subheading && (
                    <p className="mt-2 text-sm md:text-base text-emerald-100 leading-relaxed">
                      {section.subheading}
                    </p>
                  )}
                </div>
                {section.ctaLabel && section.ctaUrl && (
                  <SmartLink
                    href={section.ctaUrl}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-white px-5 py-3 text-sm font-semibold text-[#14532D] hover:bg-stone-100 transition-colors whitespace-nowrap shrink-0"
                  >
                    {section.ctaLabel}
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </SmartLink>
                )}
              </div>
            </section>
          );
        }

        if (section.type === 'related_articles') {
          const articles = relatedArticles.slice(0, 3);
          return (
            <section key={section.id} className="space-y-6">
              <div className="flex items-end justify-between gap-4">
                <h2 className="font-display text-2xl md:text-3xl font-semibold text-stone-900 dark:text-stone-50">
                  {section.heading || 'Related Sask Stories'}
                </h2>
                <Link
                  to="/stories"
                  className="text-sm font-semibold text-[#14532D] dark:text-emerald-400 hover:underline underline-offset-4 whitespace-nowrap"
                >
                  All Stories
                </Link>
              </div>
              {articles.length === 0 ? (
                <p className="text-sm text-stone-500 dark:text-stone-400">
                  Published editorial stories will appear here automatically.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {articles.map((art) => (
                    <Link
                      key={art.id}
                      to={getPublicPathForContent(art.contentType, art.slug)}
                      className="group flex flex-col overflow-hidden rounded-xl border border-stone-200 bg-white dark:border-[#22303C] dark:bg-[#111A22] hover:border-stone-300 dark:hover:border-[#344859] transition-colors"
                    >
                      <div className="aspect-[4/3] overflow-hidden">
                        <MediaImage
                          src={art.heroImageUrl}
                          alt={art.heroImageAlt || art.title}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      </div>
                      <div className="p-5 flex-1 flex flex-col">
                        <p className="text-xs text-stone-500 dark:text-stone-400">
                          {art.category || 'Sask Stories'} · {formatIsoDate(art.publishedAt)}
                        </p>
                        <h3 className="mt-1.5 font-display text-lg font-semibold text-stone-900 dark:text-stone-50 group-hover:text-[#14532D] dark:group-hover:text-emerald-400 transition-colors">
                          {art.title}
                        </h3>
                        <p className="mt-2 text-sm text-stone-600 dark:text-stone-300 line-clamp-2">
                          {art.excerpt}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          );
        }

        return null;
      })}
    </div>
  );
}
