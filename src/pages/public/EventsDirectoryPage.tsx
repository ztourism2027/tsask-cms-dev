import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, LayoutGrid, Search, Table as TableIcon } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { formatDisplayDate, getTravelZoneName, TRAVEL_ZONES } from '../../config/site';
import { SeoHead } from '../../components/public/SeoHead';
import { MediaImage } from '../../components/public/MediaImage';
import { PaginationBar } from '../../components/public/PaginationBar';
import { TsaskDataTable, type TsaskColumn } from '../../components/common/TsaskDataTable';
import type { EventListing } from '../../types/cms';

export function EventsDirectoryPage() {
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [items, setItems] = useState<EventListing[]>([]);
  const [tableItems, setTableItems] = useState<EventListing[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [q, setQ] = useState('');
  const [zone, setZone] = useState('');
  const [category, setCategory] = useState('');
  const [includePast, setIncludePast] = useState(false);
  const [sort, setSort] = useState('date_asc');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({
      includePast: String(includePast),
      sort,
      page: viewMode === 'table' ? '1' : String(page),
      pageSize: viewMode === 'table' ? '250' : '12',
    });
    if (q.trim()) params.set('q', q.trim());
    if (zone) params.set('zone', zone);
    if (category) params.set('category', category);

    apiFetch<{
      items: EventListing[];
      total: number;
      totalPages: number;
      facets: { categories: string[] };
    }>(`/api/public/events?${params.toString()}`)
      .then((res) => {
        if (viewMode === 'table') setTableItems(res.items || []);
        else setItems(res.items || []);
        setTotal(res.total || 0);
        setTotalPages(res.totalPages || 1);
        if (res.facets?.categories) setCategories(res.facets.categories);
      })
      .finally(() => setLoading(false));
  }, [q, zone, category, includePast, sort, page, viewMode]);

  const columns: TsaskColumn<EventListing>[] = [
    {
      key: 'title',
      header: 'Event',
      accessor: (r) => r.title,
      render: (r) => (
        <Link to={`/events/${r.slug}`} className="font-bold text-[#00558C] hover:underline dark:text-[#41B6E6]">
          {r.title}
        </Link>
      ),
    },
    { key: 'category', header: 'Category', accessor: (r) => r.category },
    { key: 'startDate', header: 'Start Date', accessor: (r) => r.startDate },
    { key: 'endDate', header: 'End Date', accessor: (r) => r.endDate },
    { key: 'community', header: 'Community', accessor: (r) => r.community || '—' },
    { key: 'zone', header: 'Travel Zone', accessor: (r) => getTravelZoneName(r.travelZone) },
  ];

  return (
    <div className="bg-white dark:bg-[#081018]">
      <SeoHead
        title="Events Calendar"
        description="Upcoming festivals, agricultural shows, cultural gatherings, and seasonal events across Saskatchewan."
        canonicalPath="/trip-planning/experience-providers/events"
      />

      <section className="bg-[#003457] py-14 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#A5DCF4]">
            <Calendar className="h-4 w-4" />
            Provincial Calendar
          </span>
          <h1 className="mt-2 text-3xl font-extrabold sm:text-5xl">Saskatchewan Events</h1>
          <p className="mt-2 max-w-2xl text-sm text-sky-100">
            Festivals, sporting championships, winter carnivals, Indigenous powwows, and community celebrations.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F8F9FA] p-4 dark:border-[#273E54] dark:bg-[#132232]">
          <div className="grid flex-1 grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setPage(1);
                }}
                placeholder="Search events or venues..."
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
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
            >
              <option value="date_asc">Soonest First</option>
              <option value="date_desc">Latest Date</option>
              <option value="title_asc">Title A–Z</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
              <input
                type="checkbox"
                checked={includePast}
                onChange={(e) => {
                  setIncludePast(e.target.checked);
                  setPage(1);
                }}
              />
              Show past events
            </label>

            <div className="flex items-center gap-1 rounded-lg border border-slate-300 bg-white p-1 dark:border-[#273E54] dark:bg-[#0D1824]">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-bold ${
                  viewMode === 'grid' ? 'bg-[#00558C] text-white' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                Cards
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-bold ${
                  viewMode === 'table' ? 'bg-[#00558C] text-white' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <TableIcon className="h-3.5 w-3.5" />
                Table
              </button>
            </div>
          </div>
        </div>

        <p className="mt-4 text-xs font-semibold text-slate-500 dark:text-slate-400">
          {total} {total === 1 ? 'event' : 'events'} found
        </p>

        {loading ? (
          <div className="py-16 text-center text-sm text-slate-500">Loading events...</div>
        ) : viewMode === 'table' ? (
          <div className="mt-5">
            <TsaskDataTable
              data={tableItems}
              columns={columns}
              rowKey={(r) => r.id}
              exportFilename="tsask-events-calendar"
              reportMeta={{ title: 'Saskatchewan Events Calendar' }}
            />
          </div>
        ) : items.length === 0 ? (
          <div className="mt-6 rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500 dark:border-[#273E54]">
            No events match your selected filters.
          </div>
        ) : (
          <>
            <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
              {items.map((ev) => (
                <Link
                  key={ev.id}
                  to={`/events/${ev.slug}`}
                  className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs transition hover:border-[#00558C] hover:shadow-md dark:border-[#273E54] dark:bg-[#132232]"
                >
                  <div className="aspect-[16/10] overflow-hidden bg-slate-200 dark:bg-[#1A2D40]">
                    <MediaImage
                      src={ev.primaryImageUrl}
                      alt={ev.primaryImageAlt || ev.title}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#046A38] dark:text-[#41B6E6]">
                      {formatDisplayDate(ev.startDate)}
                      {ev.endDate && ev.endDate !== ev.startDate ? ` – ${formatDisplayDate(ev.endDate)}` : ''}
                    </span>
                    <h2 className="mt-1 text-lg font-bold text-[#003457] group-hover:text-[#00558C] dark:text-white dark:group-hover:text-[#41B6E6]">
                      {ev.title}
                    </h2>
                    <p className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {ev.venueName ? `${ev.venueName} • ` : ''}{ev.community}
                    </p>
                    <p className="mt-2 line-clamp-2 flex-1 text-sm text-slate-600 dark:text-slate-300">
                      {ev.shortDescription}
                    </p>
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
