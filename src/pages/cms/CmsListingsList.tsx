import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertCircle, Plus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiFetch } from '../../lib/api';
import { getListingCategoryLabel, getTravelZoneName, statusBadgeClass, statusLabel } from '../../config/site';
import { TsaskDataTable, type TsaskColumn } from '../../components/common/TsaskDataTable';
import { SeoHead } from '../../components/public/SeoHead';
import type { BusinessListing } from '../../types/cms';

export function CmsListingsList() {
  const { token, capabilities } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [items, setItems] = useState<BusinessListing[]>([]);
  const [incompleteOnly, setIncompleteOnly] = useState(searchParams.get('incomplete') === 'true');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    setLoading(true);
    const params = new URLSearchParams();
    if (incompleteOnly) params.set('incomplete', 'true');
    apiFetch<{ items: BusinessListing[] }>(`/api/admin/listings?${params.toString()}`, { token })
      .then((res) => setItems(res.items || []))
      .finally(() => setLoading(false));
  }, [token, incompleteOnly]);

  const columns: TsaskColumn<BusinessListing>[] = [
    {
      key: 'name',
      header: 'Operator Name',
      accessor: (r) => r.name,
      render: (r) => (
        <div className="flex items-center gap-2">
          <Link to={`/admin/listings/${r.id}`} className="font-bold text-[#00558C] hover:underline dark:text-[#41B6E6]">
            {r.name}
          </Link>
          {r.isIncomplete && (
            <span title="Incomplete metadata">
              <AlertCircle className="h-3.5 w-3.5 text-amber-500" />
            </span>
          )}
        </div>
      ),
    },
    { key: 'category', header: 'Category', accessor: (r) => getListingCategoryLabel(r.listingType) },
    { key: 'zone', header: 'Travel Zone', accessor: (r) => getTravelZoneName(r.travelZone) },
    { key: 'community', header: 'Community', accessor: (r) => r.community || '—' },
    {
      key: 'status',
      header: 'Status',
      accessor: (r) => statusLabel(r.status),
      render: (r) => (
        <span className={`inline-block rounded px-2 py-0.5 text-[11px] font-bold ${statusBadgeClass(r.status)}`}>
          {statusLabel(r.status)}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <SeoHead title="Business Listings Directory" noindex />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#003457] dark:text-white">Business Listings</h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Manage Saskatchewan tourism operators, galleries, amenities, and workflow approvals.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
            <input
              type="checkbox"
              checked={incompleteOnly}
              onChange={(e) => {
                setIncompleteOnly(e.target.checked);
                setSearchParams(e.target.checked ? { incomplete: 'true' } : {});
              }}
            />
            Incomplete only
          </label>
          {capabilities?.canCreate && (
            <Link
              to="/admin/listings/new"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#046A38] px-4 py-2 text-xs font-bold text-white hover:bg-[#03552d]"
            >
              <Plus className="h-4 w-4" />
              New Listing
            </Link>
          )}
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-slate-500">Loading listings...</div>
      ) : (
        <TsaskDataTable
          data={items}
          columns={columns}
          rowKey={(r) => r.id}
          exportFilename="tsask-cms-listings"
          reportMeta={{ title: 'CMS Business Listings Inventory' }}
        />
      )}
    </div>
  );
}
