import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Calendar, ExternalLink, LayoutGrid, MapPin, Search, Table2 } from 'lucide-react';
import { SeoHead } from '../../components/public/SeoHead';
import { MediaImage } from '../../components/public/MediaImage';
import { OfficialLilyIcon } from '../../components/layout/OfficialLogos';
import { PaginationBar } from '../../components/public/PaginationBar';
import TsaskDataTable, { type TsaskDataTableColumn } from '../../components/common/TsaskDataTable';
import { OFFICIAL_EVENTS_BANNERS } from '../../data/officialPagesData';
import { formatIsoDate, TRAVEL_ZONES, TRAVEL_ZONE_MAP } from '../../config/site';
import { fetchPublicEvents, type PaginatedResult } from '../../lib/api';
import type { PublicEventListing, TravelZoneSlug } from '../../types/cms';

export function EventsDirectoryPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const zone = (searchParams.get('zone') || '') as TravelZoneSlug | '';
  const category = searchParams.get('category') || '';
  const q = searchParams.get('q') || '';
  const includePast = searchParams.get('includePast') === 'true';
  const rawSort = searchParams.get('sort') || 'date_asc';
  const sort: 'date_asc' | 'date_desc' | 'title_asc' =
    rawSort === 'date_desc' || rawSort === 'title_asc' ? rawSort : 'date_asc';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);
  const pageSize = [12, 24, 36].includes(Number(searchParams.get('pageSize')))
    ? Number(searchParams.get('pageSize'))
    : 12;

  const [queryInput, setQueryInput] = useState(q);
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [eventCategories, setEventCategories] = useState<string[]>([]);
  const [data, setData] = useState<PaginatedResult<PublicEventListing>>({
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
    fetchPublicEvents({
      zone,
      category,
      q,
      includePast,
      sort,
      page: viewMode === 'table' ? 1 : page,
      pageSize: viewMode === 'table' ? 250 : pageSize,
    })
      .then((res) => {
        if (!active) return;
        setData(res);
        if (res.facets?.categories) setEventCategories(res.facets.categories);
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
  }, [zone, category, q, includePast, sort, page, pageSize, viewMode]);

  function updateFilter(updates: Record<string, string>) {
    const next = new URLSearchParams(searchParams);
    for (const [k, v] of Object.entries(updates)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    if (!('page' in updates)) next.delete('page');
    setSearchParams(next);
  }

  function handleRichTextClick(e: React.MouseEvent<HTMLDivElement>) {
    const anchor = (e.target as HTMLElement).closest('a');
    if (!anchor) return;
    const href = anchor.getAttribute('href');
    if (href && href.startsWith('/') && !href.startsWith('//')) {
      e.preventDefault();
      navigate(href);
    }
  }

  const featured = OFFICIAL_EVENTS_BANNERS.featuredEvent;
  const cta = OFFICIAL_EVENTS_BANNERS.ctaBanner;

  return (
    <>
      <SeoHead
        title="Events | Experience Providers"
        description="Discover upcoming festivals, cultural gatherings, exhibitions, music, and community events across Saskatchewan."
        pathname="/trip-planning/experience-providers/events"
      />

      {/* Official Full-Bleed Hero Banner */}
      <section className="relative overflow-hidden border-b border-gray-200 bg-[#003457] text-white dark:border-[#1E3246]">
        <div className="absolute inset-0">
          <MediaImage
            src="/official-media/sasktel-centre-concert-events.jpg"
            alt="Saskatchewan live concerts, festivals, and community events"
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
            <span className="text-white">Events</span>
          </nav>
          <div className="mt-4 flex items-center gap-3">
            <OfficialLilyIcon className="h-8 w-8 text-white" />
            <h1 className="tsask-heading-1 text-white">Saskatchewan Events &amp; Festivals</h1>
          </div>
          <p className="mt-3 max-w-2xl text-base text-white/90 sm:text-lg">
            Browse upcoming provincial festivals, Indigenous cultural celebrations, agricultural exhibitions, and
            four-season community events.
          </p>
        </div>
      </section>

      {/* Official Featured Event Banner (Canadian Western Agribition) */}
      <section className="border-b border-slate-200 bg-white py-10 dark:border-[#1E3246] dark:bg-[#081018]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-[#F5F7FA] shadow-xs lg:grid lg:grid-cols-12 dark:border-[#1E3246] dark:bg-[#0D1824]">
            <div className="aspect-[16/10] bg-slate-200 lg:col-span-5 lg:aspect-auto dark:bg-[#132232]">
              <MediaImage
                src={featured.image}
                alt={featured.alt}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="flex flex-col justify-center p-6 sm:p-8 lg:col-span-7">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#00558C] dark:text-[#41B6E6]">
                Featured Event
              </p>
              <h2 className="mt-1.5 font-display text-2xl font-bold text-[#003457] sm:text-3xl dark:text-white">
                {featured.name}
              </h2>
              <div className="mt-3 flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-600 dark:text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-[#00558C] dark:text-[#41B6E6]" aria-hidden="true" />
                  <span>
                    {formatIsoDate(featured.startDate)} – {formatIsoDate(featured.endDate)}
                  </span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-[#00558C] dark:text-[#41B6E6]" aria-hidden="true" />
                  <span>{featured.location}</span>
                </span>
              </div>
              <div
                className="mt-4 text-sm leading-relaxed text-slate-700 dark:text-slate-300"
                dangerouslySetInnerHTML={{ __html: featured.description }}
              />
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  to="/events/canadian-western-agribition"
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#00558C] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#003457] dark:bg-[#41B6E6] dark:text-slate-950"
                >
                  <span>Event Details</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <a
                  href={featured.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-5 py-2.5 text-sm font-bold text-slate-800 hover:border-[#00558C] hover:text-[#00558C] dark:border-[#273E54] dark:bg-[#132232] dark:text-white"
                >
                  <span>Visit Website</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Filter Bar */}
      <section className="border-b border-slate-200 bg-[#F5F7FA] py-5 dark:border-[#1E3246] dark:bg-[#0A131C]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateFilter({ q: queryInput.trim() });
            }}
            className="grid grid-cols-1 gap-3 md:grid-cols-12"
          >
            <div className="relative md:col-span-4">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                type="search"
                value={queryInput}
                onChange={(e) => setQueryInput(e.target.value)}
                placeholder="Search festivals, communities, venues..."
                className="w-full rounded-sm border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
              />
            </div>

            <div className="md:col-span-3">
              <select
                aria-label="Filter events by Travel Zone"
                value={zone}
                onChange={(e) => updateFilter({ zone: e.target.value })}
                className="w-full rounded-sm border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
              >
                <option value="">All Travel Zones</option>
                {TRAVEL_ZONES.map((z) => (
                  <option key={z.slug} value={z.slug}>
                    {z.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                aria-label="Sort events"
                value={sort}
                onChange={(e) => updateFilter({ sort: e.target.value === 'date_asc' ? '' : e.target.value })}
                className="w-full rounded-sm border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
              >
                <option value="date_asc">Soonest Date</option>
                <option value="date_desc">Latest Date</option>
                <option value="title_asc">Title: A–Z</option>
              </select>
            </div>

            <label className="flex items-center gap-2 rounded-sm border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 md:col-span-2 dark:border-[#273E54] dark:bg-[#0D1824] dark:text-slate-200">
              <input
                type="checkbox"
                checked={includePast}
                onChange={(e) => updateFilter({ includePast: e.target.checked ? 'true' : '' })}
                className="rounded border-slate-300 text-[#00558C]"
              />
              <span>Past events</span>
            </label>

            <button
              type="submit"
              className="rounded-sm bg-[#00558C] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#004878] md:col-span-1 dark:bg-[#41B6E6] dark:text-slate-950"
            >
              Go
            </button>
          </form>

          {eventCategories.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => updateFilter({ category: '' })}
                className={`rounded-sm px-3 py-1 text-xs font-semibold border transition-colors ${
                  !category
                    ? 'bg-[#00558C] border-[#00558C] text-white'
                    : 'bg-white border-slate-300 text-slate-700 hover:border-[#00558C] dark:bg-[#0D1824] dark:border-[#273E54] dark:text-slate-200'
                }`}
              >
                All Categories
              </button>
              {eventCategories.map((cat) => (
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
            </div>
          )}
        </div>
      </section>

      {/* Events Directory Grid */}
      <section className="py-10 bg-white dark:bg-[#081018]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm font-bold text-slate-900 dark:text-white">
              {loading ? 'Loading events...' : `${data.total} Results`}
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
                  <label htmlFor="events-per-page" className="font-medium">
                    Items Per Page:
                  </label>
                  <select
                    id="events-per-page"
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
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-80 animate-pulse rounded-md bg-slate-100 dark:bg-[#0D1824]" />
              ))}
            </div>
          ) : viewMode === 'table' ? (
            <TsaskDataTable<PublicEventListing>
              title="Saskatchewan Events & Festivals — Interactive Directory"
              subtitle={`Search across ${data.items.length} published Saskatchewan events, sort by date or location, View All, or export CSV / Tourism Saskatchewan PDF Report.`}
              searchLabel="SEARCH ALL EVENT FIELDS"
              searchPlaceholder="Event title, category, venue, community, travel zone, date..."
              rows={data.items}
              rowKey={(ev) => ev.id}
              defaultSortKey="startDate"
              defaultSortDir="asc"
              defaultPageSize={10}
              columns={
                [
                  {
                    key: 'title',
                    header: 'Event Name',
                    getTextValue: (ev) => ev.title,
                    render: (ev) => (
                      <div>
                        <Link to={`/events/${ev.slug}`} className="font-bold text-[#00558C] hover:underline">
                          {ev.title}
                        </Link>
                        <p className="text-xs text-slate-500 mt-0.5">{ev.category}</p>
                      </div>
                    ),
                  },
                  {
                    key: 'startDate',
                    header: 'Dates',
                    getTextValue: (ev) =>
                      `${formatIsoDate(ev.startDate)}${ev.endDate !== ev.startDate ? ` – ${formatIsoDate(ev.endDate)}` : ''}`,
                    getSortValue: (ev) => ev.startDate,
                  },
                  {
                    key: 'community',
                    header: 'Community & Venue',
                    getTextValue: (ev) => [ev.venueName, ev.community].filter(Boolean).join(', ') || 'Saskatchewan',
                  },
                  {
                    key: 'travelZone',
                    header: 'Travel Zone',
                    getTextValue: (ev) => TRAVEL_ZONE_MAP[ev.travelZone]?.name || ev.travelZone,
                  },
                  {
                    key: 'organizerName',
                    header: 'Organizer',
                    getTextValue: (ev) => ev.organizerName || '—',
                  },
                  {
                    key: 'details',
                    header: 'Details',
                    sortable: false,
                    excludeFromExport: true,
                    align: 'right',
                    getTextValue: () => '',
                    render: (ev) => (
                      <Link
                        to={`/events/${ev.slug}`}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#00558C] hover:underline whitespace-nowrap"
                      >
                        View <ArrowRight className="w-3 h-3" />
                      </Link>
                    ),
                  },
                ] as TsaskDataTableColumn<PublicEventListing>[]
              }
              exportConfig={{
                filenameBase: 'tourism-saskatchewan-events-directory',
                reportSubtitle: 'EVENTS & FESTIVALS DIRECTORY — PUBLIC VISITOR REPORT',
                refPrefix: 'TS-EVT',
                statusLabel: includePast ? 'Upcoming & Past' : 'Upcoming Active',
                generatedBy: 'Tourism Saskatchewan Public Directory',
                department: 'Events & Festivals Calendar',
                filterSummary: [zone ? TRAVEL_ZONE_MAP[zone]?.name : 'All Zones', category || 'All Categories'].join(' · '),
              }}
            />
          ) : data.items.length === 0 ? (
            <div className="rounded-md border border-slate-200 bg-slate-50 p-10 text-center dark:border-[#1E3246] dark:bg-[#0D1824]">
              <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
                No published events found
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                Try adjusting your Travel Zone or category filter.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {data.items.map((ev) => (
                <Link
                  key={ev.id}
                  to={`/events/${ev.slug}`}
                  className="group flex flex-col overflow-hidden rounded-t-md border border-slate-200 bg-white shadow-[0_2px_10px_rgba(0,0,0,0.05)] transition-all hover:border-[#00558C]/50 hover:shadow-lg dark:border-[#1E3246] dark:bg-[#0D1824]"
                >
                  <div className="aspect-[16/10] overflow-hidden bg-slate-100 dark:bg-[#132232]">
                    <MediaImage
                      src={ev.primaryImageUrl}
                      alt={ev.primaryImageAlt || ev.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.12em] text-[#00558C] dark:text-[#41B6E6]">
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {formatIsoDate(ev.startDate)}
                        {ev.endDate !== ev.startDate ? ` – ${formatIsoDate(ev.endDate)}` : ''}
                      </span>
                    </p>
                    <h2 className="mt-2 font-display text-lg font-bold text-slate-900 group-hover:text-[#00558C] dark:text-white dark:group-hover:text-[#41B6E6]">
                      {ev.title}
                    </h2>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                      <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        {ev.venueName ? `${ev.venueName}, ` : ''}
                        {ev.community} &middot; {TRAVEL_ZONE_MAP[ev.travelZone]?.name || ev.travelZone}
                      </span>
                    </p>
                    <p className="mt-3 line-clamp-3 flex-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                      {ev.shortDescription}
                    </p>
                    <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-[#00558C] dark:text-[#41B6E6]">
                      <span>Event details</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </span>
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
                window.scrollTo({ top: 500, behavior: 'smooth' });
              }}
            />
          )}
        </div>
      </section>

      {/* Official Full-Bleed EventCTABanner ("Planning an Event?") */}
      <section className="relative overflow-hidden bg-[#003457] text-white">
        <div className="absolute inset-0">
          <MediaImage src={cta.image} alt={cta.alt} className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#00233B]/92 via-[#00233B]/75 to-[#00233B]/55" />
        </div>
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">{cta.heading}</h2>
            <div
              onClick={handleRichTextClick}
              className="mt-4 text-base leading-relaxed text-white/90 [&_a]:font-bold [&_a]:text-[#A5DCF4] [&_a]:underline"
              dangerouslySetInnerHTML={{ __html: cta.subheading }}
            />
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/contact-us"
                className="inline-flex items-center gap-1.5 rounded-md bg-white px-5 py-2.5 text-sm font-bold text-[#003457] transition-colors hover:bg-[#ECF8FD]"
              >
                <span>Contact Event Support</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/trip-planning/experience-providers/accommodations"
                className="inline-flex items-center gap-1.5 rounded-md border border-white/40 bg-white/10 px-5 py-2.5 text-sm font-bold text-white backdrop-blur-xs hover:bg-white/20"
              >
                <span>Browse Accommodations</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
