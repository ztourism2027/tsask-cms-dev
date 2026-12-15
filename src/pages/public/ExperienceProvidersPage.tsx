import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowRight, Filter, LayoutGrid, MapPin, Phone, Search, Table2, X } from 'lucide-react';
import { SeoHead } from '../../components/public/SeoHead';
import { MediaImage } from '../../components/public/MediaImage';
import { OfficialLilyIcon } from '../../components/layout/OfficialLogos';
import { PaginationBar } from '../../components/public/PaginationBar';
import TsaskDataTable, { type TsaskDataTableColumn } from '../../components/common/TsaskDataTable';
import {
  EXPERIENCE_PROVIDER_CATEGORIES,
  EXPERIENCE_PROVIDER_MAP,
  TRAVEL_ZONES,
  TRAVEL_ZONE_MAP,
} from '../../config/site';
import { fetchPublicListings, type PaginatedResult } from '../../lib/api';
import type { ListingCategory, PublicBusinessListing, TravelZoneSlug } from '../../types/cms';

export function ExperienceProvidersPage({ fixedCategory }: { fixedCategory?: ListingCategory }) {
  const params = useParams<{ category?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();

  const rawCat = (fixedCategory || params.category || '') as ListingCategory;
  const activeCategoryMeta = EXPERIENCE_PROVIDER_MAP[rawCat] || null;

  const zone = (searchParams.get('zone') || '') as TravelZoneSlug | '';
  const q = searchParams.get('q') || '';
  const community = searchParams.get('community') || '';
  const tag = searchParams.get('tag') || '';
  const rawSort = searchParams.get('sort') || 'name_asc';
  const sort: 'name_asc' | 'name_desc' | 'updated_desc' =
    rawSort === 'name_desc' || rawSort === 'updated_desc' ? rawSort : 'name_asc';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);
  const pageSize = [12, 24, 36].includes(Number(searchParams.get('pageSize')))
    ? Number(searchParams.get('pageSize'))
    : 12;

  const [queryInput, setQueryInput] = useState(q);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [facets, setFacets] = useState<{ tags: string[]; amenities: string[]; communities: string[] }>({
    tags: [],
    amenities: [],
    communities: [],
  });
  const [data, setData] = useState<PaginatedResult<PublicBusinessListing>>({
    items: [],
    total: 0,
    page: 1,
    pageSize: 12,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setQueryInput(q);
  }, [q]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchPublicListings({
      category: activeCategoryMeta?.slug || '',
      zone,
      community,
      tag,
      q,
      sort,
      page: viewMode === 'table' ? 1 : page,
      pageSize: viewMode === 'table' ? 250 : pageSize,
    })
      .then((res) => {
        if (!active) return;
        setData(res);
        if (res.facets) setFacets(res.facets);
      })
      .catch(() => {
        if (active) setData({ items: [], total: 0, page: 1, pageSize, totalPages: 1 });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activeCategoryMeta?.slug, zone, community, tag, q, sort, page, pageSize, viewMode]);

  function updateFilter(updates: Record<string, string>) {
    const next = new URLSearchParams(searchParams);
    for (const [k, v] of Object.entries(updates)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    if (!('page' in updates)) next.delete('page');
    setSearchParams(next);
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    updateFilter({ q: queryInput.trim() });
  }

  const pageTitle = activeCategoryMeta ? activeCategoryMeta.label : 'Experience Providers';
  const pageDescription =
    activeCategoryMeta?.description ||
    'Browse Saskatchewan tourism operators, accommodations, attractions, outfitters, campgrounds, golf courses, and dining.';
  const activeFilterCount =
    (zone ? 1 : 0) + (tag ? 1 : 0) + (community ? 1 : 0) + (sort !== 'name_asc' ? 1 : 0);

  return (
    <>
      <SeoHead
        title={`${pageTitle} | Trip Planning`}
        description={pageDescription}
        pathname={activeCategoryMeta ? activeCategoryMeta.route : '/trip-planning'}
      />

      {/* Directory Hero Banner with Official Photography */}
      <section className="relative overflow-hidden border-b border-gray-200 bg-[#003457] text-white dark:border-[#1E3246]">
        <div className="absolute inset-0">
          <MediaImage
            src={activeCategoryMeta?.heroImage || '/official-media/20190601_elkridge_summer_campaign_0595-small.jpg'}
            alt={activeCategoryMeta?.heroAlt || 'Saskatchewan Experience Providers'}
            loading="eager"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/60 to-black/35" />
        </div>
        <div className="relative mx-auto max-w-[1440px] px-4 py-14 lg:px-16">
          <nav aria-label="Breadcrumb" className="text-xs font-medium text-[#A5DCF4]">
            <Link to="/" className="hover:underline">Home</Link>
            <span className="mx-2">/</span>
            <Link to="/trip-planning" className="hover:underline">Trip Planning</Link>
            <span className="mx-2">/</span>
            <span className="text-white">{pageTitle}</span>
          </nav>
          <div className="mt-3 flex items-center gap-3">
            <OfficialLilyIcon className="h-8 w-8 text-white" />
            <h1 className="tsask-heading-1 text-white">{pageTitle}</h1>
          </div>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-white/90 sm:text-lg">
            {pageDescription}
          </p>

          {/* Category Quick Navigation Strip */}
          <div className="mt-6 flex flex-wrap gap-2">
            {EXPERIENCE_PROVIDER_CATEGORIES.map((cat) => {
              const isCurrent = activeCategoryMeta?.slug === cat.slug;
              return (
                <Link
                  key={cat.slug}
                  to={cat.route}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                    isCurrent
                      ? 'bg-white text-[#00558C] dark:bg-[#41B6E6] dark:text-slate-950'
                      : 'border border-white/30 bg-black/30 text-white hover:bg-white/20'
                  }`}
                >
                  {cat.label}
                </Link>
              );
            })}
            <Link
              to="/trip-planning/experience-providers/events"
              className="rounded-md border border-white/30 bg-black/30 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20"
            >
              Events
            </Link>
          </div>
        </div>
      </section>

      {/* Listings Search, Faceted Filters Drawer, Results Header & Numbered Pagination */}
      <section className="py-10 bg-white dark:bg-[#081018]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Official Search + Solid #00558C Filters Button */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <form onSubmit={handleSearchSubmit} className="relative w-full sm:max-w-[380px]">
              <label htmlFor="operator-search" className="sr-only">
                Search {pageTitle}
              </label>
              <input
                id="operator-search"
                type="search"
                value={queryInput}
                onChange={(e) => setQueryInput(e.target.value)}
                placeholder={`Search ${pageTitle.toLowerCase()}, communities, tags...`}
                className="w-full h-10 pl-3.5 pr-10 rounded-sm border border-slate-300 dark:border-[#273E54] bg-white dark:bg-[#0D1824] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#00558C] focus:ring-1 focus:ring-[#00558C]"
              />
              <button
                type="submit"
                aria-label="Search operator listings"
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

          {/* Faceted Filters Drawer (Travel Zones, Operator Tags/Subcategories, Amenities, Community, Sort) */}
          {filtersOpen && (
            <div className="mt-5 p-6 rounded-md border border-slate-200 dark:border-[#1E3246] bg-[#F5F7FA] dark:bg-[#0D1824] space-y-6">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-[#1E3246] pb-3">
                <h2 className="text-sm font-bold uppercase tracking-wider text-[#003457] dark:text-white">
                  Filter Operator Listings
                </h2>
                {(q || zone || tag || community || sort !== 'name_asc') && (
                  <button
                    type="button"
                    onClick={() => {
                      setQueryInput('');
                      setSearchParams({});
                    }}
                    className="text-xs font-semibold text-[#00558C] dark:text-[#41B6E6] hover:underline"
                  >
                    Clear All Filters
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Travel Zone & Community & Sort */}
                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="zone-filter"
                      className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5"
                    >
                      Travel Zone
                    </label>
                    <select
                      id="zone-filter"
                      value={zone}
                      onChange={(e) => updateFilter({ zone: e.target.value })}
                      className="w-full h-9 rounded-sm border border-slate-300 bg-white px-3 text-sm text-slate-900 dark:border-[#273E54] dark:bg-[#132232] dark:text-white"
                    >
                      <option value="">All Travel Zones</option>
                      {TRAVEL_ZONES.map((z) => (
                        <option key={z.slug} value={z.slug}>
                          {z.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {facets.communities.length > 0 && (
                    <div>
                      <label
                        htmlFor="community-filter"
                        className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5"
                      >
                        Community
                      </label>
                      <select
                        id="community-filter"
                        value={community}
                        onChange={(e) => updateFilter({ community: e.target.value })}
                        className="w-full h-9 rounded-sm border border-slate-300 bg-white px-3 text-sm text-slate-900 dark:border-[#273E54] dark:bg-[#132232] dark:text-white"
                      >
                        <option value="">All Communities</option>
                        {facets.communities.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="listings-sort"
                      className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5"
                    >
                      Sort By
                    </label>
                    <select
                      id="listings-sort"
                      value={sort}
                      onChange={(e) => updateFilter({ sort: e.target.value === 'name_asc' ? '' : e.target.value })}
                      className="w-full h-9 rounded-sm border border-slate-300 bg-white px-3 text-sm text-slate-900 dark:border-[#273E54] dark:bg-[#132232] dark:text-white"
                    >
                      <option value="name_asc">Name: A–Z</option>
                      <option value="name_desc">Name: Z–A</option>
                      <option value="updated_desc">Recently Updated</option>
                    </select>
                  </div>
                </div>

                {/* Operator Tags & Subcategories */}
                <div className="md:col-span-2 space-y-4">
                  {facets.tags.length > 0 && (
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                        Operator Categories &amp; Tags
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => updateFilter({ tag: '' })}
                          className={`px-3 py-1 rounded-sm text-xs font-semibold border transition-colors ${
                            !tag
                              ? 'bg-[#00558C] border-[#00558C] text-white'
                              : 'bg-white dark:bg-[#132232] border-slate-300 dark:border-[#273E54] text-slate-700 dark:text-slate-200 hover:border-[#00558C]'
                          }`}
                        >
                          All Tags
                        </button>
                        {facets.tags.map((t) => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => updateFilter({ tag: tag === t ? '' : t })}
                            className={`px-3 py-1 rounded-sm text-xs font-semibold border transition-colors ${
                              tag === t
                                ? 'bg-[#00558C] border-[#00558C] text-white'
                                : 'bg-white dark:bg-[#132232] border-slate-300 dark:border-[#273E54] text-slate-700 dark:text-slate-200 hover:border-[#00558C]'
                            }`}
                          >
                            {t}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {facets.amenities.length > 0 && (
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                        Amenities &amp; Features
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {facets.amenities.map((a) => (
                          <button
                            key={a}
                            type="button"
                            onClick={() => updateFilter({ tag: tag === a ? '' : a })}
                            className={`px-2.5 py-1 rounded-sm text-[11px] font-semibold border transition-colors ${
                              tag === a
                                ? 'bg-[#00558C] border-[#00558C] text-white'
                                : 'bg-white dark:bg-[#132232] border-slate-200 dark:border-[#273E54] text-slate-600 dark:text-slate-300 hover:border-[#00558C]'
                            }`}
                          >
                            {a}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Active Filter Pills */}
          {(q || zone || tag || community) && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {q && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm bg-[#00558C]/10 text-[#00558C] dark:text-[#41B6E6] text-xs font-semibold">
                  Search: “{q}”
                  <button
                    type="button"
                    onClick={() => {
                      setQueryInput('');
                      updateFilter({ q: '' });
                    }}
                    aria-label="Remove search filter"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              )}
              {zone && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm bg-[#00558C]/10 text-[#00558C] dark:text-[#41B6E6] text-xs font-semibold">
                  Zone: {TRAVEL_ZONE_MAP[zone]?.name || zone}
                  <button type="button" onClick={() => updateFilter({ zone: '' })} aria-label="Remove zone filter">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              )}
              {community && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm bg-[#00558C]/10 text-[#00558C] dark:text-[#41B6E6] text-xs font-semibold">
                  Community: {community}
                  <button type="button" onClick={() => updateFilter({ community: '' })} aria-label="Remove community filter">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              )}
              {tag && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm bg-[#00558C]/10 text-[#00558C] dark:text-[#41B6E6] text-xs font-semibold">
                  Tag: {tag}
                  <button type="button" onClick={() => updateFilter({ tag: '' })} aria-label="Remove tag filter">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              )}
            </div>
          )}

          {/* Results Count + Card/DataTable View Switcher + Items Per Page Bar */}
          <div className="mt-7 mb-5 flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm font-bold text-slate-900 dark:text-white">
              {loading ? 'Loading operator listings...' : `${data.total} Results`}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex rounded-lg border border-slate-300 bg-slate-100 p-0.5 dark:border-[#273E54] dark:bg-[#0D1824]">
                <button
                  type="button"
                  onClick={() => setViewMode('cards')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                    viewMode === 'cards'
                      ? 'bg-white text-[#00558C] shadow-xs dark:bg-[#132232] dark:text-[#41B6E6]'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>Card View</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                    viewMode === 'table'
                      ? 'bg-[#046A38] text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Table2 className="w-3.5 h-3.5" />
                  <span>DataTable &amp; Export</span>
                </button>
              </div>

              {viewMode === 'cards' && (
                <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                  <label htmlFor="listings-per-page" className="font-medium">
                    Items Per Page:
                  </label>
                  <select
                    id="listings-per-page"
                    value={pageSize}
                    onChange={(e) => updateFilter({ pageSize: e.target.value })}
                    className="font-bold text-slate-900 dark:text-white bg-transparent border-0 focus:outline-none cursor-pointer pr-1"
                  >
                    <option value={12}>12</option>
                    <option value={24}>24</option>
                    <option value={36}>36</option>
                  </select>
                </div>
              )}
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="h-80 animate-pulse rounded-md bg-slate-100 dark:bg-[#0D1824]" />
              ))}
            </div>
          ) : viewMode === 'table' ? (
            <TsaskDataTable<PublicBusinessListing>
              title={`${pageTitle} — Interactive Directory`}
              subtitle={`Search across all ${data.items.length} active Saskatchewan operator listings, sort columns, View All, or export CSV / Tourism Saskatchewan PDF Report.`}
              searchLabel="SEARCH ALL OPERATOR FIELDS"
              searchPlaceholder="Business name, community, travel zone, category, phone, amenities..."
              rows={data.items}
              rowKey={(item) => item.id}
              defaultSortKey="name"
              defaultSortDir="asc"
              defaultPageSize={10}
              columns={
                [
                  {
                    key: 'name',
                    header: 'Operator / Business',
                    getTextValue: (item) => item.name,
                    render: (item) => (
                      <div>
                        <Link
                          to={`/listings/${item.slug}`}
                          className="font-bold text-[#00558C] hover:underline"
                        >
                          {item.name}
                        </Link>
                        {item.subcategories.length > 0 && (
                          <div className="mt-1 flex flex-wrap gap-1">
                            {item.subcategories.slice(0, 2).map((s) => (
                              <span key={s} className="px-1.5 py-0.5 text-[10px] font-semibold bg-slate-100 text-slate-600 rounded">
                                {s}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    ),
                  },
                  {
                    key: 'listingType',
                    header: 'Category',
                    getTextValue: (item) => EXPERIENCE_PROVIDER_MAP[item.listingType]?.label || item.listingType,
                  },
                  {
                    key: 'community',
                    header: 'Community',
                    getTextValue: (item) => item.community || 'Saskatchewan',
                  },
                  {
                    key: 'travelZone',
                    header: 'Travel Zone',
                    getTextValue: (item) => TRAVEL_ZONE_MAP[item.travelZone]?.name || item.travelZone,
                  },
                  {
                    key: 'phone',
                    header: 'Phone / Contact',
                    getTextValue: (item) => item.phone || item.email || 'Online',
                  },
                  {
                    key: 'shortDescription',
                    header: 'Summary',
                    getTextValue: (item) => item.shortDescription || '',
                    render: (item) => <p className="text-xs text-slate-600 line-clamp-2 max-w-xs">{item.shortDescription}</p>,
                  },
                  {
                    key: 'view',
                    header: 'Details',
                    sortable: false,
                    excludeFromExport: true,
                    align: 'right',
                    getTextValue: () => '',
                    render: (item) => (
                      <Link
                        to={`/listings/${item.slug}`}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#00558C] hover:underline whitespace-nowrap"
                      >
                        View <ArrowRight className="w-3 h-3" />
                      </Link>
                    ),
                  },
                ] as TsaskDataTableColumn<PublicBusinessListing>[]
              }
              exportConfig={{
                filenameBase: `tourism-saskatchewan-${activeCategoryMeta?.slug || 'experience-providers'}`,
                reportSubtitle: `${pageTitle.toUpperCase()} DIRECTORY — PUBLIC VISITOR REPORT`,
                refPrefix: 'TS-DIR',
                statusLabel: 'Published Active',
                generatedBy: 'Tourism Saskatchewan Public Directory',
                department: 'Visitor Services & Experience Providers',
                filterSummary: [
                  activeCategoryMeta?.label || 'All Categories',
                  zone ? TRAVEL_ZONE_MAP[zone]?.name : '',
                  community ? `Community: ${community}` : '',
                  tag ? `Tag: ${tag}` : '',
                ]
                  .filter(Boolean)
                  .join(' · '),
              }}
            />
          ) : data.items.length === 0 ? (
            <div className="rounded-md border border-slate-200 bg-slate-50 p-10 text-center dark:border-[#1E3246] dark:bg-[#0D1824]">
              <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
                No operator listings matched your filters
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                Try clearing your search, tag, or selecting another Saskatchewan Travel Zone.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQueryInput('');
                  setSearchParams({});
                }}
                className="mt-4 px-5 py-2 rounded-sm bg-[#00558C] text-white text-sm font-semibold hover:bg-[#004470]"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {data.items.map((item) => {
                const zoneMeta = TRAVEL_ZONE_MAP[item.travelZone];
                const catMeta = EXPERIENCE_PROVIDER_MAP[item.listingType];
                return (
                  <article
                    key={item.id}
                    className="group flex flex-col overflow-hidden rounded-t-md border border-slate-200 bg-white shadow-[0_2px_10px_rgba(0,0,0,0.05)] transition-all hover:border-[#00558C]/50 hover:shadow-lg dark:border-[#1E3246] dark:bg-[#0D1824]"
                  >
                    <Link
                      to={`/listings/${item.slug}`}
                      className="block aspect-[16/10] overflow-hidden bg-slate-100 dark:bg-[#132232]"
                    >
                      <MediaImage
                        src={item.primaryImageUrl}
                        alt={item.primaryImageAlt || item.name}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </Link>
                    <div className="flex flex-1 flex-col p-5">
                      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#00558C] dark:text-[#41B6E6]">
                        {catMeta?.label || item.listingType} &middot; {zoneMeta?.name || item.travelZone}
                      </p>
                      <h2 className="mt-1.5 font-display text-lg font-bold text-slate-900 group-hover:text-[#00558C] dark:text-white dark:group-hover:text-[#41B6E6]">
                        <Link to={`/listings/${item.slug}`}>{item.name}</Link>
                      </h2>
                      <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                        <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{item.community || item.address || 'Saskatchewan'}</span>
                      </p>

                      {item.subcategories.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {item.subcategories.slice(0, 3).map((sub) => (
                            <button
                              key={sub}
                              type="button"
                              onClick={() => updateFilter({ tag: sub })}
                              className="rounded-sm bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:text-slate-300 hover:bg-[#00558C] hover:text-white transition-colors"
                            >
                              {sub}
                            </button>
                          ))}
                        </div>
                      )}

                      <p className="mt-3 line-clamp-3 flex-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                        {item.shortDescription}
                      </p>
                      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs dark:border-[#1E3246]">
                        <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                          <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{item.phone || 'Contact online'}</span>
                        </span>
                        <Link
                          to={`/listings/${item.slug}`}
                          className="inline-flex items-center gap-1 font-bold text-[#00558C] hover:underline dark:text-[#41B6E6]"
                        >
                          <span>View Listing</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Official Numbered Pagination (Card View only — DataTable handles its own pagination & View All) */}
          {viewMode === 'cards' && (
            <PaginationBar
              page={data.page}
              totalPages={data.totalPages}
              onPageChange={(nextPage) => {
                updateFilter({ page: String(nextPage) });
                window.scrollTo({ top: 380, behavior: 'smooth' });
              }}
            />
          )}
        </div>
      </section>
    </>
  );
}
