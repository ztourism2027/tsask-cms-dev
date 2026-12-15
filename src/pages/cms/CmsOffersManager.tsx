import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Archive,
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Columns2,
  Edit3,
  ExternalLink,
  Eye,
  FilePenLine,
  Globe,
  History,
  Image as ImageIcon,
  Plus,
  RotateCcw,
  Save,
  Send,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { CmsLayout } from '../../components/cms/CmsLayout';
import { SeoHead } from '../../components/public/SeoHead';
import { MediaPickerModal } from '../../components/cms/MediaPickerModal';
import { RichTextEditor } from '../../components/cms/RichTextEditor';
import { OfferLivePreviewFrame } from '../../components/cms/OfferLivePreviewFrame';
import { MediaImage } from '../../components/public/MediaImage';
import TsaskDataTable, { type TsaskDataTableColumn } from '../../components/common/TsaskDataTable';
import { useAuth } from '../../context/AuthContext';
import {
  createAdminOffer,
  deleteAdminOffer,
  fetchAdminListings,
  fetchAdminOffers,
  fetchOfferRevisions,
  restoreOfferRevision,
  runOfferWorkflowAction,
  updateAdminOffer,
  type SaveOfferPayload,
  type WorkflowActionName,
} from '../../lib/api';
import {
  formatIsoDate,
  formatIsoDateTime,
  todayYmdLocal,
  TRAVEL_ZONES,
  TRAVEL_ZONE_MAP,
} from '../../config/site';
import type {
  BusinessListing,
  ContentStatus,
  OfferRevision,
  TravelOffer,
  TravelZoneSlug,
} from '../../types/cms';

const STATUS_BADGE: Record<ContentStatus, string> = {
  draft: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200',
  in_review: 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300',
  approved: 'bg-sky-100 text-sky-900 dark:bg-sky-950/60 dark:text-sky-300',
  scheduled: 'bg-violet-100 text-violet-900 dark:bg-violet-950/60 dark:text-violet-300',
  published: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300',
  archived: 'bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
};

const OFFER_CATEGORY_SUGGESTIONS = [
  'Stay & Explore',
  'Hotel / Motel',
  'Resort',
  'Guided Tour',
  'Wildlife & Birding',
  'Photography',
  'Brewery / Distillery / Winery',
  'Outdoor Adventure',
  'Arts & Culture',
  'Observatory',
  'Dining & Culinary',
];

function slugify(val: string): string {
  return val.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 100);
}

function defaultEndDate(): string {
  const d = new Date();
  d.setMonth(d.getMonth() + 6);
  return d.toISOString().slice(0, 10);
}

function makeEmptyOffer(): SaveOfferPayload {
  return {
    title: '',
    slug: '',
    offerCategory: 'Stay & Explore',
    travelZone: 'prairie-life-and-city-lights',
    shortDescription: '',
    fullDescriptionHtml: '<p>Describe the travel offer package, inclusions, and seasonal highlights here.</p>',
    eligibility: 'Subject to availability and applicable taxes. Contact the operator directly to book.',
    priceOrSavings: 'From $199 CAD',
    validFrom: todayYmdLocal(),
    validUntil: defaultEndDate(),
    promoImageUrl: '/official-media/dsc07566-large.jpg',
    promoImageAlt: '',
    bookingUrl: '',
    operatorListingId: null,
    operatorName: '',
    seoTitle: '',
    seoDescription: '',
  };
}

