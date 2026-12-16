import { Camera } from 'lucide-react';
import { MediaImage } from './MediaImage';

const LOCAL_GALLERY_PHOTOS = [
  {
    src: '/official-media/lake-aurora-borealis-saskatchewan.png',
    alt: 'Northern lights reflected over a northern Saskatchewan lake',
    label: 'Lac La Ronge Aurora',
  },
  {
    src: '/official-media/exploresask-photo-contest-grand-prize-winner-2024.jpg',
    alt: 'ExploreSask Photo Contest grand prize photograph',
    label: '#ExploreSask Winner',
  },
  {
    src: '/official-media/nistowiak-falls-milky-way-horizontal-large.jpg',
    alt: 'Milky Way over Nistowiak Falls',
    label: 'Nistowiak Falls',
  },
  {
    src: '/official-media/castle-butteaug-2024--11-large.jpg',
    alt: 'Castle Butte in Big Muddy Badlands',
    label: 'Big Muddy Badlands',
  },
  {
    src: '/official-media/boreal-trail-meadow-lake-provincial-park-hiking.jpg',
    alt: 'Hiking along the Boreal Trail in Meadow Lake Provincial Park',
    label: 'Meadow Lake Park',
  },
  {
    src: '/official-media/story-fieldfeast-5-6ac9b07231.jpg',
    alt: 'Outdoor long-table prairie dinner',
    label: 'Prairie Field Feast',
  },
];

interface CrowdRiffGalleryProps {
  title: string;
  subtitle: string;
  embedId?: string;
}

export function CrowdRiffGallery({ title, subtitle, embedId }: CrowdRiffGalleryProps) {
  const validHex = embedId && /^[a-f0-9]{12,64}$/i.test(embedId.trim()) ? embedId.trim() : '';

  return (
    <section className="bg-[#F8F9FA] py-16 dark:bg-[#0D1824]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#046A38] dark:text-[#41B6E6]">
              <Camera className="h-4 w-4" />
              Community Photography
            </span>
            <h2 className="mt-1 text-3xl font-extrabold tracking-tight text-[#003457] dark:text-white">
              {title}
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-slate-600 dark:text-slate-300">{subtitle}</p>
          </div>
          <a
            href="/photo-contest"
            className="text-sm font-bold text-[#00558C] hover:underline dark:text-[#41B6E6]"
          >
            View Photo Contest →
          </a>
        </div>

        {validHex ? (
          <div className="mt-8 overflow-hidden rounded-xl border border-slate-200 bg-white p-4 dark:border-[#273E54] dark:bg-[#132232]">
            <iframe
              title="ExploreSask Community Gallery"
              src={`https://starling.crowdriff.com/pages/${validHex}`}
              className="h-[460px] w-full border-0"
              loading="lazy"
            />
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {LOCAL_GALLERY_PHOTOS.map((photo) => (
              <div
                key={photo.src}
                className="group relative aspect-[4/5] overflow-hidden rounded-xl bg-slate-200 shadow-xs dark:bg-[#132232]"
              >
                <MediaImage
                  src={photo.src}
                  alt={photo.alt}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent p-3">
                  <p className="text-xs font-bold text-white">{photo.label}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
