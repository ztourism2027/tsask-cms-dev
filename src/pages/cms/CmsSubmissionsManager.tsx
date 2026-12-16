import { useEffect, useState } from 'react';
import { CheckCircle2, Plus, Trash2, XCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiFetch } from '../../lib/api';
import { formatDisplayDate, getTravelZoneName } from '../../config/site';
import { TsaskDataTable, type TsaskColumn } from '../../components/common/TsaskDataTable';
import { OperatorIntakeForm } from '../../components/forms/OperatorIntakeForm';
import { SeoHead } from '../../components/public/SeoHead';
import type { OperatorSubmission } from '../../types/cms';

export function CmsSubmissionsManager() {
  const { token, user, capabilities } = useAuth();
  const [items, setItems] = useState<OperatorSubmission[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [opStatusFilter, setOpStatusFilter] = useState('');
  const [selected, setSelected] = useState<OperatorSubmission | null>(null);
  const [reviewNote, setReviewNote] = useState('');
  const [showIntakeModal, setShowIntakeModal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const load = () => {
    if (!token) return;
    const params = new URLSearchParams();
    if (statusFilter) params.set('status', statusFilter);
    if (typeFilter) params.set('type', typeFilter);
    if (opStatusFilter) params.set('operatingStatus', opStatusFilter);
    apiFetch<{ items: OperatorSubmission[] }>(`/api/admin/submissions?${params.toString()}`, { token })
      .then((res) => setItems(res.items || []));
  };

  useEffect(() => {
    load();
  }, [token, statusFilter, typeFilter, opStatusFilter]);

  const handleDecision = async (id: string, decision: 'approve_publish' | 'approve_draft' | 'reject') => {
    if (!token) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await apiFetch<{ item: OperatorSubmission; outcome: string }>(
        `/api/admin/submissions/${id}/review`,
        {
          method: 'POST',
          token,
          body: JSON.stringify({ decision, reviewNote }),
        }
      );
      setFeedback(`Submission ${res.item.referenceCode} processed (${res.outcome}).`);
      setSelected(res.item);
      setReviewNote('');
      load();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to process decision.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!token) return;
    await apiFetch(`/api/admin/submissions/${id}`, { method: 'DELETE', token });
    if (selected?.id === id) setSelected(null);
    load();
  };

  const columns: TsaskColumn<OperatorSubmission>[] = [
    {
      key: 'ref',
      header: 'Reference',
      accessor: (r) => r.referenceCode,
      render: (r) => (
        <button
          type="button"
          onClick={() => setSelected(r)}
          className="font-bold text-[#00558C] hover:underline dark:text-[#41B6E6]"
        >
          {r.referenceCode}
        </button>
      ),
    },
    { key: 'business', header: 'Business Name', accessor: (r) => r.businessName },
    { key: 'type', header: 'Type', accessor: (r) => r.submissionType.replace(/_/g, ' ') },
    { key: 'opStatus', header: 'Operating', accessor: (r) => r.operatingStatus },
    { key: 'status', header: 'Queue Status', accessor: (r) => r.status.replace(/_/g, ' ') },
    { key: 'created', header: 'Submitted', accessor: (r) => formatDisplayDate(r.createdAt) },
  ];

  return (
    <div className="space-y-6">
      <SeoHead title="Operator Submissions Queue" noindex />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#003457] dark:text-white">
            Operator Submissions & Intake Queue
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Review operator listing applications, update requests, deactivations, and seasonal travel offers.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowIntakeModal((p) => !p)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#046A38] px-4 py-2 text-xs font-bold text-white hover:bg-[#03552d]"
        >
          <Plus className="h-4 w-4" />
          {showIntakeModal ? 'Hide Staff Intake Form' : 'New Staff Intake Submission'}
        </button>
      </div>

      {feedback && (
        <div className="rounded-lg border border-sky-200 bg-sky-50 px-4 py-2.5 text-xs font-semibold text-sky-900 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-200">
          {feedback}
        </div>
      )}

      {showIntakeModal && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#273E54] dark:bg-[#132232]">
          <OperatorIntakeForm
            mode="cms"
            authToken={token}
            onSuccess={() => {
              load();
              setShowIntakeModal(false);
            }}
          />
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold dark:border-[#273E54] dark:bg-[#132232] dark:text-white"
        >
          <option value="">All Queue Statuses</option>
          <option value="pending_review">Pending Review</option>
          <option value="approved_published">Approved & Published</option>
          <option value="approved_draft">Approved as Draft</option>
          <option value="rejected">Rejected</option>
        </select>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold dark:border-[#273E54] dark:bg-[#132232] dark:text-white"
        >
          <option value="">All Submission Types</option>
          <option value="new_listing">New Listing</option>
          <option value="update_listing">Update Existing Listing</option>
          <option value="deactivate_listing">Deactivate Listing</option>
          <option value="travel_offer">Travel Offer</option>
        </select>

        <select
          value={opStatusFilter}
          onChange={(e) => setOpStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold dark:border-[#273E54] dark:bg-[#132232] dark:text-white"
        >
          <option value="">All Operating States</option>
          <option value="active">Operating: Active</option>
          <option value="inactive">Operating: Inactive / Closed</option>
        </select>
      </div>

      <TsaskDataTable
        data={items}
        columns={columns}
        rowKey={(r) => r.id}
        exportFilename="tsask-operator-submissions"
        reportMeta={{ title: 'Operator Submissions Queue' }}
      />

      {selected && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 dark:border-[#273E54] dark:bg-[#132232]">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4 dark:border-[#273E54]">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#046A38] dark:text-[#41B6E6]">
                {selected.referenceCode} • {selected.submissionType.replace(/_/g, ' ')}
              </p>
              <h2 className="mt-1 text-xl font-extrabold text-[#003457] dark:text-white">
                {selected.offerTitle || selected.businessName}
              </h2>
              <p className="text-xs text-slate-500">
                Contact: {selected.contactName} ({selected.contactEmail}) • {getTravelZoneName(selected.travelZone)}
              </p>
            </div>
            {['administrator', 'editor'].includes(user?.role || '') && (
              <button
                type="button"
                onClick={() => void handleDelete(selected.id)}
                className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50 dark:border-red-900"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
            <div>
              <p className="text-xs font-bold uppercase text-slate-500">Short Description</p>
              <p className="mt-1 text-slate-700 dark:text-slate-200">{selected.shortDescription}</p>
            </div>
            <div>
              <p className="text-xs font-bold uppercase text-slate-500">Full Details</p>
              <p className="mt-1 text-slate-700 dark:text-slate-200">{selected.fullDetails || '—'}</p>
            </div>
          </div>

          {capabilities?.canReviewSubmissions && (
            <div className="space-y-3 border-t border-slate-200 pt-4 dark:border-[#273E54]">
              <input
                type="text"
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                placeholder="Reviewer notes..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
              />
              <div className="flex flex-wrap gap-2">
                {user?.role === 'administrator' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleDecision(selected.id, 'approve_publish')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#046A38] px-4 py-2 text-xs font-bold text-white hover:bg-[#03552d]"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Approve & Publish Live
                  </button>
                )}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleDecision(selected.id, 'approve_draft')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#00558C] px-4 py-2 text-xs font-bold text-white hover:bg-[#003457]"
                >
                  Approve as Draft
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleDecision(selected.id, 'reject')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 px-4 py-2 text-xs font-bold text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-300"
                >
                  <XCircle className="h-4 w-4" />
                  Reject
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