export function CmsOffersManager() {
  const { token, user } = useAuth();
  const [offers, setOffers] = useState<TravelOffer[]>([]);
  const [listings, setListings] = useState<BusinessListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [zoneFilter, setZoneFilter] = useState('all');

  const [editing, setEditing] = useState<TravelOffer | 'new' | null>(null);
  const [form, setForm] = useState<SaveOfferPayload>(makeEmptyOffer);
  const [saving, setSaving] = useState(false);
  const [workingAction, setWorkingAction] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [mediaOpen, setMediaOpen] = useState(false);

  // WYSIWYG + Live Page Preview + Version History controls
  const [editorTab, setEditorTab] = useState<'editor' | 'preview' | 'revisions'>('editor');
  const [splitPreview, setSplitPreview] = useState(true);
  const [revisions, setRevisions] = useState<OfferRevision[]>([]);
  const [loadingRevisions, setLoadingRevisions] = useState(false);
  const [restoringRevId, setRestoringRevId] = useState<string | null>(null);

  // Inline confirmation & schedule/reject drawers (zero window.confirm/alert!)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectNote, setRejectNote] = useState('');
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [scheduleAt, setScheduleAt] = useState('');

  const today = todayYmdLocal();
  const canCreate = Boolean(user && ['administrator', 'editor', 'author'].includes(user.role));
  const canDelete = Boolean(user && ['administrator', 'editor'].includes(user.role));
  const canReview = Boolean(user && ['administrator', 'reviewer'].includes(user.role));
  const canPublish = Boolean(user && user.role === 'administrator');
  const canUnpublishOrArchive = Boolean(user && ['administrator', 'editor'].includes(user.role));

  async function reload() {
    if (!token) return;
    setLoading(true);
    try {
      const [offRows, lstRows] = await Promise.all([
        fetchAdminOffers(token, { status: statusFilter, zone: zoneFilter }),
        fetchAdminListings(token),
      ]);
      setOffers(offRows);
      setListings(lstRows);
    } catch (err) {
      setFeedback({ type: 'err', text: (err as Error).message });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void reload();
  }, [token, statusFilter, zoneFilter]);

  async function loadOfferRevisions(offerId: string) {
    if (!token) return;
    setLoadingRevisions(true);
    try {
      const list = await fetchOfferRevisions(token, offerId);
      setRevisions(list);
    } catch {
      setRevisions([]);
    } finally {
      setLoadingRevisions(false);
    }
  }

  const counts = useMemo(() => {
    let publishedActive = 0;
    let draft = 0;
    let inReview = 0;
    let expired = 0;
    for (const o of offers) {
      if (o.validUntil < today) expired++;
      if (o.status === 'published' && o.validUntil >= today) publishedActive++;
      else if (o.status === 'draft') draft++;
      else if (o.status === 'in_review') inReview++;
    }
    return { total: offers.length, publishedActive, draft, inReview, expired };
  }, [offers, today]);

  function openNew() {
    setForm(makeEmptyOffer());
    setEditing('new');
    setEditorTab('editor');
    setRevisions([]);
    setFeedback(null);
    setConfirmDeleteId(null);
    setRejectOpen(false);
    setScheduleOpen(false);
  }

  function applyOfferToForm(off: TravelOffer) {
    setForm({
      title: off.title,
      slug: off.slug,
      offerCategory: off.offerCategory,
      travelZone: off.travelZone,
      shortDescription: off.shortDescription,
      fullDescriptionHtml: off.fullDescriptionHtml || '<p></p>',
      eligibility: off.eligibility,
      priceOrSavings: off.priceOrSavings,
      validFrom: off.validFrom,
      validUntil: off.validUntil,
      promoImageUrl: off.promoImageUrl,
      promoImageAlt: off.promoImageAlt,
      bookingUrl: off.bookingUrl,
      operatorListingId: off.operatorListingId,
      operatorName: off.operatorName,
      seoTitle: off.seoTitle,
      seoDescription: off.seoDescription,
    });
  }

  function openEdit(off: TravelOffer, initialTab: 'editor' | 'preview' | 'revisions' = 'editor') {
    setEditing(off);
    applyOfferToForm(off);
    setEditorTab(initialTab);
    setFeedback(null);
    setConfirmDeleteId(null);
    setRejectOpen(false);
    setScheduleOpen(false);
    void loadOfferRevisions(off.id);
  }

  async function saveOfferRecord(): Promise<TravelOffer | null> {
    if (!token) return null;
    setSaving(true);
    setFeedback(null);
    try {
      if (editing === 'new') {
        const created = await createAdminOffer(token, form);
        setEditing(created);
        setFeedback({ type: 'ok', text: `Created draft travel offer "${created.title}" (v1 saved).` });
        await Promise.all([reload(), loadOfferRevisions(created.id)]);
        return created;
      } else if (editing) {
        const updated = await updateAdminOffer(token, editing.id, form);
        setEditing(updated);
        setFeedback({ type: 'ok', text: `Saved changes to "${updated.title}" and recorded a new version snapshot.` });
        await Promise.all([reload(), loadOfferRevisions(updated.id)]);
        return updated;
      }
      return null;
    } catch (err) {
      setFeedback({ type: 'err', text: (err as Error).message });
      return null;
    } finally {
      setSaving(false);
    }
  }

  async function handleRestoreOfferRevision(rev: OfferRevision) {
    if (!token || !editing || editing === 'new') return;
    setRestoringRevId(rev.id);
    setFeedback(null);
    try {
      const res = await restoreOfferRevision(token, editing.id, rev.id);
      setEditing(res.item);
      applyOfferToForm(res.item);
      setFeedback({
        type: 'ok',
        text: `Reverted "${res.item.title}" to version v${res.restoredVersion} (recorded as v${res.newVersion}).`,
      });
      await Promise.all([reload(), loadOfferRevisions(res.item.id)]);
    } catch (err) {
      setFeedback({ type: 'err', text: (err as Error).message });
    } finally {
      setRestoringRevId(null);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    await saveOfferRecord();
  }

  async function handleSaveAndPublish() {
    if (!token || !canPublish) return;
    const saved = await saveOfferRecord();
    if (!saved) return;
    await handleWorkflow(saved.id, 'publish');
  }

  async function handleWorkflow(
    offId: string,
    action: WorkflowActionName,
    extra?: { note?: string; scheduledPublishAt?: string }
  ) {
    if (!token) return;
    setWorkingAction(`${offId}:${action}`);
    setFeedback(null);
    try {
      const updated = await runOfferWorkflowAction(token, offId, {
        action,
        note: extra?.note,
        scheduledPublishAt: extra?.scheduledPublishAt,
      });
      setFeedback({
        type: 'ok',
        text: `Offer "${updated.title}" moved to ${updated.status.replace('_', ' ')}.`,
      });
      if (editing && editing !== 'new' && editing.id === offId) {
        setEditing(updated);
        void loadOfferRevisions(offId);
      }
      setRejectOpen(false);
      setRejectNote('');
      setScheduleOpen(false);
      setScheduleAt('');
      await reload();
    } catch (err) {
      setFeedback({ type: 'err', text: (err as Error).message });
    } finally {
      setWorkingAction(null);
    }
  }

  async function handleDelete(off: TravelOffer) {
    if (!token || !canDelete) return;
    setWorkingAction(`${off.id}:delete`);
    setFeedback(null);
    try {
      await deleteAdminOffer(token, off.id);
      setFeedback({ type: 'ok', text: `Deleted travel offer "${off.title}".` });
      setConfirmDeleteId(null);
      if (editing && editing !== 'new' && editing.id === off.id) {
        setEditing(null);
      }
      await reload();
    } catch (err) {
      setFeedback({ type: 'err', text: (err as Error).message });
    } finally {
      setWorkingAction(null);
    }
  }

  const editingOffer = editing && editing !== 'new' ? editing : null;
  const currentStatus: ContentStatus = editingOffer ? editingOffer.status : 'draft';
  const currentIsExpired = Boolean(form.validUntil && form.validUntil < today);
  const linkedListing = listings.find((l) => l.id === form.operatorListingId) || null;
  const isReadOnly = Boolean(
    user?.role === 'reviewer' ||
      (user?.role === 'author' && editingOffer && (editingOffer.authorId !== user.id || editingOffer.status !== 'draft'))
  );

  return (
    <CmsLayout title={editing ? (editing === 'new' ? 'New Travel Offer' : 'Edit Travel Offer') : 'Travel Offers'}>
      <SeoHead
        title="Travel Offers Manager | CMS"
        description="Create, edit, preview, publish, schedule, unpublish, archive, and delete Tourism Saskatchewan travel offers."
        pathname="/admin/offers"
        noIndex
      />

      {feedback && (
        <div
          role="status"
          className={`mb-5 flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
            feedback.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200'
              : 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200'
          }`}
        >
          <span>{feedback.text}</span>
          <button type="button" onClick={() => setFeedback(null)} aria-label="Dismiss notification">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* ==================================================================== */}
      {/* FULL-FEATURED WYSIWYG + LIVE PAGE PREVIEW OFFER EDITOR               */}
      {/* ==================================================================== */}
      {editing ? (
        <div className="space-y-5">
          {/* Top Action & Workflow Bar */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-[#1E3246] dark:bg-[#0D1824]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setEditing(null);
                    setConfirmDeleteId(null);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-[#273E54] dark:bg-[#132232] dark:text-slate-200"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>All Travel Offers</span>
                </button>
                <span className={`rounded-md px-2.5 py-1 text-xs font-bold uppercase ${STATUS_BADGE[currentStatus]}`}>
                  {currentStatus.replace('_', ' ')}
                </span>
                {currentIsExpired && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-rose-100 px-2.5 py-1 text-xs font-bold text-rose-800 dark:bg-rose-950/60 dark:text-rose-300">
                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Expired ({form.validUntil})</span>
                  </span>
                )}
                {editingOffer && currentStatus === 'published' && !currentIsExpired && (
                  <Link
                    to={`/travel-offers/${editingOffer.slug}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#00558C] hover:underline dark:text-[#41B6E6]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>View Live Offer</span>
                  </Link>
                )}
              </div>

              {/* Editor Mode + Split Live Preview Toggles */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-lg border border-slate-300 bg-slate-100 p-0.5 dark:border-[#273E54] dark:bg-[#0B1117]">
                  <button
                    type="button"
                    onClick={() => setEditorTab('editor')}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                      editorTab === 'editor'
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-[#132232] dark:text-white'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <FilePenLine className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>WYSIWYG Editor</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditorTab('preview')}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                      editorTab === 'preview'
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-[#132232] dark:text-white'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Full Page Preview</span>
                  </button>
                  {editingOffer && (
                    <button
                      type="button"
                      onClick={() => setEditorTab('revisions')}
                      className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                        editorTab === 'revisions'
                          ? 'bg-white text-[#046A38] shadow-xs dark:bg-[#132232] dark:text-emerald-400'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <History className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Revisions ({revisions.length})</span>
                    </button>
                  )}
                </div>

                {editorTab === 'editor' && (
                  <button
                    type="button"
                    onClick={() => setSplitPreview((v) => !v)}
                    className={`hidden xl:inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      splitPreview
                        ? 'border-[#00558C] bg-[#ECF8FD] text-[#00558C] dark:border-[#41B6E6] dark:bg-[#13293D] dark:text-[#41B6E6]'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-[#273E54] dark:bg-[#132232] dark:text-slate-200'
                    }`}
                  >
                    <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Split Live Preview: {splitPreview ? 'On' : 'Off'}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Complete Lifecycle Workflow Toolbar (Draft / Review / Approve / Publish / Schedule / Unpublish / Archive / Delete) */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3.5 dark:border-[#1E3246]">
              <div className="flex flex-wrap items-center gap-2">
                {!isReadOnly && (
                  <button
                    type="submit"
                    form="cms-offer-editor-form"
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#00558C] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#004878] disabled:opacity-60 dark:bg-[#41B6E6] dark:text-slate-950"
                  >
                    <Save className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{saving ? 'Saving...' : editing === 'new' ? 'Save as Draft' : 'Save Changes'}</span>
                  </button>
                )}

                {canPublish && !currentIsExpired && currentStatus !== 'published' && (
                  <button
                    type="button"
                    disabled={saving || Boolean(workingAction)}
                    onClick={handleSaveAndPublish}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#046A38] px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                  >
                    <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Save &amp; Publish Live</span>
                  </button>
                )}

                {editingOffer && ['draft', 'archived'].includes(currentStatus) && canCreate && (
                  <button
                    type="button"
                    disabled={Boolean(workingAction)}
                    onClick={() => handleWorkflow(editingOffer.id, 'submit_review')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
                  >
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Submit for Review</span>
                  </button>
                )}

                {editingOffer && currentStatus === 'in_review' && canReview && (
                  <button
                    type="button"
                    disabled={Boolean(workingAction)}
                    onClick={() => handleWorkflow(editingOffer.id, 'approve')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-sky-300 bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-900 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-200"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Approve</span>
                  </button>
                )}

                {editingOffer && ['in_review', 'approved'].includes(currentStatus) && canReview && (
                  <button
                    type="button"
                    onClick={() => setRejectOpen((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-[#273E54] dark:bg-[#132232] dark:text-slate-200"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Return to Draft</span>
                  </button>
                )}

                {editingOffer && currentStatus === 'approved' && canPublish && !currentIsExpired && (
                  <button
                    type="button"
                    onClick={() => setScheduleOpen((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-violet-300 bg-violet-50 px-3 py-2 text-xs font-semibold text-violet-900 hover:bg-violet-100 dark:border-violet-800 dark:bg-violet-950/40 dark:text-violet-200"
                  >
                    <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Schedule</span>
                  </button>
                )}

                {editingOffer && ['published', 'scheduled'].includes(currentStatus) && canUnpublishOrArchive && (
                  <button
                    type="button"
                    disabled={Boolean(workingAction)}
                    onClick={() => handleWorkflow(editingOffer.id, 'unpublish')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-[#273E54] dark:bg-[#132232] dark:text-slate-200"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Unpublish to Draft</span>
                  </button>
                )}

                {editingOffer && currentStatus !== 'archived' && canUnpublishOrArchive && (
                  <button
                    type="button"
                    disabled={Boolean(workingAction)}
                    onClick={() => handleWorkflow(editingOffer.id, 'archive')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-[#273E54] dark:bg-[#132232] dark:text-slate-200"
                  >
                    <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Archive</span>
                  </button>
                )}
              </div>

              {/* Safe Inline Two-Step Delete */}
              {editingOffer && canDelete && (
                <div className="flex items-center gap-2">
                  {confirmDeleteId === editingOffer.id ? (
                    <div className="flex items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1.5 dark:border-rose-800 dark:bg-rose-950/50">
                      <span className="text-xs font-semibold text-rose-800 dark:text-rose-200">
                        Delete permanently?
                      </span>
                      <button
                        type="button"
                        disabled={Boolean(workingAction)}
                        onClick={() => handleDelete(editingOffer)}
                        className="rounded bg-rose-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-rose-800"
                      >
                        Confirm Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 dark:border-[#273E54] dark:bg-[#132232] dark:text-slate-200"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(editingOffer.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Delete Offer</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Inline Return-to-Draft Note Panel */}
            {editingOffer && rejectOpen && (
              <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/70 p-3 dark:border-amber-900/50 dark:bg-amber-950/20">
                <input
                  type="text"
                  value={rejectNote}
                  onChange={(e) => setRejectNote(e.target.value)}
                  placeholder="Provide revision note (required to return to draft)..."
                  className="flex-1 min-w-[240px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs dark:border-[#273E54] dark:bg-[#0B1117] dark:text-white"
                />
                <button
                  type="button"
                  disabled={!rejectNote.trim() || Boolean(workingAction)}
                  onClick={() => handleWorkflow(editingOffer.id, 'reject', { note: rejectNote.trim() })}
                  className="rounded-lg bg-amber-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-800 disabled:opacity-50"
                >
                  Confirm Return to Draft
                </button>
                <button
                  type="button"
                  onClick={() => setRejectOpen(false)}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 dark:border-[#273E54] dark:bg-[#132232] dark:text-slate-300"
                >
                  Cancel
                </button>
              </div>
            )}

            {/* Inline Schedule Publication Panel */}
            {editingOffer && scheduleOpen && (
              <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-violet-200 bg-violet-50/70 p-3 dark:border-violet-900/50 dark:bg-violet-950/20">
                <label className="text-xs font-semibold text-violet-900 dark:text-violet-200">
                  Publish automatically at:
                </label>
                <input
                  type="datetime-local"
                  value={scheduleAt}
                  onChange={(e) => setScheduleAt(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs dark:border-[#273E54] dark:bg-[#0B1117] dark:text-white"
                />
                <button
                  type="button"
                  disabled={!scheduleAt || Boolean(workingAction)}
                  onClick={() =>
                    handleWorkflow(editingOffer.id, 'schedule', {
                      scheduledPublishAt: new Date(scheduleAt).toISOString(),
                    })
                  }
                  className="rounded-lg bg-violet-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-violet-800 disabled:opacity-50"
                >
                  Confirm Schedule
                </button>
                <button
                  type="button"
                  onClick={() => setScheduleOpen(false)}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 dark:border-[#273E54] dark:bg-[#132232] dark:text-slate-300"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>

          {/* Revisions Tab OR Full Page Preview Tab OR Split-Screen WYSIWYG Editor + Live Preview */}
          {editorTab === 'revisions' && editingOffer ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Travel Offer Version History ({revisions.length} snapshot{revisions.length === 1 ? '' : 's'})
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Revert back to any previous saved version if a mistake was made. Reverting preserves full audit
                    history by creating a new version snapshot.
                  </p>
                </div>
              </div>
              {loadingRevisions ? (
                <p className="text-sm text-slate-500 py-6">Loading version history...</p>
              ) : revisions.length === 0 ? (
                <p className="text-sm text-slate-500 py-6">No saved revisions yet.</p>
              ) : (
                <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 overflow-hidden">
                  {revisions.map((rev, idx) => (
                    <div key={rev.id} className="p-4 bg-white flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-[#046A38]/10 text-[#046A38]">
                            v{rev.versionNumber}
                          </span>
                          <span className="text-sm font-bold text-slate-900">{rev.title}</span>
                          {idx === 0 && (
                            <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                              Latest Version
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-600 mt-1">{rev.changeSummary || 'Saved snapshot'}</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Saved by {rev.createdByName} on {formatIsoDateTime(rev.createdAt)} · Rate:{' '}
                          {rev.snapshot.priceOrSavings || '—'} · Valid {rev.snapshot.validFrom} to{' '}
                          {rev.snapshot.validUntil}
                        </p>
                      </div>
                      {canDelete && idx > 0 && (
                        <button
                          type="button"
                          disabled={restoringRevId === rev.id}
                          onClick={() => void handleRestoreOfferRevision(rev)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#046A38] bg-white px-3.5 py-1.5 text-xs font-bold text-[#046A38] hover:bg-[#046A38] hover:text-white disabled:opacity-50"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          {restoringRevId === rev.id ? 'Reverting...' : `Revert to v${rev.versionNumber}`}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : editorTab === 'preview' ? (
            <OfferLivePreviewFrame
              form={form}
              status={currentStatus}
              linkedOperatorName={linkedListing?.name || null}
            />
          ) : (
            <div className={splitPreview ? 'grid grid-cols-1 gap-6 xl:grid-cols-12 items-start' : 'space-y-6'}>
              <form
                id="cms-offer-editor-form"
                onSubmit={handleSave}
                className={`space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-[#1E3246] dark:bg-[#0D1824] ${
                  splitPreview ? 'xl:col-span-7' : ''
                }`}
              >
                {/* Core Details */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="md:col-span-2">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                      Offer Title *
                    </label>
                    <input
                      type="text"
                      required
                      disabled={isReadOnly}
                      value={form.title}
                      onChange={(e) => {
                        const title = e.target.value;
                        setForm((p) => ({
                          ...p,
                          title,
                          slug: editing === 'new' ? slugify(title) : p.slug,
                        }));
                      }}
                      placeholder="e.g., Saskatoon Inn & Conference Centre | The All-Inclusive Staycation"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 dark:border-[#273E54] dark:bg-[#0B1117] dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                      URL Slug *
                    </label>
                    <input
                      type="text"
                      required
                      disabled={isReadOnly}
                      value={form.slug}
                      onChange={(e) => setForm((p) => ({ ...p, slug: slugify(e.target.value) }))}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900 dark:border-[#273E54] dark:bg-[#0B1117] dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                      Offer Category *
                    </label>
                    <input
                      type="text"
                      list="offer-category-options"
                      required
                      disabled={isReadOnly}
                      value={form.offerCategory}
                      onChange={(e) => setForm((p) => ({ ...p, offerCategory: e.target.value }))}
                      placeholder="e.g., Hotel / Motel, Wildlife & Birding"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 dark:border-[#273E54] dark:bg-[#0B1117] dark:text-white"
                    />
                    <datalist id="offer-category-options">
                      {OFFER_CATEGORY_SUGGESTIONS.map((c) => (
                        <option key={c} value={c} />
                      ))}
                    </datalist>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                      Price / Savings Badge *
                    </label>
                    <input
                      type="text"
                      required
                      disabled={isReadOnly}
                      value={form.priceOrSavings}
                      onChange={(e) => setForm((p) => ({ ...p, priceOrSavings: e.target.value }))}
                      placeholder="e.g., From $249 CAD, Save 20%, Free Admission"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 dark:border-[#273E54] dark:bg-[#0B1117] dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                      Travel Zone *
                    </label>
                    <select
                      disabled={isReadOnly}
                      value={form.travelZone}
                      onChange={(e) => setForm((p) => ({ ...p, travelZone: e.target.value as TravelZoneSlug }))}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 dark:border-[#273E54] dark:bg-[#0B1117] dark:text-white"
                    >
                      {TRAVEL_ZONES.map((z) => (
                        <option key={z.slug} value={z.slug}>
                          {z.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                      Valid From *
                    </label>
                    <input
                      type="date"
                      required
                      disabled={isReadOnly}
                      value={form.validFrom}
                      onChange={(e) => setForm((p) => ({ ...p, validFrom: e.target.value }))}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 dark:border-[#273E54] dark:bg-[#0B1117] dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                      Valid Until *
                    </label>
                    <input
                      type="date"
                      required
                      disabled={isReadOnly}
                      value={form.validUntil}
                      onChange={(e) => setForm((p) => ({ ...p, validUntil: e.target.value }))}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 dark:border-[#273E54] dark:bg-[#0B1117] dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                      Operator Name *
                    </label>
                    <input
                      type="text"
                      required
                      disabled={isReadOnly}
                      value={form.operatorName}
                      onChange={(e) => setForm((p) => ({ ...p, operatorName: e.target.value }))}
                      placeholder="e.g., Alt Hotel Saskatoon"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 dark:border-[#273E54] dark:bg-[#0B1117] dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                      Link Operator Listing (Optional)
                    </label>
                    <select
                      disabled={isReadOnly}
                      value={form.operatorListingId || ''}
                      onChange={(e) => {
                        const lst = listings.find((l) => l.id === e.target.value);
                        setForm((p) => ({
                          ...p,
                          operatorListingId: e.target.value || null,
                          operatorName: lst ? lst.name : p.operatorName,
                        }));
                      }}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 dark:border-[#273E54] dark:bg-[#0B1117] dark:text-white"
                    >
                      <option value="">None (Standalone Operator)</option>
                      {listings.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Promotional Image */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-[#1E3246] dark:bg-[#101C28]">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                      <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Promotional Hero Image</span>
                    </span>
                    {!isReadOnly && (
                      <button
                        type="button"
                        onClick={() => setMediaOpen(true)}
                        className="rounded-lg border border-[#00558C] bg-white px-3 py-1 text-xs font-semibold text-[#00558C] hover:bg-[#ECF8FD] dark:border-[#41B6E6] dark:bg-[#0B1117] dark:text-[#41B6E6]"
                      >
                        Choose from Media Library
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 items-center">
                    <div className="sm:col-span-4 aspect-[16/10] overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-[#273E54] dark:bg-[#0B1117]">
                      {form.promoImageUrl ? (
                        <MediaImage
                          src={form.promoImageUrl}
                          alt={form.promoImageAlt || form.title}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-xs text-slate-400">No image</div>
                      )}
                    </div>
                    <div className="sm:col-span-8 space-y-2.5">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-500">Image URL</label>
                        <input
                          type="text"
                          disabled={isReadOnly}
                          value={form.promoImageUrl}
                          onChange={(e) => setForm((p) => ({ ...p, promoImageUrl: e.target.value }))}
                          placeholder="/official-media/offer-..."
                          className="mt-0.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs dark:border-[#273E54] dark:bg-[#0B1117] dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-500">Image Alt Text (WCAG)</label>
                        <input
                          type="text"
                          disabled={isReadOnly}
                          value={form.promoImageAlt}
                          onChange={(e) => setForm((p) => ({ ...p, promoImageAlt: e.target.value }))}
                          placeholder="Descriptive alternative text for screen readers"
                          className="mt-0.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs dark:border-[#273E54] dark:bg-[#0B1117] dark:text-white"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Short Summary */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    Short Summary (Card &amp; Hero Intro) *
                  </label>
                  <textarea
                    rows={2}
                    required
                    disabled={isReadOnly}
                    value={form.shortDescription}
                    onChange={(e) => setForm((p) => ({ ...p, shortDescription: e.target.value }))}
                    placeholder="Concise summary displayed on Travel Offers directory cards and offer hero banner."
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 dark:border-[#273E54] dark:bg-[#0B1117] dark:text-white"
                  />
                </div>

                {/* Full WYSIWYG Rich Text Editor */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                      Full Offer Content (WYSIWYG Editor)
                    </label>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      Updates Live Page Preview as you type
                    </span>
                  </div>
                  <RichTextEditor
                    value={form.fullDescriptionHtml}
                    onChange={(html) => setForm((p) => ({ ...p, fullDescriptionHtml: html }))}
                    disabled={isReadOnly}
                    minHeight="min-h-[260px]"
                  />
                </div>

                {/* Eligibility, Booking URL & SEO */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="md:col-span-2">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                      Eligibility &amp; Terms
                    </label>
                    <textarea
                      rows={2}
                      disabled={isReadOnly}
                      value={form.eligibility}
                      onChange={(e) => setForm((p) => ({ ...p, eligibility: e.target.value }))}
                      placeholder="Blackout dates, minimum stay requirements, taxes, or booking instructions..."
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 dark:border-[#273E54] dark:bg-[#0B1117] dark:text-white"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                      Operator Booking URL (https://)
                    </label>
                    <input
                      type="url"
                      disabled={isReadOnly}
                      value={form.bookingUrl}
                      onChange={(e) => setForm((p) => ({ ...p, bookingUrl: e.target.value }))}
                      placeholder="https://operator-website.ca/offer"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 dark:border-[#273E54] dark:bg-[#0B1117] dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                      SEO Meta Title
                    </label>
                    <input
                      type="text"
                      disabled={isReadOnly}
                      value={form.seoTitle}
                      onChange={(e) => setForm((p) => ({ ...p, seoTitle: e.target.value }))}
                      placeholder="Auto-generated from Offer Title if blank"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 dark:border-[#273E54] dark:bg-[#0B1117] dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                      SEO Meta Description
                    </label>
                    <input
                      type="text"
                      disabled={isReadOnly}
                      value={form.seoDescription}
                      onChange={(e) => setForm((p) => ({ ...p, seoDescription: e.target.value }))}
                      placeholder="Auto-generated from Short Summary if blank"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 dark:border-[#273E54] dark:bg-[#0B1117] dark:text-white"
                    />
                  </div>
                </div>
              </form>

              {/* Sticky Real-Time Side-by-Side Live Preview */}
              {splitPreview && (
                <div className="xl:col-span-5 xl:sticky xl:top-6">
                  <OfferLivePreviewFrame
                    form={form}
                    status={currentStatus}
                    linkedOperatorName={linkedListing?.name || null}
                    compact
                  />
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        /* ================================================================== */
        /* TRAVEL OFFERS DIRECTORY & WORKFLOW MANAGEMENT TABLE                */
        /* ================================================================== */
        <div className="space-y-5">
          {/* Header & Stats */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Manage all Saskatchewan Travel Offers with WYSIWYG editing, built-in live page preview, editorial
                workflow, and strict automated expiry protection.
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <Link
                to="/trip-planning/travel-offers"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-[#273E54] dark:bg-[#0D1824] dark:text-slate-200"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Public Travel Offers</span>
              </Link>
              {canCreate && (
                <button
                  type="button"
                  onClick={openNew}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#00558C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#004878] dark:bg-[#41B6E6] dark:text-slate-950"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>New Travel Offer</span>
                </button>
              )}
            </div>
          </div>

          {/* Summary KPI Bar */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-[#1E3246] dark:bg-[#0D1824]">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Total Offers</p>
              <p className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white">{counts.total}</p>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5 dark:border-emerald-900/40 dark:bg-emerald-950/20">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                Live Active
              </p>
              <p className="mt-1 font-display text-2xl font-bold text-emerald-900 dark:text-emerald-200">
                {counts.publishedActive}
              </p>
            </div>
            <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3.5 dark:border-amber-900/40 dark:bg-amber-950/20">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                Draft / In Review
              </p>
              <p className="mt-1 font-display text-2xl font-bold text-amber-900 dark:text-amber-200">
                {counts.draft + counts.inReview}
              </p>
            </div>
            <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-3.5 dark:border-rose-900/40 dark:bg-rose-950/20">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                Expired (Hidden)
              </p>
              <p className="mt-1 font-display text-2xl font-bold text-rose-900 dark:text-rose-200">{counts.expired}</p>
            </div>
          </div>

          {/* Facet Filters */}
          <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2 dark:border-[#1E3246] dark:bg-[#0D1824]">
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0B1117] dark:text-white"
            >
              <option value="all">All Statuses</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
              <option value="in_review">In Review</option>
              <option value="approved">Approved</option>
              <option value="scheduled">Scheduled</option>
              <option value="archived">Archived</option>
            </select>
            <select
              aria-label="Filter by Travel Zone"
              value={zoneFilter}
              onChange={(e) => setZoneFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0B1117] dark:text-white"
            >
              <option value="all">All Travel Zones</option>
              {TRAVEL_ZONES.map((z) => (
                <option key={z.slug} value={z.slug}>
                  {z.name}
                </option>
              ))}
            </select>
          </div>

          {/* Offers DataTable with Search, Sort, View All, CSV, PDF Report & Print View */}
          {loading ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              Loading travel offers...
            </div>
          ) : (
            <TsaskDataTable<TravelOffer>
              title="Saskatchewan Travel Offers Directory"
              subtitle={`${offers.length} travel offer(s) · ${counts.publishedActive} live & active · Built-in WYSIWYG, Live Preview & Version Rollback`}
              searchLabel="SEARCH ALL TRAVEL OFFER FIELDS"
              searchPlaceholder="Offer title, operator name, category, travel zone, savings, dates, status..."
              rows={offers}
              rowKey={(off) => off.id}
              defaultSortKey="validUntil"
              defaultSortDir="asc"
              defaultPageSize={10}
              columns={
                [
                  {
                    key: 'title',
                    header: 'Offer & Operator',
                    getTextValue: (off) => `${off.title} — ${off.operatorName}`,
                    render: (off) => (
                      <div className="flex items-center gap-3 min-w-[230px]">
                        <div className="h-12 w-16 shrink-0 overflow-hidden rounded-md border border-slate-200 bg-slate-100">
                          <MediaImage
                            src={off.promoImageUrl}
                            alt={off.promoImageAlt || off.title}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 line-clamp-1">{off.title}</p>
                          <p className="text-xs text-slate-500 truncate">
                            {off.operatorName} &middot; {TRAVEL_ZONE_MAP[off.travelZone]?.name || off.travelZone}
                          </p>
                        </div>
                      </div>
                    ),
                  },
                  {
                    key: 'priceOrSavings',
                    header: 'Rate & Category',
                    getTextValue: (off) => `${off.priceOrSavings || 'Special Offer'} (${off.offerCategory})`,
                    render: (off) => (
                      <div className="text-xs">
                        <span className="inline-flex items-center gap-1 font-bold text-[#996017]">
                          <Tag className="h-3 w-3" aria-hidden="true" />
                          <span>{off.priceOrSavings || 'Special Offer'}</span>
                        </span>
                        <p className="mt-0.5 text-slate-500">{off.offerCategory}</p>
                      </div>
                    ),
                  },
                  {
                    key: 'travelZone',
                    header: 'Travel Zone',
                    getTextValue: (off) => TRAVEL_ZONE_MAP[off.travelZone]?.name || off.travelZone,
                    render: (off) => (
                      <span className="text-xs text-slate-600">
                        {TRAVEL_ZONE_MAP[off.travelZone]?.name || off.travelZone}
                      </span>
                    ),
                  },
                  {
                    key: 'validUntil',
                    header: 'Validity Window',
                    getTextValue: (off) =>
                      `${formatIsoDate(off.validFrom)} – ${formatIsoDate(off.validUntil)}${off.validUntil < today ? ' (Expired)' : ''}`,
                    getSortValue: (off) => off.validUntil,
                    render: (off) => {
                      const isExpired = off.validUntil < today;
                      return (
                        <div className="text-xs">
                          <p className="text-slate-700 whitespace-nowrap">
                            {formatIsoDate(off.validFrom)} &ndash; {formatIsoDate(off.validUntil)}
                          </p>
                          {isExpired && (
                            <span className="mt-0.5 inline-flex items-center gap-1 font-semibold text-rose-600">
                              <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                              <span>Expired</span>
                            </span>
                          )}
                        </div>
                      );
                    },
                  },
                  {
                    key: 'status',
                    header: 'Status',
                    getTextValue: (off) => off.status.replace('_', ' '),
                    render: (off) => (
                      <span
                        className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-bold uppercase ${STATUS_BADGE[off.status]}`}
                      >
                        {off.status.replace('_', ' ')}
                      </span>
                    ),
                  },
                  {
                    key: 'actions',
                    header: 'Actions',
                    sortable: false,
                    excludeFromExport: true,
                    align: 'right',
                    getTextValue: () => '',
                    render: (off) => {
                      const isExpired = off.validUntil < today;
                      return (
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEdit(off, 'editor')}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-[#00558C] hover:text-[#00558C]"
                          >
                            <Edit3 className="h-3 w-3" aria-hidden="true" />
                            <span>Edit</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => openEdit(off, 'revisions')}
                            title="Version history & revert"
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-700 hover:border-[#046A38] hover:text-[#046A38]"
                          >
                            <History className="h-3 w-3" aria-hidden="true" />
                            <span>Versions</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => openEdit(off, 'preview')}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-700 hover:border-[#00558C] hover:text-[#00558C]"
                          >
                            <Eye className="h-3 w-3" aria-hidden="true" />
                            <span>Preview</span>
                          </button>

                          {off.status !== 'published' && canPublish && !isExpired && (
                            <button
                              type="button"
                              disabled={Boolean(workingAction)}
                              onClick={() => handleWorkflow(off.id, 'publish')}
                              className="rounded-lg bg-emerald-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-800"
                            >
                              Publish
                            </button>
                          )}

                          {off.status === 'published' && canUnpublishOrArchive && (
                            <button
                              type="button"
                              disabled={Boolean(workingAction)}
                              onClick={() => handleWorkflow(off.id, 'unpublish')}
                              className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                            >
                              Unpublish
                            </button>
                          )}

                          {canDelete &&
                            (confirmDeleteId === off.id ? (
                              <span className="inline-flex items-center gap-1 rounded-lg border border-rose-300 bg-rose-50 px-2 py-0.5">
                                <button
                                  type="button"
                                  disabled={Boolean(workingAction)}
                                  onClick={() => handleDelete(off)}
                                  className="text-[11px] font-bold text-rose-700 hover:underline"
                                >
                                  Confirm
                                </button>
                                <span className="text-slate-400">/</span>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="text-[11px] font-semibold text-slate-600 hover:underline"
                                >
                                  Cancel
                                </button>
                              </span>
                            ) : (
                              <button
                                type="button"
                                title="Delete offer"
                                onClick={() => setConfirmDeleteId(off.id)}
                                className="inline-flex items-center rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            ))}
                        </div>
                      );
                    },
                  },
                ] as TsaskDataTableColumn<TravelOffer>[]
              }
              exportConfig={{
                filenameBase: 'tourism-saskatchewan-travel-offers',
                reportSubtitle: 'TRAVEL OFFERS & PACKAGES — OFFICIAL CMS RECORD',
                refPrefix: 'TS-OFF',
                statusLabel: `${counts.publishedActive} Live Active`,
                generatedBy: user ? `${user.name} (${user.role})` : 'Tourism Saskatchewan CMS',
                department: 'Travel Offers & Operator Marketing CMS',
                filterSummary: `Status: ${statusFilter}, Zone: ${zoneFilter}`,
                buildMetadata: (matching) => [
                  { label: 'Prepared By:', value: user ? `${user.name} (${user.email})` : 'CMS Editor' },
                  { label: 'Report Date:', value: new Date().toLocaleDateString('en-CA', { year: 'numeric', month: 'short', day: '2-digit' }) },
                  { label: 'Matching Offers:', value: String(matching.length) },
                  { label: 'Department:', value: 'Tourism Saskatchewan — Travel Offers' },
                  { label: 'Active Published:', value: String(matching.filter((m) => m.status === 'published' && m.validUntil >= today).length) },
                  { label: 'Draft / Expired:', value: String(matching.filter((m) => m.status !== 'published' || m.validUntil < today).length) },
                ],
              }}
            />
          )}
        </div>
      )}

      <MediaPickerModal
        open={mediaOpen}
        onClose={() => setMediaOpen(false)}
        onSelect={(asset) => {
          setForm((p) => ({
            ...p,
            promoImageUrl: asset.url,
            promoImageAlt: asset.altText || p.promoImageAlt || p.title,
          }));
          setMediaOpen(false);
        }}
      />
    </CmsLayout>
  );
}
