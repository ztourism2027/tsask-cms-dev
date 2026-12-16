import { useState } from 'react';
import { Monitor, Smartphone } from 'lucide-react';
import { sanitizeClientHtml } from '../../lib/sanitizeClientHtml';
import { MediaImage } from '../public/MediaImage';
import { PageSectionRenderer } from '../public/PageSectionRenderer';
import type { PageSection } from '../../types/cms';

interface LivePreviewFrameProps {
  title: string;
  excerpt: string;
  category: string;
  region: string;
  heroImageUrl: string;
  heroImageAlt: string;
  bodyHtml: string;
  sections: PageSection[];
}

export function LivePreviewFrame(props: LivePreviewFrameProps) {
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-[#273E54] dark:bg-[#0D1824]">
      <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-2 dark:border-[#273E54] dark:bg-[#132232]">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
          Live Preview
        </span>
        <div className="flex items-center gap-1 rounded-lg border border-slate-300 p-0.5 dark:border-[#273E54]">
          <button
            type="button"
            onClick={() => setViewport('desktop')}
            className={`inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-semibold ${
              viewport === 'desktop' ? 'bg-[#00558C] text-white' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <Monitor className="h-3.5 w-3.5" />
            Desktop
          </button>
          <button
            type="button"
            onClick={() => setViewport('mobile')}
            className={`inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-semibold ${
              viewport === 'mobile' ? 'bg-[#00558C] text-white' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <Smartphone className="h-3.5 w-3.5" />
            Mobile
          </button>
        </div>
      </div>

      <div className="overflow-auto p-4 flex justify-center">
        <div
          className={`overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-[#273E54] dark:bg-[#081018] ${
            viewport === 'mobile' ? 'w-[375px]' : 'w-full'
          }`}
        >
          <div className="relative bg-[#003457] p-6 text-white">
            {props.heroImageUrl && (
              <MediaImage
                src={props.heroImageUrl}
                alt={props.heroImageAlt || props.title}
                className="absolute inset-0 h-full w-full object-cover opacity-45"
              />
            )}
            <div className="relative z-10">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#A5DCF4]">
                {props.category} {props.region ? `• ${props.region}` : ''}
              </p>
              <h2 className="mt-1 text-2xl font-extrabold">{props.title || 'Untitled Content'}</h2>
              {props.excerpt && <p className="mt-2 text-xs text-slate-100">{props.excerpt}</p>}
            </div>
          </div>

          <div className="p-6 space-y-6">
            {props.bodyHtml && (
              <div
                className="ts-prose text-sm text-slate-800 dark:text-slate-200"
                dangerouslySetInnerHTML={{ __html: sanitizeClientHtml(props.bodyHtml) }}
              />
            )}
            <PageSectionRenderer sections={props.sections || []} />
          </div>
        </div>
      </div>
    </div>
  );
}
