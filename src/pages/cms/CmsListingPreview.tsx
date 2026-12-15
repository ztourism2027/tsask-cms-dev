import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Monitor, ShieldAlert, Smartphone } from 'lucide-react';
import { SeoHead } from '../../components/public/SeoHead';
import { MediaImage } from '../../components/public/MediaImage';
import { useAuth } from '../../context/AuthContext';
import { fetchPrivateListingPreview } from '../../lib/api';
import { EXPERIENCE_PROVIDER_MAP, TRAVEL_ZONE_MAP } from '../../config/site';
import type { BusinessListing } from '../../types/cms';

export function CmsListingPreview() {
  const { id } = useParams<{ id: string }>();
  const { token } = useAuth();
  const [listing, setListing] = useState<BusinessListing | null>(null);
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token || !id) return;
    fetchPrivateListingPreview(token, id)
      .then(setListing)
      .catch((err) => setError((err as Error).message));
  }, [token, id]);

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 dark:bg-[#081018] dark:text-slate-100">
      <SeoHead title="Private Listing Preview" description="Authenticated private listing preview" pathname={`/preview/listing/${id}`} noIndex />

      <div className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-100">
        <div className="flex items-center gap-2 font-semibold">
          <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Authenticated Private Listing Preview &middot; Status:{' '}
            <span className="uppercase">{listing?.status || 'loading'}</span> (Not visible to public unless Published)
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setViewport('desktop')}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-semibold ${
              viewport === 'desktop' ? 'bg-[#00558C] text-white' : 'bg-white/70 text-slate-800'
            }`}
          >
            <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Desktop</span>
          </button>
          <button
            type="button"
            onClick={() => setViewport('mobile')}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-semibold ${
              viewport === 'mobile' ? 'bg-[#00558C] text-white' : 'bg-white/70 text-slate-800'
            }`}
          >
            <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Mobile</span>
          </button>
          <Link
            to={`/admin/listings/${id}`}
            className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-3 py-1 font-semibold text-white hover:bg-slate-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Editor</span>
          </Link>
        </div>
      </div>

      <div className="p-4 sm:p-8">
        {error ? (
          <div className="mx-auto max-w-xl rounded-xl border border-red-300 bg-red-50 p-6 text-sm text-red-800">
            {error}
          </div>
        ) : !listing ? (
          <div className="mx-auto max-w-4xl h-80 animate-pulse rounded-2xl bg-white dark:bg-[#0D1824]" />
        ) : (
          <div
            className={`mx-auto overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg transition-all dark:border-[#1E3246] dark:bg-[#0D1824] ${
              viewport === 'mobile' ? 'max-w-[400px]' : 'max-w-5xl'
            }`}
          >
            <div className="aspect-[16/8] bg-slate-100">
              <MediaImage
                src={listing.primaryImageUrl}
                alt={listing.primaryImageAlt || listing.name}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="p-6 sm:p-8 space-y-5">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#00558C] dark:text-[#41B6E6]">
                {EXPERIENCE_PROVIDER_MAP[listing.listingType]?.label} &middot;{' '}
                {TRAVEL_ZONE_MAP[listing.travelZone]?.name}
              </p>
              <h1 className="font-display text-3xl font-semibold text-slate-900 dark:text-white">
                {listing.name}
              </h1>
              <p className="text-base text-slate-600 dark:text-slate-300">{listing.shortDescription}</p>
              <div
                className="ts-prose text-slate-700 dark:text-slate-200"
                dangerouslySetInnerHTML={{ __html: listing.fullDescriptionHtml }}
              />
              <div className="grid grid-cols-1 gap-4 rounded-xl bg-slate-50 p-4 text-sm sm:grid-cols-2 dark:bg-[#132232]">
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-500">Address</p>
                  <p>{listing.address || '—'}, {listing.community}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-500">Contact</p>
                  <p>{listing.phone || '—'} &middot; {listing.email || '—'}</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
