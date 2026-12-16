import { useState } from 'react';
import { MapPin, Monitor, Smartphone } from 'lucide-react';
import { getListingCategoryLabel, getTravelZoneName } from '../../config/site';
import { sanitizeClientHtml } from '../../lib/sanitizeClientHtml';
import { MediaImage } from '../public/MediaImage';

interface ListingLivePreviewProps {
  name: string;
  listingType: string;
  travelZone: string;
  community: string;
  shortDescription: string;
  fullDescriptionHtml: string;
  primaryImageUrl: string;
  primaryImageAlt: string;
  address: string;
  phone: string;
  websiteUrl: string;
}

export function ListingLivePreviewFrame(props: ListingLivePreviewProps) {
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-[#273E54] dark:bg-[#0D1824]">
      <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-2 dark:border-[#273E54] dark:bg-[#132232]">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
          Listing Preview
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
            {props.primaryImageUrl && (
              <MediaImage
                src={props.primaryImageUrl}
                alt={props.primaryImageAlt || props.name}
                className="absolute inset-0 h-full w-full object-cover opacity-45"
              />
            )}
            <div className="relative z-10">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#A5DCF4]">
                {getListingCategoryLabel(props.listingType)} • {getTravelZoneName(props.travelZone)}
              </p>
              <h2 className="mt-1 text-2xl font-extrabold">{props.name || 'Operator Name'}</h2>
              <p className="mt-1 flex items-center gap-1 text-xs text-sky-100">
                <MapPin className="h-3.5 w-3.5" />
                {props.community || 'Community'}
              </p>
            </div>
          </div>

          <div className="p-5 space-y-4">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">{props.shortDescription}</p>
            {props.fullDescriptionHtml && (
              <div
                className="ts-prose text-xs text-slate-600 dark:text-slate-300"
                dangerouslySetInnerHTML={{ __html: sanitizeClientHtml(props.fullDescriptionHtml) }}
              />
            )}
            <div className="rounded-lg bg-[#F8F9FA] p-3 text-xs text-slate-600 dark:bg-[#132232] dark:text-slate-300">
              {props.address && <p><strong>Address:</strong> {props.address}</p>}
              {props.phone && <p><strong>Phone:</strong> {props.phone}</p>}
              {props.websiteUrl && <p><strong>Website:</strong> {props.websiteUrl}</p>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
