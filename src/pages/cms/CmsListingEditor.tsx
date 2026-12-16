import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink, History, Image as ImageIcon, RotateCcw, Save } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiFetch } from '../../lib/api';
import { EXPERIENCE_PROVIDER_CATEGORIES, formatDisplayDate, TRAVEL_ZONES } from '../../config/site';
import { RichTextEditor } from '../../components/cms/RichTextEditor';
import { MediaPickerModal } from '../../components/cms/MediaPickerModal';
import { ListingLivePreviewFrame } from '../../components/cms/ListingLivePreviewFrame';
import { WorkflowControls } from '../../components/cms/WorkflowControls';
import { SeoHead } from '../../components/public/SeoHead';
import type { BusinessListing, ContentStatus, ListingRevision, ListingType, TravelZoneSlug } from '../../types/cms';

export function CmsListingEditor() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { token, capabilities } = useAuth();
  const isNew = !id || id === 'new';

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [listingType, setListingType] = useState<ListingType>('accommodations');
  const [travelZone, setTravelZone] = useState<TravelZoneSlug>('prairie-life-and-city-lights');
  const [community, setCommunity] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [fullDescriptionHtml, setFullDescriptionHtml] = useState('<p></p>');
  const [primaryImageUrl, setPrimaryImageUrl] = useState('/official-media/homepage-banner-winter2.jpg');
  const [primaryImageAlt, setPrimaryImageAlt] = useState('');
  const [address, setAddress] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [seasonalAvailability, setSeasonalAvailability] = useState('Year-round');
  const [openingHours, setOpeningHours] = useState('');
  const [amenitiesText, setAmenitiesText] = useState('');
  const [activitiesText, setActivitiesText] = useState('');
  const [subcategoriesText, setSubcategoriesText] = useState('');
  const [accessibilityInfo, setAccessibilityInfo] = useState('');
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');

  const [status, setStatus] = useState<ContentStatus>('draft');
  const [authorId, setAuthorId] = useState('');
  const [reviewNote, setReviewNote] = useState<string | null>(null);
  const [scheduledPublishAt, setScheduledPublishAt] = useState<string | null>(null);
  const [revisions, setRevisions] = useState<ListingRevision[]>([]);
  const [mediaOpen, setMediaOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadItem = async (targetId: string) => {
    if (!token) return;
    const res = await apiFetch<{ item: BusinessListing }>(`/api/admin/listings/${targetId}`, { token });
    const l = res.item;
    setName(l.name);
    setSlug(l.slug);
    setListingType(l.listingType);
    setTravelZone(l.travelZone);
    setCommunity(l.community);
    setShortDescription(l.shortDescription);
    setFullDescriptionHtml(l.fullDescriptionHtml);
    setPrimaryImageUrl(l.primaryImageUrl);
    setPrimaryImageAlt(l.primaryImageAlt);
    setAddress(l.address);
    setPostalCode(l.postalCode);
    setPhone(l.phone);
    setEmail(l.email);
    setWebsiteUrl(l.websiteUrl);
    setSeasonalAvailability(l.seasonalAvailability);
    setOpeningHours(l.openingHours);
    setAmenitiesText(l.amenities.join(', '));
    setActivitiesText(l.activities.join(', '));
    setSubcategoriesText(l.subcategories.join(', '));
    setAccessibilityInfo(l.accessibilityInfo);
    setSeoTitle(l.seoTitle);
    setSeoDescription(l.seoDescription);
    setStatus(l.status);
    setAuthorId(l.authorId);
    setReviewNote(l.reviewNote || null);
    setScheduledPublishAt(l.scheduledPublishAt || null);

    const revRes = await apiFetch<{ revisions: ListingRevision[] }>(`/api/admin/listings/${targetId}/revisions`, { token });
    setRevisions(revRes.revisions || []);
  };

  useEffect(() => {
    if (!isNew && id) {
      void loadItem(id).catch((err) => setError(err instanceof Error ? err.message : 'Unable to load listing.'));
    }
  }, [id, isNew, token]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const payload = {
        name,
        slug: slug || undefined,
        listingType,
        travelZone,
        community,
        shortDescription,
        fullDescriptionHtml,
        primaryImageUrl,
        primaryImageAlt,
        address,
        postalCode,
        phone,
        email,
        websiteUrl,
        seasonalAvailability,
        openingHours,
        amenities: amenitiesText.split(',').map((s) => s.trim()).filter(Boolean),
        activities: activitiesText.split(',').map((s) => s.trim()).filter(Boolean),
        subcategories: subcategoriesText.split(',').map((s) => s.trim()).filter(Boolean),
        accessibilityInfo,
        seoTitle,
        seoDescription,
      };
      if (isNew) {
        const res = await apiFetch<{ item: BusinessListing }>('/api/admin/listings', {
          method: 'POST',
          token,
          body: JSON.stringify(payload),
        });
        navigate(`/admin/listings/${res.item.id}`, { replace: true });
      } else {
        await apiFetch(`/api/admin/listings/${id}`, {
          method: 'PUT',
          token,
          body: JSON.stringify(payload),
        });
        setMessage('Listing saved and new revision snapshot recorded.');
        await loadItem(id!);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleWorkflow = async (action: string, note?: string, schedAt?: string) => {
    if (!token || isNew || !id) return;
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      await apiFetch(`/api/admin/listings/${id}/workflow`, {
        method: 'POST',
        token,
        body: JSON.stringify({ action, note, scheduledPublishAt: schedAt }),
      });
      setMessage(`Workflow transition "${action}" completed.`);
      await loadItem(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Workflow transition failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleRestore = async (revId: string) => {
    if (!token || !id) return;
    setSaving(true);
    try {
      await apiFetch(`/api/admin/listings/${id}/restore/${revId}`, { method: 'POST', token });
      setMessage('Revision restored.');
      await loadItem(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Restore failed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <SeoHead title={isNew ? 'New Business Listing' : `Edit Listing: ${name}`} noindex />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link to="/admin/listings" className="rounded-lg border border-slate-300 p-2 hover:bg-slate-100 dark:border-[#273E54]">
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-xl font-extrabold text-[#003457] dark:text-white">
              {isNew ? 'Create Business Listing' : name || 'Edit Business Listing'}
            </h1>
            {!isNew && <p className="text-xs text-slate-500">Slug: {slug}</p>}
          </div>
        </div>
        {!isNew && (
          <Link
            to={`/preview/listing/${id}`}
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-bold text-[#00558C] hover:bg-slate-50 dark:border-[#273E54] dark:text-[#41B6E6]"
          >
            Open Private Preview
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>

      {error && <div className="rounded-lg border border-red-300 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-800">{error}</div>}
      {message && <div className="rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800">{message}</div>}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <form onSubmit={handleSave} className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#273E54] dark:bg-[#132232]">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-600 dark:text-slate-300">Operator Name *</label>
              <input type="text" required value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-600 dark:text-slate-300">URL Slug</label>
              <input type="text" value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="auto-generated-from-name" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-600 dark:text-slate-300">Category *</label>
              <select value={listingType} onChange={(e) => setListingType(e.target.value as ListingType)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white">
                {EXPERIENCE_PROVIDER_CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.label}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-600 dark:text-slate-300">Travel Zone *</label>
              <select value={travelZone} onChange={(e) => setTravelZone(e.target.value as TravelZoneSlug)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white">
                {TRAVEL_ZONES.map((z) => <option key={z.slug} value={z.slug}>{z.name}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-600 dark:text-slate-300">Community</label>
              <input type="text" value={community} onChange={(e) => setCommunity(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-600 dark:text-slate-300">Phone</label>
              <input type="text" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-600 dark:text-slate-300">Address</label>
              <input type="text" value={address} onChange={(e) => setAddress(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-600 dark:text-slate-300">Website URL</label>
              <input type="url" value={websiteUrl} onChange={(e) => setWebsiteUrl(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white" />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600 dark:text-slate-300">Short Description</label>
            <textarea rows={2} value={shortDescription} onChange={(e) => setShortDescription(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white" />
          </div>

          <RichTextEditor label="Full Listing Description" value={fullDescriptionHtml} onChange={setFullDescriptionHtml} />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-600 dark:text-slate-300">Primary Image URL</label>
              <div className="flex gap-2">
                <input type="text" value={primaryImageUrl} onChange={(e) => setPrimaryImageUrl(e.target.value)} className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white" />
                <button type="button" onClick={() => setMediaOpen(true)} className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold hover:bg-slate-50 dark:border-[#273E54]">
                  <ImageIcon className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-600 dark:text-slate-300">Primary Image Alt Text</label>
              <input type="text" value={primaryImageAlt} onChange={(e) => setPrimaryImageAlt(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-600 dark:text-slate-300">Subcategories (comma separated)</label>
              <input type="text" value={subcategoriesText} onChange={(e) => setSubcategoriesText(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-600 dark:text-slate-300">Amenities (comma separated)</label>
              <input type="text" value={amenitiesText} onChange={(e) => setAmenitiesText(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white" />
            </div>
          </div>

          <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-[#046A38] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#03552d] disabled:opacity-60">
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : isNew ? 'Create Draft Listing' : 'Save Changes'}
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

          <ListingLivePreviewFrame
            name={name}
            listingType={listingType}
            travelZone={travelZone}
            community={community}
            shortDescription={shortDescription}
            fullDescriptionHtml={fullDescriptionHtml}
            primaryImageUrl={primaryImageUrl}
            primaryImageAlt={primaryImageAlt}
            address={address}
            phone={phone}
            websiteUrl={websiteUrl}
          />

          {!isNew && revisions.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-[#273E54] dark:bg-[#132232]">
              <h3 className="mb-3 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#003457] dark:text-[#41B6E6]">
                <History className="h-4 w-4" />
                Revision History ({revisions.length})
              </h3>
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {revisions.map((rev) => (
                  <div key={rev.id} className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 p-2 text-xs dark:border-[#273E54]">
                    <div>
                      <p className="font-bold">v{rev.versionNumber} — {rev.changeSummary}</p>
                      <p className="text-[11px] text-slate-500">{rev.createdByName} • {formatDisplayDate(rev.createdAt)}</p>
                    </div>
                    {capabilities?.canRestoreRevision && (
                      <button
                        type="button"
                        onClick={() => void handleRestore(rev.id)}
                        className="inline-flex items-center gap-1 rounded border border-slate-300 px-2 py-1 font-semibold hover:bg-slate-50 dark:border-[#273E54]"
                      >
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

      <MediaPickerModal
        open={mediaOpen}
        onClose={() => setMediaOpen(false)}
        onSelect={(asset) => {
          setPrimaryImageUrl(asset.url);
          if (!primaryImageAlt) setPrimaryImageAlt(asset.altText);
        }}
      />
    </div>
  );
}
