import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { fetchAuditLogs } from '../../lib/api';
import type { AuditLogEntry } from '../../types/cms';
import { formatIsoDateTime } from '../../config/site';
import { CmsLayout } from '../../components/cms/CmsLayout';
import { SeoHead } from '../../components/public/SeoHead';

const ACTION_FILTERS = [
  { value: 'all', label: 'All Events' },
  { value: 'content.', label: 'Content Changes' },
  { value: 'workflow.', label: 'Workflow & Publishing' },
  { value: 'revision.', label: 'Revision Restores' },
  { value: 'media.', label: 'Media Assets' },
  { value: 'auth.', label: 'Authentication & Access' },
  { value: 'user.', label: 'User Administration' },
];

export function CmsAuditLog() {
  const { token } = useAuth();
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    let active = true;
    setLoading(true);
    fetchAuditLogs(token, filter)
      .then((rows) => {
        if (active) setLogs(rows);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token, filter]);

  return (
    <CmsLayout title="Audit Trail">
      <SeoHead
        title="CMS Audit Trail"
        description="Append-only editorial and security audit log."
        pathname="/admin/audit"
        noIndex
      />

      <p className="text-sm text-stone-600 dark:text-stone-300 max-w-3xl">
        Every login, permission denial, draft save, approval, publication, revision restoration, and
        media action is recorded in an append-only server audit log. Restoring an earlier revision
        never erases prior history.
      </p>

      <div
        role="group"
        aria-label="Filter audit events"
        className="mt-5 inline-flex flex-wrap gap-1 rounded-xl border border-stone-200 bg-white p-1 dark:border-[#22303C] dark:bg-[#111A22]"
      >
        {ACTION_FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            onClick={() => setFilter(f.value)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              filter === f.value
                ? 'bg-[#14532D] text-white dark:bg-emerald-500 dark:text-[#052E16]'
                : 'text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="mt-6 overflow-hidden rounded-xl border border-stone-200 bg-white dark:border-[#22303C] dark:bg-[#111A22]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-stone-200 bg-stone-50 text-xs text-stone-500 dark:border-[#22303C] dark:bg-[#0E161E] dark:text-stone-400">
              <tr>
                <th className="px-5 py-3 font-semibold">Timestamp</th>
                <th className="px-4 py-3 font-semibold">Action</th>
                <th className="px-4 py-3 font-semibold">Actor</th>
                <th className="px-5 py-3 font-semibold">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-[#1E2C38]">
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-5 py-8 text-center text-sm text-stone-500">
                    Loading audit events...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-5 py-8 text-center text-sm text-stone-500">
                    No matching audit records.
                  </td>
                </tr>
              ) : (
                logs.map((entry) => (
                  <tr key={entry.id}>
                    <td className="px-5 py-3.5 font-mono text-xs text-stone-500 dark:text-stone-400 tabular-nums whitespace-nowrap">
                      {formatIsoDateTime(entry.createdAt)}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs font-medium text-stone-900 dark:text-stone-100 whitespace-nowrap">
                      {entry.action}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-stone-700 dark:text-stone-300 whitespace-nowrap">
                      {entry.actorName} <span className="text-stone-400">({entry.actorRole})</span>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-stone-600 dark:text-stone-300">
                      {entry.details}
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
