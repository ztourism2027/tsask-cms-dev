import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { getTravelZoneName, TRAVEL_ZONES } from '../../config/site';
import { SeoHead } from '../../components/public/SeoHead';
import { MediaImage } from '../../components/public/MediaImage';
import { PaginationBar } from '../../components/public/PaginationBar';
import type { UnifiedSearchHit } from '../../types/cms';

const KIND_TABS: Array<{ value: string; label: string }> = [
  { value: 'all', label: 'All Results' },
  { value: 'listing', label: 'Listings' },
  { value: 'article', label: 'Stories' },
  { value: 'destination', label: 'Travel Zones' },
  { value: 'event', label: 'Events' },
  { value: 'offer', label: 'Travel Offers' },
  { value: 'page', label: 'Guides' },
];

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQ = searchParams.get('q') || '';
  const [inputQ, setInputQ] = useState(initialQ);
  const [kind, setKind] = useState(searchParams.get('kind') || 'all');
  const [zone, setZone] = useState(searchParams.get('zone') || '');
  const [sort, setSort] = useState('relevance');
  const [page, setPage] = useState(1);

  const [items, setItems] = useState<UnifiedSearchHit[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const activeQ = searchParams.get('q') || '';

  useEffect(() => {
    setInputQ(activeQ);
  }, [activeQ]);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({
      q: activeQ,
      kind,
      sort,
      page: String(page),
      pageSize: '12',
    });
    if (zone) params.set('zone', zone);
    apiFetch<{ items: UnifiedSearchHit[]; total: number; totalPages: number }>(
      `/api/public/search?${params.toString()}`
    )
      .then((res) => {
        setItems(res.items || []);
        setTotal(res.total || 0);
        setTotalPages(res.totalPages || 1);
      })
      .finally(() => setLoading(false));
  }, [activeQ, kind, zone, sort, page]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setPage(1);
    setSearchParams(inputQ.trim() ? { q: inputQ.trim() } : {});
  };

  return (
    <div className="bg-white dark:bg-[#081018]">
      <SeoHead
        title={activeQ ? `Search: ${activeQ}` : 'Search Saskatchewan'}
        description="Search Tourism Saskatchewan guides, stories, experience providers, events, and travel offers."
        canonicalPath="/search"
      />

      <section className="bg-[#003457] py-12 text-white">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <h1 className="text-3xl font-extrabold">Search Tourism Saskatchewan</h1>
          <form onSubmit={handleSubmit} className="mt-5 flex gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={inputQ}
                onChange={(e) => setInputQ(e.target.value)}
                placeholder="Search destinations, parks, lodges, events, offers..."
                className="w-full rounded-lg bg-white py-3 pl-10 pr-4 text-sm text-slate-900 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg bg-[#046A38] px-6 py-3 text-sm font-bold text-white hover:bg-[#03552d]"
            >
              Search
            </button>
          </form>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4 dark:border-[#273E54]">
          <div className="flex flex-wrap gap-1.5">
            {KIND_TABS.map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => {
                  setKind(tab.value);
                  setPage(1);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                  kind === tab.value
                    ? 'bg-[#00558C] text-white dark:bg-[#41B6E6] dark:text-[#081018]'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#132232] dark:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            <select
              value={zone}
              onChange={(e) => {
                setZone(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold dark:border-[#273E54] dark:bg-[#132232] dark:text-white"
            >
              <option value="">All Travel Zones</option>
              {TRAVEL_ZONES.map((z) => (
                <option key={z.slug} value={z.slug}>
                  {z.name}
                </option>
              ))}
            </select>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold dark:border-[#273E54] dark:bg-[#132232] dark:text-white"
            >
              <option value="relevance">Relevance</option>
              <option value="title_asc">Title A–Z</option>
              <option value="title_desc">Title Z–A</option>
            </select>
          </div>
        </div>

        <p className="mt-4 text-xs font-semibold text-slate-500 dark:text-slate-400">
          Showing {total} matching {total === 1 ? 'result' : 'results'}
          {activeQ ? ` for “${activeQ}”` : ''}
        </p>

        {loading ? (
          <div className="py-16 text-center text-sm text-slate-500">Searching...</div>
        ) : items.length === 0 ? (
          <div className="mt-6 rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500 dark:border-[#273E54]">
            No matching results found. Try a broader search or switch tabs.
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {items.map((hit) => (
              <Link
                key={`${hit.kind}-${hit.id}`}
                to={hit.href}
                className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs transition hover:border-[#00558C] hover:shadow-md dark:border-[#273E54] dark:bg-[#132232]"
              >
                <div className="aspect-[16/10] overflow-hidden bg-slate-200 dark:bg-[#1A2D40]">
                  <MediaImage
                    src={hit.imageUrl}
                    alt={hit.imageAlt || hit.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#046A38] dark:text-[#41B6E6]">
                    {hit.badge}
                    {hit.travelZone ? ` • ${getTravelZoneName(hit.travelZone)}` : ''}
                  </span>
                  <h2 className="mt-1 text-base font-bold text-[#003457] group-hover:text-[#00558C] dark:text-white dark:group-hover:text-[#41B6E6]">
                    {hit.title}
                  </h2>
                  <p className="mt-1.5 line-clamp-2 text-xs text-slate-600 dark:text-slate-300">{hit.excerpt}</p>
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
