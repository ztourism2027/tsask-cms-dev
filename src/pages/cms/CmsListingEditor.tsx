import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Columns2,
  Eye,
  History,
  Image as ImageIcon,
  Plus,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react';
import { CmsLayout } from '../../components/cms/CmsLayout';
import { SeoHead } from '../../components/public/SeoHead';
import { RichTextEditor } from '../../components/cms/RichTextEditor';
import { ListingLivePreviewFrame } from '../../components/cms/ListingLivePreviewFrame';
import { MediaPickerModal } from '../../components/cms/MediaPickerModal';
import { MediaImage } from '../../components/public/MediaImage';
import { useAuth } from '../../context/AuthContext';
import {
  createAdminListing,
  fetchAdminListingById,
  fetchListingRevisions,
  restoreListingRevision,
  runListingWorkflowAction,
  updateAdminListing,
  type SaveListingPayload,
  type WorkflowActionName,
} from '../../lib/api';
import {
  EXPERIENCE_PROVIDER_CATEGORIES,
  formatIsoDateTime,
  TRAVEL_ZONES,
} from '../../config/site';
import type {
  BusinessListing,
  GalleryImageItem,
  ListingCategory,
  ListingRevision,
  TravelZoneSlug,
} from '../../types/cms';

function slugify(val: string): string {
  return val
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100);
}

const EMPTY_FORM: SaveListingPayload = {
  name: '',
  slug: '',
  listingType: 'accommodations',
  subcategories: [],
  travelZone: 'living-skies-and-badlands',
  community: '',
  shortDescription: '',
  fullDescriptionHtml: '<p></p>',
  primaryImageUrl: '',
  primaryImageAlt: '',
  gallery: [],
  address: '',
  postalCode: '',
  latitude: '',
  longitude: '',
  phone: '',
  email: '',
  websiteUrl: '',
  socialLinks: {},
  seasonalAvailability: 'Year-round',
  openingHours: '',
  amenities: [],
  activities: [],
  accessibilityInfo: '',
  seoTitle: '',
  seoDescription: '',
  changeSummary: '',
};

