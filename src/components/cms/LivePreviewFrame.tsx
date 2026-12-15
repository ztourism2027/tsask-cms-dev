import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Monitor, Smartphone, Tablet } from 'lucide-react';
import type { ContentStatus, PageSection } from '../../types/cms';
import { MediaImage } from '../public/MediaImage';
import { PageSectionRenderer } from '../public/PageSectionRenderer';
import { OfficialLilyIcon } from '../layout/OfficialLogos';
import { sanitizeClientHtml } from '../../lib/sanitizeClientHtml';

interface LivePreviewFrameProps {
  id?: string;
  title: string;
  region: string;
  category: string;
  excerpt: string;
  bodyHtml: string;
  heroImageUrl: string;
  heroImageAlt: string;
  sections: PageSection[];
  status: ContentStatus;
  compact?: boolean;
}

export function LivePreviewFrame({
  id,
  title,
  region,
  category,
  excerpt,
  bodyHtml,
  heroImageUrl,
  heroImageAlt,
  sections,
  status,
  compact = false,
}: LivePreviewFrameProps) {
  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');

  const frameMaxWidth =
    viewport === 'mobile'
      ? 'max-w-[390px]'
      : viewport === 'tablet'
      ? 'max-w-[768px]'
      : 'max-w-full';

  return (
    <div className={compact ? 'flex flex-col h-full' : 'space-y-4'}>
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-t-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 dark:border-[#1E3246] dark:bg-[#101C28]">
        <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
          <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
          <strong className="text-slate-900 dark:text-white">Live Public Preview</strong>
          <span className="hidden sm:inline text-slate-400">&middot;</span>
          <span className="hidden sm:inline capitalize font-medium text-[#00558C] dark:text-[#41B6E6]">
            {status.replace('_', ' ')}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <div
            role="group"
            aria-label="Preview viewport size"
            className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5 dark:border-[#273E54] dark:bg-[#0B1117]"
          >
            <button
              type="button"
              onClick={() => setViewport('desktop')}
              title="Desktop viewport"
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                viewport === 'desktop'
                  ? 'bg-[#00558C] text-white dark:bg-[#41B6E6] dark:text-slate-950'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" aria-hidden="true" />
              {!compact && <span>Desktop</span>}
            </button>
            <button
              type="button"
              onClick={() => setViewport('tablet')}
              title="Tablet viewport"
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                viewport === 'tablet'
                  ? 'bg-[#00558C] text-white dark:bg-[#41B6E6] dark:text-slate-950'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Tablet className="w-3.5 h-3.5" aria-hidden="true" />
              {!compact && <span>Tablet</span>}
            </button>
            <button
              type="button"
              onClick={() => setViewport('mobile')}
              title="Mobile viewport"
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                viewport === 'mobile'
                  ? 'bg-[#00558C] text-white dark:bg-[#41B6E6] dark:text-slate-950'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
              {!compact && <span>Mobile</span>}
            </button>
          </div>

          {id && (
            <Link
              to={`/preview/${id}`}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#273E54] dark:bg-[#0B1117] dark:text-slate-200"
            >
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
              <span>Fullscreen</span>
            </Link>
          )}
        </div>
      </div>

      {/* Rendered Authentic Tourism Saskatchewan Public Preview */}
      <div
        className={`flex justify-center border-x border-b border-slate-200 bg-slate-200/70 dark:border-[#1E3246] dark:bg-[#070C12] ${
          compact
            ? 'rounded-b-xl p-3 overflow-y-auto max-h-[calc(100vh-14rem)]'
            : 'rounded-b-2xl p-4 sm:p-6'
        }`}
      >
        <div
          className={`w-full overflow-hidden rounded-lg border border-slate-200 bg-white text-slate-900 shadow-sm transition-all dark:border-[#1E3246] dark:bg-[#0B131C] dark:text-slate-100 ${frameMaxWidth}`}
        >
          {/* Simulated Official Top Header Strip */}
          <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-2.5 dark:border-[#1E3246] dark:bg-[#0D1824]">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#00558C] dark:text-[#41B6E6]">
              <OfficialLilyIcon className="h-4 w-4 shrink-0" />
              <span>Tourism Saskatchewan</span>
            </div>
            <span className="text-[11px] text-slate-400">
              {category || 'Sask Stories'}
            </span>
          </div>

          {/* Full-Bleed Official Hero Banner */}
          <div className="relative flex min-h-[210px] items-center justify-center overflow-hidden bg-[#0A2540]">
            {heroImageUrl ? (
              <MediaImage
                src={heroImageUrl}
                alt={heroImageAlt || title || 'Preview hero image'}
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : null}
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/40 to-black/30" />
            <div className="relative z-10 max-w-2xl px-5 py-8 text-center">
              {(category || region) && (
                <div className="mb-2 flex flex-wrap items-center justify-center gap-1.5">
                  {category && (
                    <span className="rounded bg-white/95 px-2.5 py-0.5 text-[11px] font-semibold text-[#00558C]">
                      {category}
                    </span>
                  )}
                  {region && (
                    <span className="rounded bg-[#00558C]/90 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                      {region}
                    </span>
                  )}
                </div>
              )}
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white drop-shadow">
                {title || 'Untitled Draft Page'}
              </h1>
              {excerpt && (
                <p className="mt-2.5 text-sm text-white/90 leading-relaxed line-clamp-3">
                  {excerpt}
                </p>
              )}
            </div>
          </div>

          {/* Main Article Body */}
          <article className="mx-auto max-w-3xl px-5 py-6 sm:px-8 sm:py-8">
            <div className="mb-5 flex flex-wrap items-center gap-2 border-b border-slate-100 pb-3 text-xs text-slate-500 dark:border-[#1E3246] dark:text-slate-400">
              <span>Home</span>
              <span>/</span>
              <span>{category || 'Sask Stories'}</span>
              <span>/</span>
              <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                {title || 'Untitled'}
              </span>
            </div>

            {bodyHtml ? (
              <div
                className="ts-prose text-sm sm:text-base text-slate-700 dark:text-slate-200"
                dangerouslySetInnerHTML={{ __html: sanitizeClientHtml(bodyHtml) }}
              />
            ) : (
              <p className="text-sm italic text-slate-400">
                Start typing in the WYSIWYG editor to see live changes rendered here...
              </p>
            )}

            {sections.length > 0 && (
              <div className="mt-8 border-t border-slate-200 pt-6 dark:border-[#1E3246]">
                <PageSectionRenderer sections={sections} isPreview />
              </div>
            )}
          </article>
        </div>
      </div>
    </div>
  );
}
