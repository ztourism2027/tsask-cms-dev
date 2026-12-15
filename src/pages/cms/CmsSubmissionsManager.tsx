import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  FilePlus2,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Plus,
  RefreshCw,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { CmsLayout } from '../../components/cms/CmsLayout';
import TsaskDataTable, { type TsaskDataTableColumn } from '../../components/common/TsaskDataTable';
import OperatorIntakeForm from '../../components/forms/OperatorIntakeForm';
import { useAuth } from '../../context/AuthContext';
import {
  EXPERIENCE_PROVIDER_MAP,
  TRAVEL_ZONE_MAP,
  formatIsoDateTime,
  resolveAssetUrl,
} from '../../config/site';
import {
  deleteAdminSubmission,
  fetchAdminSubmissions,
  reviewAdminSubmission,
} from '../../lib/api';
import type { OperatorSubmission } from '../../types/cms';

const TYPE_LABELS: Record<string, string> = {
  new_listing: 'New Operator Listing',
  update_listing: 'Update Existing Listing',
  deactivate_listing: 'Mark Inactive / Remove Ad',
  travel_offer: 'Travel Offer Intake',
};

const STATUS_BADGES: Record<string, { label: string; className: string }> = {
  pending_review: { label: 'Pending Review', className: 'bg-amber-100 text-amber-900 border-amber-200' },
  approved_published: { label: 'Approved & Live', className: 'bg-emerald-100 text-emerald-900 border-emerald-200' },
  approved_draft: { label: 'Approved (Draft)', className: 'bg-sky-100 text-sky-900 border-sky-200' },
  rejected: { label: 'Rejected', className: 'bg-red-100 text-red-900 border-red-200' },
};

