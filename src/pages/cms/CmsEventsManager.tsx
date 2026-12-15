import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Edit3,
  History,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { CmsLayout } from '../../components/cms/CmsLayout';
import { SeoHead } from '../../components/public/SeoHead';
import { MediaPickerModal } from '../../components/cms/MediaPickerModal';
import TsaskDataTable, { type TsaskDataTableColumn } from '../../components/common/TsaskDataTable';
import { useAuth } from '../../context/AuthContext';
import {
  createAdminEvent,
  deleteAdminEvent,
  fetchAdminEvents,
  fetchAdminListings,
  fetchEventRevisions,
  restoreEventRevision,
  runEventWorkflowAction,
  updateAdminEvent,
  type SaveEventPayload,
  type WorkflowActionName,
} from '../../lib/api';
import {
  formatIsoDate,
  formatIsoDateTime,
  todayYmdLocal,
  TRAVEL_ZONES,
  TRAVEL_ZONE_MAP,
} from '../../config/site';
import type { BusinessListing, ContentStatus, EventListing, EventRevision, TravelZoneSlug } from '../../types/cms';

const STATUS_BADGE: Record<ContentStatus, string> = {
  draft: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200',
  in_review: 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300',
  approved: 'bg-sky-100 text-sky-900 dark:bg-sky-950/60 dark:text-sky-300',
  scheduled: 'bg-violet-100 text-violet-900 dark:bg-violet-950/60 dark:text-violet-300',
  published: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300',
  archived: 'bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
};

const EMPTY_EVENT: SaveEventPayload = {
  title: '',
  slug: '',
  category: 'Festival & Culture',
  travelZone: 'prairie-life-and-city-lights',
  community: '',
  venueName: '',
  address: '',
  startDate: todayYmdLocal(),
  endDate: todayYmdLocal(),
  startTime: '10:00',
  endTime: '18:00',
  recurrenceInfo: '',
  shortDescription: '',
  fullDescriptionHtml: '<p></p>',
  primaryImageUrl: '',
  primaryImageAlt: '',
  externalEventUrl: '',
  ticketUrl: '',
  organizerName: '',
  relatedListingId: null,
  seoTitle: '',
  seoDescription: '',
};

function slugify(val: string): string {
  return val.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 100);
}

