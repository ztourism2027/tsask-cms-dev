import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Monitor, Smartphone } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { fetchPrivatePreview } from '../../lib/api';
import type { ContentItem } from '../../types/cms';
import { MediaImage } from '../../components/public/MediaImage';
import { PageSectionRenderer } from '../../components/public/PageSectionRenderer';
import { SeoHead } from '../../components/public/SeoHead';

export function CmsPrivatePreview() {
  const { id } = useParams<{ id: string }>();
  const { token } = useAuth();
  const [item, setItem] = useState<ContentItem | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');

  useEffect(() => {
    if (!token || !id) return;
    let active = true;
    fetchPrivatePreview(token, id)
      .then((data) => {
        if (active) setItem(data);
      })
      .catch((err) => {
        if (active) setError((err as Error).message);
      });
    return () => {
      active = false;
    };
  }, [token, id]);

  return (
    <div className="min-h-screen bg-stone-100 text-stone-900 dark:bg-[#070B0F] dark:text-stone-100">
      <SeoHead
        title={item ? `Private Preview: ${item.title}` : 'Private Draft Preview'}
        description="Authenticated private CMS draft preview."
        pathname={`/preview/${id || ''}`}
        noIndex
      />

      <div className="sticky top-0 z-40 border-b border-amber-300 bg-amber-50 px-4 py-3 dark:border-amber-800/60 dark:bg-amber-950/80">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-xs text-amber-950 dark:text-amber-100">
            <Link
              to={id ? `/admin/content/${id}` : '/admin/content'}
              className="inline-flex items-center gap-1 font-semibold underline underline-offset-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              Return to Editor
            </Link>
            <span>·</span>
            <span>
              <strong>Authenticated Private Preview</strong> — Status:{' '}
              <span className="capitalize">{item?.status.replace('_', ' ') || 'Loading'}</span> (Not
              visible to public visitors until published)
            </span>
          </div>
          <div className="inline-flex rounded-lg border border-amber-300 bg-white p-0.5 dark:border-amber-800 dark:bg-[#0B1117]">
            <button
              type="button"
              onClick={() => setViewport('desktop')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold ${
                viewport === 'desktop'
                  ? 'bg-[#14532D] text-white dark:bg-emerald-500 dark:text-[#052E16]'
                  : 'text-stone-700 dark:text-stone-300'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" aria-hidden="true" />
              Desktop
            </button>
            <button
              type="button"
              onClick={() => setViewport('mobile')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold ${
                viewport === 'mobile'
                  ? 'bg-[#14532D] text-white dark:bg-emerald-500 dark:text-[#052E16]'
                  : 'text-stone-700 dark:text-stone-300'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
              Mobile
            </button>
          </div>
        </div>
      </div>

      <main className="p-4 sm:p-8 flex justify-center">
        {error ? (
          <div className="max-w-lg rounded-xl border border-red-300 bg-white p-6 text-sm text-red-700 dark:border-red-900 dark:bg-[#111A22] dark:text-red-300">
            {error}
          </div>
        ) : !item ? (
          <p className="text-sm text-stone-500 dark:text-stone-400">Loading private preview...</p>
        ) : (
          <div
            className={`w-full rounded-2xl border border-stone-200 bg-stone-50 dark:border-[#22303C] dark:bg-[#0B1117] transition-all ${
              viewport === 'mobile' ? 'max-w-[390px]' : 'max-w-5xl'
            }`}
          >
            <article className="px-6 py-10 sm:px-10">
              <p className="text-xs text-stone-500 dark:text-stone-400">
                {[item.category, item.region, `Draft Preview (${item.status.replace('_', ' ')})`]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
              <h1 className="mt-2 font-display text-3xl sm:text-5xl font-semibold tracking-tight text-stone-900 dark:text-stone-50">
                {item.title}
              </h1>
              {item.excerpt && (
                <p className="mt-4 text-lg text-stone-600 dark:text-stone-300 leading-relaxed max-w-3xl">
                  {item.excerpt}
                </p>
              )}

              {item.heroImageUrl && (
                <figure className="mt-8">
                  <div className="aspect-[16/9] overflow-hidden rounded-2xl border border-stone-200 dark:border-[#22303C]">
                    <MediaImage
                      src={item.heroImageUrl}
                      alt={item.heroImageAlt || item.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  {item.heroImageAlt && (
                    <figcaption className="mt-2 text-xs text-stone-500 dark:text-stone-400">
                      {item.heroImageAlt}
                    </figcaption>
                  )}
                </figure>
              )}

              {item.bodyHtml && (
                <div
                  className="ts-prose mt-10 max-w-3xl text-base text-stone-700 dark:text-stone-200"
                  dangerouslySetInnerHTML={{ __html: item.bodyHtml }}
                />
              )}

              {item.sections && item.sections.length > 0 && (
                <div className="mt-14 pt-10 border-t border-stone-200 dark:border-[#22303C]">
                  <PageSectionRenderer sections={item.sections} isPreview />
                </div>
              )}
            </article>
          </div>
        )}
      </main>
    </div>
  );
}
