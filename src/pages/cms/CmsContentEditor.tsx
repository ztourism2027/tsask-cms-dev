import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink, History, Image as ImageIcon, RotateCcw, Save } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiFetch } from '../../lib/api';
import { formatDisplayDate, TRAVEL_ZONES } from '../../config/site';
import { RichTextEditor } from '../../components/cms/RichTextEditor';
import { SectionBuilder } from '../../components/cms/SectionBuilder';
import { LivePreviewFrame } from '../../components/cms/LivePreviewFrame';
import { MediaPickerModal } from '../../components/cms/MediaPickerModal';
import { WorkflowControls } from '../../components/cms/WorkflowControls';
import { SeoHead } from '../../components/public/SeoHead';
import type { ContentItem, ContentRevision, ContentStatus, ContentType, PageSection } from '../../types/cms';

export function CmsContentEditor() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { token, capabilities } = useAuth();
  const isNew = !id || id === 'new';

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [contentType, setContentType] = useState<ContentType>('article');
  const [region, setRegion] = useState('prairie-life-and-city-lights');
  const [category, setCategory] = useState('Editorial');
  const [excerpt, setExcerpt] = useState('');
  const [bodyHtml, setBodyHtml] = useState('<p></p>');
  const [heroImageUrl, setHeroImageUrl] = useState('/official-media/homepage-banner-winter2.jpg');
  const [heroImageAlt, setHeroImageAlt] = useState('');
  const [sections, setSections] = useState<PageSection[]>([]);
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');

  const [status, setStatus] = useState<ContentStatus>('draft');
  const [authorId, setAuthorId] = useState('');
  const [reviewNote, setReviewNote] = useState<string | null>(null);
  const [scheduledPublishAt, setScheduledPublishAt] = useState<string | null>(null);
  const [revisions, setRevisions] = useState<ContentRevision[]>([]);
  const [mediaOpen, setMediaOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const loadItem = async (targetId: string) => {
    if (!token) return;
    const res = await apiFetch<{ item: ContentItem }>(`/api/admin/pages/${targetId}`, { token });
    const p = res.item;
    setTitle(p.title);
    setSlug(p.slug);
    setContentType(p.contentType);
    setRegion(p.region);
    setCategory(p.category);
    setExcerpt(p.excerpt);
    setBodyHtml(p.bodyHtml);
    setHeroImageUrl(p.heroImageUrl);
    setHeroImageAlt(p.heroImageAlt);
    setSections(p.sections || []);
    setSeoTitle(p.seoTitle);
    setSeoDescription(p.seoDescription);
    setStatus(p.status);
    setAuthorId(p.authorId);
    setReviewNote(p.reviewNote || null);
    setScheduledPublishAt(p.scheduledPublishAt || null);

    const revRes = await apiFetch<{ revisions: ContentRevision[] }>(`/api/admin/pages/${targetId}/revisions`, { token });
    setRevisions(revRes.revisions || []);
  };

  useEffect(() => {
    if (!isNew && id) {
      void loadItem(id).catch((e) => setErr(e instanceof Error ? e.message : 'Unable to load content.'));
    }
  }, [id, isNew, token]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSaving(true);
    setErr(null);
    setMsg(null);
    try {
      const payload = {
        title,
        slug: slug || undefined,
        contentType,
        region,
        category,
        excerpt,
        bodyHtml,
        heroImageUrl,
        heroImageAlt,
        sections,
        seoTitle,
        seoDescription,
      };
      if (isNew) {
        const res = await apiFetch<{ item: ContentItem }>('/api/admin/pages', {
          method: 'POST',
          token,
          body: JSON.stringify(payload),
        });
        navigate(`/admin/content/${res.item.id}`, { replace: true });
      } else {
        await apiFetch(`/api/admin/pages/${id}`, {
          method: 'PUT',
          token,
          body: JSON.stringify(payload),
        });
        setMsg('Content saved and new revision recorded.');
        await loadItem(id!);
      }
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleWorkflow = async (action: string, note?: string, schedAt?: string) => {
    if (!token || isNew || !id) return;
    setSaving(true);
    setErr(null);
    setMsg(null);
    try {
      await apiFetch(`/api/admin/pages/${id}/workflow`, {
        method: 'POST',
        token,
        body: JSON.stringify({ action, note, scheduledPublishAt: schedAt }),
      });
      setMsg(`Workflow action "${action}" completed.`);
      await loadItem(id);
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Workflow failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleRestore = async (revId: string) => {
    if (!token || !id) return;
    setSaving(true);
    try {
      await apiFetch(`/api/admin/pages/${id}/restore/${revId}`, { method: 'POST', token });
      setMsg('Content revision restored.');
      await loadItem(id);
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Restore failed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <SeoHead title={isNew ? 'New Page or Article' : `Edit Content: ${title}`} noindex />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link to="/admin/content" className="rounded-lg border border-slate-300 p-2 hover:bg-slate-100 dark:border-[#273E54]">
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-xl font-extrabold text-[#003457] dark:text-white">
              {isNew ? 'Create Page / Article' : title || 'Edit Content'}
            </h1>
            {!isNew && <p className="text-xs text-slate-500">Slug: {slug}</p>}
          </div>
        </div>
        {!isNew && (
          <Link
            to={`/preview/${id}`}
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-bold text-[#00558C] hover:bg-slate-50 dark:border-[#273E54] dark:text-[#41B6E6]"
          >
            Open Private Preview
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>

      {err && <div className="rounded-lg border border-red-300 bg-red-50 px-4 py-2 text-xs font-semibold text-red-800">{err}</div>}
      {msg && <div className="rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-800">{msg}</div>}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <form onSubmit={handleSave} className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#273E54] dark:bg-[#132232]">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-600 dark:text-slate-300">Title *</label>
              <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-600 dark:text-slate-300">Slug</label>
              <input type="text" value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="auto-generated" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-600 dark:text-slate-300">Content Type</label>
              <select value={contentType} onChange={(e) => setContentType(e.target.value as ContentType)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white">
                <option value="article">Sask Story (Article)</option>
                <option value="destination">Travel Zone (Destination)</option>
                <option value="campaign">Campaign Landing Page</option>
                <option value="experience">Experience Guide</option>
                <option value="page">Custom Page</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-600 dark:text-slate-300">Travel Zone</label>
              <select value={region} onChange={(e) => setRegion(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white">
                <option value="all">Province-Wide</option>
                {TRAVEL_ZONES.map((z) => <option key={z.slug} value={z.slug}>{z.name}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-600 dark:text-slate-300">Category</label>
              <input type="text" value={category} onChange={(e) => setCategory(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-600 dark:text-slate-300">Hero Image URL</label>
              <div className="flex gap-2">
                <input type="text" value={heroImageUrl} onChange={(e) => setHeroImageUrl(e.target.value)} className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white" />
                <button type="button" onClick={() => setMediaOpen(true)} className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold dark:border-[#273E54]">
                  <ImageIcon className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600 dark:text-slate-300">Excerpt</label>
            <textarea rows={2} value={excerpt} onChange={(e) => setExcerpt(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white" />
          </div>

          <RichTextEditor label="Article / Page Body" value={bodyHtml} onChange={setBodyHtml} />

          <SectionBuilder sections={sections} onChange={setSections} />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input type="text" value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} placeholder="SEO Meta Title" className="rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white" />
            <input type="text" value={seoDescription} onChange={(e) => setSeoDescription(e.target.value)} placeholder="SEO Meta Description" className="rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white" />
          </div>

          <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-[#046A38] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#03552d]">
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : isNew ? 'Create Draft' : 'Save Changes'}
          </button>
        </form>

        <div className="space-y-6">
          {!isNew && (
            <WorkflowControls
              status={status}
              reviewNote={reviewNote}
              scheduledPublishAt={scheduledPublishAt}
              authorId={authorId}
              busy={saving}
              onTransition={handleWorkflow}
            />
          )}

          <LivePreviewFrame
            title={title}
            excerpt={excerpt}
            category={category}
            region={region}
            heroImageUrl={heroImageUrl}
            heroImageAlt={heroImageAlt}
            bodyHtml={bodyHtml}
            sections={sections}
          />

          {!isNew && revisions.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-[#273E54] dark:bg-[#132232]">
              <h3 className="mb-3 flex items-center gap-2 text-xs font-extrabold uppercase text-[#003457] dark:text-[#41B6E6]">
                <History className="h-4 w-4" />
                Revision History ({revisions.length})
              </h3>
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {revisions.map((r) => (
                  <div key={r.id} className="flex items-center justify-between gap-2 rounded border border-slate-100 p-2 text-xs dark:border-[#273E54]">
                    <div>
                      <p className="font-bold">v{r.versionNumber} — {r.changeSummary}</p>
                      <p className="text-[11px] text-slate-500">{r.createdByName} • {formatDisplayDate(r.createdAt)}</p>
                    </div>
                    {capabilities?.canRestoreRevision && (
                      <button type="button" onClick={() => void handleRestore(r.id)} className="inline-flex items-center gap-1 rounded border px-2 py-1 text-xs font-semibold">
                        <RotateCcw className="h-3 w-3" />
                        Restore
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <MediaPickerModal open={mediaOpen} onClose={() => setMediaOpen(false)} onSelect={(a) => { setHeroImageUrl(a.url); setHeroImageAlt(a.altText); }} />
    </div>
  );
}
