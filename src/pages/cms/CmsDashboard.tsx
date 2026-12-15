import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  Image as ImageIcon,
  Plus,
  Tag,
} from 'lucide-react';
import { CmsLayout } from '../../components/cms/CmsLayout';
import { SeoHead } from '../../components/public/SeoHead';
import { useAuth } from '../../context/AuthContext';
import { fetchAdminDashboard } from '../../lib/api';
import { formatIsoDateTime } from '../../config/site';
import type { ContentStatus, DashboardMetrics } from '../../types/cms';

const STATUS_STYLE: Record<ContentStatus, string> = {
  draft: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200',
  in_review: 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300',
  approved: 'bg-sky-100 text-sky-900 dark:bg-sky-950/60 dark:text-sky-300',
  scheduled: 'bg-violet-100 text-violet-900 dark:bg-violet-950/60 dark:text-violet-300',
  published: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300',
  archived: 'bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
};

export function CmsDashboard() {
  const { token, user } = useAuth();
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) return;
    fetchAdminDashboard(token)
      .then(setMetrics)
      .catch((err) => setError((err as Error).message));
  }, [token]);

  const canCreate = user && ['administrator', 'editor', 'author'].includes(user.role);

  function getEditLink(entry: DashboardMetrics['recentChanges'][number]): string {
    if (entry.entityType === 'listing') return `/admin/listings/${entry.id}`;
    if (entry.entityType === 'event') return `/admin/events`;
    if (entry.entityType === 'offer') return `/admin/offers`;
    return `/admin/content/${entry.id}`;
  }

  return (
    <CmsLayout
      title="Editorial & Listings Dashboard"
      actions={
        canCreate && (
          <Link
            to="/admin/listings/new"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#00558C] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#004878] dark:bg-[#41B6E6] dark:text-slate-950"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New Listing</span>
          </Link>
        )
      }
    >
      <SeoHead
        title="CMS Dashboard"
        description="Tourism Saskatchewan CMS overview for business listings, events, travel offers, and editorial pages."
        pathname="/admin"
        noIndex
      />

      {error && (
        <div role="alert" className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-200">
          {error}
        </div>
      )}

      {!metrics ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-28 animate-pulse rounded-2xl bg-white dark:bg-[#0D1824]" />
          ))}
        </div>
      ) : (
        <div className="space-y-8">
          {/* Primary Entity KPIs */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Link
              to="/admin/listings"
              className="rounded-2xl border border-slate-200 bg-white p-5 transition-colors hover:border-[#00558C] dark:border-[#1E3246] dark:bg-[#0D1824]"
            >
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                <span className="text-xs font-semibold uppercase tracking-wide">Operator Listings</span>
                <Building2 className="h-4 w-4 text-[#00558C] dark:text-[#41B6E6]" aria-hidden="true" />
              </div>
              <p className="mt-2 font-display text-3xl font-semibold text-slate-900 dark:text-white">
                {metrics.listingsTotal}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {metrics.listingsPublished} live &middot;{' '}
                <span className={metrics.listingsIncomplete > 0 ? 'font-semibold text-amber-700 dark:text-amber-300' : ''}>
                  {metrics.listingsIncomplete} incomplete
                </span>
              </p>
            </Link>

            <Link
              to="/admin/events"
              className="rounded-2xl border border-slate-200 bg-white p-5 transition-colors hover:border-[#00558C] dark:border-[#1E3246] dark:bg-[#0D1824]"
            >
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                <span className="text-xs font-semibold uppercase tracking-wide">Events</span>
                <Calendar className="h-4 w-4 text-[#00558C] dark:text-[#41B6E6]" aria-hidden="true" />
              </div>
              <p className="mt-2 font-display text-3xl font-semibold text-slate-900 dark:text-white">
                {metrics.eventsTotal}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {metrics.eventsPublished} published
              </p>
            </Link>

            <Link
              to="/admin/offers"
              className="rounded-2xl border border-slate-200 bg-white p-5 transition-colors hover:border-[#00558C] dark:border-[#1E3246] dark:bg-[#0D1824]"
            >
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                <span className="text-xs font-semibold uppercase tracking-wide">Travel Offers</span>
                <Tag className="h-4 w-4 text-[#996017] dark:text-amber-300" aria-hidden="true" />
              </div>
              <p className="mt-2 font-display text-3xl font-semibold text-slate-900 dark:text-white">
                {metrics.offersTotal}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {metrics.offersPublished} published (non-expired live)
              </p>
            </Link>

            <Link
              to="/admin/content"
              className="rounded-2xl border border-slate-200 bg-white p-5 transition-colors hover:border-[#00558C] dark:border-[#1E3246] dark:bg-[#0D1824]"
            >
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                <span className="text-xs font-semibold uppercase tracking-wide">Pages &amp; Stories</span>
                <FileText className="h-4 w-4 text-[#046A38] dark:text-emerald-400" aria-hidden="true" />
              </div>
              <p className="mt-2 font-display text-3xl font-semibold text-slate-900 dark:text-white">
                {metrics.totalItems}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {metrics.mediaCount} media assets in library
              </p>
            </Link>
          </div>

          {/* Workflow Pipeline Strip across ALL CMS record types */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#1E3246] dark:bg-[#0D1824]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                Combined Editorial &amp; Operator Workflow Queue
              </h2>
              {metrics.listingsIncomplete > 0 && (
                <Link
                  to="/admin/listings?incomplete=true"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 dark:border-amber-700/50 dark:bg-amber-950/40 dark:text-amber-200"
                >
                  <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Review {metrics.listingsIncomplete} incomplete operator listing(s)</span>
                </Link>
              )}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {[
                { label: 'Draft', count: metrics.draftCount, icon: FileText },
                { label: 'In Review', count: metrics.inReviewCount, icon: Clock },
                { label: 'Approved', count: metrics.approvedCount, icon: CheckCircle2 },
                { label: 'Scheduled', count: metrics.scheduledCount, icon: Calendar },
                { label: 'Published', count: metrics.publishedCount, icon: CheckCircle2 },
                { label: 'Media Assets', count: metrics.mediaCount, icon: ImageIcon },
              ].map((stat) => {
                const Icon = stat.icon;
                return (
                  <div
                    key={stat.label}
                    className="rounded-xl border border-slate-200 bg-[#F5F7FA] p-3.5 dark:border-[#1E3246] dark:bg-[#132232]"
                  >
                    <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{stat.label}</span>
                    </div>
                    <p className="mt-1.5 font-display text-2xl font-semibold text-slate-900 dark:text-white">
                      {stat.count}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Recent Updates + Audit Activity */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7 dark:border-[#1E3246] dark:bg-[#0D1824]">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                  Recent Record Activity
                </h2>
                <Link to="/admin/listings" className="text-xs font-semibold text-[#00558C] hover:underline dark:text-[#41B6E6]">
                  Manage Listings &rarr;
                </Link>
              </div>
              <div className="mt-4 divide-y divide-slate-100 dark:divide-[#1E3246]">
                {metrics.recentChanges.map((item) => (
                  <div key={`${item.entityType}-${item.id}`} className="flex items-center justify-between gap-4 py-3">
                    <div className="min-w-0">
                      <Link
                        to={getEditLink(item)}
                        className="block truncate text-sm font-semibold text-slate-900 hover:text-[#00558C] dark:text-white dark:hover:text-[#41B6E6]"
                      >
                        {item.title}
                      </Link>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        <span className="uppercase">{item.entityType}</span> &middot; {item.subType} &middot; Updated{' '}
                        {formatIsoDateTime(item.updatedAt)} by {item.updatedByName}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-md px-2 py-0.5 text-[11px] font-semibold capitalize ${
                        STATUS_STYLE[item.status]
                      }`}
                    >
                      {item.status.replace('_', ' ')}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5 dark:border-[#1E3246] dark:bg-[#0D1824]">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                  Latest Audit Events
                </h2>
                <Link
                  to="/admin/audit"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#00558C] hover:underline dark:text-[#41B6E6]"
                >
                  <span>Full log</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
              <div className="mt-4 space-y-3">
                {metrics.recentAudit.length === 0 ? (
                  <p className="text-sm text-slate-500 dark:text-slate-400">No audit entries recorded yet.</p>
                ) : (
                  metrics.recentAudit.map((entry) => (
                    <div key={entry.id} className="rounded-xl bg-[#F5F7FA] p-3 text-xs dark:bg-[#132232]">
                      <div className="flex items-center justify-between gap-2 font-semibold text-slate-800 dark:text-slate-100">
                        <span className="font-mono text-[11px] text-[#00558C] dark:text-[#41B6E6]">{entry.action}</span>
                        <span className="text-[11px] font-normal text-slate-500">{formatIsoDateTime(entry.createdAt)}</span>
                      </div>
                      <p className="mt-1 text-slate-600 dark:text-slate-300">{entry.details}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        {entry.actorName} ({entry.actorRole})
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </CmsLayout>
  );
}
