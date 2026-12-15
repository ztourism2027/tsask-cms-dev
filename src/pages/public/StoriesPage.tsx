import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronRight, Filter, Search, X } from 'lucide-react';
import { fetchPublicStories } from '../../lib/api';
import { resolveAssetUrl } from '../../config/site';
import { OFFICIAL_BLOG_PAGE } from '../../data/officialGuidePagesData';
import { OfficialLilyIcon } from '../../components/layout/OfficialLogos';
import { PaginationBar } from '../../components/public/PaginationBar';
import type { PublicContentItem } from '../../types/cms';

function formatStoryDate(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export const StoriesPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchInput, setSearchInput] = useState(searchParams.get('q') || '');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const q = searchParams.get('q') || '';
  const zone = searchParams.get('zone') || '';
  const tag = searchParams.get('tag') || '';
  const sort = (searchParams.get('sort') as 'newest' | 'oldest' | 'title_asc') || 'newest';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);
  const pageSize = [12, 24, 36].includes(Number(searchParams.get('pageSize')))
    ? Number(searchParams.get('pageSize'))
    : 12;

  const [stories, setStories] = useState<PublicContentItem[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [facets, setFacets] = useState<{ zones: string[]; tags: string[] }>({ zones: [], tags: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'Sask Stories | Tourism Saskatchewan';
  }, []);

  useEffect(() => {
    setSearchInput(q);
  }, [q]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    fetchPublicStories({ q, zone, tag, sort, page, pageSize })
      .then((res) => {
        if (!active) return;
        setStories(res.items);
        setTotal(res.total);
        setTotalPages(res.totalPages);
        if (res.facets) setFacets(res.facets);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load Sask Stories.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [q, zone, tag, sort, page, pageSize]);

  const updateParams = (patch: Record<string, string | number | null>) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(patch).forEach(([k, v]) => {
      if (v === null || v === '' || v === 'all') next.delete(k);
      else next.set(k, String(v));
    });
    if (!('page' in patch)) {
      next.delete('page');
    }
    setSearchParams(next);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateParams({ q: searchInput.trim() || null });
  };

  const activeFilterCount = (zone ? 1 : 0) + (tag ? 1 : 0) + (sort !== 'newest' ? 1 : 0);

  return (
    <div className="bg-white dark:bg-slate-900 min-h-screen">
      {/* 1. Official Full-Bleed Hero Banner matching tourismsaskatchewan.com/blog */}
      <section className="relative min-h-[380px] sm:min-h-[450px] lg:min-h-[500px] flex items-center justify-center overflow-hidden bg-slate-900">
        <img
          src={resolveAssetUrl(OFFICIAL_BLOG_PAGE.heroImage)}
          alt={OFFICIAL_BLOG_PAGE.heroAlt}
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(0, 0, 0, 0.25) 0%, rgba(0, 0, 0, 0.45) 55%, rgba(0, 0, 0, 0.35) 100%)',
          }}
        />
        <div className="relative z-10 text-center px-4">
          <div className="flex justify-center mb-3 opacity-95">
            <OfficialLilyIcon className="w-9 h-9 text-white drop-shadow" />
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-light tracking-tight text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]">
            Sask Stories
          </h1>
        </div>
      </section>

      {/* 2. Official Featured Story Split Banner directly below Hero (50% Photo / 50% #00558C Blue Panel) */}
      <section aria-label="Featured Story" className="grid grid-cols-1 lg:grid-cols-2">
        <div className="relative min-h-[300px] sm:min-h-[380px] lg:min-h-[430px] overflow-hidden bg-slate-800">
          <img
            src={resolveAssetUrl(OFFICIAL_BLOG_PAGE.featured.imageUrl)}
            alt={OFFICIAL_BLOG_PAGE.featured.imageAlt}
            className="w-full h-full object-cover object-center"
          />
        </div>
        <div className="bg-[#00558C] text-white px-8 py-12 sm:px-14 lg:px-16 xl:px-20 flex flex-col justify-center">
          <div className="max-w-lg">
            <span className="inline-block bg-white text-[#00558C] text-[11px] font-bold tracking-wide px-3 py-1 rounded-sm mb-5">
              {OFFICIAL_BLOG_PAGE.featured.badge}
            </span>
            <h2 className="text-3xl sm:text-4xl font-light leading-tight text-white">
              {OFFICIAL_BLOG_PAGE.featured.title}
            </h2>
            <p className="mt-4 text-sm sm:text-[15px] leading-relaxed text-white/90">
              {OFFICIAL_BLOG_PAGE.featured.summary}
            </p>
            <Link
              to={`/blog/${OFFICIAL_BLOG_PAGE.featured.slug}`}
              className="mt-6 inline-flex items-center gap-1.5 text-sm font-bold text-white hover:underline underline-offset-4 group"
            >
              Read Story
              <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* 3. Search, Filters Drawer, Results Header, 3-Column Card Grid & Pagination */}
      <section className="max-w-[1140px] mx-auto px-4 sm:px-6 pt-12 pb-16">
        {/* Search Input + Solid #00558C Filters Toggle Button */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <form onSubmit={handleSearchSubmit} className="relative w-full sm:max-w-[340px]">
            <label htmlFor="blog-search-input" className="sr-only">
              Search Sask Stories
            </label>
            <input
              id="blog-search-input"
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search"
              className="w-full h-10 pl-3.5 pr-10 rounded-sm border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#00558C] focus:ring-1 focus:ring-[#00558C]"
            />
            <button
              type="submit"
              aria-label="Submit story search"
              className="absolute right-0 top-0 h-10 w-10 inline-flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-[#00558C]"
            >
              <Search className="w-4 h-4" />
            </button>
          </form>

          <button
            type="button"
            onClick={() => setFiltersOpen((prev) => !prev)}
            aria-expanded={filtersOpen}
            className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-sm bg-[#00558C] hover:bg-[#004470] text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            <span>Filters</span>
            <Filter className="w-3.5 h-3.5" />
            {activeFilterCount > 0 && (
              <span className="ml-0.5 inline-flex items-center justify-center w-5 h-5 rounded-full bg-white text-[#00558C] text-[11px] font-bold">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        {/* Collapsible Faceted Filter Drawer (Travel Zones, Topics/Tags, Sort) */}
        {filtersOpen && (
          <div className="mt-5 p-6 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 space-y-5">
            <div className="flex items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-700 pb-3">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-white">
                Filter Sask Stories
              </h3>
              {(q || zone || tag || sort !== 'newest') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput('');
                    setSearchParams(new URLSearchParams());
                  }}
                  className="text-xs font-semibold text-[#00558C] dark:text-sky-400 hover:underline"
                >
                  Clear All Filters
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Travel Zone Facet */}
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2.5">
                  Travel Zone
                </p>
                <div className="space-y-1.5">
                  <button
                    type="button"
                    onClick={() => updateParams({ zone: null })}
                    className={`w-full text-left px-3 py-1.5 rounded text-sm transition-colors ${
                      !zone
                        ? 'bg-[#00558C] text-white font-semibold'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-700'
                    }`}
                  >
                    All Travel Zones
                  </button>
                  {facets.zones.map((z) => (
                    <button
                      key={z}
                      type="button"
                      onClick={() => updateParams({ zone: zone === z ? null : z })}
                      className={`w-full text-left px-3 py-1.5 rounded text-sm transition-colors ${
                        zone === z
                          ? 'bg-[#00558C] text-white font-semibold'
                          : 'text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-700'
                      }`}
                    >
                      {z}
                    </button>
                  ))}
                </div>
              </div>

              {/* Topics & Tags Facet */}
              <div className="md:col-span-2">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2.5">
                  Topics &amp; Tags
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => updateParams({ tag: null })}
                    className={`px-3 py-1.5 rounded-sm text-xs font-semibold border transition-colors ${
                      !tag
                        ? 'bg-[#00558C] border-[#00558C] text-white'
                        : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:border-[#00558C]'
                    }`}
                  >
                    All Topics
                  </button>
                  {facets.tags.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => updateParams({ tag: tag === t ? null : t })}
                      className={`px-3 py-1.5 rounded-sm text-xs font-semibold border transition-colors ${
                        tag === t
                          ? 'bg-[#00558C] border-[#00558C] text-white'
                          : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:border-[#00558C]'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>

                {/* Sort Selector inside Filter Drawer */}
                <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-700 flex items-center gap-3">
                  <label
                    htmlFor="stories-sort"
                    className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                  >
                    Sort By:
                  </label>
                  <select
                    id="stories-sort"
                    value={sort}
                    onChange={(e) => updateParams({ sort: e.target.value })}
                    className="h-9 px-3 rounded-sm border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-white"
                  >
                    <option value="newest">Newest First</option>
                    <option value="oldest">Oldest First</option>
                    <option value="title_asc">Title (A–Z)</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Active Filter Chips */}
        {(q || zone || tag) && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {q && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm bg-[#00558C]/10 text-[#00558C] dark:text-sky-300 text-xs font-semibold">
                Search: “{q}”
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput('');
                    updateParams({ q: null });
                  }}
                  aria-label="Clear search query"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            )}
            {zone && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm bg-[#00558C]/10 text-[#00558C] dark:text-sky-300 text-xs font-semibold">
                Zone: {zone}
                <button type="button" onClick={() => updateParams({ zone: null })} aria-label="Clear zone filter">
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            )}
            {tag && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm bg-[#00558C]/10 text-[#00558C] dark:text-sky-300 text-xs font-semibold">
                Tag: {tag}
                <button type="button" onClick={() => updateParams({ tag: null })} aria-label="Clear tag filter">
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            )}
          </div>
        )}

        {/* Results Count + Items Per Page Bar (exact match to screenshot) */}
        <div className="mt-7 mb-5 flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm font-bold text-slate-900 dark:text-white">
            {loading ? 'Loading stories...' : `${total} Results`}
          </p>
          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <label htmlFor="stories-per-page" className="font-medium">
              Items Per Page:
            </label>
            <select
              id="stories-per-page"
              value={pageSize}
              onChange={(e) => updateParams({ pageSize: Number(e.target.value) })}
              className="font-bold text-slate-900 dark:text-white bg-transparent border-0 focus:outline-none cursor-pointer pr-1"
            >
              <option value={12}>12</option>
              <option value={24}>24</option>
              <option value={36}>36</option>
            </select>
          </div>
        </div>

        {/* Error / Loading / Empty / 3-Column Official Blog Grid */}
        {error && (
          <div className="p-4 rounded border border-red-200 bg-red-50 text-sm text-red-700 mb-6">{error}</div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="rounded-t-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 overflow-hidden animate-pulse"
              >
                <div className="aspect-[16/10] bg-slate-200 dark:bg-slate-700" />
                <div className="p-5 space-y-3">
                  <div className="h-3 w-20 bg-slate-200 dark:bg-slate-700 rounded" />
                  <div className="h-5 w-4/5 bg-slate-200 dark:bg-slate-700 rounded" />
                  <div className="h-3 w-full bg-slate-200 dark:bg-slate-700 rounded" />
                  <div className="h-3 w-3/4 bg-slate-200 dark:bg-slate-700 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : stories.length === 0 ? (
          <div className="py-16 text-center rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
            <p className="text-base font-semibold text-slate-800 dark:text-white">
              No Sask Stories matched your current filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchInput('');
                setSearchParams(new URLSearchParams());
              }}
              className="mt-4 px-5 py-2 rounded-sm bg-[#00558C] text-white text-sm font-semibold hover:bg-[#004470]"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {stories.map((story) => (
              <article
                key={story.id}
                className="group rounded-t-md border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-[0_2px_10px_rgba(0,0,0,0.05)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.1)] transition-shadow overflow-hidden flex flex-col"
              >
                <Link to={`/blog/${story.slug}`} className="block aspect-[16/10] overflow-hidden bg-slate-100 dark:bg-slate-700">
                  <img
                    src={resolveAssetUrl(story.heroImageUrl || OFFICIAL_BLOG_PAGE.heroImage)}
                    alt={story.heroImageAlt || story.title}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                  />
                </Link>
                <div className="p-5 flex-1 flex flex-col">
                  <time
                    dateTime={story.publishedAt}
                    className="text-[11px] font-medium text-slate-500 dark:text-slate-400"
                  >
                    {formatStoryDate(story.publishedAt)}
                  </time>
                  <h3 className="mt-1.5 text-[16.5px] leading-[1.35] font-bold text-[#1f2937] dark:text-white group-hover:text-[#00558C] dark:group-hover:text-sky-300 transition-colors">
                    <Link to={`/blog/${story.slug}`}>{story.title}</Link>
                  </h3>
                  <p className="mt-2.5 text-[13px] leading-relaxed text-[#4b5563] dark:text-slate-300 line-clamp-3">
                    {story.excerpt}
                  </p>
                  <div className="mt-auto pt-5">
                    <Link
                      to={`/blog/${story.slug}`}
                      className="inline-flex items-center text-[13px] font-bold text-[#00558C] dark:text-sky-400 hover:underline underline-offset-4"
                    >
                      Read Story
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Numbered Pagination Bar matching < 1 2 3 4 5 > */}
        <PaginationBar
          page={page}
          totalPages={totalPages}
          onPageChange={(nextPage) => {
            updateParams({ page: nextPage });
            window.scrollTo({ top: 520, behavior: 'smooth' });
          }}
        />
      </section>
    </div>
  );
};
