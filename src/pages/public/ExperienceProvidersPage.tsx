import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { LayoutGrid, MapPin, Search, Table as TableIcon } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import {
  EXPERIENCE_PROVIDER_CATEGORIES,
  getListingCategoryLabel,
  getTravelZoneName,
  TRAVEL_ZONES,
} from '../../config/site';
import { SeoHead } from '../../components/public/SeoHead';
import { MediaImage } from '../../components/public/MediaImage';
import { PaginationBar } from '../../components/public/PaginationBar';
import { TsaskDataTable, type TsaskColumn } from '../../components/common/TsaskDataTable';
import type { BusinessListing } from '../../types/cms';

export function ExperienceProvidersPage() {
  const { category = 'accommodations' } = useParams<{ category: string }>();
  const categoryInfo = EXPERIENCE_PROVIDER_CATEGORIES.find((c) => c.slug === category);
  const categoryLabel = categoryInfo?.label || getListingCategoryLabel(category);

  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [items, setItems] = useState<BusinessListing[]>([]);
  const [allTableItems, setAllTableItems] = useState<BusinessListing[]>([]);
  const [communities, setCommunities] = useState<string[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [q, setQ] = useState('');
  const [zone, setZone] = useState('');
  const [community, setCommunity] = useState('');
  const [tag, setTag] = useState('');
  const [sort, setSort] = useState('name_asc');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setPage(1);
    setCommunity('');
    setTag('');
  }, [category]);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({
      category,
      sort,
      page: viewMode === 'table' ? '1' : String(page),
      pageSize: viewMode === 'table' ? '250' : '12',
    });
    if (q.trim()) params.set('q', q.trim());
    if (zone) params.set('zone', zone);
    if (community) params.set('community', community);
    if (tag) params.set('tag', tag);

    apiFetch<{
      items: BusinessListing[];
      total: number;
      totalPages: number;
      facets: { communities: string[]; tags: string[]; amenities: string[] };
    }>(`/api/public/listings?${params.toString()}`)
      .then((res) => {
        if (viewMode === 'table') {
          setAllTableItems(res.items || []);
        } else {
          setItems(res.items || []);
        }
        setTotal(res.total || 0);
        setTotalPages(res.totalPages || 1);
        if (res.facets) {
          setCommunities(res.facets.communities || []);
          setTags([...(res.facets.tags || []), ...(res.facets.amenities || [])].slice(0, 30));
        }
      })
      .finally(() => setLoading(false));
  }, [category, zone, community, tag, q, sort, page, viewMode]);

  const columns: TsaskColumn<BusinessListing>[] = [
    {
      key: 'name',
      header: 'Operator Name',
      accessor: (r) => r.name,
      render: (r) => (
        <Link to={`/listings/${r.slug}`} className="font-bold text-[#00558C] hover:underline dark:text-[#41B6E6]">
          {r.name}
        </Link>
      ),
    },
    { key: 'community', header: 'Community', accessor: (r) => r.community || '—' },
    { key: 'zone', header: 'Travel Zone', accessor: (r) => getTravelZoneName(r.travelZone) },
    { key: 'season', header: 'Season', accessor: (r) => r.seasonalAvailability || 'Year-round' },
    { key: 'phone', header: 'Phone', accessor: (r) => r.phone || '—' },
  ];

  return (
    <div className="bg-white dark:bg-[#081018]">
      <SeoHead
        title={`${categoryLabel} Directory`}
        description={categoryInfo?.description || `Browse verified ${categoryLabel} across Saskatchewan.`}
        canonicalPath={`/trip-planning/experience-providers/${category}`}
      />

      <section className="relative overflow-hidden bg-[#003457] py-14 text-white">
        {categoryInfo?.imageUrl && (
          <MediaImage
            src={categoryInfo.imageUrl}
            alt={categoryLabel}
            className="absolute inset-0 h-full w-full object-cover opacity-35"
          />
        )}
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6">
          <p className="text-xs font-bold uppercase tracking-widest text-[#A5DCF4]">Experience Providers</p>
          <h1 className="mt-1 text-3xl font-extrabold sm:text-5xl">{categoryLabel}</h1>
          <p className="mt-2 max-w-2xl text-sm text-sky-100">{categoryInfo?.description}</p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {/* Category Switcher */}
        <div className="mb-6 flex flex-wrap gap-1.5">
          {EXPERIENCE_PROVIDER_CATEGORIES.map((c) => (
            <Link
              key={c.slug}
              to={`/trip-planning/experience-providers/${c.slug}`}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                c.slug === category
                  ? 'bg-[#00558C] text-white dark:bg-[#41B6E6] dark:text-[#081018]'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#132232] dark:text-slate-200'
              }`}
            >
              {c.label}
            </Link>
          ))}
        </div>

        {/* Filters & View Mode */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F8F9FA] p-4 dark:border-[#273E54] dark:bg-[#132232]">
          <div className="grid flex-1 grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setPage(1);
                }}
                placeholder="Search listings..."
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
              />
            </div>

            <select
              value={zone}
              onChange={(e) => {
                setZone(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
            >
              <option value="">All Travel Zones</option>
              {TRAVEL_ZONES.map((z) => (
                <option key={z.slug} value={z.slug}>
                  {z.name}
                </option>
              ))}
            </select>

            <select
              value={community}
              onChange={(e) => {
                setCommunity(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
            >
              <option value="">All Communities</option>
              {communities.map((cm) => (
                <option key={cm} value={cm}>
                  {cm}
                </option>
              ))}
            </select>

            <select
              value={tag}
              onChange={(e) => {
                setTag(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
            >
              <option value="">All Tags / Amenities</option>
              {tags.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
            >
              <option value="name_asc">Name A–Z</option>
              <option value="name_desc">Name Z–A</option>
              <option value="updated_desc">Recently Updated</option>
            </select>
          </div>

          <div className="flex items-center gap-1 rounded-lg border border-slate-300 bg-white p-1 dark:border-[#273E54] dark:bg-[#0D1824]">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-bold ${
                viewMode === 'grid'
                  ? 'bg-[#00558C] text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Cards
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-bold ${
                viewMode === 'table'
                  ? 'bg-[#00558C] text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <TableIcon className="h-3.5 w-3.5" />
              Table
            </button>
          </div>
        </div>

        <p className="mt-4 text-xs font-semibold text-slate-500 dark:text-slate-400">
          {total} {total === 1 ? 'listing' : 'listings'} found
        </p>

        {loading ? (
          <div className="py-16 text-center text-sm text-slate-500">Loading directory...</div>
        ) : viewMode === 'table' ? (
          <div className="mt-5">
            <TsaskDataTable
              data={allTableItems}
              columns={columns}
              rowKey={(r) => r.id}
              exportFilename={`tsask-${category}-directory`}
              reportMeta={{
                title: `${categoryLabel} Directory`,
                subtitle: zone ? getTravelZoneName(zone) : 'All Saskatchewan Travel Zones',
              }}
            />
          </div>
        ) : items.length === 0 ? (
          <div className="mt-6 rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500 dark:border-[#273E54]">
            No listings match your current filters.
          </div>
        ) : (
          <>
            <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((item) => (
                <Link
                  key={item.id}
                  to={`/listings/${item.slug}`}
                  className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs transition hover:border-[#00558C] hover:shadow-md dark:border-[#273E54] dark:bg-[#132232]"
                >
                  <div className="aspect-[16/10] overflow-hidden bg-slate-200 dark:bg-[#1A2D40]">
                    <MediaImage
                      src={item.primaryImageUrl}
                      alt={item.primaryImageAlt || item.name}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#046A38] dark:text-[#41B6E6]">
                      <MapPin className="h-3 w-3" />
                      {item.community || getTravelZoneName(item.travelZone)}
                    </span>
                    <h2 className="mt-1 text-lg font-bold text-[#003457] group-hover:text-[#00558C] dark:text-white dark:group-hover:text-[#41B6E6]">
                      {item.name}
                    </h2>
                    <p className="mt-1.5 line-clamp-2 flex-1 text-sm text-slate-600 dark:text-slate-300">
                      {item.shortDescription}
                    </p>
                    {item.subcategories.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1">
                        {item.subcategories.slice(0, 3).map((sub) => (
                          <span
                            key={sub}
                            className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700 dark:bg-[#0D1824] dark:text-slate-300"
                          >
                            {sub}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </Link>
              ))}
            </div>
            <PaginationBar page={page} totalPages={totalPages} onPageChange={setPage} />
          </>
        )}
      </div>
    </div>
  );
}
