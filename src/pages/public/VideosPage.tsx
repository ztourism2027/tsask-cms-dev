import { Film } from 'lucide-react';
import { SeoHead } from '../../components/public/SeoHead';
import { MediaImage } from '../../components/public/MediaImage';

const FEATURED_VIDEOS = [
  {
    title: 'Explore the Unexpected: Four Seasons in Saskatchewan',
    duration: '2:15',
    poster: '/official-media/homepage-banner-winter2.jpg',
    description: 'Northern lights over boreal lakes, canoe routes, bustling summer festivals, and wide prairie horizons.',
  },
  {
    title: 'Winter Stories with Pemiska Tourism',
    duration: '3:04',
    poster: '/official-media/pemiska-winter-2027.png',
    description: 'Traditional snowshoeing, fireside storytelling, and cultural teachings in northern aspen parkland.',
  },
  {
    title: 'Dark Skies Over Cypress Hills & Grasslands',
    duration: '1:58',
    poster: '/official-media/dark-skies-in-saskatchewan.png',
    description: 'Astrophotography across two of Canada’s brightest night-sky preserves.',
  },
];

export function VideosPage() {
  return (
    <div className="bg-white dark:bg-[#081018]">
      <SeoHead
        title="Tourism Saskatchewan Videos"
        description="Watch seasonal destination films, Indigenous tourism features, and Saskatchewan travel stories."
        canonicalPath="/videos"
      />
      <section className="bg-[#003457] py-14 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#A5DCF4]">
            <Film className="h-4 w-4" />
            Destination Films
          </span>
          <h1 className="mt-2 text-3xl font-extrabold sm:text-5xl">Tourism Saskatchewan Videos</h1>
          <p className="mt-2 max-w-2xl text-sm text-sky-100">
            Visual stories highlighting Saskatchewan communities, parks, wildlife, and seasonal experiences.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
          {FEATURED_VIDEOS.map((vid) => (
            <article
              key={vid.title}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-[#273E54] dark:bg-[#132232]"
            >
              <div className="relative aspect-video bg-slate-900">
                <MediaImage src={vid.poster} alt={vid.title} className="h-full w-full object-cover opacity-85" />
                <span className="absolute bottom-3 right-3 rounded bg-slate-950/80 px-2 py-0.5 text-xs font-bold text-white">
                  {vid.duration}
                </span>
              </div>
              <div className="p-5">
                <h2 className="text-lg font-bold text-[#003457] dark:text-white">{vid.title}</h2>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{vid.description}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
