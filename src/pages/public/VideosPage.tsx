import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, PlayCircle, Search, Video } from 'lucide-react';
import { OFFICIAL_VIDEOS } from '../../data/officialFullPagesData';
import { SeoHead } from '../../components/public/SeoHead';
import { MediaImage } from '../../components/public/MediaImage';
import { OfficialLilyIcon } from '../../components/layout/OfficialLogos';

const ALL_VIDEOS = [
  {
    youtubeId: 'DBJunJOvzRo',
    title: '2026 ExploreSask Photo Contest Video Winner — Martins Lake, SK',
    category: 'Photo Contest',
    sourcePath: '/photo-contest/photo-contest-winners',
    thumbnailUrl: '/official-media/photo-contest-photo-cont-winding-river-crooked-lake-43368312ad.jpg',
  },
  ...OFFICIAL_VIDEOS,
];

function getGroup(path: string, category: string): string {
  if (path.includes('photo-contest')) return 'Photo Contest';
  if (path.includes('passion-pursuits')) return 'Passion Pursuits';
  if (path.includes('travel-zones')) return 'Travel Zones';
  if (path.includes('outdoor-activities')) return 'Outdoor Activities';
  if (path.includes('arts-and-heritage')) return 'Arts & Heritage';
  if (path.includes('food-and-drink')) return 'Food & Drink';
  if (path.includes('attractions') || path.includes('sports') || path.includes('spas'))
    return 'Attractions & Wellness';
  return category || 'Saskatchewan';
}

