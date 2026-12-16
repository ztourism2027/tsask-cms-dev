import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Search } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { formatDisplayDate, getTravelZoneName, TRAVEL_ZONES } from '../../config/site';
import { SeoHead } from '../../components/public/SeoHead';
import { MediaImage } from '../../components/public/MediaImage';
import { PaginationBar } from '../../components/public/PaginationBar';
import type { ContentItem } from '../../types/cms';

export function StoriesPage() {
  const [items, setItems] = useState<ContentItem[]>([]);
  const [zones, setZones] = useState<string[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [q, setQ] = useState('');
  const [zone, setZone] = useState('');
  const [tag, setTag] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({
      page: String(page),
      pageSize: '9',
      sort,
    });
    if (q.trim()) params.set('q', q.trim());
    if (zone) params.set('zone', zone);
    if (tag) params.set('tag', tag);

    apiFetch<{
      items: ContentItem[];
      total: number;
      totalPages: number;
      facets: { zones: string[]; tags: string[] };
    }>(`/api/public/stories?${params.toString()}`)
      .then((res) => {
        setItems(res.items || []);
        setTotal(res.total || 0);
        setTotalPages(res.totalPages || 1);
        if (res.facets?.zones) setZones(res.facets.zones);
        if (res.facets?.tags) setTags(res.facets.tags);
      })
      .finally(() => setLoading(false));
  }, [q, zone, tag, sort, page]);

  return (
    <div className="bg-white dark:bg-[#081018]">
      <SeoHead
        title="Sask Stories"
        description="Editorial stories, travel tips, and seasonal adventures from across Saskatchewan."
        canonicalPath="/blog"
      />

      <section className="bg-[#003457] py-14 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#A5DCF4]">
            <BookOpen className="h-4 w-4" />
            Editorial Journal
          </span>
          <h1 className="mt-2 text-3xl font-extrabold sm:text-5xl">Sask Stories</h1>
          <p className="mt-2 max-w-2xl text-sm text-sky-100">
            Personal stories, local itineraries, Indigenous voices, culinary stops, and hidden gems across Saskatchewan.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        {/* Filters */}
        <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-[#F8F9FA] p-4 md:grid-cols-4 dark:border-[#273E54] dark:bg-[#132232]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder="Search stories..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
            />
          </div>

          <select
            value={zone}
            onChange={(e) => {
              setZone(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
          >
            <option value="">All Travel Zones</option>
            {(zones.length > 0 ? zones : TRAVEL_ZONES.map((z) => z.slug)).map((z) => (
              <option key={z} value={z}>
                {getTravelZoneName(z)}
              </option>
            ))}
          </select>

          <select
            value={tag}
            onChange={(e) => {
              setTag(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
          >
            <option value="">All Categories</option>
            {tags.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="title_asc">Title A–Z</option>
          </select>
        </div>

        <p className="mt-5 text-xs font-semibold text-slate-500 dark:text-slate-400">
          {total} {total === 1 ? 'story' : 'stories'} found
        </p>

        {loading ? (
          <div className="py-16 text-center text-sm text-slate-500">Loading stories...</div>
        ) : items.length === 0 ? (
          <div className="mt-6 rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500 dark:border-[#273E54]">
            No Sask Stories match your selected filters.
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
            {items.map((story) => (
              <Link
                key={story.id}
                to={`/blog/${story.slug}`}
                className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs transition hover:border-[#00558C] hover:shadow-md dark:border-[#273E54] dark:bg-[#132232]"
              >
                <div className="aspect-[16/10] overflow-hidden bg-slate-200 dark:bg-[#1A2D40]">
                  <MediaImage
                    src={story.heroImageUrl}
                    alt={story.heroImageAlt || story.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#046A38] dark:text-[#41B6E6]">
                    {story.category} • {getTravelZoneName(story.region)}
                  </span>
                  <h2 className="mt-1.5 text-lg font-bold text-[#003457] group-hover:text-[#00558C] dark:text-white dark:group-hover:text-[#41B6E6]">
                    {story.title}
                  </h2>
                  <p className="mt-2 flex-1 text-sm text-slate-600 dark:text-slate-300">{story.excerpt}</p>
                  <p className="mt-4 text-xs text-slate-400">
                    {formatDisplayDate(story.publishedAt || story.createdAt)} • {story.authorName}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}

        <PaginationBar page={page} totalPages={totalPages} onPageChange={setPage} />
      </div>
    </div>
  );
}
