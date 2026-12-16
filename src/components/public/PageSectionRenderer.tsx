import { Link } from 'react-router-dom';
import type { PageSection } from '../../types/cms';
import { sanitizeClientHtml } from '../../lib/sanitizeClientHtml';
import { MediaImage } from './MediaImage';

export function PageSectionRenderer({ sections }: { sections: PageSection[] }) {
  if (!sections || sections.length === 0) return null;

  return (
    <div className="space-y-12">
      {sections.map((section) => {
        if (section.type === 'hero') {
          return (
            <section
              key={section.id}
              className="relative overflow-hidden rounded-2xl bg-[#003457] text-white shadow-md"
            >
              {section.imageUrl && (
                <MediaImage
                  src={section.imageUrl}
                  alt={section.imageAlt || section.heading}
                  className="absolute inset-0 h-full w-full object-cover opacity-45"
                />
              )}
              <div className="relative z-10 px-6 py-14 sm:px-12">
                {section.subheading && (
                  <p className="text-xs font-bold uppercase tracking-widest text-[#A5DCF4]">
                    {section.subheading}
                  </p>
                )}
                <h2 className="mt-2 text-3xl font-extrabold">{section.heading}</h2>
                {section.body && (
                  <div
                    className="ts-prose mt-3 max-w-2xl text-slate-100"
                    dangerouslySetInnerHTML={{ __html: sanitizeClientHtml(section.body) }}
                  />
                )}
                {section.ctaLabel && section.ctaHref && (
                  <Link
                    to={section.ctaHref}
                    className="mt-6 inline-block rounded-lg bg-[#046A38] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#03552d]"
                  >
                    {section.ctaLabel}
                  </Link>
                )}
              </div>
            </section>
          );
        }

        if (section.type === 'text_image') {
          const isRight = section.layout === 'right';
          return (
            <section
              key={section.id}
              className="grid grid-cols-1 items-center gap-8 rounded-2xl border border-slate-200 bg-white p-6 md:grid-cols-2 dark:border-[#273E54] dark:bg-[#132232]"
            >
              <div className={isRight ? 'md:order-2' : ''}>
                {section.subheading && (
                  <p className="text-xs font-bold uppercase tracking-wider text-[#046A38] dark:text-[#41B6E6]">
                    {section.subheading}
                  </p>
                )}
                <h2 className="mt-1 text-2xl font-extrabold text-[#003457] dark:text-white">
                  {section.heading}
                </h2>
                {section.body && (
                  <div
                    className="ts-prose mt-3 text-sm text-slate-700 dark:text-slate-300"
                    dangerouslySetInnerHTML={{ __html: sanitizeClientHtml(section.body) }}
                  />
                )}
                {section.ctaLabel && section.ctaHref && (
                  <Link
                    to={section.ctaHref}
                    className="mt-4 inline-block rounded-lg bg-[#00558C] px-4 py-2 text-sm font-bold text-white hover:bg-[#003457]"
                  >
                    {section.ctaLabel}
                  </Link>
                )}
              </div>
              {section.imageUrl && (
                <div className={`overflow-hidden rounded-xl ${isRight ? 'md:order-1' : ''}`}>
                  <MediaImage
                    src={section.imageUrl}
                    alt={section.imageAlt || section.heading}
                    className="aspect-[16/10] w-full object-cover"
                  />
                </div>
              )}
            </section>
          );
        }

        if (section.type === 'cta') {
          return (
            <section
              key={section.id}
              className="rounded-2xl bg-[#00558C] px-6 py-10 text-center text-white dark:bg-[#132232] dark:border dark:border-[#273E54]"
            >
              <h2 className="text-2xl font-extrabold">{section.heading}</h2>
              {section.subheading && <p className="mt-2 text-sm text-sky-100">{section.subheading}</p>}
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                {section.ctaLabel && section.ctaHref && (
                  <Link
                    to={section.ctaHref}
                    className="rounded-lg bg-[#046A38] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#03552d]"
                  >
                    {section.ctaLabel}
                  </Link>
                )}
                {section.secondaryCtaLabel && section.secondaryCtaHref && (
                  <Link
                    to={section.secondaryCtaHref}
                    className="rounded-lg border border-white/40 px-5 py-2.5 text-sm font-bold text-white hover:bg-white/10"
                  >
                    {section.secondaryCtaLabel}
                  </Link>
                )}
              </div>
            </section>
          );
        }

        if (section.type === 'editorial_highlight') {
          return (
            <section
              key={section.id}
              className="rounded-2xl border-l-4 border-[#046A38] bg-[#ECF8FD] p-6 dark:border-[#41B6E6] dark:bg-[#132232]"
            >
              <h2 className="text-xl font-extrabold text-[#003457] dark:text-white">{section.heading}</h2>
              {section.body && (
                <div
                  className="ts-prose mt-3 text-sm text-slate-700 dark:text-slate-200"
                  dangerouslySetInnerHTML={{ __html: sanitizeClientHtml(section.body) }}
                />
              )}
            </section>
          );
        }

        // destination_cards, feature_grid, gallery, related_articles
        const items = section.items || [];
        return (
          <section key={section.id}>
            <div className="mb-6">
              {section.subheading && (
                <p className="text-xs font-bold uppercase tracking-wider text-[#046A38] dark:text-[#41B6E6]">
                  {section.subheading}
                </p>
              )}
              <h2 className="text-2xl font-extrabold text-[#003457] dark:text-white">{section.heading}</h2>
            </div>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((item, idx) => {
                const cardContent = (
                  <div className="group flex h-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs transition hover:border-[#00558C] hover:shadow-md dark:border-[#273E54] dark:bg-[#132232] dark:hover:border-[#41B6E6]">
                    {item.imageUrl && (
                      <div className="aspect-[16/10] overflow-hidden bg-slate-100 dark:bg-[#1A2D40]">
                        <MediaImage
                          src={item.imageUrl}
                          alt={item.imageAlt || item.title}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      </div>
                    )}
                    <div className="flex flex-1 flex-col p-5">
                      {item.tag && (
                        <span className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#046A38] dark:text-[#41B6E6]">
                          {item.tag}
                        </span>
                      )}
                      <h3 className="text-lg font-bold text-[#003457] group-hover:text-[#00558C] dark:text-white dark:group-hover:text-[#41B6E6]">
                        {item.title}
                      </h3>
                      {item.description && (
                        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{item.description}</p>
                      )}
                    </div>
                  </div>
                );

                return item.href ? (
                  <Link key={idx} to={item.href}>
                    {cardContent}
                  </Link>
                ) : (
                  <div key={idx}>{cardContent}</div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
