import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Copy, Plus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiFetch } from '../../lib/api';
import { formatDisplayDate, getTravelZoneName, statusBadgeClass, statusLabel } from '../../config/site';
import { TsaskDataTable, type TsaskColumn } from '../../components/common/TsaskDataTable';
import { SeoHead } from '../../components/public/SeoHead';
import type { ContentItem } from '../../types/cms';

export function CmsContentList() {
  const { token, user, capabilities } = useAuth();
  const [items, setItems] = useState<ContentItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    if (!token) return;
    setLoading(true);
    apiFetch<{ items: ContentItem[] }>('/api/admin/pages', { token })
      .then((res) => setItems(res.items || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [token]);

  const handleDuplicate = async (id: string) => {
    if (!token) return;
    await apiFetch(`/api/admin/pages/${id}/duplicate`, { method: 'POST', token });
    load();
  };

  const columns: TsaskColumn<ContentItem>[] = [
    {
      key: 'title',
      header: 'Title',
      accessor: (r) => r.title,
      render: (r) => (
        <Link to={`/admin/content/${r.id}`} className="font-bold text-[#00558C] hover:underline dark:text-[#41B6E6]">
          {r.title}
        </Link>
      ),
    },
    { key: 'type', header: 'Type', accessor: (r) => r.contentType },
    { key: 'zone', header: 'Travel Zone', accessor: (r) => getTravelZoneName(r.region) },
    { key: 'updated', header: 'Updated', accessor: (r) => formatDisplayDate(r.updatedAt) },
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
    {
      key: 'actions',
      header: 'Actions',
      sortable: false,
      accessor: (r) => r.id,
      render: (r) =>
        ['administrator', 'editor'].includes(user?.role || '') ? (
          <button
            type="button"
            onClick={() => void handleDuplicate(r.id)}
            className="inline-flex items-center gap-1 rounded border border-slate-300 px-2 py-1 text-xs font-semibold hover:bg-slate-50 dark:border-[#273E54]"
          >
            <Copy className="h-3 w-3" />
            Duplicate
          </button>
        ) : (
          <span>—</span>
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <SeoHead title="CMS Pages & Articles" noindex />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#003457] dark:text-white">Pages, Travel Zones & Articles</h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Manage editorial Sask Stories, campaign landing pages, and destination guides.
          </p>
        </div>
        {capabilities?.canCreate && (
          <Link
            to="/admin/content/new"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#046A38] px-4 py-2 text-xs font-bold text-white hover:bg-[#03552d]"
          >
            <Plus className="h-4 w-4" />
            New Page / Article
          </Link>
        )}
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-slate-500">Loading content items...</div>
      ) : (
        <TsaskDataTable
          data={items}
          columns={columns}
          rowKey={(r) => r.id}
          exportFilename="tsask-cms-content"
          reportMeta={{ title: 'CMS Pages & Articles Inventory' }}
        />
      )}
    </div>
  );
}
