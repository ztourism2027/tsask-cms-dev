import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Copy, Edit3, Eye, Plus, Search } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { duplicateAdminPage, fetchAdminPages } from '../../lib/api';
import type { ContentItem } from '../../types/cms';
import { formatIsoDateTime, getPublicPathForContent } from '../../config/site';
import { CmsLayout } from '../../components/cms/CmsLayout';
import { SeoHead } from '../../components/public/SeoHead';

const STATUS_TABS = [
  { value: 'all', label: 'All' },
  { value: 'draft', label: 'Draft' },
  { value: 'in_review', label: 'In Review' },
  { value: 'approved', label: 'Approved' },
  { value: 'scheduled', label: 'Scheduled' },
  { value: 'published', label: 'Published' },
  { value: 'archived', label: 'Archived' },
];

const STATUS_TEXT: Record<string, string> = {
  draft: 'text-stone-600 dark:text-stone-300',
  in_review: 'text-amber-700 dark:text-amber-400',
  approved: 'text-sky-700 dark:text-sky-400',
  scheduled: 'text-indigo-700 dark:text-indigo-400',
  published: 'text-emerald-700 dark:text-emerald-400',
  archived: 'text-stone-500 dark:text-stone-400',
};

export function CmsContentList() {
  const { token, user } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState<ContentItem[]>([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadItems = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const list = await fetchAdminPages(token, {
        status: statusFilter,
        type: typeFilter,
        q: query,
      });
      setItems(list);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [token, statusFilter, typeFilter, query]);

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  const canCreate = user && ['administrator', 'editor', 'author'].includes(user.role);
  const canDuplicate = user && ['administrator', 'editor'].includes(user.role);

  const handleDuplicate = async (id: string) => {
    if (!token) return;
    try {
      const copy = await duplicateAdminPage(token, id);
      navigate(`/admin/content/${copy.id}`);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <CmsLayout
      title="Pages & Articles"
      actions={
        canCreate ? (
          <Link
            to="/admin/content/new"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#14532D] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0F3F23] dark:bg-emerald-500 dark:text-[#052E16] whitespace-nowrap"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Create Content
          </Link>
        ) : null
      }
    >
      <SeoHead
        title="CMS Pages & Articles"
        description="Manage drafts, reviews, and published content."
        pathname="/admin/content"
        noIndex
      />

      {error && (
        <div
          role="alert"
          className="mb-5 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
        >
          {error}
        </div>
      )}

      {/* Search & Filters */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <label htmlFor="cms-content-search" className="sr-only">
              Search pages and articles
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400"
              aria-hidden="true"
            />
            <input
              id="cms-content-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by title, slug, or region..."
              className="w-full rounded-lg border border-stone-300 bg-white py-2.5 pl-9 pr-4 text-sm text-stone-900 dark:border-[#2B3C4B] dark:bg-[#111A22] dark:text-stone-100"
            />
          </div>
          <select
            aria-label="Filter by content template"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 dark:border-[#2B3C4B] dark:bg-[#111A22] dark:text-stone-100"
          >
            <option value="all">All Templates</option>
            <option value="destination">Destination</option>
            <option value="article">Article / Sask Story</option>
            <option value="experience">Experience</option>
            <option value="campaign">Campaign Landing</option>
            <option value="page">Standard Page</option>
          </select>
        </div>

        <div
          role="group"
          aria-label="Filter by workflow status"
          className="inline-flex flex-wrap gap-1 rounded-xl border border-stone-200 bg-white p-1 dark:border-[#22303C] dark:bg-[#111A22]"
        >
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setStatusFilter(tab.value)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                statusFilter === tab.value
                  ? 'bg-[#14532D] text-white dark:bg-emerald-500 dark:text-[#052E16]'
                  : 'text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content Inventory Table */}
      <div className="mt-6 overflow-hidden rounded-xl border border-stone-200 bg-white dark:border-[#22303C] dark:bg-[#111A22]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-stone-200 bg-stone-50 text-xs text-stone-500 dark:border-[#22303C] dark:bg-[#0E161E] dark:text-stone-400">
              <tr>
                <th className="px-5 py-3.5 font-semibold">Title &amp; Route</th>
                <th className="px-4 py-3.5 font-semibold">Template</th>
                <th className="px-4 py-3.5 font-semibold">Workflow Status</th>
                <th className="px-4 py-3.5 font-semibold">Last Updated</th>
                <th className="px-5 py-3.5 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-[#1E2C38]">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-sm text-stone-500">
                    Loading content inventory...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-sm text-stone-500">
                    No content items match the selected filters.
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id} className="hover:bg-stone-50/70 dark:hover:bg-[#16212B]/60">
                    <td className="px-5 py-4">
                      <Link
                        to={`/admin/content/${item.id}`}
                        className="font-semibold text-stone-900 hover:text-[#14532D] dark:text-stone-100 dark:hover:text-emerald-400"
                      >
                        {item.title}
                      </Link>
                      <p className="mt-0.5 font-mono text-xs text-stone-500 dark:text-stone-400">
                        {getPublicPathForContent(item.contentType, item.slug)}
                      </p>
                      {item.reviewNote && (
                        <p className="mt-1 text-xs text-amber-700 dark:text-amber-300">
                          Note: {item.reviewNote}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-4 text-xs capitalize text-stone-600 dark:text-stone-300">
                      {item.contentType}
                    </td>
                    <td className="px-4 py-4">
                      <span className={`text-xs font-semibold capitalize ${STATUS_TEXT[item.status] || ''}`}>
                        {item.status.replace('_', ' ')}
                      </span>
                      {item.scheduledPublishAt && (
                        <p className="text-[11px] text-stone-500 dark:text-stone-400 tabular-nums mt-0.5">
                          Scheduled: {formatIsoDateTime(item.scheduledPublishAt)}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-4 text-xs text-stone-500 dark:text-stone-400 tabular-nums whitespace-nowrap">
                      <div>{formatIsoDateTime(item.updatedAt)}</div>
                      <div className="text-[11px]">{item.updatedByName}</div>
                    </td>
                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          to={`/admin/content/${item.id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100 dark:border-[#2B3C4B] dark:text-stone-200 dark:hover:bg-[#192632]"
                        >
                          <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                          Edit
                        </Link>
                        <Link
                          to={`/preview/${item.id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100 dark:border-[#2B3C4B] dark:text-stone-200 dark:hover:bg-[#192632]"
                        >
                          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                          Preview
                        </Link>
                        {canDuplicate && (
                          <button
                            type="button"
                            onClick={() => void handleDuplicate(item.id)}
                            title="Duplicate as new draft"
                            aria-label={`Duplicate ${item.title}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-100 dark:border-[#2B3C4B] dark:text-stone-300 dark:hover:bg-[#192632]"
                          >
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </CmsLayout>
  );
}
