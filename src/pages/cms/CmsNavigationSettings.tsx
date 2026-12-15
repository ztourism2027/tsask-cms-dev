import React, { useEffect, useState } from 'react';
import { Globe, Plus, Save, Trash2 } from 'lucide-react';
import { CmsLayout } from '../../components/cms/CmsLayout';
import { DEFAULT_SITE_CONFIG, formatIsoDateTime } from '../../config/site';
import { useAuth } from '../../context/AuthContext';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { fetchAdminMedia, fetchAdminSiteConfig, updateAdminSiteConfig } from '../../lib/api';
import type { MediaAsset, NavLinkItem, SiteConfigPayload } from '../../types/cms';

export function CmsNavigationSettings() {
  const { token, user } = useAuth();
  const { refreshSiteConfig } = useSiteConfig();
  const [form, setForm] = useState<SiteConfigPayload>(DEFAULT_SITE_CONFIG);
  const [media, setMedia] = useState<MediaAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const canEdit = user?.role === 'administrator' || user?.role === 'editor';

  useEffect(() => {
    if (!token) return;
    let active = true;
    setLoading(true);
    Promise.all([fetchAdminSiteConfig(token), fetchAdminMedia(token)])
      .then(([cfg, assets]) => {
        if (!active) return;
        setForm(cfg);
        setMedia(assets);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load site configuration.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  const updateLink = (idx: number, patch: Partial<NavLinkItem>) => {
    setForm((prev) => ({
      ...prev,
      footerHelpfulLinks: prev.footerHelpfulLinks.map((item, i) => (i === idx ? { ...item, ...patch } : item)),
    }));
  };

  const addLink = () => {
    setForm((prev) => ({
      ...prev,
      footerHelpfulLinks: [
        ...prev.footerHelpfulLinks,
        { label: 'New Helpful Link', href: '/trip-planning', external: false, requiresDiscretion: false },
      ],
    }));
  };

  const removeLink = (idx: number) => {
    setForm((prev) => ({
      ...prev,
      footerHelpfulLinks: prev.footerHelpfulLinks.filter((_, i) => i !== idx),
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !canEdit) return;
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const saved = await updateAdminSiteConfig(token, form);
      setForm(saved);
      await refreshSiteConfig();
      setMessage('Site & navigation changes saved and reflected live on the public website.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save site settings.');
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-[#00558C] focus:outline-none dark:border-[#273E54] dark:bg-[#0B1520] dark:text-slate-100';

  return (
    <CmsLayout
      title="Site & Navigation"
      actions={
        canEdit ? (
          <button
            type="button"
            onClick={(e) => void handleSave(e)}
            disabled={saving || loading}
            className="inline-flex items-center gap-2 rounded-lg bg-[#00558C] px-4 py-2 text-sm font-semibold text-white hover:bg-[#004878] disabled:opacity-50"
          >
            <Save className="w-4 h-4" aria-hidden="true" />
            {saving ? 'Saving…' : 'Save Live Site Content'}
          </button>
        ) : undefined
      }
    >
      <div className="space-y-6">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-[#1E3246] dark:bg-[#0D1824] flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Globe className="w-5 h-5 text-[#00558C] dark:text-[#41B6E6] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Reusable Public Site &amp; Navigation Content
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                Changes saved here update the public homepage hero, seasonal feature banner, newsletter module, Treaty Land Acknowledgement, and footer helpful links immediately.
              </p>
            </div>
          </div>
          {form.updatedAt && (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Last updated {formatIsoDateTime(form.updatedAt)} by {form.updatedByName || 'Editorial Team'}
            </p>
          )}
        </div>

        {!canEdit && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
            Read-only view: Only Administrators and Editors can modify global public site content and navigation links.
          </div>
        )}

        {error && (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
            {error}
          </div>
        )}

        {message && (
          <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300">
            {message}
          </div>
        )}

        {loading ? (
          <div className="h-64 rounded-xl bg-slate-200 dark:bg-[#132232] animate-pulse" />
        ) : (
          <form onSubmit={handleSave} className="space-y-6">
            {/* Homepage Hero Section */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-[#1E3246] dark:bg-[#0D1824] space-y-4">
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                Homepage Hero Banner
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Hero Heading
                  </label>
                  <input
                    type="text"
                    disabled={!canEdit}
                    value={form.heroHeading}
                    onChange={(e) => setForm({ ...form, heroHeading: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Hero Location Tag
                  </label>
                  <input
                    type="text"
                    disabled={!canEdit}
                    value={form.heroLocationLabel}
                    onChange={(e) => setForm({ ...form, heroLocationLabel: e.target.value })}
                    className={inputClass}
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Hero Subheading
                </label>
                <input
                  type="text"
                  disabled={!canEdit}
                  value={form.heroSubheading}
                  onChange={(e) => setForm({ ...form, heroSubheading: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Hero Photograph (Media Library)
                  </label>
                  <select
                    disabled={!canEdit}
                    value={form.heroImageUrl}
                    onChange={(e) => {
                      const picked = media.find((m) => m.url === e.target.value);
                      setForm({
                        ...form,
                        heroImageUrl: e.target.value,
                        heroImageAlt: picked?.altText || form.heroImageAlt,
                      });
                    }}
                    className={inputClass}
                  >
                    {media.map((m) => (
                      <option key={m.id} value={m.url}>
                        {m.originalName} ({m.category})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Hero Image Alt Text
                  </label>
                  <input
                    type="text"
                    disabled={!canEdit}
                    value={form.heroImageAlt}
                    onChange={(e) => setForm({ ...form, heroImageAlt: e.target.value })}
                    className={inputClass}
                  />
                </div>
              </div>
            </section>

            {/* Seasonal Feature Split Banner & Section Headings */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-[#1E3246] dark:bg-[#0D1824] space-y-4">
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                Seasonal Feature Banner &amp; Homepage Headings
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Feature Banner Heading
                  </label>
                  <input
                    type="text"
                    disabled={!canEdit}
                    value={form.splitBannerHeading}
                    onChange={(e) => setForm({ ...form, splitBannerHeading: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Feature Banner CTA Label &amp; URL
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      disabled={!canEdit}
                      value={form.splitBannerCtaLabel}
                      onChange={(e) => setForm({ ...form, splitBannerCtaLabel: e.target.value })}
                      className={inputClass}
                    />
                    <input
                      type="text"
                      disabled={!canEdit}
                      value={form.splitBannerCtaUrl}
                      onChange={(e) => setForm({ ...form, splitBannerCtaUrl: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Feature Banner Description
                </label>
                <textarea
                  rows={3}
                  disabled={!canEdit}
                  value={form.splitBannerBody}
                  onChange={(e) => setForm({ ...form, splitBannerBody: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Travel Zones Heading
                  </label>
                  <input
                    type="text"
                    disabled={!canEdit}
                    value={form.travelZonesHeading}
                    onChange={(e) => setForm({ ...form, travelZonesHeading: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    CTA Banner Heading
                  </label>
                  <input
                    type="text"
                    disabled={!canEdit}
                    value={form.ctaBannerHeading}
                    onChange={(e) => setForm({ ...form, ctaBannerHeading: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Community Gallery Heading
                  </label>
                  <input
                    type="text"
                    disabled={!canEdit}
                    value={form.communityGalleryTitle}
                    onChange={(e) => setForm({ ...form, communityGalleryTitle: e.target.value })}
                    className={inputClass}
                  />
                </div>
              </div>
            </section>

            {/* Footer Newsletter, Treaty Acknowledgement & Helpful Links */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-[#1E3246] dark:bg-[#0D1824] space-y-5">
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                Footer Newsletter, Treaty Land Acknowledgement &amp; Helpful Links
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Newsletter Heading
                  </label>
                  <input
                    type="text"
                    disabled={!canEdit}
                    value={form.newsletterHeading}
                    onChange={(e) => setForm({ ...form, newsletterHeading: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Newsletter Body Copy
                  </label>
                  <input
                    type="text"
                    disabled={!canEdit}
                    value={form.newsletterBody}
                    onChange={(e) => setForm({ ...form, newsletterBody: e.target.value })}
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Treaty Land Acknowledgement
                </label>
                <textarea
                  rows={3}
                  disabled={!canEdit}
                  value={form.treatyLandAcknowledgement}
                  onChange={(e) => setForm({ ...form, treatyLandAcknowledgement: e.target.value })}
                  className={inputClass}
                />
              </div>

              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Footer Helpful Links
                  </h4>
                  {canEdit && (
                    <button
                      type="button"
                      onClick={addLink}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-[#273E54] dark:text-slate-200 dark:hover:bg-[#132232]"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      Add Link
                    </button>
                  )}
                </div>

                <div className="space-y-2.5">
                  {form.footerHelpfulLinks.map((lnk, idx) => (
                    <div
                      key={`${lnk.href}-${idx}`}
                      className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center rounded-lg border border-slate-200 p-3 dark:border-[#1E3246]"
                    >
                      <div className="md:col-span-4">
                        <input
                          type="text"
                          disabled={!canEdit}
                          value={lnk.label}
                          onChange={(e) => updateLink(idx, { label: e.target.value })}
                          placeholder="Link label"
                          className={inputClass}
                        />
                      </div>
                      <div className="md:col-span-5">
                        <input
                          type="text"
                          disabled={!canEdit}
                          value={lnk.href}
                          onChange={(e) => updateLink(idx, { href: e.target.value })}
                          placeholder="/path or https://..."
                          className={inputClass}
                        />
                      </div>
                      <label className="md:col-span-2 inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                        <input
                          type="checkbox"
                          disabled={!canEdit}
                          checked={Boolean(lnk.requiresDiscretion)}
                          onChange={(e) => updateLink(idx, { requiresDiscretion: e.target.checked })}
                        />
                        Discretion modal
                      </label>
                      <div className="md:col-span-1 flex justify-end">
                        {canEdit && form.footerHelpfulLinks.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeLink(idx)}
                            aria-label={`Remove ${lnk.label}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </form>
        )}
      </div>
    </CmsLayout>
  );
}
