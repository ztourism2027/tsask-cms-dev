import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertTriangle, Edit3, Eye, Plus } from 'lucide-react';
import { CmsLayout } from '../../components/cms/CmsLayout';
import { SeoHead } from '../../components/public/SeoHead';
import { MediaImage } from '../../components/public/MediaImage';
import TsaskDataTable, { type TsaskDataTableColumn } from '../../components/common/TsaskDataTable';
import { useAuth } from '../../context/AuthContext';
import { fetchAdminListings } from '../../lib/api';
import {
  EXPERIENCE_PROVIDER_CATEGORIES,
  EXPERIENCE_PROVIDER_MAP,
  formatIsoDate,
  TRAVEL_ZONES,
  TRAVEL_ZONE_MAP,
} from '../../config/site';
import type { BusinessListing, ContentStatus } from '../../types/cms';

const STATUS_BADGE: Record<ContentStatus, string> = {
  draft: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200',
  in_review: 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300',
  approved: 'bg-sky-100 text-sky-900 dark:bg-sky-950/60 dark:text-sky-300',
  scheduled: 'bg-violet-100 text-violet-900 dark:bg-violet-950/60 dark:text-violet-300',
  published: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300',
  archived: 'bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
};

function getMissingFields(listing: BusinessListing): string[] {
  const missing: string[] = [];
  if (!listing.address) missing.push('Address');
  if (!listing.phone) missing.push('Phone');
  if (!listing.primaryImageAlt) missing.push('Image Alt Text');
  if (!listing.shortDescription) missing.push('Short Summary');
  return missing;
}

