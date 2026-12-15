import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ExternalLink,
  LayoutGrid,
  Monitor,
  Smartphone,
  Tablet,
  Tag,
  FileText,
} from 'lucide-react';
import { formatIsoDate, isSafeHref, todayYmdLocal, TRAVEL_ZONE_MAP } from '../../config/site';
import type { SaveOfferPayload } from '../../lib/api';
import type { ContentStatus } from '../../types/cms';
import { MediaImage } from '../public/MediaImage';
import { OfficialLilyIcon } from '../layout/OfficialLogos';
import { sanitizeClientHtml } from '../../lib/sanitizeClientHtml';

interface OfferLivePreviewFrameProps {
  form: SaveOfferPayload;
  status: ContentStatus;
  linkedOperatorName?: string | null;
  compact?: boolean;
}

export function OfferLivePreviewFrame({
  form,
  status,
  linkedOperatorName,
  compact = false,
}: OfferLivePreviewFrameProps) {
  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [previewMode, setPreviewMode] = useState<'page' | 'card'>('page');

  const zoneInfo = TRAVEL_ZONE_MAP[form.travelZone];
  const isExpired = Boolean(form.validUntil && form.validUntil < todayYmdLocal());
  const canOpenLive = status === 'published' && !isExpired && Boolean(form.slug);

  const frameMaxWidth =
    viewport === 'mobile'
      ? 'max-w-[390px]'
      : viewport === 'tablet'
      ? 'max-w-[768px]'
      : 'max-w-full';

  return (
    <div className={compact ? 'flex flex-col h-full' : 'space-y-4'}>
      {/* Preview Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-t-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 dark:border-[#1E3246] dark:bg-[#101C28]">
        <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
          <span
            className={`inline-block h-2 w-2 rounded-full ${isExpired ? 'bg-rose-500' : 'bg-emerald-500'}`}
            aria-hidden="true"
          />
          <strong className="text-slate-900 dark:text-white">Live Page Preview</strong>
          <span className="hidden sm:inline text-slate-400">&middot;</span>
          <span className="hidden sm:inline capitalize font-medium text-[#00558C] dark:text-[#41B6E6]">
            {status.replace('_', ' ')}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Page vs Directory Card Switcher */}
          <div
            role="group"
            aria-label="Preview view mode"
            className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5 dark:border-[#273E54] dark:bg-[#0B1117]"
          >
            <button
              type="button"
              onClick={() => setPreviewMode('page')}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                previewMode === 'page'
                  ? 'bg-[#00558C] text-white dark:bg-[#41B6E6] dark:text-slate-950'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <FileText className="h-3 w-3" aria-hidden="true" />
              <span>Page</span>
            </button>
            <button
              type="button"
              onClick={() => setPreviewMode('card')}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                previewMode === 'card'
                  ? 'bg-[#00558C] text-white dark:bg-[#41B6E6] dark:text-slate-950'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <LayoutGrid className="h-3 w-3" aria-hidden="true" />
              <span>Card</span>
            </button>
          </div>

          {/* Viewport Switcher */}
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
              <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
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
              <Tablet className="h-3.5 w-3.5" aria-hidden="true" />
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
              <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
              {!compact && <span>Mobile</span>}
            </button>
          </div>

          {canOpenLive && (
            <Link
              to={`/travel-offers/${form.slug}`}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#00558C] hover:bg-slate-100 dark:border-[#273E54] dark:bg-[#0B1117] dark:text-[#41B6E6]"
            >
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
              <span>Live Page</span>
            </Link>
          )}
        </div>
      </div>

      {/* Preview Canvas */}
      <div
        className={`flex justify-center border-x border-b border-slate-200 bg-slate-200/70 dark:border-[#1E3246] dark:bg-[#070C12] ${
          compact
            ? 'rounded-b-xl p-3 overflow-y-auto max-h-[calc(100vh-14rem)]'
            : 'rounded-b-2xl p-4 sm:p-6'
        }`}
      >
        {previewMode === 'card' ? (
          <div className="w-full max-w-[380px] py-4">
            <p className="mb-2 text-center text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Directory Listing Card Preview
            </p>
            <div className="flex flex-col overflow-hidden rounded-t-md border border-slate-200 bg-white shadow-md dark:border-[#1E3246] dark:bg-[#0D1824]">
              <div className="relative aspect-[16/10] overflow-hidden bg-slate-100 dark:bg-[#132232]">
                {form.promoImageUrl ? (
                  <MediaImage
                    src={form.promoImageUrl}
                    alt={form.promoImageAlt || form.title || 'Offer preview'}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-xs text-slate-400">
                    Select a promo image
                  </div>
                )}
                <span className="absolute bottom-2.5 left-2.5 rounded-sm bg-[#00558C]/95 px-2.5 py-1 text-[11px] font-bold text-white shadow">
                  {form.priceOrSavings || 'Special Offer'}
                </span>
              </div>
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="inline-flex items-center gap-1 font-bold uppercase tracking-[0.08em] text-[#996017] dark:text-amber-300 truncate">
                    <Tag className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span className="truncate">{form.offerCategory || 'Travel Package'}</span>
                  </span>
                  <span className="shrink-0 text-slate-500 dark:text-slate-400">
                    {zoneInfo?.name || form.travelZone}
                  </span>
                </div>
                <h2 className="mt-2 font-display text-[17px] font-bold leading-snug text-slate-900 dark:text-white">
                  {form.title || 'Untitled Travel Offer'}
                </h2>
                <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                  {form.operatorName || linkedOperatorName || 'Operator Name'}
                </p>
                <p className="mt-2.5 line-clamp-3 flex-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {form.shortDescription || 'Add a concise summary to appear on the public Travel Offers directory card.'}
                </p>
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs dark:border-[#1E3246]">
                  <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                    <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Valid until {form.validUntil ? formatIsoDate(form.validUntil) : '—'}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 font-bold text-[#00558C] dark:text-[#41B6E6]">
                    <span>View Offer</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div
            className={`w-full overflow-hidden rounded-lg border border-slate-200 bg-white text-slate-900 shadow-sm transition-all dark:border-[#1E3246] dark:bg-[#0B131C] dark:text-slate-100 ${frameMaxWidth}`}
          >
            {/* Official Top Strip */}
            <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-2.5 dark:border-[#1E3246] dark:bg-[#0D1824]">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#00558C] dark:text-[#41B6E6]">
                <OfficialLilyIcon className="h-4 w-4 shrink-0" />
                <span>Tourism Saskatchewan</span>
              </div>
              <span className="text-[11px] text-slate-400 truncate max-w-[220px]">
                /travel-offers/{form.slug || 'offer-slug'}
              </span>
            </div>

            {isExpired && (
              <div className="flex items-center gap-2 border-b border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-200">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Offer validity date has passed ({form.validUntil}). Expired offers are hidden from the public site.</span>
              </div>
            )}

            {/* Authentic Offer Hero Section */}
            <div className="border-b border-slate-200 bg-[#F5F7FA] p-5 dark:border-[#1E3246] dark:bg-[#0D1824]">
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#00558C] dark:text-[#41B6E6]">
                <ArrowLeft className="h-3 w-3" aria-hidden="true" />
                <span>All Travel Offers</span>
              </span>

              <div className={`mt-4 grid grid-cols-1 gap-5 ${viewport === 'mobile' ? '' : 'md:grid-cols-12'}`}>
                <div className={viewport === 'mobile' ? '' : 'md:col-span-7'}>
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#996017] dark:text-amber-300">
                    {form.offerCategory || 'Travel Package'} &middot; {zoneInfo?.name || form.travelZone}
                  </p>
                  <h1 className="mt-1.5 font-display text-2xl font-semibold text-slate-900 dark:text-white leading-tight">
                    {form.title || 'Untitled Travel Offer'}
                  </h1>
                  <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {form.shortDescription || 'Short summary of this travel offer appears here.'}
                  </p>
                </div>
                <div className={viewport === 'mobile' ? '' : 'md:col-span-5'}>
                  <div className="aspect-[16/10] overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-[#1E3246] dark:bg-[#132232]">
                    {form.promoImageUrl ? (
                      <MediaImage
                        src={form.promoImageUrl}
                        alt={form.promoImageAlt || form.title || 'Offer hero image'}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-xs text-slate-400">
                        Promo image preview
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Body & Booking Sidebar */}
            <div className={`p-5 grid grid-cols-1 gap-6 ${viewport === 'mobile' ? '' : 'md:grid-cols-12'}`}>
              <div className={`space-y-5 ${viewport === 'mobile' ? '' : 'md:col-span-8'}`}>
                <div
                  className="ts-prose text-sm text-slate-700 dark:text-slate-200"
                  dangerouslySetInnerHTML={{
                    __html:
                      form.fullDescriptionHtml && form.fullDescriptionHtml !== '<p></p>'
                        ? sanitizeClientHtml(form.fullDescriptionHtml)
                        : '<p>Start typing in the WYSIWYG editor to preview rich offer details, package inclusions, itineraries, and embedded photos in real time.</p>',
                  }}
                />

                {form.eligibility && (
                  <div className="rounded-xl border border-slate-200 bg-[#F5F7FA] p-4 dark:border-[#1E3246] dark:bg-[#0D1824]">
                    <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                      Eligibility &amp; Terms
                    </h2>
                    <p className="mt-1.5 flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#046A38] dark:text-emerald-400" aria-hidden="true" />
                      <span>{form.eligibility}</span>
                    </p>
                  </div>
                )}

                {linkedOperatorName && (
                  <div className="rounded-xl border border-[#D6EFFA] bg-[#ECF8FD] p-4 dark:border-[#1E3246] dark:bg-[#132232]">
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#00558C] dark:text-[#41B6E6]">
                      Participating Experience Provider
                    </p>
                    <p className="mt-1 font-display text-base font-semibold text-slate-900 dark:text-white">
                      {linkedOperatorName}
                    </p>
                  </div>
                )}
              </div>

              <aside className={viewport === 'mobile' ? '' : 'md:col-span-4'}>
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-[#1E3246] dark:bg-[#0D1824]">
                  <div className="flex items-center gap-2 text-[#996017] dark:text-amber-300">
                    <Tag className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="font-display text-lg font-semibold">
                      {form.priceOrSavings || 'Special Offer'}
                    </span>
                  </div>

                  <dl className="mt-4 space-y-2.5 text-xs">
                    <div>
                      <dt className="text-[10px] font-semibold uppercase text-slate-500">Operator</dt>
                      <dd className="mt-0.5 font-medium text-slate-900 dark:text-white">
                        {form.operatorName || linkedOperatorName || '—'}
                      </dd>
                    </div>
                    <div className="flex items-start gap-1.5">
                      <Calendar className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#00558C] dark:text-[#41B6E6]" aria-hidden="true" />
                      <div>
                        <dt className="text-[10px] font-semibold uppercase text-slate-500">Validity Window</dt>
                        <dd className="text-slate-800 dark:text-slate-200">
                          {form.validFrom ? formatIsoDate(form.validFrom) : '—'} &ndash;{' '}
                          {form.validUntil ? formatIsoDate(form.validUntil) : '—'}
                        </dd>
                      </div>
                    </div>
                  </dl>

                  {isSafeHref(form.bookingUrl) ? (
                    <span className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#00558C] px-3 py-2.5 text-xs font-semibold text-white dark:bg-[#41B6E6] dark:text-slate-950">
                      <span>Book With Operator</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  ) : (
                    <p className="mt-4 text-[11px] text-slate-400">
                      Add a valid https:// booking URL to show the CTA button.
                    </p>
                  )}
                </div>
              </aside>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