export function VideosPage() {
  const [search, setSearch] = useState('');
  const [selectedGroup, setSelectedGroup] = useState('All');
  const [activeVideo, setActiveVideo] = useState(ALL_VIDEOS[0]);

  const enriched = useMemo(
    () =>
      ALL_VIDEOS.map((v) => ({
        ...v,
        group: getGroup(v.sourcePath, v.category),
      })),
    []
  );

  const groups = useMemo(
    () => ['All', ...Array.from(new Set(enriched.map((v) => v.group)))],
    [enriched]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enriched.filter((v) => {
      if (selectedGroup !== 'All' && v.group !== selectedGroup) return false;
      if (!q) return true;
      return (
        v.title.toLowerCase().includes(q) ||
        v.category.toLowerCase().includes(q) ||
        v.group.toLowerCase().includes(q)
      );
    });
  }, [enriched, search, selectedGroup]);

  return (
    <>
      <SeoHead
        title="Videos | Tourism Saskatchewan"
        description="Watch official Tourism Saskatchewan videos showcasing biking, dark skies, birding, paddling, Indigenous experiences, food and drink, and all four Travel Zones."
        pathname="/videos"
      />

      {/* Hero Banner */}
      <section className="relative flex min-h-[320px] items-center justify-center overflow-hidden border-b border-slate-200 bg-[#003457] text-white sm:min-h-[400px] dark:border-[#1E3246]">
        <div className="absolute inset-0">
          <MediaImage
            src="/official-media/oa03324-large.jpg"
            alt="Saskatchewan northern lights and wilderness video collection"
            loading="eager"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/45 to-black/75" />
        </div>
        <div className="relative mx-auto flex max-w-4xl flex-col items-center px-4 py-14 text-center sm:px-6 lg:px-8">
          <OfficialLilyIcon className="mb-3 h-10 w-10 text-white drop-shadow" />
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#A5DCF4]">
            Get Inspired
          </p>
          <h1 className="tsask-heading-1 mt-2 text-white drop-shadow">
            Saskatchewan Videos
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/90 sm:text-base">
            Experience the Land of Living Skies in motion — official Tourism Saskatchewan films from
            our outdoor adventures, passion pursuits, and four Travel Zones.
          </p>
        </div>
      </section>

      {/* Featured Active Video Player */}
      <section className="bg-[#0A131C] py-10 sm:py-14 text-white">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#41B6E6]">
              <Video className="h-4 w-4" aria-hidden="true" />
              <span>Now Playing · {activeVideo.category}</span>
            </div>
            <Link
              to={activeVideo.sourcePath}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#A5DCF4] hover:text-white hover:underline"
            >
              <span>Explore {activeVideo.category} Guide</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="overflow-hidden rounded-2xl border border-[#1E3246] bg-black shadow-2xl">
            <div className="relative aspect-video w-full">
              <iframe
                key={activeVideo.youtubeId}
                src={`https://www.youtube.com/embed/${activeVideo.youtubeId}?rel=0`}
                title={activeVideo.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                className="absolute inset-0 h-full w-full border-0"
              />
            </div>
            <div className="bg-[#0D1824] px-6 py-4">
              <h2 className="font-display text-lg font-bold text-white sm:text-xl">
                {activeVideo.title}
              </h2>
            </div>
          </div>
        </div>
      </section>

      {/* Filterable Video Library */}
      <section className="bg-white py-12 sm:py-16 dark:bg-[#081018]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-wrap gap-2">
              {groups.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setSelectedGroup(g)}
                  className={`rounded-md px-3.5 py-2 text-xs font-bold transition-colors ${
                    selectedGroup === g
                      ? 'bg-[#00558C] text-white dark:bg-[#41B6E6] dark:text-slate-950'
                      : 'border border-slate-200 bg-slate-50 text-slate-700 hover:border-[#00558C] dark:border-[#1E3246] dark:bg-[#0D1824] dark:text-slate-300'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-72">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search videos..."
                aria-label="Search Tourism Saskatchewan videos"
                className="w-full rounded-md border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-[#00558C] focus:outline-none dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
              />
            </div>
          </div>

          <p className="mt-5 text-xs font-semibold text-slate-500 dark:text-slate-400">
            Showing {filtered.length} official Tourism Saskatchewan videos
          </p>

          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((vid) => {
              const isPlaying = activeVideo.youtubeId === vid.youtubeId;
              return (
                <article
                  key={vid.youtubeId}
                  className={`group flex flex-col overflow-hidden rounded-xl border bg-white shadow-xs transition-all dark:bg-[#0D1824] ${
                    isPlaying
                      ? 'border-[#00558C] ring-2 ring-[#00558C]/20 dark:border-[#41B6E6]'
                      : 'border-slate-200 hover:border-[#00558C] dark:border-[#1E3246]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setActiveVideo(vid);
                      window.scrollTo({ top: 320, behavior: 'smooth' });
                    }}
                    className="relative aspect-video w-full overflow-hidden bg-slate-900 text-left"
                  >
                    <img
                      src={`https://i.ytimg.com/vi/${vid.youtubeId}/hqdefault.jpg`}
                      alt={vid.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 flex items-center justify-center bg-black/35 transition-colors group-hover:bg-black/20">
                      <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#00558C]/90 text-white shadow-lg transition-transform group-hover:scale-110">
                        <PlayCircle className="h-7 w-7" aria-hidden="true" />
                      </span>
                    </div>
                    <span className="absolute left-3 top-3 rounded bg-black/70 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                      {vid.group}
                    </span>
                  </button>
                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="font-display text-base font-bold text-[#003457] dark:text-white line-clamp-2">
                      {vid.title}
                    </h3>
                    <div className="mt-auto flex items-center justify-between gap-2 pt-4 text-xs font-bold">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveVideo(vid);
                          window.scrollTo({ top: 320, behavior: 'smooth' });
                        }}
                        className="text-[#00558C] hover:underline dark:text-[#41B6E6]"
                      >
                        {isPlaying ? 'Now Playing' : 'Watch Video'}
                      </button>
                      <Link
                        to={vid.sourcePath}
                        className="inline-flex items-center gap-1 text-slate-600 hover:text-[#00558C] dark:text-slate-300 dark:hover:text-[#41B6E6]"
                      >
                        <span>{vid.category}</span>
                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
