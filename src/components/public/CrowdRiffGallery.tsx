import { useEffect, useRef, useState } from 'react';
import { Camera, MapPin, X } from 'lucide-react';
import { MediaImage } from './MediaImage';

interface FallbackPhoto {
  src: string;
  alt: string;
  location: string;
  credit: string;
}

const PHOTO_CONTEST_GALLERY: FallbackPhoto[] = [
  {
    src: '/official-media/photo-contest-photo-cont-riv09728-153cbfee93.jpg',
    alt: '2026 ExploreSask Photo Contest Wildlife Grand Prize Winner',
    location: 'Between Northside and Spruce Home, SK',
    credit: 'Scott Montgomery — Grand Prize & Wildlife Winner',
  },
  {
    src: '/official-media/photo-contest-photo-cont-snowbirds1-f13236fa38.jpg',
    alt: '2026 ExploreSask Photo Contest People & Places Winner',
    location: 'Moose Jaw, SK',
    credit: 'Chad Letain — People & Places Winner',
  },
  {
    src: '/official-media/photo-contest-photo-cont-_jk_7790-5ee13b200e.jpg',
    alt: '2026 ExploreSask Photo Contest Prairie Winner',
    location: 'Grasslands National Park, SK',
    credit: 'John Krause — Prairie Winner',
  },
  {
    src: '/official-media/photo-contest-photo-cont-nov27_10_winter-0520715998.jpg',
    alt: '2026 ExploreSask Photo Contest Winter Winner',
    location: 'Saskatoon, SK',
    credit: 'Jeff Wizniak — Winter Winner',
  },
  {
    src: '/official-media/photo-contest-photo-cont-winding-river-crooked-lake-43368312ad.jpg',
    alt: '2026 ExploreSask Photo Contest Woods & Water Winner',
    location: 'Crooked Lake, SK',
    credit: 'Lee Miller — Woods & Water Winner',
  },
  {
    src: '/official-media/photo-contest-exploresask-photo-contest-grand-prize-winner-202-3fad59d636.jpg',
    alt: 'Dragonfly resting on a stalk of golden Saskatchewan wheat',
    location: 'Saskatchewan Prairies',
    credit: 'ExploreSask Photo Contest Showcase',
  },
  {
    src: '/official-media/oa03324-large.jpg',
    alt: 'Aurora borealis dancing over northern Saskatchewan lakes',
    location: 'Northern Lights & Waterways',
    credit: '#ExploreSask Gallery',
  },
  {
    src: '/official-media/tourism-saskatchewan_grasslands_astrophotography-2-large.jpg',
    alt: 'Milky Way arching over Grasslands National Park Dark-Sky Preserve',
    location: 'Grasslands National Park',
    credit: '#ExploreSask Gallery',
  },
];

const GENERAL_EXPLORESASK_GALLERY: FallbackPhoto[] = [
  {
    src: '/official-media/oa03324-large.jpg',
    alt: 'Northern lights over Reindeer Lake in northern Saskatchewan',
    location: 'Northern Lights & Waterways',
    credit: '#ExploreSask',
  },
  {
    src: '/official-media/np00290-large.jpg',
    alt: 'Grasslands National Park prairie hills and badlands',
    location: 'Living Skies & Badlands',
    credit: '#ExploreSask',
  },
  {
    src: '/official-media/np00071-large.jpg',
    alt: 'Boreal forest and sparkling water at Prince Albert National Park',
    location: 'Unlimited Lakes & Parkland',
    credit: '#ExploreSask',
  },
  {
    src: '/official-media/ts_regina_july2024_0269_hr-large.jpg',
    alt: 'Summer skyline and Wascana Park in Regina',
    location: 'Prairie Life & City Lights',
    credit: '#ExploreSask',
  },
  {
    src: '/official-media/pp00004-large.jpg',
    alt: 'Forested shoreline in Saskatchewan Provincial Parks',
    location: 'Saskatchewan Provincial Parks',
    credit: '#ExploreSask',
  },
  {
    src: '/official-media/co00148-large.jpg',
    alt: 'Plains tipis overlooking a sunlit Saskatchewan river valley',
    location: 'Wanuskewin & Indigenous Heritage',
    credit: '#ExploreSask',
  },
  {
    src: '/official-media/photo-contest-photo-cont-_jk_7790-5ee13b200e.jpg',
    alt: 'Prairie sunset in Grasslands National Park',
    location: 'Grasslands National Park',
    credit: '#ExploreSask',
  },
  {
    src: '/official-media/photo-contest-photo-cont-winding-river-crooked-lake-43368312ad.jpg',
    alt: 'Autumn river valley winding into Crooked Lake',
    location: 'Qu’Appelle Valley',
    credit: '#ExploreSask',
  },
];

interface CrowdRiffGalleryProps {
  code: string;
  title?: string;
  variant?: 'photo-contest' | 'default';
  extraPhotos?: FallbackPhoto[];
}