export function CmsEventsManager() {
  const { token, user } = useAuth();
  const [events, setEvents] = useState<EventListing[]>([]);
  const [listings, setListings] = useState<BusinessListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [zoneFilter, setZoneFilter] = useState('all');

  const [editing, setEditing] = useState<EventListing | 'new' | null>(null);
  const [editorTab, setEditorTab] = useState<'details' | 'revisions'>('details');
  const [revisions, setRevisions] = useState<EventRevision[]>([]);
  const [loadingRevisions, setLoadingRevisions] = useState(false);
  const [restoringRevId, setRestoringRevId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [form, setForm] = useState<SaveEventPayload>(EMPTY_EVENT);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [mediaOpen, setMediaOpen] = useState(false);

  const today = todayYmdLocal();
  const canCreate = user && ['administrator', 'editor', 'author'].includes(user.role);
  const canRestoreOrDelete = user && ['administrator', 'editor'].includes(user.role);

  async function reload() {
    if (!token) return;
    setLoading(true);
    try {
      const [evRows, lstRows] = await Promise.all([
        fetchAdminEvents(token, { status: statusFilter, zone: zoneFilter }),
        fetchAdminListings(token),
      ]);
      setEvents(evRows);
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

  async function loadRevisions(eventId: string) {
    if (!token) return;
    setLoadingRevisions(true);
    try {
      const list = await fetchEventRevisions(token, eventId);
      setRevisions(list);
    } catch {
      setRevisions([]);
    } finally {
      setLoadingRevisions(false);
    }
  }

  function populateForm(ev: EventListing) {
    setForm({
      title: ev.title,
      slug: ev.slug,
      category: ev.category,
      travelZone: ev.travelZone,
      community: ev.community,
      venueName: ev.venueName,
      address: ev.address,
      startDate: ev.startDate,
      endDate: ev.endDate,
      startTime: ev.startTime,
      endTime: ev.endTime,
      recurrenceInfo: ev.recurrenceInfo,
      shortDescription: ev.shortDescription,
      fullDescriptionHtml: ev.fullDescriptionHtml,
      primaryImageUrl: ev.primaryImageUrl,
      primaryImageAlt: ev.primaryImageAlt,
      externalEventUrl: ev.externalEventUrl,
      ticketUrl: ev.ticketUrl,
      organizerName: ev.organizerName,
      relatedListingId: ev.relatedListingId,
      seoTitle: ev.seoTitle,
      seoDescription: ev.seoDescription,
    });
  }

  function openNew() {
    setForm(EMPTY_EVENT);
    setEditing('new');
    setEditorTab('details');
    setRevisions([]);
    setConfirmDeleteId(null);
    setFeedback(null);
  }

  function openEdit(ev: EventListing, tab: 'details' | 'revisions' = 'details') {
    setEditing(ev);
    populateForm(ev);
    setEditorTab(tab);
    setConfirmDeleteId(null);
    setFeedback(null);
    void loadRevisions(ev.id);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setSaving(true);
    setFeedback(null);
    try {
      if (editing === 'new') {
        const created = await createAdminEvent(token, form);
        setFeedback({ type: 'ok', text: `Created draft event "${created.title}" (v1 saved).` });
        setEditing(created);
        void loadRevisions(created.id);
      } else if (editing) {
        const updated = await updateAdminEvent(token, editing.id, form);
        setFeedback({ type: 'ok', text: `Updated event "${updated.title}" and saved a new version snapshot.` });
        setEditing(updated);
        void loadRevisions(updated.id);
      }
      await reload();
    } catch (err) {
      setFeedback({ type: 'err', text: (err as Error).message });
    } finally {
      setSaving(false);
    }
  }

  async function handleRestoreRevision(rev: EventRevision) {
    if (!token || !editing || editing === 'new') return;
    setRestoringRevId(rev.id);
    setFeedback(null);
    try {
      const res = await restoreEventRevision(token, editing.id, rev.id);
      setEditing(res.item);
      populateForm(res.item);
      setFeedback({
        type: 'ok',
        text: `Reverted "${res.item.title}" back to version v${res.restoredVersion} (recorded as v${res.newVersion}).`,
      });
      await Promise.all([reload(), loadRevisions(res.item.id)]);
    } catch (err) {
      setFeedback({ type: 'err', text: (err as Error).message });
    } finally {
      setRestoringRevId(null);
    }
  }

  async function handleDelete(ev: EventListing) {
    if (!token) return;
    setFeedback(null);
    try {
      await deleteAdminEvent(token, ev.id);
      setFeedback({ type: 'ok', text: `Deleted event "${ev.title}".` });
      setConfirmDeleteId(null);
      if (editing && editing !== 'new' && editing.id === ev.id) setEditing(null);
      await reload();
    } catch (err) {
      setFeedback({ type: 'err', text: (err as Error).message });
    }
  }

  async function handleWorkflow(evId: string, action: WorkflowActionName) {
    if (!token) return;
    setFeedback(null);
    try {
      const updated = await runEventWorkflowAction(token, evId, {
        action,
        note: action === 'reject' ? 'Returned to draft for event date/venue verification.' : undefined,
      });
      setFeedback({ type: 'ok', text: `Event "${updated.title}" moved to ${updated.status.replace('_', ' ')}.` });
      if (editing && editing !== 'new' && editing.id === evId) {
        setEditing(updated);
        void loadRevisions(evId);
      }
      await reload();
    } catch (err) {
      setFeedback({ type: 'err', text: (err as Error).message });
    }
  }

  const upcomingCount = useMemo(
    () => events.filter((e) => e.status === 'published' && e.endDate >= today).length,
    [events, today]
  );

  const columns = useMemo<TsaskDataTableColumn<EventListing>[]>(
    () => [
      {
        key: 'title',
        header: 'Event',
        getTextValue: (ev) => `${ev.title} (${ev.category})`,
        render: (ev) => (
          <div>
            <p className="font-semibold text-slate-900">{ev.title}</p>
            <p className="text-xs text-slate-500">
              {ev.category} {ev.organizerName ? `· ${ev.organizerName}` : ''}
            </p>
          </div>
        ),
      },
      {
        key: 'startDate',
        header: 'Dates & Expiry',
        getTextValue: (ev) =>
          `${formatIsoDate(ev.startDate)} – ${formatIsoDate(ev.endDate)}${ev.endDate < today ? ' (Past)' : ''}`,
        getSortValue: (ev) => ev.startDate,
        render: (ev) => {
          const isPast = ev.endDate < today;
          return (
            <div className="text-xs">
              <span className="inline-flex items-center gap-1 font-medium text-slate-800 whitespace-nowrap">
                <Calendar className="h-3.5 w-3.5 text-[#046A38]" aria-hidden="true" />
                {formatIsoDate(ev.startDate)} – {formatIsoDate(ev.endDate)}
              </span>
              {isPast && (
                <span className="mt-1 flex items-center gap-1 font-semibold text-amber-800">
                  <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                  <span>Past Event</span>
                </span>
              )}
            </div>
          );
        },
      },
      {
        key: 'community',
        header: 'Community & Zone',
        getTextValue: (ev) => `${ev.community || 'Saskatchewan'} — ${TRAVEL_ZONE_MAP[ev.travelZone]?.name || ev.travelZone}`,
        render: (ev) => (
          <div className="text-xs text-slate-600">
            <span className="block font-medium text-slate-800">{ev.community || 'Saskatchewan'}</span>
            <span className="text-slate-500">{TRAVEL_ZONE_MAP[ev.travelZone]?.name}</span>
          </div>
        ),
      },
      {
        key: 'venueName',
        header: 'Venue',
        getTextValue: (ev) => ev.venueName || '—',
        render: (ev) => <span className="text-xs text-slate-700">{ev.venueName || '—'}</span>,
      },
      {
        key: 'status',
        header: 'Status',
        getTextValue: (ev) => ev.status.replace('_', ' '),
        render: (ev) => (
          <span className={`inline-block rounded-md px-2 py-0.5 text-xs font-semibold capitalize ${STATUS_BADGE[ev.status]}`}>
            {ev.status.replace('_', ' ')}
          </span>
        ),
      },
      {
        key: 'actions',
        header: 'Workflow & Edit',
        sortable: false,
        excludeFromExport: true,
        align: 'right',
        getTextValue: () => '',
        render: (ev) => (
          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
            {ev.status === 'draft' && canCreate && (
              <button
                type="button"
                onClick={() => void handleWorkflow(ev.id, 'submit_review')}
                className="rounded-md bg-amber-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-amber-700"
              >
                Submit
              </button>
            )}
            {ev.status === 'in_review' && user && ['administrator', 'reviewer'].includes(user.role) && (
              <button
                type="button"
                onClick={() => void handleWorkflow(ev.id, 'approve')}
                className="inline-flex items-center gap-1 rounded-md bg-[#046A38] px-2.5 py-1 text-xs font-semibold text-white"
              >
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                Approve
              </button>
            )}
            {ev.status === 'approved' && user?.role === 'administrator' && (
              <button
                type="button"
                onClick={() => void handleWorkflow(ev.id, 'publish')}
                className="rounded-md bg-[#00558C] px-2.5 py-1 text-xs font-semibold text-white"
              >
                Publish
              </button>
            )}
            {ev.status === 'published' && user && ['administrator', 'editor'].includes(user.role) && (
              <button
                type="button"
                onClick={() => void handleWorkflow(ev.id, 'unpublish')}
                className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Unpublish
              </button>
            )}
            <button
              type="button"
              onClick={() => openEdit(ev, 'revisions')}
              title="View version history & revert"
              className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <History className="h-3 w-3" aria-hidden="true" />
              <span>Versions</span>
            </button>
            <button
              type="button"
              onClick={() => openEdit(ev, 'details')}
              className="inline-flex items-center gap-1 rounded-md bg-[#00558C] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#004878]"
            >
              <Edit3 className="h-3 w-3" aria-hidden="true" />
              <span>Edit</span>
            </button>
          </div>
        ),
      },
    ],
    [today, canCreate, user]
  );

  return (
    <CmsLayout
      title="Events Management"
      subtitle="Manage Saskatchewan events & festivals with full version history rollback, DataTable search/sort, and official CSV/PDF reports."
      actions={
        canCreate && (
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#00558C] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#004878] dark:bg-[#41B6E6] dark:text-slate-950"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Create Event</span>
          </button>
        )
      }
    >
      <SeoHead title="Events | CMS" description="Manage Saskatchewan tourism events and festivals." pathname="/admin/events" noIndex />

      {feedback && (
        <div
          role={feedback.type === 'err' ? 'alert' : 'status'}
          className={`mb-5 rounded-xl border p-4 text-sm flex items-center justify-between gap-2 ${
            feedback.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800/50 dark:bg-emerald-950/30 dark:text-emerald-200'
              : 'border-red-200 bg-red-50 text-red-800 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-200'
          }`}
        >
          <span>{feedback.text}</span>
          <button type="button" onClick={() => setFeedback(null)} aria-label="Dismiss">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Facet Filter Bar */}
      <div className="mb-5 grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 md:grid-cols-12 dark:border-[#1E3246] dark:bg-[#0D1824]">
        <select
          aria-label="Filter events by Travel Zone"
          value={zoneFilter}
          onChange={(e) => setZoneFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs md:col-span-6 dark:border-[#273E54] dark:bg-[#132232]"
        >
          <option value="all">All Travel Zones</option>
          {TRAVEL_ZONES.map((z) => (
            <option key={z.slug} value={z.slug}>{z.name}</option>
          ))}
        </select>
        <select
          aria-label="Filter events by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs md:col-span-6 dark:border-[#273E54] dark:bg-[#132232]"
        >
          <option value="all">All Statuses</option>
          <option value="draft">Draft</option>
          <option value="in_review">In Review</option>
          <option value="approved">Approved</option>
          <option value="published">Published</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      {/* Inline Editor + Version History Panel */}
      {editing && (
        <div className="mb-6 rounded-2xl border border-[#00558C]/35 bg-white p-6 shadow-sm dark:border-[#41B6E6]/35 dark:bg-[#0D1824]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3 dark:border-[#1E3246]">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                {editing === 'new' ? 'New Saskatchewan Event' : `Edit Event: ${editing.title}`}
              </h2>
              {editing !== 'new' && (
                <div className="inline-flex rounded-lg border border-slate-300 bg-slate-100 p-0.5">
                  <button
                    type="button"
                    onClick={() => setEditorTab('details')}
                    className={`rounded-md px-3 py-1 text-xs font-semibold ${
                      editorTab === 'details' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    Event Details
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditorTab('revisions')}
                    className={`inline-flex items-center gap-1 rounded-md px-3 py-1 text-xs font-semibold ${
                      editorTab === 'revisions' ? 'bg-white text-[#046A38] shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    <History className="h-3.5 w-3.5" />
                    Revisions ({revisions.length})
                  </button>
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => setEditing(null)}
              aria-label="Close event editor"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-[#132232]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {editorTab === 'revisions' && editing !== 'new' ? (
            <div className="mt-5 space-y-3">
              <p className="text-xs text-slate-600">
                Every saved edit and workflow transition creates an immutable snapshot. Click{' '}
                <strong>Revert to this version</strong> to restore a previous version safely (a new snapshot is logged).
              </p>
              {loadingRevisions ? (
                <p className="text-sm text-slate-500 py-4">Loading version history...</p>
              ) : revisions.length === 0 ? (
                <p className="text-sm text-slate-500 py-4">No saved revisions yet.</p>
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
                              Current
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-600 mt-1">{rev.changeSummary || 'Saved snapshot'}</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Saved by {rev.createdByName} on {formatIsoDateTime(rev.createdAt)} · Status at save:{' '}
                          <span className="capitalize">{rev.statusAtSave.replace('_', ' ')}</span>
                        </p>
                      </div>
                      {canRestoreOrDelete && idx > 0 && (
                        <button
                          type="button"
                          disabled={restoringRevId === rev.id}
                          onClick={() => void handleRestoreRevision(rev)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#046A38] bg-white px-3 py-1.5 text-xs font-bold text-[#046A38] hover:bg-[#046A38] hover:text-white disabled:opacity-50"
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
          ) : (
            <form onSubmit={handleSave}>
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">Event Title *</label>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        title: e.target.value,
                        slug: editing === 'new' ? slugify(e.target.value) : p.slug,
                      }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#132232]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">Slug *</label>
                  <input
                    type="text"
                    required
                    value={form.slug}
                    onChange={(e) => setForm((p) => ({ ...p, slug: slugify(e.target.value) }))}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs dark:border-[#273E54] dark:bg-[#132232]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">Start Date *</label>
                  <input
                    type="date"
                    required
                    value={form.startDate}
                    onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#132232]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">End Date *</label>
                  <input
                    type="date"
                    required
                    value={form.endDate}
                    onChange={(e) => setForm((p) => ({ ...p, endDate: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#132232]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">Travel Zone *</label>
                  <select
                    value={form.travelZone}
                    onChange={(e) => setForm((p) => ({ ...p, travelZone: e.target.value as TravelZoneSlug }))}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#132232]"
                  >
                    {TRAVEL_ZONES.map((z) => (
                      <option key={z.slug} value={z.slug}>{z.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">Category</label>
                  <input
                    type="text"
                    value={form.category}
                    onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#132232]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">Community</label>
                  <input
                    type="text"
                    value={form.community}
                    onChange={(e) => setForm((p) => ({ ...p, community: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#132232]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">Venue Name</label>
                  <input
                    type="text"
                    value={form.venueName}
                    onChange={(e) => setForm((p) => ({ ...p, venueName: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#132232]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">Organizer</label>
                  <input
                    type="text"
                    value={form.organizerName}
                    onChange={(e) => setForm((p) => ({ ...p, organizerName: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#132232]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">Linked Business Listing</label>
                  <select
                    value={form.relatedListingId || ''}
                    onChange={(e) => setForm((p) => ({ ...p, relatedListingId: e.target.value || null }))}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#132232]"
                  >
                    <option value="">None</option>
                    {listings.map((l) => (
                      <option key={l.id} value={l.id}>{l.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">Ticket / Event URL</label>
                  <input
                    type="url"
                    value={form.ticketUrl}
                    onChange={(e) => setForm((p) => ({ ...p, ticketUrl: e.target.value }))}
                    placeholder="https://..."
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#132232]"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">Short Description</label>
                  <textarea
                    rows={2}
                    value={form.shortDescription}
                    onChange={(e) => setForm((p) => ({ ...p, shortDescription: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#132232]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">Event Image</label>
                  <button
                    type="button"
                    onClick={() => setMediaOpen(true)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold hover:bg-slate-50 dark:border-[#273E54]"
                  >
                    {form.primaryImageUrl ? 'Change Image from Library' : 'Select Image from Library'}
                  </button>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200">
                <div>
                  {editing !== 'new' && canRestoreOrDelete && (
                    confirmDeleteId === editing.id ? (
                      <div className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5">
                        <span className="text-xs font-semibold text-red-800">Delete permanently?</span>
                        <button
                          type="button"
                          onClick={() => void handleDelete(editing)}
                          className="rounded bg-red-700 px-2.5 py-1 text-xs font-bold text-white hover:bg-red-800"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-700"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(editing.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Delete Event
                      </button>
                    )
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditing(null)}
                    className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold dark:border-[#273E54]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#00558C] px-5 py-2 text-xs font-semibold text-white hover:bg-[#004878] dark:bg-[#41B6E6] dark:text-slate-950"
                  >
                    <Save className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{saving ? 'Saving...' : 'Save Event'}</span>
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Loading events...
        </div>
      ) : (
        <TsaskDataTable
          title="Saskatchewan Events & Festivals"
          subtitle={`${events.length} total event(s) · ${upcomingCount} published & upcoming`}
          searchLabel="SEARCH ALL EVENT FIELDS"
          searchPlaceholder="Event title, category, venue, community, travel zone, date, status..."
          rows={events}
          rowKey={(ev) => ev.id}
          columns={columns}
          defaultSortKey="startDate"
          defaultSortDir="asc"
          defaultPageSize={10}
          exportConfig={{
            filenameBase: 'tourism-saskatchewan-events',
            reportSubtitle: 'EVENTS & FESTIVALS DIRECTORY — OFFICIAL CMS RECORD',
            refPrefix: 'TS-EVT',
            statusLabel: `${upcomingCount} Upcoming Live`,
            generatedBy: user ? `${user.name} (${user.role})` : 'Tourism Saskatchewan CMS',
            department: 'Events & Festivals CMS',
            filterSummary: `Zone: ${zoneFilter}, Status: ${statusFilter}`,
            buildMetadata: (matching) => [
              { label: 'Prepared By:', value: user ? `${user.name} (${user.email})` : 'CMS Editor' },
              { label: 'Report Date:', value: new Date().toLocaleDateString('en-CA', { year: 'numeric', month: 'short', day: '2-digit' }) },
              { label: 'Matching Events:', value: String(matching.length) },
              { label: 'Department:', value: 'Tourism Saskatchewan — Events CMS' },
              { label: 'Published Upcoming:', value: String(matching.filter((m) => m.status === 'published' && m.endDate >= today).length) },
              { label: 'Past / Non-Published:', value: String(matching.filter((m) => m.status !== 'published' || m.endDate < today).length) },
            ],
          }}
        />
      )}

      <MediaPickerModal
        open={mediaOpen}
        onClose={() => setMediaOpen(false)}
        onSelect={(asset) => {
          setForm((p) => ({ ...p, primaryImageUrl: asset.url, primaryImageAlt: p.primaryImageAlt || asset.altText }));
          setMediaOpen(false);
        }}
      />
    </CmsLayout>
  );
}
