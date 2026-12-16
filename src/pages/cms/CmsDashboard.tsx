import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Building2, Calendar, FileText, Image as ImageIcon, Inbox, Tag } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiFetch } from '../../lib/api';
import { formatDisplayDate, statusBadgeClass, statusLabel } from '../../config/site';
import { SeoHead } from '../../components/public/SeoHead';
import type { AuditLogEntry } from '../../types/cms';

interface DashboardCounts {
  total: number;
  draft: number;
  in_review: number;
  approved: number;
  scheduled: number;
  published: number;
  archived: number;
}

interface DashboardPayload {
  pages: DashboardCounts;
  listings: DashboardCounts;
  events: DashboardCounts;
  offers: DashboardCounts;
  listingsIncomplete: number;
  mediaCount: number;
  pendingSubmissions: number;
  recentChanges: Array<{
    entityType: string;
    id: string;
    title: string;
    status: string;
    updatedAt: string;
    updatedByName: string;
  }>;
  recentAudit: AuditLogEntry[];
}

export function CmsDashboard() {
  const { token, user } = useAuth();
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    apiFetch<DashboardPayload>('/api/admin/dashboard', { token })
      .then(setData)
      .finally(() => setLoading(false));
  }, [token]);

  if (loading || !data) {
    return <div className="py-12 text-center text-sm text-slate-500">Loading dashboard metrics...</div>;
  }

  const cards = [
    { label: 'Business Listings', stats: data.listings, icon: Building2, to: '/admin/listings' },
    { label: 'Events Calendar', stats: data.events, icon: Calendar, to: '/admin/events' },
    { label: 'Travel Offers', stats: data.offers, icon: Tag, to: '/admin/offers' },
    { label: 'Pages & Articles', stats: data.pages, icon: FileText, to: '/admin/content' },
  ];

  return (
    <div className="space-y-8">
      <SeoHead title="CMS Dashboard" noindex />

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#003457] dark:text-white">
            Welcome back, {user?.name}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Real-time overview across editorial workflow, directory listings, and operator intake.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/admin/submissions"
            className="inline-flex items-center gap-2 rounded-lg bg-[#046A38] px-4 py-2 text-xs font-bold text-white hover:bg-[#03552d]"
          >
            <Inbox className="h-4 w-4" />
            Pending Submissions ({data.pendingSubmissions})
          </Link>
          <Link
            to="/admin/media"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-[#273E54] dark:bg-[#132232] dark:text-slate-200"
          >
            <ImageIcon className="h-4 w-4" />
            Media Library ({data.mediaCount})
          </Link>
        </div>
      </div>

      {data.listingsIncomplete > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <span>
              <strong>{data.listingsIncomplete}</strong> business listing(s) are missing images, website URLs, or full descriptions.
            </span>
          </div>
          <Link to="/admin/listings?incomplete=true" className="text-xs font-bold underline">
            Review Incomplete Listings →
          </Link>
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Link
              key={c.label}
              to={c.to}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-[#00558C] dark:border-[#273E54] dark:bg-[#132232]"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {c.label}
                </span>
                <Icon className="h-5 w-5 text-[#00558C] dark:text-[#41B6E6]" />
              </div>
              <p className="mt-2 text-3xl font-extrabold text-[#003457] dark:text-white">{c.stats.total}</p>
              <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                <span className="text-emerald-700 dark:text-emerald-300">{c.stats.published} Published</span>
                <span>•</span>
                <span>{c.stats.in_review} In Review</span>
                <span>•</span>
                <span>{c.stats.draft} Draft</span>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Recent Changes & Audit */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-[#273E54] dark:bg-[#132232]">
          <h2 className="mb-4 text-sm font-extrabold uppercase tracking-wider text-[#003457] dark:text-[#41B6E6]">
            Recent Content & Listing Updates
          </h2>
          <div className="divide-y divide-slate-100 dark:divide-[#273E54]">
            {data.recentChanges.map((item) => (
              <div key={`${item.entityType}-${item.id}`} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <Link
                    to={item.entityType === 'listing' ? `/admin/listings/${item.id}` : `/admin/content/${item.id}`}
                    className="block truncate text-sm font-bold text-[#003457] hover:underline dark:text-white"
                  >
                    {item.title}
                  </Link>
                  <p className="text-[11px] text-slate-500">
                    {item.entityType} • {item.updatedByName} • {formatDisplayDate(item.updatedAt)}
                  </p>
                </div>
                <span className={`shrink-0 rounded px-2 py-0.5 text-[11px] font-bold ${statusBadgeClass(item.status)}`}>
                  {statusLabel(item.status)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-[#273E54] dark:bg-[#132232]">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#003457] dark:text-[#41B6E6]">
              Recent Audit Events
            </h2>
            {user?.role !== 'author' && (
              <Link to="/admin/audit" className="text-xs font-bold text-[#00558C] hover:underline dark:text-[#41B6E6]">
                Full Audit Log →
              </Link>
            )}
          </div>
          <div className="divide-y divide-slate-100 dark:divide-[#273E54]">
            {data.recentAudit.map((log) => (
              <div key={log.id} className="py-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#003457] dark:text-white">{log.action}</span>
                  <span className="text-[11px] text-slate-400">{formatDisplayDate(log.createdAt)}</span>
                </div>
                <p className="mt-0.5 text-slate-600 dark:text-slate-300">
                  {log.actorName} ({log.actorRole}) — {log.details}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