export function CmsListingsList() {
  const { token, user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [items, setItems] = useState<BusinessListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [status, setStatus] = useState(searchParams.get('status') || 'all');
  const [type, setType] = useState(searchParams.get('type') || 'all');
  const [zone, setZone] = useState(searchParams.get('zone') || 'all');
  const [incompleteOnly, setIncompleteOnly] = useState(searchParams.get('incomplete') === 'true');

  useEffect(() => {
    if (!token) return;
    let active = true;
    setLoading(true);
    fetchAdminListings(token, { status, type, zone, incomplete: incompleteOnly })
      .then((res) => {
        if (active) setItems(res);
      })
      .catch((err) => {
        if (active) setError((err as Error).message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token, status, type, zone, incompleteOnly]);

  const canCreate = user && ['administrator', 'editor', 'author'].includes(user.role);

  const publishedCount = useMemo(() => items.filter((i) => i.status === 'published').length, [items]);
  const archivedCount = useMemo(() => items.filter((i) => i.status === 'archived').length, [items]);

  const columns = useMemo<TsaskDataTableColumn<BusinessListing>[]>(
    () => [
      {
        key: 'name',
        header: 'Business / Operator',
        getTextValue: (item) => `${item.name} (${item.community || 'Saskatchewan'})`,
        render: (item) => (
          <div className="flex items-center gap-3 min-w-[220px]">
            <div className="h-11 w-16 shrink-0 overflow-hidden rounded-lg bg-slate-100">
              <MediaImage
                src={item.primaryImageUrl}
                alt={item.primaryImageAlt || item.name}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <Link
                to={`/admin/listings/${item.id}`}
                className="font-semibold text-slate-900 hover:text-[#00558C]"
              >
                {item.name}
              </Link>
              <p className="text-xs text-slate-500">
                {item.community || 'No community'} &middot; /listings/{item.slug}
              </p>
            </div>
          </div>
        ),
      },
      {
        key: 'listingType',
        header: 'Category',
        getTextValue: (item) => EXPERIENCE_PROVIDER_MAP[item.listingType]?.label || item.listingType,
        render: (item) => (
          <span className="text-xs font-semibold text-slate-800">
            {EXPERIENCE_PROVIDER_MAP[item.listingType]?.label || item.listingType}
          </span>
        ),
      },
      {
        key: 'travelZone',
        header: 'Travel Zone',
        getTextValue: (item) => TRAVEL_ZONE_MAP[item.travelZone]?.name || item.travelZone,
        render: (item) => (
          <span className="text-xs text-slate-600">
            {TRAVEL_ZONE_MAP[item.travelZone]?.name || item.travelZone}
          </span>
        ),
      },
      {
        key: 'phone',
        header: 'Contact',
        getTextValue: (item) => [item.phone, item.email].filter(Boolean).join(' / ') || '—',
        render: (item) => (
          <div className="text-xs text-slate-600">
            <p>{item.phone || '—'}</p>
            {item.email && <p className="text-[11px] text-slate-500 truncate max-w-[180px]">{item.email}</p>}
          </div>
        ),
      },
      {
        key: 'status',
        header: 'Status',
        getTextValue: (item) => item.status.replace('_', ' '),
        render: (item) => (
          <span className={`inline-block rounded-md px-2 py-0.5 text-xs font-semibold capitalize ${STATUS_BADGE[item.status]}`}>
            {item.status.replace('_', ' ')}
          </span>
        ),
      },
      {
        key: 'quality',
        header: 'Data Quality',
        getTextValue: (item) => {
          const missing = getMissingFields(item);
          return missing.length > 0 ? `Missing: ${missing.join(', ')}` : 'Complete';
        },
        render: (item) => {
          const missing = getMissingFields(item);
          return missing.length > 0 ? (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-800">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Missing: {missing.join(', ')}</span>
            </span>
          ) : (
            <span className="text-xs text-emerald-700 font-medium">Complete</span>
          );
        },
      },
      {
        key: 'updatedAt',
        header: 'Updated',
        getTextValue: (item) => formatIsoDate(item.updatedAt),
        getSortValue: (item) => item.updatedAt,
        render: (item) => <span className="text-xs text-slate-500 whitespace-nowrap">{formatIsoDate(item.updatedAt)}</span>,
      },
      {
        key: 'actions',
        header: 'Actions',
        sortable: false,
        excludeFromExport: true,
        align: 'right',
        getTextValue: () => '',
        render: (item) => (
          <div className="inline-flex items-center gap-1.5">
            <Link
              to={`/preview/listing/${item.id}`}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Preview</span>
            </Link>
            <Link
              to={`/admin/listings/${item.id}`}
              className="inline-flex items-center gap-1 rounded-lg bg-[#00558C] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#004878]"
            >
              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Edit</span>
            </Link>
          </div>
        ),
      },
    ],
    []
  );

  return (
    <CmsLayout
      title="Operator Listings"
      subtitle="Manage Saskatchewan experience providers with full revision history, DataTable search/sort, and official CSV/PDF reports."
      actions={
        canCreate && (
          <Link
            to="/admin/listings/new"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#00558C] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#004878] dark:bg-[#41B6E6] dark:text-slate-950"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New Operator Listing</span>
          </Link>
        )
      }
    >
      <SeoHead title="Operator Listings | CMS" description="Manage Saskatchewan tourism operator listings." pathname="/admin/listings" noIndex />

      {error && (
        <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:bg-red-950/40 dark:text-red-200">
          {error}
        </div>
      )}

      {/* Structured Facet Filter Bar */}
      <div className="mb-5 grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 md:grid-cols-12 dark:border-[#1E3246] dark:bg-[#0D1824]">
        <select
          aria-label="Filter by Experience Provider category"
          value={type}
          onChange={(e) => setType(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 md:col-span-4 dark:border-[#273E54] dark:bg-[#132232] dark:text-white"
        >
          <option value="all">All Categories (9)</option>
          {EXPERIENCE_PROVIDER_CATEGORIES.map((c) => (
            <option key={c.slug} value={c.slug}>{c.label}</option>
          ))}
        </select>
        <select
          aria-label="Filter by Travel Zone"
          value={zone}
          onChange={(e) => setZone(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 md:col-span-3 dark:border-[#273E54] dark:bg-[#132232] dark:text-white"
        >
          <option value="all">All Travel Zones</option>
          {TRAVEL_ZONES.map((z) => (
            <option key={z.slug} value={z.slug}>{z.name}</option>
          ))}
        </select>
        <select
          aria-label="Filter by Workflow Status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 md:col-span-3 dark:border-[#273E54] dark:bg-[#132232] dark:text-white"
        >
          <option value="all">All Statuses</option>
          <option value="draft">Draft</option>
          <option value="in_review">In Review</option>
          <option value="approved">Approved</option>
          <option value="scheduled">Scheduled</option>
          <option value="published">Published</option>
          <option value="archived">Archived (Inactive / Removed)</option>
        </select>
        <label className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 md:col-span-2 dark:border-[#273E54] dark:text-slate-200">
          <input
            type="checkbox"
            checked={incompleteOnly}
            onChange={(e) => {
              setIncompleteOnly(e.target.checked);
              if (e.target.checked) setSearchParams({ incomplete: 'true' });
              else setSearchParams({});
            }}
            className="rounded border-slate-300 text-[#00558C]"
          />
          <span>Incomplete only</span>
        </label>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Loading operator listings...
        </div>
      ) : (
        <TsaskDataTable
          title="Saskatchewan Operator Listings Directory"
          subtitle={`${items.length} operator record(s) · ${publishedCount} published live · ${archivedCount} archived/inactive · Open any listing to edit or restore previous versions`}
          statusNotice={{
            label: 'Version history & active status',
            message:
              'Every operator listing edit saves an automatic version snapshot. Inactive businesses approved via Operator Intake are moved to Archived and hidden from the public website.',
          }}
          searchLabel="SEARCH ALL OPERATOR LISTING FIELDS"
          searchPlaceholder="Business name, community, travel zone, category, phone, status..."
          rows={items}
          rowKey={(item) => item.id}
          columns={columns}
          defaultSortKey="name"
          defaultSortDir="asc"
          defaultPageSize={10}
          exportConfig={{
            filenameBase: 'tourism-saskatchewan-operator-listings',
            reportSubtitle: 'OPERATOR LISTINGS DIRECTORY — OFFICIAL CMS RECORD',
            refPrefix: 'TS-LST',
            statusLabel: `${publishedCount} Live / ${items.length} Total`,
            generatedBy: user ? `${user.name} (${user.role})` : 'Tourism Saskatchewan CMS',
            department: 'Operator Listings & Directory Management',
            filterSummary: `Category: ${type}, Zone: ${zone}, Status: ${status}${incompleteOnly ? ', Incomplete only' : ''}`,
            buildMetadata: (matching) => [
              { label: 'Prepared By:', value: user ? `${user.name} (${user.email})` : 'CMS Editor' },
              { label: 'Report Date:', value: new Date().toLocaleDateString('en-CA', { year: 'numeric', month: 'short', day: '2-digit' }) },
              { label: 'Matching Listings:', value: String(matching.length) },
              { label: 'Department:', value: 'Tourism Saskatchewan — Directory CMS' },
              { label: 'Published Active:', value: String(matching.filter((m) => m.status === 'published').length) },
              { label: 'Archived / Draft:', value: String(matching.filter((m) => m.status !== 'published').length) },
            ],
          }}
        />
      )}
    </CmsLayout>
  );
}
