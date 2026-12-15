import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import { SeoHead } from '../../components/public/SeoHead';
import { MediaImage } from '../../components/public/MediaImage';
import { OfficialLilyIcon } from '../../components/layout/OfficialLogos';
import { PaginationBar } from '../../components/public/PaginationBar';
import { TRAVEL_ZONES } from '../../config/site';
import { searchPublicSite, type PaginatedResult, type UnifiedSearchHit } from '../../lib/api';

const KIND_TABS = [
  { id: 'all', label: 'All Results' },
  { id: 'listing', label: 'Operator Listings' },
  { id: 'event', label: 'Events' },
  { id: 'offer', label: 'Travel Offers' },
  { id: 'page', label: 'Sask Stories & Zones' },
];

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get('q') || '';
  const kind = searchParams.get('kind') || 'all';
  const zone = searchParams.get('zone') || '';
  const rawSort = searchParams.get('sort') || 'relevance';
  const sort: 'relevance' | 'title_asc' | 'title_desc' =
    rawSort === 'title_asc' || rawSort === 'title_desc' ? rawSort : 'relevance';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);
  const pageSize = [12, 24, 36].includes(Number(searchParams.get('pageSize')))
    ? Number(searchParams.get('pageSize'))
    : 12;

  const [inputValue, setInputValue] = useState(q);
  const [result, setResult] = useState<PaginatedResult<UnifiedSearchHit>>({
    items: [],
    total: 0,
    page: 1,
    pageSize: 12,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setInputValue(q);
  }, [q]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    searchPublicSite({ q, kind, zone, sort, page, pageSize })
      .then((res) => {
        if (active) setResult(res);
      })
      .catch(() => {
        if (active) setResult({ items: [], total: 0, page: 1, pageSize, totalPages: 1 });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [q, kind, zone, sort, page, pageSize]);

  function updateParams(updates: Record<string, string>) {
    const next = new URLSearchParams(searchParams);
    for (const [k, v] of Object.entries(updates)) {
      if (v && v !== 'all') next.set(k, v);
      else next.delete(k);
    }
    if (!('page' in updates)) next.delete('page');
    setSearchParams(next);
  }

  return (
    <>
      <SeoHead
        title={q ? `Search: ${q}` : 'Search Saskatchewan'}
        description="Search published Saskatchewan Travel Zones, Business Listings, Upcoming Events, Active Travel Offers, and Sask Stories."
        pathname="/search"
      />

      <section className="relative overflow-hidden border-b border-slate-200 bg-[#003457] py-14 text-white dark:border-[#1E3246]">
        <div className="absolute inset-0">
          <MediaImage
            src="/official-media/dark-skies-in-saskatchewan.png"
            alt="Saskatchewan dark night skies across the prairies"
            loading="eager"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#00233B]/80 via-[#003457]/75 to-[#00233B]/90" />
        </div>
        <div className="relative mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <OfficialLilyIcon className="h-8 w-8 text-white" />
            <h1 className="tsask-heading-1 text-white">Search Tourism Saskatchewan</h1>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateParams({ q: inputValue.trim() });
            }}
            className="mt-6 flex flex-col gap-3 sm:flex-row"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                type="search"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Search destinations, accommodations, festivals, travel offers..."
                className="w-full rounded-xl border border-white/20 bg-white py-3 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-500 dark:border-[#273E54] dark:bg-[#132232] dark:text-white"
              />
            </div>
            <select
              aria-label="Filter search by Travel Zone"
              value={zone}
              onChange={(e) => updateParams({ zone: e.target.value })}
              className="rounded-xl border border-white/20 bg-white px-3.5 py-3 text-sm text-slate-900 dark:border-[#273E54] dark:bg-[#132232] dark:text-white"
            >
              <option value="">All Travel Zones</option>
              {TRAVEL_ZONES.map((z) => (
                <option key={z.slug} value={z.slug}>
                  {z.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Sort search results"
              value={sort}
              onChange={(e) => updateParams({ sort: e.target.value === 'relevance' ? '' : e.target.value })}
              className="rounded-xl border border-white/20 bg-white px-3.5 py-3 text-sm text-slate-900 dark:border-[#273E54] dark:bg-[#132232] dark:text-white"
            >
              <option value="relevance">Relevance</option>
              <option value="title_asc">Title: A–Z</option>
              <option value="title_desc">Title: Z–A</option>
            </select>
            <button
              type="submit"
              className="rounded-xl bg-[#41B6E6] px-6 py-3 text-sm font-semibold text-slate-950 hover:bg-[#A5DCF4]"
            >
              Search
            </button>
          </form>

          {/* Filter Tabs */}
          <div className="mt-5 flex flex-wrap gap-2">
            {KIND_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => updateParams({ kind: tab.id })}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  kind === tab.id
                    ? 'bg-white text-[#00558C] dark:bg-[#41B6E6] dark:text-slate-950'
                    : 'border border-white/25 bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="py-12">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm font-bold text-slate-900 dark:text-white">
              {loading
                ? 'Searching published Saskatchewan content...'
                : `${result.total} Results${q ? ` for "${q}"` : ''}`}
            </p>
            <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <label htmlFor="search-per-page" className="font-medium">
                Items Per Page:
              </label>
              <select
                id="search-per-page"
                value={pageSize}
                onChange={(e) => updateParams({ pageSize: e.target.value })}
                className="font-bold text-slate-900 dark:text-white bg-transparent border-0 focus:outline-none cursor-pointer pr-1"
              >
                <option value={12}>12</option>
                <option value={24}>24</option>
                <option value={36}>36</option>
              </select>
            </div>
          </div>

          {!loading && result.items.length === 0 ? (
            <div className="rounded-md border border-slate-200 bg-slate-50 p-10 text-center dark:border-[#1E3246] dark:bg-[#0D1824]">
              <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">No matches found</h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                Try searching for Grasslands, aurora, Waskesiu, Saskatoon, camping, or golf.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {result.items.map((hit) => (
                <Link
                  key={`${hit.kind}-${hit.id}`}
                  to={hit.url}
                  className="group flex flex-col gap-4 overflow-hidden rounded-md border border-slate-200 bg-white p-4 shadow-[0_2px_8px_rgba(0,0,0,0.04)] transition-all hover:border-[#00558C]/50 hover:shadow-md sm:flex-row dark:border-[#1E3246] dark:bg-[#0D1824]"
                >
                  <div className="aspect-[16/10] w-full shrink-0 overflow-hidden rounded-sm bg-slate-100 sm:w-52 dark:bg-[#132232]">
                    <MediaImage
                      src={hit.imageUrl}
                      alt={hit.imageAlt || hit.title}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#00558C] dark:text-[#41B6E6]">
                        {hit.kind} &middot; {hit.subType} &middot; {hit.region}
                      </p>
                      <h2 className="mt-1 font-display text-lg font-bold text-slate-900 group-hover:text-[#00558C] dark:text-white dark:group-hover:text-[#41B6E6]">
                        {hit.title}
                      </h2>
                      <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                        {hit.excerpt}
                      </p>
                    </div>
                    <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#00558C] dark:text-[#41B6E6]">
                      <span>Open page</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}

          <PaginationBar
            page={result.page}
            totalPages={result.totalPages}
            onPageChange={(nextPage) => {
              updateParams({ page: String(nextPage) });
              window.scrollTo({ top: 300, behavior: 'smooth' });
            }}
          />
        </div>
      </section>
    </>
  );
}
