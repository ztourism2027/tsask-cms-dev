import { useEffect, useState, type FormEvent } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { apiFetch } from '../../lib/api';
import { SeoHead } from '../../components/public/SeoHead';
import type { SiteConfigPayload } from '../../types/cms';

export function CmsNavigationSettings() {
  const { token } = useAuth();
  const { config: initialConfig, reloadConfig } = useSiteConfig();
  const [form, setForm] = useState<SiteConfigPayload>(initialConfig);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    apiFetch<{ config: SiteConfigPayload }>('/api/admin/site-config', { token })
      .then((res) => setForm(res.config))
      .catch(() => {});
  }, [token]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSaving(true);
    setMsg(null);
    setErr(null);
    try {
      const res = await apiFetch<{ config: SiteConfigPayload }>('/api/admin/site-config', {
        method: 'PUT',
        token,
        body: JSON.stringify(form),
      });
      setForm(res.config);
      await reloadConfig();
      setMsg('Homepage & Footer configuration updated live.');
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <SeoHead title="Homepage & Footer Settings" noindex />
      <div>
        <h1 className="text-2xl font-extrabold text-[#003457] dark:text-white">Homepage & Footer Settings</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Customize homepage campaign hero, Winter 101 banner, CrowdRiff embed ID, treaty acknowledgement, and footer links.
        </p>
      </div>

      {err && <div className="rounded-lg border border-red-300 bg-red-50 px-4 py-2 text-xs font-semibold text-red-800">{err}</div>}
      {msg && <div className="rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-800">{msg}</div>}

      <form onSubmit={handleSave} className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#273E54] dark:bg-[#132232]">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600 dark:text-slate-300">Hero Heading</label>
            <input type="text" value={form.heroHeading} onChange={(e) => setForm({ ...form, heroHeading: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600 dark:text-slate-300">Hero Location Tag</label>
            <input type="text" value={form.heroLocationTag} onChange={(e) => setForm({ ...form, heroLocationTag: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white" />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600 dark:text-slate-300">Hero Subheading</label>
            <textarea rows={2} value={form.heroSubheading} onChange={(e) => setForm({ ...form, heroSubheading: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600 dark:text-slate-300">Split Banner Heading</label>
            <input type="text" value={form.splitBannerHeading} onChange={(e) => setForm({ ...form, splitBannerHeading: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600 dark:text-slate-300">Split Banner CTA Link</label>
            <input type="text" value={form.splitBannerCtaHref} onChange={(e) => setForm({ ...form, splitBannerCtaHref: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white" />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600 dark:text-slate-300">CrowdRiff Embed ID (Optional 12–64 hex)</label>
            <input type="text" value={form.crowdRiffEmbedId} onChange={(e) => setForm({ ...form, crowdRiffEmbedId: e.target.value })} placeholder="Leave blank for curated Saskatchewan gallery" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white" />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600 dark:text-slate-300">Treaty Land Acknowledgement</label>
            <textarea rows={2} value={form.treatyAcknowledgement} onChange={(e) => setForm({ ...form, treatyAcknowledgement: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white" />
          </div>
        </div>

        <div className="space-y-3 border-t border-slate-200 pt-4 dark:border-[#273E54]">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#003457] dark:text-[#41B6E6]">
              Footer Helpful Links ({form.footerHelpfulLinks.length}/12)
            </h2>
            {form.footerHelpfulLinks.length < 12 && (
              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    footerHelpfulLinks: [...form.footerHelpfulLinks, { label: 'New Link', href: '/' }],
                  })
                }
                className="inline-flex items-center gap-1 text-xs font-bold text-[#00558C] hover:underline dark:text-[#41B6E6]"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Link
              </button>
            )}
          </div>
          {form.footerHelpfulLinks.map((lnk, idx) => (
            <div key={idx} className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <input
                type="text"
                value={lnk.label}
                onChange={(e) => {
                  const next = [...form.footerHelpfulLinks];
                  next[idx] = { ...next[idx], label: e.target.value };
                  setForm({ ...form, footerHelpfulLinks: next });
                }}
                placeholder="Label"
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
              />
              <input
                type="text"
                value={lnk.href}
                onChange={(e) => {
                  const next = [...form.footerHelpfulLinks];
                  next[idx] = { ...next[idx], href: e.target.value };
                  setForm({ ...form, footerHelpfulLinks: next });
                }}
                placeholder="/path or https://..."
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
              />
              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    footerHelpfulLinks: form.footerHelpfulLinks.filter((_, i) => i !== idx),
                  })
                }
                className="inline-flex items-center justify-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50 dark:border-red-900"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove
              </button>
            </div>
          ))}
        </div>

        <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-[#046A38] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#03552d]">
          <Save className="h-4 w-4" />
          {saving ? 'Saving...' : 'Publish Site Settings'}
        </button>
      </form>
    </div>
  );
}
