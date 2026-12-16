import { useEffect, useState, type FormEvent } from 'react';
import { History, Plus, RotateCcw, Save, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiFetch } from '../../lib/api';
import { formatDisplayDate, getTravelZoneName, statusBadgeClass, statusLabel, TRAVEL_ZONES } from '../../config/site';
import { TsaskDataTable, type TsaskColumn } from '../../components/common/TsaskDataTable';
import { RichTextEditor } from '../../components/cms/RichTextEditor';
import { WorkflowControls } from '../../components/cms/WorkflowControls';
import { OfferLivePreviewFrame } from '../../components/cms/OfferLivePreviewFrame';
import { MediaPickerModal } from '../../components/cms/MediaPickerModal';
import { SeoHead } from '../../components/public/SeoHead';
import type { OfferRevision, TravelOffer, TravelZoneSlug } from '../../types/cms';

export function CmsOffersManager() {
  const { token, user, capabilities } = useAuth();
  const [items, setItems] = useState<TravelOffer[]>([]);
  const [selected, setSelected] = useState<TravelOffer | null>(null);
  const [revisions, setRevisions] = useState<OfferRevision[]>([]);
  const [editingNew, setEditingNew] = useState(false);

  const [title, setTitle] = useState('');
  const [offerCategory, setOfferCategory] = useState('Stay & Explore');
  const [travelZone, setTravelZone] = useState<TravelZoneSlug>('prairie-life-and-city-lights');
  const [operatorName, setOperatorName] = useState('');
  const [priceOrSavings, setPriceOrSavings] = useState('');
  const [validFrom, setValidFrom] = useState('');
  const [validUntil, setValidUntil] = useState('');
  const [bookingUrl, setBookingUrl] = useState('');
  const [eligibility, setEligibility] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [fullDescriptionHtml, setFullDescriptionHtml] = useState('<p></p>');
  const [promoImageUrl, setPromoImageUrl] = useState('/official-media/offer-alt-hotel-saskatoon-park-stay.jpg');
  const [promoImageAlt, setPromoImageAlt] = useState('');
  const [mediaOpen, setMediaOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const loadList = () => {
    if (!token) return;
    apiFetch<{ items: TravelOffer[] }>('/api/admin/offers', { token }).then((res) => setItems(res.items || []));
  };

  useEffect(() => {
    loadList();
  }, [token]);

  const populate = (off: TravelOffer) => {
    setEditingNew(false);
    setSelected(off);
    setTitle(off.title);
    setOfferCategory(off.offerCategory);
    setTravelZone(off.travelZone);
    setOperatorName(off.operatorName);
    setPriceOrSavings(off.priceOrSavings);
    setValidFrom(off.validFrom);
    setValidUntil(off.validUntil);
    setBookingUrl(off.bookingUrl);
    setEligibility(off.eligibility);
    setShortDescription(off.shortDescription);
    setFullDescriptionHtml(off.fullDescriptionHtml);
    setPromoImageUrl(off.promoImageUrl);
    setPromoImageAlt(off.promoImageAlt);
    if (token) {
      apiFetch<{ revisions: OfferRevision[] }>(`/api/admin/offers/${off.id}/revisions`, { token })
        .then((r) => setRevisions(r.revisions || []))
        .catch(() => setRevisions([]));
    }
  };

  const startNew = () => {
    const today = new Date().toISOString().slice(0, 10);
    const nextYear = `${new Date().getFullYear() + 1}-12-31`;
    setSelected(null);
    setEditingNew(true);
    setRevisions([]);
    setTitle('');
    setOfferCategory('Stay & Explore');
    setTravelZone('prairie-life-and-city-lights');
    setOperatorName('');
    setPriceOrSavings('');
    setValidFrom(today);
    setValidUntil(nextYear);
    setBookingUrl('');
    setEligibility('');
    setShortDescription('');
    setFullDescriptionHtml('<p></p>');
    setPromoImageUrl('/official-media/offer-alt-hotel-saskatoon-park-stay.jpg');
    setPromoImageAlt('');
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      const payload = {
        title,
        offerCategory,
        travelZone,
        operatorName,
        priceOrSavings,
        validFrom,
        validUntil,
        bookingUrl,
        eligibility,
        shortDescription,
        fullDescriptionHtml,
        promoImageUrl,
        promoImageAlt,
      };
      if (editingNew) {
        const res = await apiFetch<{ item: TravelOffer }>('/api/admin/offers', {
          method: 'POST',
          token,
          body: JSON.stringify(payload),
        });
        setMsg('Created draft travel offer.');
        loadList();
        populate(res.item);
      } else if (selected) {
        const res = await apiFetch<{ item: TravelOffer }>(`/api/admin/offers/${selected.id}`, {
          method: 'PUT',
          token,
          body: JSON.stringify(payload),
        });
        setMsg('Travel offer saved.');
        loadList();
        populate(res.item);
      }
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Save failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleWorkflow = async (action: string, note?: string, scheduledPublishAt?: string) => {
    if (!token || !selected) return;
    setBusy(true);
    setErr(null);
    try {
      const res = await apiFetch<{ item: TravelOffer }>(`/api/admin/offers/${selected.id}/workflow`, {
        method: 'POST',
        token,
        body: JSON.stringify({ action, note, scheduledPublishAt }),
      });
      setMsg(`Workflow action "${action}" completed.`);
      loadList();
      populate(res.item);
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Workflow failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleRestore = async (revId: string) => {
    if (!token || !selected) return;
    const res = await apiFetch<{ item: TravelOffer }>(`/api/admin/offers/${selected.id}/revisions/${revId}/restore`, {
      method: 'POST',
      token,
    });
    setMsg('Offer revision restored.');
    loadList();
    populate(res.item);
  };

  const handleDelete = async (id: string) => {
    if (!token) return;
    await apiFetch(`/api/admin/offers/${id}`, { method: 'DELETE', token });
    if (selected?.id === id) setSelected(null);
    loadList();
  };

  const columns: TsaskColumn<TravelOffer>[] = [
    {
      key: 'title',
      header: 'Offer Title',
      accessor: (r) => r.title,
      render: (r) => (
        <button type="button" onClick={() => populate(r)} className="font-bold text-[#00558C] hover:underline dark:text-[#41B6E6]">
          {r.title}
        </button>
      ),
    },
    { key: 'operator', header: 'Operator', accessor: (r) => r.operatorName },
    { key: 'savings', header: 'Savings', accessor: (r) => r.priceOrSavings || '—' },
    { key: 'validUntil', header: 'Valid Until', accessor: (r) => r.validUntil },
    {
      key: 'status',
      header: 'Status',
      accessor: (r) => statusLabel(r.status),
      render: (r) => <span className={`rounded px-2 py-0.5 text-[11px] font-bold ${statusBadgeClass(r.status)}`}>{statusLabel(r.status)}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <SeoHead title="CMS Travel Offers Manager" noindex />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#003457] dark:text-white">Travel Offers Manager</h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Create, preview, approve, and manage seasonal partner travel packages.
          </p>
        </div>
        {capabilities?.canCreate && (
          <button type="button" onClick={startNew} className="inline-flex items-center gap-1.5 rounded-lg bg-[#046A38] px-4 py-2 text-xs font-bold text-white hover:bg-[#03552d]">
            <Plus className="h-4 w-4" />
            New Travel Offer
          </button>
        )}
      </div>

      {err && <div className="rounded-lg border border-red-300 bg-red-50 px-4 py-2 text-xs font-semibold text-red-800">{err}</div>}
      {msg && <div className="rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-800">{msg}</div>}

      <TsaskDataTable data={items} columns={columns} rowKey={(r) => r.id} exportFilename="tsask-cms-offers" reportMeta={{ title: 'CMS Travel Offers Inventory' }} />

      {(editingNew || selected) && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <form onSubmit={handleSave} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#273E54] dark:bg-[#132232]">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-[#003457] dark:text-white">{editingNew ? 'New Travel Offer' : `Editing: ${selected?.title}`}</h2>
              {selected && ['administrator', 'editor'].includes(user?.role || '') && (
                <button type="button" onClick={() => void handleDelete(selected.id)} className="inline-flex items-center gap-1 text-xs font-bold text-red-600 hover:underline">
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Offer title *" className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white" />
              <input type="text" value={operatorName} onChange={(e) => setOperatorName(e.target.value)} placeholder="Operator Name" className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white" />
              <input type="text" value={offerCategory} onChange={(e) => setOfferCategory(e.target.value)} placeholder="Category (Stay & Explore)" className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white" />
              <select value={travelZone} onChange={(e) => setTravelZone(e.target.value as TravelZoneSlug)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white">
                {TRAVEL_ZONES.map((z) => <option key={z.slug} value={z.slug}>{z.name}</option>)}
              </select>
              <input type="date" required value={validFrom} onChange={(e) => setValidFrom(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white" />
              <input type="date" required value={validUntil} onChange={(e) => setValidUntil(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white" />
              <input type="text" value={priceOrSavings} onChange={(e) => setPriceOrSavings(e.target.value)} placeholder="Price / Savings (e.g. Save 20%)" className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white" />
              <input type="url" value={bookingUrl} onChange={(e) => setBookingUrl(e.target.value)} placeholder="Booking URL" className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white" />
            </div>

            <textarea rows={2} value={shortDescription} onChange={(e) => setShortDescription(e.target.value)} placeholder="Short offer description" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white" />
            <input type="text" value={eligibility} onChange={(e) => setEligibility(e.target.value)} placeholder="Booking & eligibility terms" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white" />

            <RichTextEditor label="Offer Details" value={fullDescriptionHtml} onChange={setFullDescriptionHtml} />

            <div className="flex gap-2">
              <input type="text" value={promoImageUrl} onChange={(e) => setPromoImageUrl(e.target.value)} placeholder="Promo Image URL" className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white" />
              <button type="button" onClick={() => setMediaOpen(true)} className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold dark:border-[#273E54]">Pick Image</button>
            </div>

            <button type="submit" disabled={busy} className="inline-flex items-center gap-2 rounded-lg bg-[#046A38] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#03552d]">
              <Save className="h-4 w-4" />
              {busy ? 'Saving...' : editingNew ? 'Create Draft Offer' : 'Save Offer'}
            </button>
          </form>

          <div className="space-y-4">
            {selected && (
              <WorkflowControls
                status={selected.status}
                reviewNote={selected.reviewNote}
                scheduledPublishAt={selected.scheduledPublishAt}
                authorId={selected.authorId}
                allowAdminDirectPublish
                busy={busy}
                onTransition={handleWorkflow}
              />
            )}

            <OfferLivePreviewFrame
              title={title}
              offerCategory={offerCategory}
              travelZone={travelZone}
              operatorName={operatorName}
              priceOrSavings={priceOrSavings}
              validFrom={validFrom}
              validUntil={validUntil}
              shortDescription={shortDescription}
              fullDescriptionHtml={fullDescriptionHtml}
              promoImageUrl={promoImageUrl}
              promoImageAlt={promoImageAlt}
            />

            {revisions.length > 0 && (
              <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-[#273E54] dark:bg-[#132232]">
                <h3 className="mb-2 flex items-center gap-1.5 text-xs font-extrabold uppercase text-[#003457] dark:text-[#41B6E6]">
                  <History className="h-4 w-4" />
                  Revisions ({revisions.length})
                </h3>
                <div className="space-y-2 max-h-56 overflow-y-auto">
                  {revisions.map((r) => (
                    <div key={r.id} className="flex items-center justify-between gap-2 rounded border border-slate-100 p-2 text-xs dark:border-[#273E54]">
                      <div>
                        <p className="font-bold">v{r.versionNumber} — {r.changeSummary}</p>
                        <p className="text-[11px] text-slate-500">{formatDisplayDate(r.createdAt)}</p>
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
      )}

      <MediaPickerModal open={mediaOpen} onClose={() => setMediaOpen(false)} onSelect={(a) => { setPromoImageUrl(a.url); setPromoImageAlt(a.altText); }} />
    </div>
  );
}