export function CmsListingEditor() {
  const { id } = useParams<{ id?: string }>();
  const isNew = !id;
  const navigate = useNavigate();
  const { token, user } = useAuth();

  const [record, setRecord] = useState<BusinessListing | null>(null);
  const [form, setForm] = useState<SaveListingPayload>(EMPTY_FORM);
  const [subcatText, setSubcatText] = useState('');
  const [amenitiesText, setAmenitiesText] = useState('');
  const [activitiesText, setActivitiesText] = useState('');
  const [revisions, setRevisions] = useState<ListingRevision[]>([]);
  const [activeTab, setActiveTab] = useState<'editor' | 'preview' | 'revisions'>('editor');
  const [splitPreview, setSplitPreview] = useState(true);

  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [workflowNote, setWorkflowNote] = useState('');
  const [scheduleInput, setScheduleInput] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [mediaTarget, setMediaTarget] = useState<'primary' | 'gallery' | null>(null);

  function hydrateFromListing(item: BusinessListing) {
    setRecord(item);
    setForm({
      name: item.name,
      slug: item.slug,
      listingType: item.listingType,
      subcategories: item.subcategories,
      travelZone: item.travelZone,
      community: item.community,
      shortDescription: item.shortDescription,
      fullDescriptionHtml: item.fullDescriptionHtml,
      primaryImageUrl: item.primaryImageUrl,
      primaryImageAlt: item.primaryImageAlt,
      gallery: item.gallery,
      address: item.address,
      postalCode: item.postalCode,
      latitude: item.latitude ?? '',
      longitude: item.longitude ?? '',
      phone: item.phone,
      email: item.email,
      websiteUrl: item.websiteUrl,
      socialLinks: item.socialLinks,
      seasonalAvailability: item.seasonalAvailability,
      openingHours: item.openingHours,
      amenities: item.amenities,
      activities: item.activities,
      accessibilityInfo: item.accessibilityInfo,
      seoTitle: item.seoTitle,
      seoDescription: item.seoDescription,
      changeSummary: '',
    });
    setSubcatText(item.subcategories.join(', '));
    setAmenitiesText(item.amenities.join(', '));
    setActivitiesText(item.activities.join(', '));
  }

  useEffect(() => {
    if (!token || isNew || !id) return;
    setLoading(true);
    Promise.all([fetchAdminListingById(token, id), fetchListingRevisions(token, id)])
      .then(([item, revs]) => {
        hydrateFromListing(item);
        setRevisions(revs);
      })
      .catch((err) => setFeedback({ type: 'err', text: (err as Error).message }))
      .finally(() => setLoading(false));
  }, [token, id, isNew]);

  const canEdit =
    user &&
    (['administrator', 'editor'].includes(user.role) ||
      (user.role === 'author' && (isNew || (record?.authorId === user.id && record?.status === 'draft'))));

  function splitCsv(raw: string): string[] {
    return raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !canEdit) return;
    setSaving(true);
    setFeedback(null);
    const payload: SaveListingPayload = {
      ...form,
      subcategories: splitCsv(subcatText),
      amenities: splitCsv(amenitiesText),
      activities: splitCsv(activitiesText),
    };
    try {
      if (isNew) {
        const created = await createAdminListing(token, payload);
        setFeedback({ type: 'ok', text: `Created draft listing "${created.name}".` });
        navigate(`/admin/listings/${created.id}`, { replace: true });
      } else if (id) {
        const res = await updateAdminListing(token, id, payload);
        hydrateFromListing(res.item);
        const revs = await fetchListingRevisions(token, id);
        setRevisions(revs);
        setFeedback({ type: 'ok', text: `Saved revision v${res.versionNumber}.` });
      }
    } catch (err) {
      setFeedback({ type: 'err', text: (err as Error).message });
    } finally {
      setSaving(false);
    }
  }

  async function handleWorkflow(action: WorkflowActionName) {
    if (!token || !id) return;
    setFeedback(null);
    try {
      const updated = await runListingWorkflowAction(token, id, {
        action,
        note: workflowNote,
        scheduledPublishAt: action === 'schedule' ? scheduleInput : undefined,
      });
      hydrateFromListing(updated);
      setWorkflowNote('');
      setFeedback({ type: 'ok', text: `Listing status updated to "${updated.status.replace('_', ' ')}".` });
    } catch (err) {
      setFeedback({ type: 'err', text: (err as Error).message });
    }
  }

  async function handleRestoreRevision(revId: string) {
    if (!token || !id) return;
    setFeedback(null);
    try {
      const res = await restoreListingRevision(token, id, revId);
      hydrateFromListing(res.item);
      const revs = await fetchListingRevisions(token, id);
      setRevisions(revs);
      setActiveTab('editor');
      setFeedback({
        type: 'ok',
        text: `Restored v${res.restoredVersion} as new revision v${res.newVersion}.`,
      });
    } catch (err) {
      setFeedback({ type: 'err', text: (err as Error).message });
    }
  }

  function removeGalleryItem(gid: string) {
    setForm((prev) => ({ ...prev, gallery: prev.gallery.filter((g) => g.id !== gid) }));
  }

  return (
    <CmsLayout
      title={isNew ? 'Create Operator Listing' : record?.name || 'Edit Operator Listing'}
      actions={
        <div className="flex items-center gap-2">
          <Link
            to="/admin/listings"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#273E54] dark:text-slate-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back</span>
          </Link>
          <button
            type="button"
            onClick={() => setSplitPreview((v) => !v)}
            className={`hidden xl:inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              splitPreview
                ? 'border-[#00558C] bg-[#ECF8FD] text-[#00558C] dark:border-[#41B6E6] dark:bg-[#13293D] dark:text-[#41B6E6]'
                : 'border-slate-300 text-slate-700 hover:bg-slate-100 dark:border-[#273E54] dark:text-slate-200'
            }`}
          >
            <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{splitPreview ? 'Split Preview: On' : 'Split Preview: Off'}</span>
          </button>
          {!isNew && id && (
            <Link
              to={`/preview/listing/${id}`}
              className="inline-flex items-center gap-1 rounded-lg border border-[#00558C] px-3 py-1.5 text-xs font-semibold text-[#00558C] hover:bg-[#ECF8FD] dark:border-[#41B6E6] dark:text-[#41B6E6]"
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Fullscreen Preview</span>
            </Link>
          )}
        </div>
      }
    >
      <SeoHead
        title={isNew ? 'New Operator Listing | CMS' : `Edit ${record?.name || 'Operator Listing'} | CMS`}
        description="Edit tourism operator listing with WYSIWYG editor and live preview."
        pathname={isNew ? '/admin/listings/new' : `/admin/listings/${id}`}
        noIndex
      />

      {feedback && (
        <div
          role={feedback.type === 'err' ? 'alert' : 'status'}
          className={`mb-5 rounded-xl border p-4 text-sm ${
            feedback.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800/50 dark:bg-emerald-950/30 dark:text-emerald-200'
              : 'border-red-200 bg-red-50 text-red-800 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-200'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {loading ? (
        <div className="h-96 animate-pulse rounded-2xl bg-white dark:bg-[#0D1824]" />
      ) : (
        <div className="space-y-6">
          {/* Workflow Governance Bar (Existing Listings) */}
          {!isNew && record && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#1E3246] dark:bg-[#0D1824]">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Current Workflow Stage
                  </p>
                  <p className="mt-1 flex items-center gap-2 font-display text-lg font-semibold capitalize text-slate-900 dark:text-white">
                    <span>{record.status.replace('_', ' ')}</span>
                    {record.publishedAt && (
                      <span className="font-sans text-xs font-normal text-slate-500">
                        Published {formatIsoDateTime(record.publishedAt)}
                      </span>
                    )}
                  </p>
                  {record.reviewNote && (
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">Note: {record.reviewNote}</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={workflowNote}
                    onChange={(e) => setWorkflowNote(e.target.value)}
                    placeholder="Editorial review note (required for reject)"
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 dark:border-[#273E54] dark:bg-[#132232] dark:text-white"
                  />
                  {['draft', 'archived'].includes(record.status) &&
                    user &&
                    ['administrator', 'editor', 'author'].includes(user.role) && (
                      <button
                        type="button"
                        onClick={() => void handleWorkflow('submit_review')}
                        className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
                      >
                        Submit for Review
                      </button>
                    )}
                  {record.status === 'in_review' && user && ['administrator', 'reviewer'].includes(user.role) && (
                    <>
                      <button
                        type="button"
                        onClick={() => void handleWorkflow('approve')}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#046A38] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#03542C]"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Approve</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleWorkflow('reject')}
                        className="rounded-lg border border-red-300 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 dark:border-red-800 dark:text-red-300"
                      >
                        Request Revision
                      </button>
                    </>
                  )}
                  {['approved', 'scheduled'].includes(record.status) && user?.role === 'administrator' && (
                    <>
                      <button
                        type="button"
                        onClick={() => void handleWorkflow('publish')}
                        className="rounded-lg bg-[#00558C] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#004878] dark:bg-[#41B6E6] dark:text-slate-950"
                      >
                        Publish Live
                      </button>
                      {record.status === 'approved' && (
                        <div className="inline-flex items-center gap-1.5">
                          <input
                            type="datetime-local"
                            value={scheduleInput}
                            onChange={(e) => setScheduleInput(e.target.value)}
                            className="rounded-lg border border-slate-300 px-2 py-1 text-xs dark:border-[#273E54] dark:bg-[#132232]"
                          />
                          <button
                            type="button"
                            onClick={() => void handleWorkflow('schedule')}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:border-[#273E54] dark:text-slate-200"
                          >
                            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Schedule</span>
                          </button>
                        </div>
                      )}
                    </>
                  )}
                  {record.status === 'published' && user && ['administrator', 'editor'].includes(user.role) && (
                    <>
                      <button
                        type="button"
                        onClick={() => void handleWorkflow('unpublish')}
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#273E54] dark:text-slate-200"
                      >
                        Unpublish
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleWorkflow('archive')}
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#273E54] dark:text-slate-200"
                      >
                        Archive
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Editor / Live Preview / Revision Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-[#1E3246]">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('editor')}
                className={`border-b-2 px-4 py-2.5 text-sm font-semibold ${
                  activeTab === 'editor'
                    ? 'border-[#00558C] text-[#00558C] dark:border-[#41B6E6] dark:text-[#41B6E6]'
                    : 'border-transparent text-slate-500'
                }`}
              >
                Operator Listing Details
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('preview')}
                className={`inline-flex items-center gap-1.5 border-b-2 px-4 py-2.5 text-sm font-semibold ${
                  activeTab === 'preview'
                    ? 'border-[#00558C] text-[#00558C] dark:border-[#41B6E6] dark:text-[#41B6E6]'
                    : 'border-transparent text-slate-500'
                }`}
              >
                <Eye className="h-4 w-4" aria-hidden="true" />
                <span>Full Live Preview</span>
              </button>
              {!isNew && (
                <button
                  type="button"
                  onClick={() => setActiveTab('revisions')}
                  className={`inline-flex items-center gap-1.5 border-b-2 px-4 py-2.5 text-sm font-semibold ${
                    activeTab === 'revisions'
                      ? 'border-[#00558C] text-[#00558C] dark:border-[#41B6E6] dark:text-[#41B6E6]'
                      : 'border-transparent text-slate-500'
                  }`}
                >
                  <History className="h-4 w-4" aria-hidden="true" />
                  <span>Revisions ({revisions.length})</span>
                </button>
              )}
            </div>
            {activeTab === 'editor' && (
              <p className="hidden xl:block pb-2 text-xs text-slate-500 dark:text-slate-400">
                {splitPreview
                  ? 'Live operator preview updates as you edit.'
                  : 'Toggle Split Preview to see changes side-by-side.'}
              </p>
            )}
          </div>

          {activeTab === 'revisions' ? (
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#1E3246] dark:bg-[#0D1824]">
              {revisions.length === 0 ? (
                <p className="text-sm text-slate-500">No revision snapshots recorded yet.</p>
              ) : (
                revisions.map((rev) => (
                  <div
                    key={rev.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 p-4 dark:border-[#1E3246]"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        v{rev.versionNumber} &middot; {rev.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {rev.changeSummary} &middot; Saved {formatIsoDateTime(rev.createdAt)} by {rev.createdByName}
                      </p>
                    </div>
                    {user && ['administrator', 'editor'].includes(user.role) && (
                      <button
                        type="button"
                        onClick={() => void handleRestoreRevision(rev.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#273E54] dark:text-slate-200"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Restore v{rev.versionNumber}</span>
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          ) : activeTab === 'preview' ? (
            <ListingLivePreviewFrame
              id={isNew ? undefined : id}
              form={form}
              subcategories={splitCsv(subcatText)}
              amenities={splitCsv(amenitiesText)}
              activities={splitCsv(activitiesText)}
              status={record?.status || 'draft'}
            />
          ) : (
            <div className={splitPreview ? 'grid grid-cols-1 xl:grid-cols-12 gap-6 items-start' : ''}>
              <form
                onSubmit={handleSave}
                className={splitPreview ? 'space-y-6 xl:col-span-7 min-w-0' : 'space-y-6'}
              >
              {/* Core Identity */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#1E3246] dark:bg-[#0D1824]">
                <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                  Operator Identity &amp; Taxonomy
                </h2>
                <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
                      Business / Operator Name *
                    </label>
                    <input
                      type="text"
                      required
                      disabled={!canEdit}
                      value={form.name}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          name: e.target.value,
                          slug: isNew ? slugify(e.target.value) : prev.slug,
                        }))
                      }
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#132232]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
                      URL Slug *
                    </label>
                    <input
                      type="text"
                      required
                      disabled={!canEdit}
                      value={form.slug}
                      onChange={(e) => setForm((prev) => ({ ...prev, slug: slugify(e.target.value) }))}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs dark:border-[#273E54] dark:bg-[#132232]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
                      Experience Provider Category *
                    </label>
                    <select
                      disabled={!canEdit}
                      value={form.listingType}
                      onChange={(e) => setForm((prev) => ({ ...prev, listingType: e.target.value as ListingCategory }))}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#132232]"
                    >
                      {EXPERIENCE_PROVIDER_CATEGORIES.map((c) => (
                        <option key={c.slug} value={c.slug}>{c.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
                      Travel Zone *
                    </label>
                    <select
                      disabled={!canEdit}
                      value={form.travelZone}
                      onChange={(e) => setForm((prev) => ({ ...prev, travelZone: e.target.value as TravelZoneSlug }))}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#132232]"
                    >
                      {TRAVEL_ZONES.map((z) => (
                        <option key={z.slug} value={z.slug}>{z.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
                      Community / City *
                    </label>
                    <input
                      type="text"
                      disabled={!canEdit}
                      value={form.community}
                      onChange={(e) => setForm((prev) => ({ ...prev, community: e.target.value }))}
                      placeholder="e.g. Saskatoon, Waskesiu Lake, Val Marie"
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#132232]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
                      Subcategories (comma-separated)
                    </label>
                    <input
                      type="text"
                      disabled={!canEdit}
                      value={subcatText}
                      onChange={(e) => setSubcatText(e.target.value)}
                      placeholder="Resort, Waterfront, Family-Friendly"
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#132232]"
                    />
                  </div>
                </div>

                <div className="mt-4">
                  <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
                    Short Description (Card &amp; Search Summary)
                  </label>
                  <textarea
                    rows={2}
                    disabled={!canEdit}
                    value={form.shortDescription}
                    onChange={(e) => setForm((prev) => ({ ...prev, shortDescription: e.target.value }))}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#132232]"
                  />
                </div>

                <div className="mt-4">
                  <label className="mb-1.5 block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
                    Full Description (Sanitized Rich Text)
                  </label>
                  <RichTextEditor
                    value={form.fullDescriptionHtml}
                    onChange={(html) => setForm((prev) => ({ ...prev, fullDescriptionHtml: html }))}
                    disabled={!canEdit}
                  />
                </div>
              </div>

              {/* Media & Photo Gallery */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#1E3246] dark:bg-[#0D1824]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                    Primary Photo &amp; Gallery
                  </h2>
                  {canEdit && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setMediaTarget('primary')}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#273E54] dark:text-slate-200"
                      >
                        <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Choose Primary Photo</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setMediaTarget('gallery')}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#273E54] dark:text-slate-200"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Add Gallery Image</span>
                      </button>
                    </div>
                  )}
                </div>

                <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-12">
                  <div className="aspect-[16/10] overflow-hidden rounded-xl border border-slate-200 bg-slate-100 md:col-span-4 dark:border-[#273E54]">
                    <MediaImage
                      src={form.primaryImageUrl}
                      alt={form.primaryImageAlt || form.name || 'Primary listing preview'}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="space-y-3 md:col-span-8">
                    <div>
                      <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
                        Primary Image URL
                      </label>
                      <input
                        type="text"
                        disabled={!canEdit}
                        value={form.primaryImageUrl}
                        onChange={(e) => setForm((prev) => ({ ...prev, primaryImageUrl: e.target.value }))}
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-[#273E54] dark:bg-[#132232]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
                        Primary Image Alt Text (Required for WCAG AA)
                      </label>
                      <input
                        type="text"
                        disabled={!canEdit}
                        value={form.primaryImageAlt}
                        onChange={(e) => setForm((prev) => ({ ...prev, primaryImageAlt: e.target.value }))}
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#132232]"
                      />
                    </div>
                  </div>
                </div>

                {form.gallery.length > 0 && (
                  <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {form.gallery.map((g) => (
                      <div key={g.id} className="relative overflow-hidden rounded-xl border border-slate-200 dark:border-[#273E54]">
                        <div className="aspect-[4/3]">
                          <MediaImage src={g.imageUrl} alt={g.altText} className="h-full w-full object-cover" />
                        </div>
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => removeGalleryItem(g.id)}
                            aria-label="Remove gallery photo"
                            className="absolute right-1.5 top-1.5 rounded-md bg-slate-900/80 p-1 text-white hover:bg-red-700"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Location, Contact, Season & Accessibility */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#1E3246] dark:bg-[#0D1824]">
                <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                  Location, Contact, Amenities &amp; Accessibility
                </h2>
                <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
                      Street / Highway Address
                    </label>
                    <input
                      type="text"
                      disabled={!canEdit}
                      value={form.address}
                      onChange={(e) => setForm((prev) => ({ ...prev, address: e.target.value }))}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#132232]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
                      Postal Code
                    </label>
                    <input
                      type="text"
                      disabled={!canEdit}
                      value={form.postalCode}
                      onChange={(e) => setForm((prev) => ({ ...prev, postalCode: e.target.value }))}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#132232]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
                      Phone
                    </label>
                    <input
                      type="text"
                      disabled={!canEdit}
                      value={form.phone}
                      onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#132232]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
                      Email
                    </label>
                    <input
                      type="email"
                      disabled={!canEdit}
                      value={form.email}
                      onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#132232]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
                      Website URL
                    </label>
                    <input
                      type="url"
                      disabled={!canEdit}
                      value={form.websiteUrl}
                      onChange={(e) => setForm((prev) => ({ ...prev, websiteUrl: e.target.value }))}
                      placeholder="https://example.ca"
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#132232]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
                      Latitude
                    </label>
                    <input
                      type="number"
                      step="any"
                      disabled={!canEdit}
                      value={form.latitude ?? ''}
                      onChange={(e) => setForm((prev) => ({ ...prev, latitude: e.target.value }))}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#132232]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
                      Longitude
                    </label>
                    <input
                      type="number"
                      step="any"
                      disabled={!canEdit}
                      value={form.longitude ?? ''}
                      onChange={(e) => setForm((prev) => ({ ...prev, longitude: e.target.value }))}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#132232]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
                      Seasonal Availability
                    </label>
                    <input
                      type="text"
                      disabled={!canEdit}
                      value={form.seasonalAvailability}
                      onChange={(e) => setForm((prev) => ({ ...prev, seasonalAvailability: e.target.value }))}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#132232]"
                    />
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
                      Opening Hours
                    </label>
                    <input
                      type="text"
                      disabled={!canEdit}
                      value={form.openingHours}
                      onChange={(e) => setForm((prev) => ({ ...prev, openingHours: e.target.value }))}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#132232]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
                      Amenities (comma-separated)
                    </label>
                    <input
                      type="text"
                      disabled={!canEdit}
                      value={amenitiesText}
                      onChange={(e) => setAmenitiesText(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#132232]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
                      Activities (comma-separated)
                    </label>
                    <input
                      type="text"
                      disabled={!canEdit}
                      value={activitiesText}
                      onChange={(e) => setActivitiesText(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#132232]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
                      Accessibility Information
                    </label>
                    <input
                      type="text"
                      disabled={!canEdit}
                      value={form.accessibilityInfo}
                      onChange={(e) => setForm((prev) => ({ ...prev, accessibilityInfo: e.target.value }))}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#132232]"
                    />
                  </div>
                </div>
              </div>

              {/* SEO + Revision Summary */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#1E3246] dark:bg-[#0D1824]">
                <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                  SEO Metadata &amp; Save
                </h2>
                <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
                      SEO Title
                    </label>
                    <input
                      type="text"
                      disabled={!canEdit}
                      value={form.seoTitle}
                      onChange={(e) => setForm((prev) => ({ ...prev, seoTitle: e.target.value }))}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#132232]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
                      Revision Summary
                    </label>
                    <input
                      type="text"
                      disabled={!canEdit}
                      value={form.changeSummary || ''}
                      onChange={(e) => setForm((prev) => ({ ...prev, changeSummary: e.target.value }))}
                      placeholder="Describe what changed for the revision log"
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#132232]"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
                      SEO Meta Description
                    </label>
                    <textarea
                      rows={2}
                      disabled={!canEdit}
                      value={form.seoDescription}
                      onChange={(e) => setForm((prev) => ({ ...prev, seoDescription: e.target.value }))}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#132232]"
                    />
                  </div>
                </div>

                {canEdit && (
                  <div className="mt-6 flex justify-end">
                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#00558C] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#004878] disabled:opacity-60 dark:bg-[#41B6E6] dark:text-slate-950"
                    >
                      <Save className="h-4 w-4" aria-hidden="true" />
                      <span>{saving ? 'Saving...' : isNew ? 'Create Operator Listing' : 'Save New Revision'}</span>
                    </button>
                  </div>
                )}
              </div>
              </form>

              {splitPreview && (
                <div className="hidden xl:block xl:col-span-5 xl:sticky xl:top-20">
                  <ListingLivePreviewFrame
                    id={isNew ? undefined : id}
                    form={form}
                    subcategories={splitCsv(subcatText)}
                    amenities={splitCsv(amenitiesText)}
                    activities={splitCsv(activitiesText)}
                    status={record?.status || 'draft'}
                    compact
                  />
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <MediaPickerModal
        open={mediaTarget !== null}
        onClose={() => setMediaTarget(null)}
        onSelect={(asset) => {
          if (mediaTarget === 'primary') {
            setForm((prev) => ({
              ...prev,
              primaryImageUrl: asset.url,
              primaryImageAlt: prev.primaryImageAlt || asset.altText,
            }));
          } else if (mediaTarget === 'gallery') {
            const newItem: GalleryImageItem = {
              id: `gal-${Date.now()}`,
              imageUrl: asset.url,
              altText: asset.altText,
              caption: asset.caption || '',
            };
            setForm((prev) => ({ ...prev, gallery: [...prev.gallery, newItem] }));
          }
          setMediaTarget(null);
        }}
      />
    </CmsLayout>
  );
}
