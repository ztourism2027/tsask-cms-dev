import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { apiFetch } from '../../lib/api';
import { formatDisplayDate } from '../../config/site';
import { TsaskDataTable, type TsaskColumn } from '../../components/common/TsaskDataTable';
import { SeoHead } from '../../components/public/SeoHead';
import type { AuditLogEntry } from '../../types/cms';

export function CmsAuditLog() {
  const { token, user } = useAuth();
  const [items, setItems] = useState<AuditLogEntry[]>([]);
  const [actionFilter, setActionFilter] = useState('all');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    setError(null);
    const params = new URLSearchParams();
    if (actionFilter !== 'all') params.set('action', actionFilter);
    apiFetch<{ items: AuditLogEntry[] }>(`/api/admin/audit?${params.toString()}`, { token })
      .then((res) => setItems(res.items || []))
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to view audit log.'));
  }, [token, actionFilter]);

  if (user?.role === 'author') {
    return (
      <div className="rounded-xl border border-amber-300 bg-amber-50 p-6 text-sm text-amber-900">
        The system Audit Log is restricted to Administrators, Editors, and Reviewers.
      </div>
    );
  }

  const columns: TsaskColumn<AuditLogEntry>[] = [
    { key: 'time', header: 'Timestamp', accessor: (r) => formatDisplayDate(r.createdAt) },
    { key: 'actor', header: 'Actor', accessor: (r) => `${r.actorName} (${r.actorRole})` },
    { key: 'action', header: 'Action', accessor: (r) => r.action },
    { key: 'entity', header: 'Entity', accessor: (r) => `${r.entityType}:${r.entityId}` },
    { key: 'details', header: 'Details', accessor: (r) => r.details },
  ];

  return (
    <div className="space-y-6">
      <SeoHead title="CMS Audit Log" noindex />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#003457] dark:text-white">System Audit Log</h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Immutable chronological log of authentication, workflow approvals, publication, and configuration events.
          </p>
        </div>
        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold dark:border-[#273E54] dark:bg-[#132232] dark:text-white"
        >
          <option value="all">All Actions</option>
          <option value="workflow.">Workflow Transitions</option>
          <option value="submission.">Operator Submissions</option>
          <option value="listing.">Business Listings</option>
          <option value="event.">Events Calendar</option>
          <option value="offer.">Travel Offers</option>
          <option value="content.">Pages & Articles</option>
          <option value="auth.">Authentication</option>
        </select>
      </div>

      {error && <div className="rounded-lg border border-red-300 bg-red-50 px-4 py-2 text-xs font-semibold text-red-800">{error}</div>}

      <TsaskDataTable
        data={items}
        columns={columns}
        rowKey={(r) => r.id}
        exportFilename="tsask-audit-log"
        reportMeta={{ title: 'CMS Security & Editorial Audit Log' }}
      />
    </div>
  );
}
