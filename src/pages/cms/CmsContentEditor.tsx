import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Columns2,
  Eye,
  History,
  Image as ImageIcon,
  RotateCcw,
  Save,
  Send,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  createAdminPage,
  fetchAdminPageById,
  fetchContentRevisions,
  restoreContentRevision,
  runWorkflowAction,
  updateAdminPage,
} from '../../lib/api';
import type {
  ContentItem,
  ContentRevision,
  ContentStatus,
  ContentType,
  PageSection,
} from '../../types/cms';
import { formatIsoDateTime, getPublicPathForContent } from '../../config/site';
import { CmsLayout } from '../../components/cms/CmsLayout';
import { RichTextEditor } from '../../components/cms/RichTextEditor';
import { SectionBuilder } from '../../components/cms/SectionBuilder';
import { LivePreviewFrame } from '../../components/cms/LivePreviewFrame';
import { MediaPickerModal } from '../../components/cms/MediaPickerModal';
import { SeoHead } from '../../components/public/SeoHead';

type EditorTab = 'content' | 'sections' | 'preview' | 'seo' | 'revisions';

function slugify(val: string): string {
  return val
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function CmsContentEditor() {
  const { id } = useParams<{ id: string }>();
  const isNew = !id || id === 'new';
  const navigate = useNavigate();
  const { token, user } = useAuth();

  const [activeTab, setActiveTab] = useState<EditorTab>('content');
  const [record, setRecord] = useState<ContentItem | null>(null);
  const [revisions, setRevisions] = useState<ContentRevision[]>([]);
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Editable form state
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [contentType, setContentType] = useState<ContentType>('article');
  const [region, setRegion] = useState('Province-Wide');
  const [category, setCategory] = useState('Sask Stories');
  const [excerpt, setExcerpt] = useState('');
  const [bodyHtml, setBodyHtml] = useState('<p>Start writing your Saskatchewan story or destination guide here.</p>');
  const [heroImageUrl, setHeroImageUrl] = useState('');
  const [heroImageAlt, setHeroImageAlt] = useState('');
  const [sections, setSections] = useState<PageSection[]>([]);
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [changeSummary, setChangeSummary] = useState('');

  // Workflow inputs
  const [reviewNote, setReviewNote] = useState('');
  const [scheduleDateTime, setScheduleDateTime] = useState('');
  const [heroPickerOpen, setHeroPickerOpen] = useState(false);
  const [splitPreview, setSplitPreview] = useState(true);

  const hydrateForm = useCallback((item: ContentItem) => {
    setRecord(item);
    setTitle(item.title);
    setSlug(item.slug);
    setContentType(item.contentType);
    setRegion(item.region || '');
    setCategory(item.category || '');
    setExcerpt(item.excerpt || '');
    setBodyHtml(item.bodyHtml || '<p></p>');
    setHeroImageUrl(item.heroImageUrl || '');
    setHeroImageAlt(item.heroImageAlt || '');
    setSections(item.sections || []);
    setSeoTitle(item.seoTitle || '');
    setSeoDescription(item.seoDescription || '');
  }, []);

  const loadRecord = useCallback(async () => {
    if (!token || isNew || !id) return;
    setLoading(true);
    setError(null);
    try {
      const [item, revs] = await Promise.all([
        fetchAdminPageById(token, id),
        fetchContentRevisions(token, id),
      ]);
      hydrateForm(item);
      setRevisions(revs);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [token, isNew, id, hydrateForm]);

  useEffect(() => {
    void loadRecord();
  }, [loadRecord]);

  const status: ContentStatus = record?.status || 'draft';

  const canEditFields =
    user?.role === 'administrator' ||
    user?.role === 'editor' ||
    (user?.role === 'author' && (isNew || (record?.authorId === user.id && status === 'draft')));

  const canSubmitReview =
    !isNew &&
    ['draft', 'archived'].includes(status) &&
    (user?.role === 'administrator' ||
      user?.role === 'editor' ||
      (user?.role === 'author' && record?.authorId === user.id));

  const canApproveOrReject =
    !isNew &&
    status === 'in_review' &&
    (user?.role === 'administrator' || user?.role === 'reviewer');

  const canPublish =
    !isNew &&
    ['approved', 'scheduled'].includes(status) &&
    user?.role === 'administrator';

  const canUnpublishOrArchive =
    !isNew &&
    status === 'published' &&
    (user?.role === 'administrator' || user?.role === 'editor');

  const canRestoreRevision =
    !isNew && (user?.role === 'administrator' || user?.role === 'editor');

  const handleSave = async () => {
    if (!token) return;
    setError(null);
    setNotice(null);
    setSaving(true);
    try {
      const payload = {
        title,
        slug: slug || slugify(title),
        contentType,
        region,
        category,
        excerpt,
        bodyHtml,
        heroImageUrl,
        heroImageAlt,
        sections,
        seoTitle: seoTitle || `${title} | Tourism Saskatchewan`,
        seoDescription: seoDescription || excerpt,
        changeSummary: changeSummary || 'Updated draft content',
      };

      if (isNew) {
        const created = await createAdminPage(token, payload);
        setNotice('Draft created and stored privately in the CMS database.');
        navigate(`/admin/content/${created.id}`, { replace: true });
      } else if (id) {
        const res = await updateAdminPage(token, id, payload);
        hydrateForm(res.item);
        setChangeSummary('');
        setNotice(`Saved revision v${res.versionNumber}.`);
        const revs = await fetchContentRevisions(token, id);
        setRevisions(revs);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleWorkflow = async (
    action: 'submit_review' | 'approve' | 'reject' | 'publish' | 'schedule' | 'unpublish' | 'archive'
  ) => {
    if (!token || !id || isNew) return;
    setError(null);
    setNotice(null);
    setSaving(true);
    try {
      const updated = await runWorkflowAction(token, id, {
        action,
        note: reviewNote || undefined,
        scheduledPublishAt: action === 'schedule' ? new Date(scheduleDateTime).toISOString() : undefined,
      });
      hydrateForm(updated);
      setReviewNote('');
      setNotice(`Workflow updated: status is now "${updated.status.replace('_', ' ')}".`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleRestore = async (revId: string) => {
    if (!token || !id) return;
    setError(null);
    setNotice(null);
    setSaving(true);
    try {
      const res = await restoreContentRevision(token, id, revId);
      hydrateForm(res.item);
      const revs = await fetchContentRevisions(token, id);
      setRevisions(revs);
      setNotice(
        `Restored revision v${res.restoredVersion} as new revision v${res.newVersion}. Full audit history preserved.`
      );
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'mt-1.5 w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 disabled:opacity-60 dark:border-[#2B3C4B] dark:bg-[#0B1117] dark:text-stone-100';

  return (
    <CmsLayout
      title={isNew ? 'Create Page / Article' : title || 'Edit Content'}
      actions={
        <div className="flex items-center gap-2">
          <Link
            to="/admin/content"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#273E54] dark:text-slate-200 dark:hover:bg-[#192632] whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            All Content
          </Link>
          <button
            type="button"
            onClick={() => setSplitPreview((v) => !v)}
            className={`hidden xl:inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              splitPreview
                ? 'border-[#00558C] bg-[#ECF8FD] text-[#00558C] dark:border-[#41B6E6] dark:bg-[#13293D] dark:text-[#41B6E6]'
                : 'border-slate-300 text-slate-700 hover:bg-slate-100 dark:border-[#273E54] dark:text-slate-200'
            }`}
          >
            <Columns2 className="w-3.5 h-3.5" aria-hidden="true" />
            {splitPreview ? 'Split Preview: On' : 'Split Preview: Off'}
          </button>
          {canEditFields && (
            <button
              type="button"
              onClick={() => void handleSave()}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#00558C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#004878] disabled:opacity-60 dark:bg-[#41B6E6] dark:text-slate-950 whitespace-nowrap"
            >
              <Save className="w-3.5 h-3.5" aria-hidden="true" />
              {saving ? 'Saving...' : isNew ? 'Create Draft' : 'Save Revision'}
            </button>
          )}
        </div>
      }
    >
      <SeoHead
        title={isNew ? 'Create CMS Content' : `Edit: ${title}`}
        description="Tourism Saskatchewan CMS editor."
        pathname={`/admin/content/${id || 'new'}`}
        noIndex
      />

      {loading ? (
        <p className="text-sm text-stone-500 dark:text-stone-400">Loading content record...</p>
      ) : (
        <div className="space-y-6">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
            >
              {error}
            </div>
          )}

          {notice && (
            <div
              role="status"
              className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200"
            >
              {notice}
            </div>
          )}

          {/* Editorial Lifecycle & Workflow Bar */}
          <section className="rounded-xl border border-stone-200 bg-white p-5 space-y-4 dark:border-[#22303C] dark:bg-[#111A22]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  Editorial Workflow · Draft → In Review → Approved → Published
                </p>
                <p className="mt-1 text-sm font-semibold text-stone-900 dark:text-stone-100 capitalize">
                  Current Status: {status.replace('_', ' ')}
                  {record?.publishedAt && status === 'published' && (
                    <span className="ml-2 font-normal text-xs text-stone-500 dark:text-stone-400">
                      · Live at{' '}
                      <Link
                        to={getPublicPathForContent(contentType, slug)}
                        className="text-[#14532D] dark:text-emerald-400 underline"
                      >
                        {getPublicPathForContent(contentType, slug)}
                      </Link>
                    </span>
                  )}
                </p>
                {record?.reviewNote && (
                  <p className="mt-1 text-xs text-amber-700 dark:text-amber-300">
                    Editorial Note: {record.reviewNote}
                  </p>
                )}
              </div>

              {!isNew && (
                <button
                  type="button"
                  onClick={() => setActiveTab('preview')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 px-3.5 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-100 dark:border-[#2B3C4B] dark:text-stone-200 dark:hover:bg-[#192632]"
                >
                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                  Preview Draft
                </button>
              )}
            </div>

            {!isNew && (
              <div className="flex flex-wrap items-end gap-3 border-t border-stone-100 pt-4 dark:border-[#1E2C38]">
                <div className="flex-1 min-w-[220px]">
                  <label htmlFor="workflow-note" className="block text-xs font-medium text-stone-600 dark:text-stone-300">
                    Workflow / Review Note (required when returning to draft)
                  </label>
                  <input
                    id="workflow-note"
                    type="text"
                    value={reviewNote}
                    onChange={(e) => setReviewNote(e.target.value)}
                    placeholder="Add review feedback or publishing context..."
                    className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 dark:border-[#2B3C4B] dark:bg-[#0B1117] dark:text-stone-100"
                  />
                </div>

                {canSubmitReview && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleWorkflow('submit_review')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-50 whitespace-nowrap"
                  >
                    <Send className="w-3.5 h-3.5" aria-hidden="true" />
                    Submit for Review
                  </button>
                )}

                {canApproveOrReject && (
                  <>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleWorkflow('approve')}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-sky-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-800 disabled:opacity-50 whitespace-nowrap"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Approve Content
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleWorkflow('reject')}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 dark:border-red-800 dark:text-red-300 dark:hover:bg-red-950/40 whitespace-nowrap"
                    >
                      <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      Return to Draft
                    </button>
                  </>
                )}

                {canPublish && (
                  <>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleWorkflow('publish')}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#14532D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F3F23] dark:bg-emerald-500 dark:text-[#052E16] whitespace-nowrap"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Publish Live
                    </button>

                    <div className="flex items-center gap-2">
                      <input
                        type="datetime-local"
                        aria-label="Schedule publication date and time"
                        value={scheduleDateTime}
                        onChange={(e) => setScheduleDateTime(e.target.value)}
                        className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-stone-900 dark:border-[#2B3C4B] dark:bg-[#0B1117] dark:text-stone-100"
                      />
                      <button
                        type="button"
                        disabled={saving || !scheduleDateTime}
                        onClick={() => void handleWorkflow('schedule')}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 px-3 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-100 disabled:opacity-50 dark:border-[#2B3C4B] dark:text-stone-200 whitespace-nowrap"
                      >
                        <CalendarClock className="w-3.5 h-3.5" aria-hidden="true" />
                        Schedule
                      </button>
                    </div>
                  </>
                )}

                {canUnpublishOrArchive && (
                  <>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleWorkflow('unpublish')}
                      className="rounded-lg border border-stone-300 px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-100 dark:border-[#2B3C4B] dark:text-stone-300 whitespace-nowrap"
                    >
                      Unpublish to Draft
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleWorkflow('archive')}
                      className="rounded-lg border border-stone-300 px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-100 dark:border-[#2B3C4B] dark:text-stone-300 whitespace-nowrap"
                    >
                      Archive
                    </button>
                  </>
                )}
              </div>
            )}
          </section>

          {/* Editor Navigation Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="Content editor workspace"
              className="inline-flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-[#1E3246] dark:bg-[#0D1824]"
            >
              {(
                [
                  { id: 'content', label: 'WYSIWYG Content' },
                  { id: 'sections', label: `Page Builder (${sections.length})` },
                  { id: 'preview', label: 'Full Live Preview' },
                  { id: 'seo', label: 'SEO & Metadata' },
                  { id: 'revisions', label: `Revisions (${revisions.length})` },
                ] as Array<{ id: EditorTab; label: string }>
              ).map((t) => (
                <button
                  key={t.id}
                  role="tab"
                  type="button"
                  aria-selected={activeTab === t.id}
                  onClick={() => setActiveTab(t.id)}
                  className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    activeTab === t.id
                      ? 'bg-[#00558C] text-white dark:bg-[#41B6E6] dark:text-slate-950'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            {(activeTab === 'content' || activeTab === 'sections') && (
              <p className="hidden xl:block text-xs text-slate-500 dark:text-slate-400">
                {splitPreview
                  ? 'Live preview updates automatically as you type.'
                  : 'Enable Split Preview to view changes side-by-side.'}
              </p>
            )}
          </div>

          {/* Tab 1 & Tab 2: WYSIWYG Content or Section Builder (with optional real-time Side-by-Side Live Preview) */}
          {(activeTab === 'content' || activeTab === 'sections') && (
            <div className={splitPreview ? 'grid grid-cols-1 xl:grid-cols-12 gap-6 items-start' : ''}>
              <div className={splitPreview ? 'xl:col-span-7 min-w-0' : ''}>
                {activeTab === 'content' ? (
                  <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-5 dark:border-[#1E3246] dark:bg-[#0D1824]">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="ed-title" className="block text-xs font-semibold text-stone-700 dark:text-stone-200">
                          Page Title
                        </label>
                        <input
                          id="ed-title"
                          type="text"
                          disabled={!canEditFields}
                          value={title}
                          onChange={(e) => {
                            setTitle(e.target.value);
                            if (isNew) setSlug(slugify(e.target.value));
                          }}
                          placeholder="e.g. Cypress Hills Dark-Sky Guide"
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label htmlFor="ed-slug" className="block text-xs font-semibold text-stone-700 dark:text-stone-200">
                          URL Slug
                        </label>
                        <input
                          id="ed-slug"
                          type="text"
                          disabled={!canEditFields}
                          value={slug}
                          onChange={(e) => setSlug(slugify(e.target.value))}
                          placeholder="cypress-hills-dark-sky-guide"
                          className={`${inputClass} font-mono`}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label htmlFor="ed-type" className="block text-xs font-semibold text-stone-700 dark:text-stone-200">
                          Content Template
                        </label>
                        <select
                          id="ed-type"
                          disabled={!canEditFields}
                          value={contentType}
                          onChange={(e) => setContentType(e.target.value as ContentType)}
                          className={inputClass}
                        >
                          <option value="destination">Destination / Region</option>
                          <option value="article">Article / Sask Story</option>
                          <option value="experience">Experience / Activity</option>
                          <option value="campaign">Campaign Landing Page</option>
                          <option value="page">Standard Informational Page</option>
                        </select>
                      </div>
                      <div>
                        <label htmlFor="ed-region" className="block text-xs font-semibold text-stone-700 dark:text-stone-200">
                          Region / Travel Zone
                        </label>
                        <input
                          id="ed-region"
                          type="text"
                          disabled={!canEditFields}
                          value={region}
                          onChange={(e) => setRegion(e.target.value)}
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label htmlFor="ed-cat" className="block text-xs font-semibold text-stone-700 dark:text-stone-200">
                          Category / Tag
                        </label>
                        <input
                          id="ed-cat"
                          type="text"
                          disabled={!canEditFields}
                          value={category}
                          onChange={(e) => setCategory(e.target.value)}
                          className={inputClass}
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="ed-excerpt" className="block text-xs font-semibold text-stone-700 dark:text-stone-200">
                        Summary / Excerpt
                      </label>
                      <textarea
                        id="ed-excerpt"
                        rows={2}
                        disabled={!canEditFields}
                        value={excerpt}
                        onChange={(e) => setExcerpt(e.target.value)}
                        className={inputClass}
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                      <div className="md:col-span-5">
                        <label htmlFor="ed-hero-url" className="block text-xs font-semibold text-stone-700 dark:text-stone-200">
                          Hero Image URL
                        </label>
                        <input
                          id="ed-hero-url"
                          type="text"
                          disabled={!canEditFields}
                          value={heroImageUrl}
                          onChange={(e) => setHeroImageUrl(e.target.value)}
                          className={inputClass}
                        />
                      </div>
                      <div className="md:col-span-4">
                        <label htmlFor="ed-hero-alt" className="block text-xs font-semibold text-stone-700 dark:text-stone-200">
                          Hero Image Alt Text (Accessibility)
                        </label>
                        <input
                          id="ed-hero-alt"
                          type="text"
                          disabled={!canEditFields}
                          value={heroImageAlt}
                          onChange={(e) => setHeroImageAlt(e.target.value)}
                          className={inputClass}
                        />
                      </div>
                      <div className="md:col-span-3">
                        <button
                          type="button"
                          disabled={!canEditFields}
                          onClick={() => setHeroPickerOpen(true)}
                          className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 px-3.5 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-50 dark:border-[#273E54] dark:text-slate-200 dark:hover:bg-[#192632]"
                        >
                          <ImageIcon className="w-4 h-4" aria-hidden="true" />
                          Media Library
                        </button>
                      </div>
                    </div>

                    <div>
                      <p className="mb-1.5 text-xs font-semibold text-stone-700 dark:text-stone-200">
                        Editorial Body (WYSIWYG Editor)
                      </p>
                      <RichTextEditor value={bodyHtml} onChange={setBodyHtml} disabled={!canEditFields} />
                    </div>

                    {!isNew && canEditFields && (
                      <div>
                        <label htmlFor="ed-change-note" className="block text-xs font-semibold text-stone-700 dark:text-stone-200">
                          Revision Change Summary (optional)
                        </label>
                        <input
                          id="ed-change-note"
                          type="text"
                          value={changeSummary}
                          onChange={(e) => setChangeSummary(e.target.value)}
                          placeholder="e.g. Updated summer park hours and added stargazing checklist"
                          className={inputClass}
                        />
                      </div>
                    )}
                  </div>
                ) : (
                  <SectionBuilder sections={sections} onChange={setSections} disabled={!canEditFields} />
                )}
              </div>

              {splitPreview && (
                <div className="hidden xl:block xl:col-span-5 xl:sticky xl:top-20">
                  <LivePreviewFrame
                    id={isNew ? undefined : id}
                    title={title}
                    region={region}
                    category={category}
                    excerpt={excerpt}
                    bodyHtml={bodyHtml}
                    heroImageUrl={heroImageUrl}
                    heroImageAlt={heroImageAlt}
                    sections={sections}
                    status={status}
                    compact
                  />
                </div>
              )}
            </div>
          )}

          {/* Tab 3: Actual Live Website Preview */}
          {activeTab === 'preview' && (
            <LivePreviewFrame
              id={isNew ? undefined : id}
              title={title}
              region={region}
              category={category}
              excerpt={excerpt}
              bodyHtml={bodyHtml}
              heroImageUrl={heroImageUrl}
              heroImageAlt={heroImageAlt}
              sections={sections}
              status={status}
            />
          )}

          {/* Tab 4: SEO & Metadata */}
          {activeTab === 'seo' && (
            <div className="rounded-xl border border-stone-200 bg-white p-6 space-y-5 dark:border-[#22303C] dark:bg-[#111A22]">
              <div>
                <label htmlFor="ed-seo-title" className="block text-xs font-semibold text-stone-700 dark:text-stone-200">
                  SEO Title Tag (recommended 30–60 chars)
                </label>
                <input
                  id="ed-seo-title"
                  type="text"
                  disabled={!canEditFields}
                  value={seoTitle}
                  onChange={(e) => setSeoTitle(e.target.value)}
                  className={inputClass}
                />
                <p className="mt-1 text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                  {seoTitle.length} characters
                </p>
              </div>
              <div>
                <label htmlFor="ed-seo-desc" className="block text-xs font-semibold text-stone-700 dark:text-stone-200">
                  Meta Description (recommended 120–160 chars)
                </label>
                <textarea
                  id="ed-seo-desc"
                  rows={3}
                  disabled={!canEditFields}
                  value={seoDescription}
                  onChange={(e) => setSeoDescription(e.target.value)}
                  className={inputClass}
                />
                <p className="mt-1 text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                  {seoDescription.length} characters
                </p>
              </div>
              <div className="rounded-lg border border-stone-200 bg-stone-50 p-4 text-xs dark:border-[#1E2C38] dark:bg-[#0B1117]">
                <p className="font-semibold text-stone-800 dark:text-stone-200">
                  Canonical Public Route Preview
                </p>
                <p className="mt-1 font-mono text-stone-600 dark:text-stone-400">
                  {getPublicPathForContent(contentType, slug || 'your-slug')}
                </p>
                <p className="mt-2 text-stone-500 dark:text-stone-400">
                  Included in <code>/sitemap.xml</code> automatically ONLY when status is{' '}
                  <strong>Published</strong>.
                </p>
              </div>
            </div>
          )}

          {/* Tab 5: Revision History & Authorized Restore */}
          {activeTab === 'revisions' && (
            <div className="rounded-xl border border-stone-200 bg-white overflow-hidden dark:border-[#22303C] dark:bg-[#111A22]">
              <div className="border-b border-stone-200 px-5 py-4 dark:border-[#22303C] flex items-center gap-2">
                <History className="w-4 h-4 text-stone-500" aria-hidden="true" />
                <h2 className="font-display text-lg font-semibold text-stone-900 dark:text-stone-50">
                  Version History
                </h2>
              </div>
              {revisions.length === 0 ? (
                <p className="p-6 text-sm text-stone-500 dark:text-stone-400">
                  Save this page first to create its initial version snapshot.
                </p>
              ) : (
                <ul className="divide-y divide-stone-100 dark:divide-[#1E2C38]">
                  {revisions.map((rev) => (
                    <li
                      key={rev.id}
                      className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"
                    >
                      <div className="space-y-1">
                        <p className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                          <span className="font-mono tabular-nums">v{rev.versionNumber}</span> ·{' '}
                          {rev.title}
                        </p>
                        <p className="text-xs text-stone-600 dark:text-stone-300">
                          {rev.changeSummary}
                        </p>
                        <p className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                          {rev.createdByName} · {formatIsoDateTime(rev.createdAt)} · Status at save:{' '}
                          <span className="capitalize">{rev.statusAtSave.replace('_', ' ')}</span>
                        </p>
                      </div>
                      {canRestoreRevision && (
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => void handleRestore(rev.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-semibold text-stone-800 hover:bg-stone-100 disabled:opacity-50 dark:border-[#2B3C4B] dark:text-stone-200 dark:hover:bg-[#192632]"
                        >
                          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                          Restore v{rev.versionNumber}
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      )}

      <MediaPickerModal
        open={heroPickerOpen}
        onClose={() => setHeroPickerOpen(false)}
        onSelect={(asset) => {
          setHeroImageUrl(asset.url);
          setHeroImageAlt(asset.altText);
        }}
      />
    </CmsLayout>
  );
}
