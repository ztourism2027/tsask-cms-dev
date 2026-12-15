import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Calendar, LayoutGrid, Search, SlidersHorizontal, Table2, Tag, X } from 'lucide-react';
import { SeoHead } from '../../components/public/SeoHead';
import { MediaImage } from '../../components/public/MediaImage';
import { OfficialLilyIcon } from '../../components/layout/OfficialLogos';
import { PaginationBar } from '../../components/public/PaginationBar';
import TsaskDataTable, { type TsaskDataTableColumn } from '../../components/common/TsaskDataTable';
import { OFFICIAL_OFFERS_HERO } from '../../data/officialPagesData';
import { formatIsoDate, TRAVEL_ZONES, TRAVEL_ZONE_MAP } from '../../config/site';
import { fetchPublicOffers, type PaginatedResult } from '../../lib/api';
import type { PublicTravelOffer, TravelZoneSlug } from '../../types/cms';

export function OffersDirectoryPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const zone = (searchParams.get('zone') || '') as TravelZoneSlug | '';
  const category = searchParams.get('category') || '';
  const q = searchParams.get('q') || '';
  const rawSort = searchParams.get('sort') || 'expiring_soon';
  const sort: 'expiring_soon' | 'title_asc' | 'newest' =
    rawSort === 'title_asc' || rawSort === 'newest' ? rawSort : 'expiring_soon';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);
  const pageSize = [12, 24, 36].includes(Number(searchParams.get('pageSize')))
    ? Number(searchParams.get('pageSize'))
    : 12;

  const [queryInput, setQueryInput] = useState(q);
  const [filtersOpen, setFiltersOpen] = useState(Boolean(zone || category));
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [offerCategories, setOfferCategories] = useState<string[]>([]);
  const [data, setData] = useState<PaginatedResult<PublicTravelOffer>>({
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
    fetchPublicOffers({
      zone,
      category,
      q,
      sort,
      page: viewMode === 'table' ? 1 : page,
      pageSize: viewMode === 'table' ? 250 : pageSize,
    })
      .then((res) => {
        if (!active) return;
        setData(res);
        if (res.facets?.categories) setOfferCategories(res.facets.categories);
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
  }, [zone, category, q, sort, page, pageSize, viewMode]);

  function updateFilter(updates: Record<string, string>) {
    const next = new URLSearchParams(searchParams);
    for (const [k, v] of Object.entries(updates)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    if (!('page' in updates)) next.delete('page');
    setSearchParams(next);
  }

  function clearAllFilters() {
    setQueryInput('');
    setSearchParams(new URLSearchParams());
  }

  const activeFilterCount = (zone ? 1 : 0) + (category ? 1 : 0) + (q ? 1 : 0);

  return (
    <>
      <SeoHead
        title="Travel Offers | Trip Planning"
        description="Explore current Saskatchewan travel offers, getaway packages, guided birding and wildlife tours, hotel staycations, and seasonal promotions."
        pathname="/trip-planning/travel-offers"
      />

      {/* Official Full-Bleed Hero Banner */}
      <section className="relative overflow-hidden border-b border-gray-200 bg-[#003457] text-white dark:border-[#1E3246]">
        <div className="absolute inset-0">
          <MediaImage
            src={OFFICIAL_OFFERS_HERO.image}
            alt={OFFICIAL_OFFERS_HERO.alt}
            loading="eager"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/50 to-black/30" />
        </div>
        <div className="relative mx-auto max-w-[1440px] px-4 py-16 lg:px-16 lg:py-20">
          <nav aria-label="Breadcrumb" className="text-xs font-medium text-[#A5DCF4]">
            <Link to="/" className="hover:underline">Home</Link>
            <span className="mx-2">/</span>
            <Link to="/trip-planning" className="hover:underline">Trip Planning</Link>
            <span className="mx-2">/</span>
            <span className="text-white">{OFFICIAL_OFFERS_HERO.heading}</span>
          </nav>
          <div className="mt-4 flex items-center gap-3">
            <OfficialLilyIcon className="h-8 w-8 text-white" />
            <h1 className="tsask-heading-1 text-white">
              {OFFICIAL_OFFERS_HERO.heading}
            </h1>
          </div>
          <p className="mt-3 max-w-2xl text-base text-white/90 sm:text-lg">
            Discover seasonal packages, hotel getaways, guided wildlife and birding expeditions, culinary tours, and
            exclusive promotions from Saskatchewan tourism operators.
          </p>
        </div>
      </section>

      {/* Official Coveo-Style Search & Filter Bar */}
      <section className="border-b border-slate-200 bg-white py-6 dark:border-[#1E3246] dark:bg-[#0A131C]">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                updateFilter({ q: queryInput.trim() });
              }}
              className="relative flex-1 max-w-lg"
            >
              <input
                type="search"
                value={queryInput}
                onChange={(e) => setQueryInput(e.target.value)}
                placeholder="Search travel offers, packages, operators..."
                aria-label="Search travel offers"
                className="w-full rounded-sm border border-slate-300 bg-white py-2.5 pl-3.5 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#00558C] focus:outline-none dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
              />
              <button
                type="submit"
                aria-label="Run offer search"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-slate-600 hover:text-[#00558C] dark:text-slate-300"
              >
                <Search className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                aria-label="Sort travel offers"
                value={sort}
                onChange={(e) => updateFilter({ sort: e.target.value === 'expiring_soon' ? '' : e.target.value })}
                className="rounded-sm border border-slate-300 bg-white px-3 py-2.5 text-xs font-semibold text-slate-800 dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
              >
                <option value="expiring_soon">Relevancy / Ending Soonest</option>
                <option value="title_asc">Title: A–Z</option>
                <option value="newest">Recently Added</option>
              </select>

              <button
                type="button"
                onClick={() => setFiltersOpen((v) => !v)}
                aria-expanded={filtersOpen}
                className="inline-flex items-center gap-2 rounded-sm bg-[#00558C] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#004878] dark:bg-[#41B6E6] dark:text-slate-950"
              >
                <span>Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {filtersOpen && (
            <div className="mt-4 rounded-md border border-slate-200 bg-[#F8F9FA] p-4 space-y-4 dark:border-[#1E3246] dark:bg-[#0D1824]">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
                <div className="md:col-span-4">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                    Travel Zone
                  </label>
                  <select
                    aria-label="Filter travel offers by Travel Zone"
                    value={zone}
                    onChange={(e) => updateFilter({ zone: e.target.value })}
                    className="w-full rounded-sm border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-[#273E54] dark:bg-[#0B1117] dark:text-white"
                  >
                    <option value="">All Travel Zones</option>
                    {TRAVEL_ZONES.map((z) => (
                      <option key={z.slug} value={z.slug}>
                        {z.name}
                      </option>
                    ))}
                  </select>
                </div>

                {offerCategories.length > 0 && (
                  <div className="md:col-span-8">
                    <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                      Offer Categories
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => updateFilter({ category: '' })}
                        className={`rounded-sm px-2.5 py-1 text-xs font-semibold border transition-colors ${
                          !category
                            ? 'bg-[#00558C] border-[#00558C] text-white'
                            : 'bg-white border-slate-300 text-slate-700 hover:border-[#00558C] dark:bg-[#0B1117] dark:border-[#273E54] dark:text-slate-200'
                        }`}
                      >
                        All Categories
                      </button>
                      {offerCategories.map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => updateFilter({ category: category === cat ? '' : cat })}
                          className={`rounded-sm px-2.5 py-1 text-xs font-semibold border transition-colors ${
                            category === cat
                              ? 'bg-[#00558C] border-[#00558C] text-white'
                              : 'bg-white border-slate-300 text-slate-700 hover:border-[#00558C] dark:bg-[#0B1117] dark:border-[#273E54] dark:text-slate-200'
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {activeFilterCount > 0 && (
                <div className="flex items-center justify-end border-t border-slate-200 pt-3 dark:border-[#1E3246]">
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#00558C] hover:underline dark:text-[#41B6E6]"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Clear all filters</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Quick Category Bar when drawer closed */}
          {!filtersOpen && offerCategories.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => updateFilter({ category: '' })}
                className={`rounded-sm px-3 py-1 text-xs font-semibold border transition-colors ${
                  !category
                    ? 'bg-[#00558C] border-[#00558C] text-white'
                    : 'bg-white border-slate-300 text-slate-700 hover:border-[#00558C] dark:bg-[#0D1824] dark:border-[#273E54] dark:text-slate-200'
                }`}
              >
                All Travel Offers
              </button>
              {offerCategories.slice(0, 8).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => updateFilter({ category: category === cat ? '' : cat })}
                  className={`rounded-sm px-3 py-1 text-xs font-semibold border transition-colors ${
                    category === cat
                      ? 'bg-[#00558C] border-[#00558C] text-white'
                      : 'bg-white border-slate-300 text-slate-700 hover:border-[#00558C] dark:bg-[#0D1824] dark:border-[#273E54] dark:text-slate-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
              {offerCategories.length > 8 && (
                <button
                  type="button"
                  onClick={() => setFiltersOpen(true)}
                  className="px-2 py-1 text-xs font-semibold text-[#00558C] hover:underline dark:text-[#41B6E6]"
                >
                  +{offerCategories.length - 8} more
                </button>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Results Grid */}
      <section className="py-10 bg-white dark:bg-[#081018]">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm font-bold text-slate-900 dark:text-white">
              {loading ? 'Loading active offers...' : `${data.total} Results`}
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
                  <label htmlFor="offers-per-page" className="font-medium">
                    Items Per Page:
                  </label>
                  <select
                    id="offers-per-page"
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
            <TsaskDataTable<PublicTravelOffer>
              title="Saskatchewan Travel Offers — Interactive Directory"
              subtitle={`Search across ${data.items.length} active Travel Offers, sort by expiry date or operator, View All, or export CSV / Tourism Saskatchewan PDF Report.`}
              searchLabel="SEARCH ALL TRAVEL OFFER FIELDS"
              searchPlaceholder="Offer title, operator name, category, travel zone, rate/savings, valid dates..."
              rows={data.items}
              rowKey={(off) => off.id}
              defaultSortKey="validUntil"
              defaultSortDir="asc"
              defaultPageSize={10}
              columns={
                [
                  {
                    key: 'title',
                    header: 'Travel Offer',
                    getTextValue: (off) => off.title,
                    render: (off) => (
                      <div>
                        <Link to={`/travel-offers/${off.slug}`} className="font-bold text-[#00558C] hover:underline">
                          {off.title}
                        </Link>
                        <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{off.shortDescription}</p>
                      </div>
                    ),
                  },
                  {
                    key: 'operatorName',
                    header: 'Operator',
                    getTextValue: (off) => off.operatorName || '—',
                  },
                  {
                    key: 'offerCategory',
                    header: 'Category',
                    getTextValue: (off) => off.offerCategory,
                  },
                  {
                    key: 'priceOrSavings',
                    header: 'Rate / Savings',
                    getTextValue: (off) => off.priceOrSavings || 'Special Offer',
                    render: (off) => (
                      <span className="font-bold text-[#996017] text-xs">{off.priceOrSavings || 'Special Offer'}</span>
                    ),
                  },
                  {
                    key: 'travelZone',
                    header: 'Travel Zone',
                    getTextValue: (off) => TRAVEL_ZONE_MAP[off.travelZone]?.name || off.travelZone,
                  },
                  {
                    key: 'validUntil',
                    header: 'Valid Until',
                    getTextValue: (off) => formatIsoDate(off.validUntil),
                    getSortValue: (off) => off.validUntil,
                  },
                  {
                    key: 'details',
                    header: 'Offer',
                    sortable: false,
                    excludeFromExport: true,
                    align: 'right',
                    getTextValue: () => '',
                    render: (off) => (
                      <Link
                        to={`/travel-offers/${off.slug}`}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#00558C] hover:underline whitespace-nowrap"
                      >
                        View <ArrowRight className="w-3 h-3" />
                      </Link>
                    ),
                  },
                ] as TsaskDataTableColumn<PublicTravelOffer>[]
              }
              exportConfig={{
                filenameBase: 'tourism-saskatchewan-travel-offers-public',
                reportSubtitle: 'ACTIVE TRAVEL OFFERS DIRECTORY — PUBLIC VISITOR REPORT',
                refPrefix: 'TS-OFF',
                statusLabel: 'Active Non-Expired Offers',
                generatedBy: 'Tourism Saskatchewan Public Directory',
                department: 'Travel Offers & Seasonal Packages',
                filterSummary: [zone ? TRAVEL_ZONE_MAP[zone]?.name : 'All Zones', category || 'All Categories'].join(' · '),
              }}
            />
          ) : data.items.length === 0 ? (
            <div className="rounded-md border border-slate-200 bg-slate-50 p-10 text-center dark:border-[#1E3246] dark:bg-[#0D1824]">
              <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
                No active travel offers match your selection
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                Try clearing filters or browse Saskatchewan accommodations and experience providers.
              </p>
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="mt-4 rounded-sm bg-[#00558C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#004878]"
                >
                  Reset Filters
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {data.items.map((off) => (
                <Link
                  key={off.id}
                  to={`/travel-offers/${off.slug}`}
                  className="group flex flex-col overflow-hidden rounded-t-md border border-slate-200 bg-white shadow-[0_2px_10px_rgba(0,0,0,0.05)] transition-all hover:border-[#00558C]/50 hover:shadow-lg dark:border-[#1E3246] dark:bg-[#0D1824]"
                >
                  <div className="relative aspect-[16/10] overflow-hidden bg-slate-100 dark:bg-[#132232]">
                    <MediaImage
                      src={off.promoImageUrl}
                      alt={off.promoImageAlt || off.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <span className="absolute bottom-2.5 left-2.5 rounded-sm bg-[#00558C]/95 px-2.5 py-1 text-[11px] font-bold text-white shadow">
                      {off.priceOrSavings || 'Special Offer'}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="inline-flex items-center gap-1 font-bold uppercase tracking-[0.08em] text-[#996017] dark:text-amber-300 truncate">
                        <Tag className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span className="truncate">{off.offerCategory}</span>
                      </span>
                      <span className="shrink-0 text-slate-500 dark:text-slate-400">
                        {TRAVEL_ZONE_MAP[off.travelZone]?.name || off.travelZone}
                      </span>
                    </div>
                    <h2 className="mt-2 font-display text-[17px] font-bold leading-snug text-slate-900 group-hover:text-[#00558C] dark:text-white dark:group-hover:text-[#41B6E6]">
                      {off.title}
                    </h2>
                    <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                      {off.operatorName}
                    </p>
                    <p className="mt-2.5 line-clamp-3 flex-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                      {off.shortDescription}
                    </p>
                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs dark:border-[#1E3246]">
                      <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                        <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Valid until {formatIsoDate(off.validUntil)}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 font-bold text-[#00558C] dark:text-[#41B6E6]">
                        <span>View Offer</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}

          {viewMode === 'cards' && (
            <PaginationBar
              page={data.page}
              totalPages={data.totalPages}
              onPageChange={(nextPage) => {
                updateFilter({ page: String(nextPage) });
                window.scrollTo({ top: 360, behavior: 'smooth' });
              }}
            />
          )}

          <div className="mt-14 rounded-2xl border border-slate-200 bg-[#F5F7FA] p-6 sm:p-8 dark:border-[#1E3246] dark:bg-[#0D1824]">
            <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#00558C] dark:text-[#41B6E6]">
                  Trip Planning &amp; Operator Support
                </p>
                <h2 className="mt-1 font-display text-2xl font-semibold text-slate-900 dark:text-white">
                  Build your complete Saskatchewan itinerary
                </h2>
                <p className="mt-1.5 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
                  Combine active seasonal travel offers with verified accommodations, guided outdoor adventures, and
                  regional park stays across all four Saskatchewan Travel Zones. Saskatchewan operators can also submit
                  new offers or update listing details directly.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link
                  to="/trip-planning/experience-providers/accommodations"
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#00558C] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#004878] dark:bg-[#41B6E6] dark:text-slate-950"
                >
                  <span>View Accommodations</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/operator-submission"
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#046A38] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#03542C]"
                >
                  <span>Submit a Travel Offer</span>
                </Link>
                <Link
                  to="/contact-us"
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:border-[#00558C] hover:text-[#00558C] dark:border-[#273E54] dark:bg-[#132232] dark:text-slate-100"
                >
                  <span>Contact Us</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