declare global {
  interface Window {
    crowdriff__gallery?: {
      waiting?: unknown[];
      rendered?: unknown[];
      failed?: unknown[];
      register?: (el: HTMLScriptElement) => void;
      mainModule?: { main?: () => void };
    };
  }
}

export function CrowdRiffGallery({
  code,
  title = '#ExploreSask',
  variant = 'default',
  extraPhotos,
}: CrowdRiffGalleryProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [crLoaded, setCrLoaded] = useState(false);
  const [lightbox, setLightbox] = useState<FallbackPhoto | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || !code || !/^[a-f0-9]{12,24}$/i.test(code)) return;

    host.innerHTML = '';
    setCrLoaded(false);

    const scriptId = `cr-init__${code}`;
    const existing = document.getElementById(scriptId);
    if (existing) existing.remove();
    const existingContainer = document.getElementById(`cr__${code}`);
    if (existingContainer) existingContainer.remove();

    const script = document.createElement('script');
    script.id = scriptId;
    script.src = 'https://starling.crowdriff.com/js/crowdriff.js';
    script.async = true;
    host.appendChild(script);

    // If CrowdRiff already booted on an earlier route, register this new embed directly
    if (window.crowdriff__gallery?.register) {
      try {
        window.crowdriff__gallery.register(script);
      } catch {
        // Ignore if CrowdRiff refuses re-registration; fallback gallery remains visible
      }
    }

    const observer = new MutationObserver(() => {
      const hasRenderedMedia =
        host.querySelectorAll('img, iframe, [class*="cr__tile"], [class*="cr-tile"]').length > 0;
      if (hasRenderedMedia) {
        setCrLoaded(true);
      }
    });
    observer.observe(host, { childList: true, subtree: true });

    const checkTimer = window.setTimeout(() => {
      const hasRenderedMedia =
        host.querySelectorAll('img, iframe, [class*="cr__tile"], [class*="cr-tile"]').length > 0;
      if (hasRenderedMedia) setCrLoaded(true);
    }, 2800);

    return () => {
      observer.disconnect();
      window.clearTimeout(checkTimer);
      host.innerHTML = '';
    };
  }, [code]);

  const photos =
    extraPhotos && extraPhotos.length >= 4
      ? extraPhotos
      : variant === 'photo-contest'
      ? PHOTO_CONTEST_GALLERY
      : GENERAL_EXPLORESASK_GALLERY;

  return (
    <section className="bg-white py-12 sm:py-16 dark:bg-[#081018]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {title && (
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.16em] text-[#00558C] dark:text-[#41B6E6]">
                <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Community Photo Gallery</span>
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-[#003457] sm:text-3xl dark:text-white">
                {title}
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Share your Saskatchewan moments with <strong className="text-[#00558C] dark:text-[#41B6E6]">#ExploreSask</strong>
            </p>
          </div>
        )}

        {/* Official CrowdRiff Live Embed Host */}
        <div ref={hostRef} className={crLoaded ? 'min-h-[360px]' : 'h-0 overflow-hidden'} />

        {/* Guaranteed Official Photography Mosaic (visible immediately & if CrowdRiff embed is blocked) */}
        {!crLoaded && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {photos.map((photo, idx) => (
              <button
                key={`${photo.src}-${idx}`}
                type="button"
                onClick={() => setLightbox(photo)}
                className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-slate-200 bg-slate-100 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00558C] dark:border-[#1E3246] dark:bg-[#0D1824]"
              >
                <MediaImage
                  src={photo.src}
                  alt={photo.alt}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent opacity-85 transition-opacity group-hover:opacity-100" />
                <div className="absolute inset-x-0 bottom-0 p-3 text-white">
                  <p className="line-clamp-1 text-xs font-semibold drop-shadow">{photo.credit}</p>
                  <p className="mt-0.5 flex items-center gap-1 text-[11px] text-white/85">
                    <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span className="truncate">{photo.location}</span>
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Interactive Photo Lightbox */}
      {lightbox && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightbox.alt}
          onClick={() => setLightbox(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[90vh] w-full max-w-4xl overflow-hidden rounded-2xl bg-[#0D1824] shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setLightbox(null)}
              aria-label="Close photo lightbox"
              className="absolute right-3 top-3 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/70 text-white hover:bg-black"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="max-h-[75vh] overflow-hidden bg-black flex items-center justify-center">
              <MediaImage
                src={lightbox.src}
                alt={lightbox.alt}
                className="max-h-[75vh] w-auto object-contain"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4 text-white">
              <div>
                <p className="font-display text-base font-bold">{lightbox.credit}</p>
                <p className="text-xs text-slate-300">{lightbox.alt}</p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-md bg-white/10 px-2.5 py-1 text-xs font-medium text-[#A5DCF4]">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                {lightbox.location}
              </span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
