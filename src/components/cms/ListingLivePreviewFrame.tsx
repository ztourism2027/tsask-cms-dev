import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Accessibility,
  Calendar,
  Clock,
  ExternalLink,
  Globe,
  Mail,
  MapPin,
  Monitor,
  Phone,
  Smartphone,
  Tablet,
} from 'lucide-react';
import { EXPERIENCE_PROVIDER_MAP, TRAVEL_ZONE_MAP } from '../../config/site';
import type { SaveListingPayload } from '../../lib/api';
import type { ContentStatus } from '../../types/cms';
import { MediaImage } from '../public/MediaImage';
import { OfficialLilyIcon } from '../layout/OfficialLogos';
import { sanitizeClientHtml } from '../../lib/sanitizeClientHtml';

interface ListingLivePreviewFrameProps {
  id?: string;
  form: SaveListingPayload;
  subcategories: string[];
  amenities: string[];
  activities: string[];
  status: ContentStatus;
  compact?: boolean;
}

export function ListingLivePreviewFrame({
  id,
  form,
  subcategories,
  amenities,
  activities,
  status,
  compact = false,
}: ListingLivePreviewFrameProps) {
  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');

  const categoryInfo = EXPERIENCE_PROVIDER_MAP[form.listingType];
  const zoneInfo = TRAVEL_ZONE_MAP[form.travelZone];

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
          <strong className="text-slate-900 dark:text-white">Live Operator Preview</strong>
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
              to={`/preview/listing/${id}`}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#273E54] dark:bg-[#0B1117] dark:text-slate-200"
            >
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
              <span>Fullscreen</span>
            </Link>
          )}
        </div>
      </div>

      {/* Rendered Authentic Operator Listing Page */}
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
          {/* Official Top Strip */}
          <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-2.5 dark:border-[#1E3246] dark:bg-[#0D1824]">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#00558C] dark:text-[#41B6E6]">
              <OfficialLilyIcon className="h-4 w-4 shrink-0" />
              <span>Tourism Saskatchewan</span>
            </div>
            <span className="text-[11px] text-slate-400">
              {categoryInfo?.label || form.listingType}
            </span>
          </div>

          {/* Operator Hero */}
          <div className="relative min-h-[200px] overflow-hidden bg-[#0A2540]">
            {form.primaryImageUrl ? (
              <MediaImage
                src={form.primaryImageUrl}
                alt={form.primaryImageAlt || form.name || 'Operator primary photo'}
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : null}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-black/20" />
            <div className="relative z-10 flex min-h-[200px] flex-col justify-end p-5">
              <div className="flex flex-wrap items-center gap-1.5 mb-2">
                <span className="rounded bg-[#00558C] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                  {categoryInfo?.label || form.listingType}
                </span>
                {zoneInfo && (
                  <span className="rounded bg-white/95 px-2.5 py-0.5 text-[11px] font-semibold text-slate-800">
                    {zoneInfo.name}
                  </span>
                )}
              </div>
              <h1 className="font-display text-2xl font-bold text-white drop-shadow">
                {form.name || 'Untitled Operator Listing'}
              </h1>
              {form.community && (
                <p className="mt-1 flex items-center gap-1 text-xs text-white/90">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{form.community}, Saskatchewan</span>
                </p>
              )}
            </div>
          </div>

          {/* Operator Content + Contact Details */}
          <div className="p-5 space-y-6">
            {/* Subcategories / Tags */}
            {subcategories.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {subcategories.map((tag) => (
                  <span
                    key={tag}
                    className="rounded border border-[#00558C]/25 bg-[#ECF8FD] px-2.5 py-0.5 text-[11px] font-semibold text-[#00558C] dark:border-[#41B6E6]/30 dark:bg-[#13293D] dark:text-[#41B6E6]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            {/* Short Summary */}
            {form.shortDescription && (
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200 leading-relaxed">
                {form.shortDescription}
              </p>
            )}

            {/* WYSIWYG Full Description */}
            {form.fullDescriptionHtml && (
              <div
                className="ts-prose text-sm text-slate-700 dark:text-slate-300"
                dangerouslySetInnerHTML={{ __html: sanitizeClientHtml(form.fullDescriptionHtml) }}
              />
            )}

            {/* Gallery */}
            {form.gallery.length > 0 && (
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                  Photo Gallery ({form.gallery.length})
                </h2>
                <div className="grid grid-cols-3 gap-2">
                  {form.gallery.slice(0, 6).map((g) => (
                    <div
                      key={g.id}
                      className="aspect-[4/3] overflow-hidden rounded-md border border-slate-200 dark:border-[#1E3246]"
                    >
                      <MediaImage
                        src={g.imageUrl}
                        alt={g.altText}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Amenities & Activities */}
            {(amenities.length > 0 || activities.length > 0) && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 border-t border-slate-100 pt-4 dark:border-[#1E3246]">
                {amenities.length > 0 && (
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                      Amenities &amp; Features
                    </h3>
                    <ul className="flex flex-wrap gap-1.5">
                      {amenities.map((a) => (
                        <li
                          key={a}
                          className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:bg-[#132232] dark:text-slate-300"
                        >
                          {a}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {activities.length > 0 && (
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                      Activities
                    </h3>
                    <ul className="flex flex-wrap gap-1.5">
                      {activities.map((a) => (
                        <li
                          key={a}
                          className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:bg-[#132232] dark:text-slate-300"
                        >
                          {a}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* Operator Contact & Visitor Information Box */}
            <div className="rounded-xl border border-slate-200 bg-[#F7FAFC] p-4 space-y-2.5 text-xs dark:border-[#1E3246] dark:bg-[#101C28]">
              <h3 className="font-display text-sm font-bold text-[#00558C] dark:text-[#41B6E6]">
                Operator Details &amp; Contact
              </h3>
              {(form.address || form.community) && (
                <p className="flex items-start gap-2 text-slate-700 dark:text-slate-300">
                  <MapPin className="h-3.5 w-3.5 mt-0.5 shrink-0 text-[#00558C] dark:text-[#41B6E6]" />
                  <span>
                    {[form.address, form.community, form.postalCode].filter(Boolean).join(', ')}
                  </span>
                </p>
              )}
              {form.phone && (
                <p className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                  <Phone className="h-3.5 w-3.5 shrink-0 text-[#00558C] dark:text-[#41B6E6]" />
                  <span>{form.phone}</span>
                </p>
              )}
              {form.email && (
                <p className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                  <Mail className="h-3.5 w-3.5 shrink-0 text-[#00558C] dark:text-[#41B6E6]" />
                  <span>{form.email}</span>
                </p>
              )}
              {form.websiteUrl && (
                <p className="flex items-center gap-2 text-[#00558C] dark:text-[#41B6E6] font-medium break-all">
                  <Globe className="h-3.5 w-3.5 shrink-0" />
                  <span>{form.websiteUrl}</span>
                </p>
              )}
              {form.seasonalAvailability && (
                <p className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                  <Calendar className="h-3.5 w-3.5 shrink-0 text-[#00558C] dark:text-[#41B6E6]" />
                  <span>Season: {form.seasonalAvailability}</span>
                </p>
              )}
              {form.openingHours && (
                <p className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                  <Clock className="h-3.5 w-3.5 shrink-0 text-[#00558C] dark:text-[#41B6E6]" />
                  <span>Hours: {form.openingHours}</span>
                </p>
              )}
              {form.accessibilityInfo && (
                <p className="flex items-start gap-2 text-slate-700 dark:text-slate-300">
                  <Accessibility className="h-3.5 w-3.5 mt-0.5 shrink-0 text-[#00558C] dark:text-[#41B6E6]" />
                  <span>{form.accessibilityInfo}</span>
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
