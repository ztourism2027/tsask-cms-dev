import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, MapPin, User } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { formatDisplayDate, getTravelZoneName } from '../../config/site';
import { sanitizeClientHtml } from '../../lib/sanitizeClientHtml';
import { SeoHead } from '../../components/public/SeoHead';
import { MediaImage } from '../../components/public/MediaImage';
import { PageSectionRenderer } from '../../components/public/PageSectionRenderer';
import type { ContentItem } from '../../types/cms';

export function DynamicContentPage({ backPath = '/', backLabel = 'Back to Home' }: { backPath?: string; backLabel?: string }) {
  const { slug } = useParams<{ slug: string }>();
  const [item, setItem] = useState<ContentItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setNotFound(false);
    apiFetch<{ item: ContentItem }>(`/api/public/pages/${encodeURIComponent(slug)}`)
      .then((res) => setItem(res.item))
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-20 text-center text-sm text-slate-500 dark:text-slate-400">
        Loading content...
      </div>
    );
  }

  if (notFound || !item) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <SeoHead title="Page Not Found" noindex />
        <h1 className="text-3xl font-extrabold text-[#003457] dark:text-white">Page Not Found</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          The requested page is not published or could not be found.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#00558C] px-5 py-2.5 text-sm font-bold text-white"
        >
          Return Home
        </Link>
      </div>
    );
  }

  const jsonLd =
    item.contentType === 'destination'
      ? {
          '@context': 'https://schema.org',
          '@type': 'TouristDestination',
          name: item.title,
          description: item.seoDescription || item.excerpt,
          image: item.heroImageUrl,
        }
      : {
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: item.seoTitle || item.title,
          description: item.seoDescription || item.excerpt,
          image: item.heroImageUrl,
          datePublished: item.publishedAt || item.createdAt,
          author: { '@type': 'Person', name: item.authorName },
        };

  return (
    <article className="bg-white dark:bg-[#081018]">
      <SeoHead
        title={item.seoTitle || item.title}
        description={item.seoDescription || item.excerpt}
        jsonLd={jsonLd}
      />

      <section className="relative overflow-hidden bg-[#003457] text-white">
        <MediaImage
          src={item.heroImageUrl}
          alt={item.heroImageAlt || item.title}
          className="absolute inset-0 h-full w-full object-cover opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#002138]/95 via-[#003457]/60 to-transparent" />
        <div className="relative z-10 mx-auto max-w-5xl px-4 py-16 sm:px-6 sm:py-24">
          <Link
            to={backPath}
            className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#A5DCF4] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {backLabel}
          </Link>
          <div className="mt-4 flex flex-wrap items-center gap-3 text-xs font-semibold text-sky-200">
            {item.category && <span className="uppercase tracking-wider">{item.category}</span>}
            {item.region && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" />
                {getTravelZoneName(item.region)}
              </span>
            )}
            {item.publishedAt && (
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                {formatDisplayDate(item.publishedAt)}
              </span>
            )}
            {item.authorName && (
              <span className="inline-flex items-center gap-1">
                <User className="h-3.5 w-3.5" />
                {item.authorName}
              </span>
            )}
          </div>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-5xl">{item.title}</h1>
          {item.excerpt && <p className="mt-3 max-w-3xl text-base text-slate-100">{item.excerpt}</p>}
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 space-y-12">
        {item.bodyHtml && (
          <div
            className="ts-prose text-base text-slate-800 dark:text-slate-200"
            dangerouslySetInnerHTML={{ __html: sanitizeClientHtml(item.bodyHtml) }}
          />
        )}
        <PageSectionRenderer sections={item.sections || []} />
      </div>
    </article>
  );
}