export function CmsSubmissionsManager() {
  const { token, user } = useAuth();
  const [items, setItems] = useState<OperatorSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [opStatusFilter, setOpStatusFilter] = useState('all');
  const [selected, setSelected] = useState<OperatorSubmission | null>(null);
  const [showIntakeForm, setShowIntakeForm] = useState(false);

  const [reviewNote, setReviewNote] = useState('');
  const [busyDecision, setBusyDecision] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const canReview = user?.role === 'administrator' || user?.role === 'editor';

  const loadSubmissions = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const list = await fetchAdminSubmissions(token, {
        status: statusFilter,
        submissionType: typeFilter,
        operatingStatus: opStatusFilter,
      });
      setItems(list);
      setSelected((prev) => (prev ? list.find((s) => s.id === prev.id) || null : null));
    } catch (err) {
      setFeedback({ type: 'error', message: (err as Error).message });
    } finally {
      setLoading(false);
    }
  }, [token, statusFilter, typeFilter, opStatusFilter]);

  useEffect(() => {
    loadSubmissions();
  }, [loadSubmissions]);

  const pendingCount = useMemo(
    () => items.filter((i) => i.status === 'pending_review').length,
    [items]
  );
  const inactiveCount = useMemo(
    () => items.filter((i) => i.operatingStatus === 'inactive').length,
    [items]
  );

  const handleReview = async (decision: 'approve_publish' | 'approve_draft' | 'reject') => {
    if (!token || !selected) return;
    setBusyDecision(decision);
    setFeedback(null);
    try {
      const res = await reviewAdminSubmission(token, selected.id, {
        decision,
        reviewNote: reviewNote.trim() || undefined,
      });
      setFeedback({ type: 'success', message: res.outcome });
      setReviewNote('');
      await loadSubmissions();
      setSelected(res.item);
    } catch (err) {
      setFeedback({ type: 'error', message: (err as Error).message });
    } finally {
      setBusyDecision(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!token) return;
    setFeedback(null);
    try {
      await deleteAdminSubmission(token, id);
      setConfirmDeleteId(null);
      if (selected?.id === id) setSelected(null);
      setFeedback({ type: 'success', message: 'Submission record removed from the queue.' });
      await loadSubmissions();
    } catch (err) {
      setFeedback({ type: 'error', message: (err as Error).message });
    }
  };

  const columns = useMemo<TsaskDataTableColumn<OperatorSubmission>[]>(
    () => [
      {
        key: 'referenceCode',
        header: 'Ref Code',
        getTextValue: (r) => r.referenceCode,
        render: (r) => (
          <div>
            <p className="font-mono text-xs font-bold text-slate-900">{r.referenceCode}</p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {r.sourceChannel === 'cms_intake' ? 'CMS Staff Intake' : 'External Portal'}
            </p>
          </div>
        ),
      },
      {
        key: 'businessName',
        header: 'Operator / Offer',
        getTextValue: (r) =>
          `${r.businessName}${r.offerTitle ? ` — ${r.offerTitle}` : ''} (${r.community || 'Saskatchewan'})`,
        render: (r) => (
          <div>
            <p className="font-semibold text-slate-900">{r.businessName}</p>
            {r.offerTitle && <p className="text-xs text-[#00558C] font-medium mt-0.5">Offer: {r.offerTitle}</p>}
            <p className="text-xs text-slate-500 mt-0.5">
              {r.community || 'Saskatchewan'} · {TRAVEL_ZONE_MAP[r.travelZone]?.name || r.travelZone}
            </p>
          </div>
        ),
      },
      {
        key: 'submissionType',
        header: 'Request Type',
        getTextValue: (r) => TYPE_LABELS[r.submissionType] || r.submissionType,
        render: (r) => (
          <div>
            <span className="text-xs font-semibold text-slate-800">
              {TYPE_LABELS[r.submissionType] || r.submissionType}
            </span>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {EXPERIENCE_PROVIDER_MAP[r.listingType]?.label || r.listingType}
            </p>
          </div>
        ),
      },
      {
        key: 'operatingStatus',
        header: 'Operating Status',
        getTextValue: (r) => (r.operatingStatus === 'inactive' ? 'Inactive (Remove Ad)' : 'Active'),
        render: (r) =>
          r.operatingStatus === 'inactive' ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-red-100 text-red-800 border border-red-200">
              <AlertTriangle className="w-3 h-3" /> Inactive / Remove
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-[#046A38] border border-emerald-200">
              <CheckCircle2 className="w-3 h-3" /> Active
            </span>
          ),
      },
      {
        key: 'contactName',
        header: 'Submitted By',
        getTextValue: (r) => `${r.contactName} (${r.contactEmail})`,
        render: (r) => (
          <div className="text-xs">
            <p className="font-medium text-slate-900">{r.contactName}</p>
            <p className="text-slate-500">{r.contactEmail}</p>
          </div>
        ),
      },
      {
        key: 'status',
        header: 'Review Status',
        getTextValue: (r) => STATUS_BADGES[r.status]?.label || r.status,
        render: (r) => {
          const badge = STATUS_BADGES[r.status] || {
            label: r.status,
            className: 'bg-slate-100 text-slate-700 border-slate-200',
          };
          return (
            <div>
              <span className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-bold border ${badge.className}`}>
                {badge.label}
              </span>
              {r.reviewedByName && (
                <p className="text-[10px] text-slate-500 mt-1">by {r.reviewedByName}</p>
              )}
            </div>
          );
        },
      },
      {
        key: 'createdAt',
        header: 'Submitted',
        getTextValue: (r) => formatIsoDateTime(r.createdAt),
        getSortValue: (r) => r.createdAt,
        render: (r) => <span className="text-xs text-slate-600 whitespace-nowrap">{formatIsoDateTime(r.createdAt)}</span>,
      },
      {
        key: 'actions',
        header: 'Review',
        sortable: false,
        excludeFromExport: true,
        getTextValue: () => '',
        render: (r) => (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setSelected(r);
              setReviewNote(r.reviewNote || '');
            }}
            className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#00558C] text-white hover:bg-[#003457] whitespace-nowrap"
          >
            {r.status === 'pending_review' ? 'Review' : 'Inspect'}
          </button>
        ),
      },
    ],
    []
  );

  return (
    <CmsLayout
      title="Operator Intake & Review Queue"
      subtitle="Review external operator submissions, uploaded photography, travel offers, and inactive business deactivation requests before publishing to the website."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/operator-submission"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ExternalLink className="w-3.5 h-3.5" /> Public Operator Form
          </Link>
          <button
            type="button"
            onClick={() => setShowIntakeForm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#046A38] text-white text-xs font-bold hover:bg-[#03542C]"
          >
            {showIntakeForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            {showIntakeForm ? 'Close CMS Intake Form' : 'New Operator / Offer Intake Form'}
          </button>
        </div>
      }
    >
      <div className="space-y-6">
        {feedback && (
          <div
            role="status"
            className={`rounded-xl px-4 py-3 text-sm font-medium flex items-center justify-between gap-3 border ${
              feedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-red-50 border-red-200 text-red-900'
            }`}
          >
            <span>{feedback.message}</span>
            <button type="button" onClick={() => setFeedback(null)} className="p-1 hover:opacity-70">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Unified Operator Intake Form embedded directly inside CMS */}
        {showIntakeForm && (
          <div className="rounded-xl border border-[#046A38]/30 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-4 mb-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <FilePlus2 className="w-5 h-5 text-[#046A38]" />
                  Unified Operator Listing &amp; Travel Offer Intake Form (CMS Staff Entry)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Use the same standardized intake form as the external portal to enter phone/email operator updates,
                  travel offers, or deactivation requests directly into the review queue.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowIntakeForm(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
                aria-label="Close intake form"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <OperatorIntakeForm
              mode="cms"
              authToken={token}
              defaultContactName={user?.name || ''}
              defaultContactEmail={user?.email || ''}
              onSubmitted={() => {
                loadSubmissions();
              }}
            />
          </div>
        )}

        {/* Filter Bar */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-800"
            >
              <option value="all">All Review Statuses</option>
              <option value="pending_review">Pending Review</option>
              <option value="approved_published">Approved &amp; Published</option>
              <option value="approved_draft">Approved as Draft</option>
              <option value="rejected">Rejected</option>
            </select>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-800"
            >
              <option value="all">All Request Types</option>
              <option value="new_listing">New Operator Listing</option>
              <option value="update_listing">Update Existing Listing</option>
              <option value="deactivate_listing">Mark Inactive / Remove Ad</option>
              <option value="travel_offer">Travel Offer Intake</option>
            </select>

            <select
              value={opStatusFilter}
              onChange={(e) => setOpStatusFilter(e.target.value)}
              className="px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-800"
            >
              <option value="all">All Operating Statuses</option>
              <option value="active">Active Businesses</option>
              <option value="inactive">Inactive / Deactivation Requests</option>
            </select>
          </div>

          <button
            type="button"
            onClick={loadSubmissions}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh Queue
          </button>
        </div>

        {/* DataTable */}
        {loading ? (
          <div className="py-12 text-center text-slate-500 flex items-center justify-center gap-2">
            <Loader2 className="w-5 h-5 animate-spin text-[#046A38]" /> Loading operator intake queue...
          </div>
        ) : (
          <TsaskDataTable
            title="Operator Submissions & Deactivation Queue"
            subtitle={`${items.length} submission(s) · ${pendingCount} awaiting review · ${inactiveCount} inactive/removal request(s)`}
            statusNotice={
              pendingCount > 0
                ? {
                    label: 'Review queue notice',
                    message: `${pendingCount} operator submission(s) require Tourism Saskatchewan staff verification before changes appear on or are removed from the public website.`,
                  }
                : undefined
            }
            searchLabel="SEARCH ALL SUBMISSION FIELDS"
            searchPlaceholder="Ref code, operator name, contact, offer title, community, status..."
            rows={items}
            rowKey={(r) => r.id}
            columns={columns}
            defaultSortKey="createdAt"
            defaultSortDir="desc"
            defaultPageSize={10}
            selectedRowKey={selected?.id || null}
            onRowClick={(r) => {
              setSelected(r);
              setReviewNote(r.reviewNote || '');
            }}
            exportConfig={{
              filenameBase: 'tourism-saskatchewan-operator-submissions',
              reportSubtitle: 'OPERATOR INTAKE & REVIEW QUEUE — OFFICIAL CMS RECORD',
              refPrefix: 'TS-SUB',
              statusLabel: pendingCount > 0 ? `${pendingCount} Pending Review` : 'All Reviewed',
              generatedBy: user ? `${user.name} (${user.role})` : 'Tourism Saskatchewan CMS',
              department: 'Operator Relations & Listings CMS',
              filterSummary: `Status: ${statusFilter}, Type: ${typeFilter}, Operating: ${opStatusFilter}`,
              buildMetadata: (matching) => [
                { label: 'Reviewed By:', value: user ? `${user.name} (${user.email})` : 'CMS Reviewer' },
                { label: 'Report Date:', value: new Date().toLocaleDateString('en-CA', { year: 'numeric', month: 'short', day: '2-digit' }) },
                { label: 'Matching Requests:', value: String(matching.length) },
                { label: 'Department:', value: 'Tourism Saskatchewan — Operator Relations' },
                { label: 'Pending Review:', value: String(matching.filter((m) => m.status === 'pending_review').length) },
                { label: 'Inactive / Removal:', value: String(matching.filter((m) => m.operatingStatus === 'inactive').length) },
              ],
            }}
          />
        )}

        {/* Review Drawer / Inspector Panel */}
        {selected && (
          <div className="rounded-xl border-2 border-[#046A38]/30 bg-white shadow-lg overflow-hidden">
            <div className="px-6 py-4 bg-[#046A38] text-white flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2.5">
                  <ClipboardList className="w-5 h-5" />
                  <h3 className="text-lg font-bold">
                    {selected.businessName}{' '}
                    <span className="font-mono text-xs bg-white/20 px-2 py-0.5 rounded ml-1">
                      {selected.referenceCode}
                    </span>
                  </h3>
                </div>
                <p className="text-xs text-white/85 mt-0.5">
                  {TYPE_LABELS[selected.submissionType] || selected.submissionType} · Submitted{' '}
                  {formatIsoDateTime(selected.createdAt)} via{' '}
                  {selected.sourceChannel === 'cms_intake' ? 'CMS Staff Form' : 'Public Operator Portal'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white"
                aria-label="Close review panel"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Inactive Business Warning Banner */}
              {selected.operatingStatus === 'inactive' && (
                <div className="rounded-xl border border-red-300 bg-red-50 p-4 flex items-start gap-3 text-red-900">
                  <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                  <div className="text-sm">
                    <p className="font-bold">Business Declared Inactive — Listing &amp; Ad Removal Requested</p>
                    <p className="mt-1 text-xs leading-relaxed">
                      Approving this request will automatically archive{' '}
                      <strong>{selected.targetListingName || selected.businessName}</strong> and any linked published
                      Travel Offers so the ad is immediately removed from the public Tourism Saskatchewan website. A
                      version snapshot is saved so editors can always revert if needed.
                    </p>
                  </div>
                </div>
              )}

              {/* Structured Info Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Operator Contact</p>
                  <p className="font-bold text-slate-900">{selected.contactName}</p>
                  <p className="text-xs text-slate-600 flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-slate-400" /> {selected.contactEmail}
                  </p>
                  {selected.contactPhone && (
                    <p className="text-xs text-slate-600 flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-slate-400" /> {selected.contactPhone}
                    </p>
                  )}
                  {selected.websiteUrl && (
                    <p className="text-xs text-[#00558C] truncate">{selected.websiteUrl}</p>
                  )}
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Location &amp; Category</p>
                  <p className="font-bold text-slate-900">
                    {EXPERIENCE_PROVIDER_MAP[selected.listingType]?.label || selected.listingType}
                  </p>
                  <p className="text-xs text-slate-600 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    {selected.community || 'Saskatchewan'} ·{' '}
                    {TRAVEL_ZONE_MAP[selected.travelZone]?.name || selected.travelZone}
                  </p>
                  {selected.address && <p className="text-xs text-slate-600">{selected.address}</p>}
                  {selected.targetListingName && (
                    <p className="text-xs text-[#00558C] font-medium pt-1">
                      Target Listing: {selected.targetListingName}
                    </p>
                  )}
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Review Status</p>
                  <p className="font-bold text-slate-900">
                    {STATUS_BADGES[selected.status]?.label || selected.status}
                  </p>
                  {selected.reviewedByName && (
                    <p className="text-xs text-slate-600">
                      Reviewed by {selected.reviewedByName} on {formatIsoDateTime(selected.reviewedAt)}
                    </p>
                  )}
                  {selected.resultEntityType && selected.resultEntityId && (
                    <div className="pt-1">
                      <Link
                        to={
                          selected.resultEntityType === 'listing'
                            ? `/admin/listings/${selected.resultEntityId}`
                            : '/admin/offers'
                        }
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#046A38] hover:underline"
                      >
                        Open Applied {selected.resultEntityType === 'listing' ? 'Operator Listing' : 'Travel Offer'} &rarr;
                      </Link>
                    </div>
                  )}
                </div>
              </div>

              {/* Travel Offer Specific Details */}
              {selected.submissionType === 'travel_offer' && (
                <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="sm:col-span-3">
                    <span className="font-bold uppercase text-amber-900">Offer Title:</span>{' '}
                    <span className="text-sm font-bold text-slate-900">{selected.offerTitle || '—'}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-600">Category:</span> {selected.offerCategory || '—'}
                  </div>
                  <div>
                    <span className="font-bold text-slate-600">Savings / Price:</span> {selected.priceOrSavings || '—'}
                  </div>
                  <div>
                    <span className="font-bold text-slate-600">Valid Dates:</span>{' '}
                    {selected.validFrom || '—'} to {selected.validUntil || '—'}
                  </div>
                  {selected.eligibility && (
                    <div className="sm:col-span-3">
                      <span className="font-bold text-slate-600">Eligibility:</span> {selected.eligibility}
                    </div>
                  )}
                </div>
              )}

              {/* Descriptions */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl border border-slate-200">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Short Summary / Closure Reason
                  </p>
                  <p className="text-sm text-slate-800 whitespace-pre-line">
                    {selected.shortDescription || 'No short summary provided.'}
                  </p>
                </div>
                <div className="p-4 rounded-xl border border-slate-200">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Full Details &amp; Operator Notes
                  </p>
                  <p className="text-sm text-slate-800 whitespace-pre-line">
                    {selected.fullDetails || 'No additional notes provided.'}
                  </p>
                </div>
              </div>

              {/* Uploaded Photos */}
              {selected.uploadedImages.length > 0 && (
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-2.5">
                    Uploaded Operator Photography ({selected.uploadedImages.length})
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {selected.uploadedImages.map((img, i) => (
                      <div key={i} className="rounded-lg border border-slate-200 overflow-hidden bg-slate-50">
                        <img
                          src={resolveAssetUrl(img.url)}
                          alt={img.altText || selected.businessName}
                          className="w-full h-28 object-cover"
                        />
                        <p className="px-2 py-1.5 text-[11px] text-slate-600 truncate" title={img.altText}>
                          {img.altText || img.originalName}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Reviewer Actions */}
              {canReview && (
                <div className="pt-4 border-t border-slate-200 space-y-3">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                      Tourism Saskatchewan Reviewer Notes (Recorded in Audit Trail)
                    </label>
                    <input
                      type="text"
                      value={reviewNote}
                      onChange={(e) => setReviewNote(e.target.value)}
                      placeholder="Add verification note, phone confirmation details, or rejection reason..."
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#046A38]"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        disabled={Boolean(busyDecision)}
                        onClick={() => handleReview('approve_publish')}
                        className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-bold text-white disabled:opacity-50 ${
                          selected.operatingStatus === 'inactive'
                            ? 'bg-red-700 hover:bg-red-800'
                            : 'bg-[#046A38] hover:bg-[#03542C]'
                        }`}
                      >
                        {busyDecision === 'approve_publish' ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4" />
                        )}
                        {selected.operatingStatus === 'inactive'
                          ? 'Approve & Remove Listing from Website'
                          : 'Approve & Publish to Website'}
                      </button>

                      {selected.operatingStatus !== 'inactive' && (
                        <button
                          type="button"
                          disabled={Boolean(busyDecision)}
                          onClick={() => handleReview('approve_draft')}
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-bold bg-[#00558C] text-white hover:bg-[#003457] disabled:opacity-50"
                        >
                          {busyDecision === 'approve_draft' && <Loader2 className="w-4 h-4 animate-spin" />}
                          Approve &amp; Save as Draft
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={Boolean(busyDecision)}
                        onClick={() => handleReview('reject')}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-bold border border-red-300 bg-white text-red-700 hover:bg-red-50 disabled:opacity-50"
                      >
                        {busyDecision === 'reject' ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <XCircle className="w-4 h-4" />
                        )}
                        Reject
                      </button>
                    </div>

                    {/* Inline two-step Delete */}
                    <div>
                      {confirmDeleteId === selected.id ? (
                        <div className="inline-flex items-center gap-2 bg-red-50 border border-red-200 px-3 py-1.5 rounded-lg">
                          <span className="text-xs font-semibold text-red-800">Delete record?</span>
                          <button
                            type="button"
                            onClick={() => handleDelete(selected.id)}
                            className="px-2.5 py-1 rounded bg-red-700 text-white text-xs font-bold hover:bg-red-800"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1 rounded border border-slate-300 bg-white text-xs font-semibold text-slate-700"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(selected.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-slate-500 hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Delete Submission
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </CmsLayout>
  );
}
