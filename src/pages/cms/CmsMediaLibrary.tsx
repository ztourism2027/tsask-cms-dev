import { useEffect, useState, type FormEvent } from 'react';
import { Search, Trash2, Upload } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiFetch } from '../../lib/api';
import { MediaImage } from '../../components/public/MediaImage';
import { SeoHead } from '../../components/public/SeoHead';
import type { MediaAsset } from '../../types/cms';

export function CmsMediaLibrary() {
  const { token, user, capabilities } = useAuth();
  const [items, setItems] = useState<MediaAsset[]>([]);
  const [q, setQ] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [altText, setAltText] = useState('');
  const [caption, setCaption] = useState('');
  const [category, setCategory] = useState('Editorial');
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const load = () => {
    if (!token) return;
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (categoryFilter) params.set('category', categoryFilter);
    apiFetch<{ items: MediaAsset[] }>(`/api/admin/media?${params.toString()}`, { token })
      .then((res) => setItems(res.items || []));
  };

  useEffect(() => {
    load();
  }, [token, q, categoryFilter]);

  const handleUpload = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !file) return;
    setErr(null);
    setMsg(null);
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('altText', altText);
      fd.append('caption', caption);
      fd.append('category', category);
      await apiFetch('/api/admin/media/upload', { method: 'POST', token, body: fd });
      setAltText('');
      setCaption('');
      setFile(null);
      setMsg('Image uploaded to media library.');
      load();
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!token) return;
    await apiFetch(`/api/admin/media/${id}`, { method: 'DELETE', token });
    load();
  };

  return (
    <div className="space-y-6">
      <SeoHead title="CMS Media Library" noindex />

      <div>
        <h1 className="text-2xl font-extrabold text-[#003457] dark:text-white">Media Asset Library</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Upload and manage accessible JPEG, PNG, and WebP images (max 5 MB, alt text required).
        </p>
      </div>

      {err && <div className="rounded-lg border border-red-300 bg-red-50 px-4 py-2 text-xs font-semibold text-red-800">{err}</div>}
      {msg && <div className="rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-800">{msg}</div>}

      {capabilities?.canCreate && (
        <form onSubmit={handleUpload} className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-5 sm:grid-cols-5 dark:border-[#273E54] dark:bg-[#132232]">
          <input
            type="file"
            required
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="text-xs sm:col-span-2"
          />
          <input
            type="text"
            required
            minLength={4}
            value={altText}
            onChange={(e) => setAltText(e.target.value)}
            placeholder="Accessible alt text *"
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
          />
          <input
            type="text"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Category"
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
          />
          <button type="submit" disabled={uploading} className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#046A38] px-4 py-2 text-xs font-bold text-white hover:bg-[#03552d]">
            <Upload className="h-3.5 w-3.5" />
            {uploading ? 'Uploading...' : 'Upload'}
          </button>
        </form>
      )}

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search filename, alt text, category..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs dark:border-[#273E54] dark:bg-[#132232] dark:text-white"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-[#273E54] dark:bg-[#132232] dark:text-white"
        >
          <option value="">All Categories</option>
          <option value="Campaign">Campaign</option>
          <option value="Nature">Nature</option>
          <option value="Editorial">Editorial</option>
          <option value="Listings">Listings</option>
          <option value="Events">Events</option>
          <option value="Offers">Offers</option>
        </select>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((asset) => (
          <div key={asset.id} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-[#273E54] dark:bg-[#132232]">
            <div className="aspect-[16/10] bg-slate-100 dark:bg-[#0D1824]">
              <MediaImage src={asset.url} alt={asset.altText} className="h-full w-full object-cover" />
            </div>
            <div className="p-3 space-y-1">
              <p className="truncate text-xs font-bold text-[#003457] dark:text-white">{asset.originalName}</p>
              <p className="line-clamp-2 text-[11px] text-slate-500">{asset.altText}</p>
              <div className="flex items-center justify-between pt-2 text-[11px]">
                <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold dark:bg-[#0D1824]">{asset.category}</span>
                {['administrator', 'editor'].includes(user?.role || '') && (
                  <button type="button" onClick={() => void handleDelete(asset.id)} className="text-red-600 hover:underline">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
