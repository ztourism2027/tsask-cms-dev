import { useEffect, useState } from 'react';
import { Check, Search, Upload, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiFetch } from '../../lib/api';
import { MediaImage } from '../public/MediaImage';
import type { MediaAsset } from '../../types/cms';

interface MediaPickerModalProps {
  open: boolean;
  onClose: () => void;
  onSelect: (asset: MediaAsset) => void;
}

export function MediaPickerModal({ open, onClose, onSelect }: MediaPickerModalProps) {
  const { token } = useAuth();
  const [items, setItems] = useState<MediaAsset[]>([]);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [altText, setAltText] = useState('');
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    if (!token) return;
    setLoading(true);
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    apiFetch<{ items: MediaAsset[] }>(`/api/admin/media?${params.toString()}`, { token })
      .then((res) => setItems(res.items || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (open) load();
  }, [open, q, token]);

  if (!open) return null;

  const handleUpload = async (files: FileList | null) => {
    if (!files || !files[0] || !token) return;
    if (altText.trim().length < 4) {
      setError('Enter descriptive alt text (at least 4 characters) before uploading.');
      return;
    }
    setError(null);
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', files[0]);
      fd.append('altText', altText.trim());
      fd.append('category', 'Editorial');
      const res = await apiFetch<{ item: MediaAsset }>('/api/admin/media/upload', {
        method: 'POST',
        token,
        body: fd,
      });
      setAltText('');
      load();
      onSelect(res.item);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4" role="dialog" aria-modal="true">
      <div className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-[#132232]">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-[#273E54]">
          <h2 className="text-lg font-extrabold text-[#003457] dark:text-white">Select or Upload Media</h2>
          <button type="button" onClick={onClose} className="rounded p-1 hover:bg-slate-100 dark:hover:bg-[#1A2D40]">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="border-b border-slate-200 bg-[#F8F9FA] px-6 py-3 space-y-3 dark:border-[#273E54] dark:bg-[#0D1824]">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Filter media library..."
                className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pl-9 pr-3 text-xs dark:border-[#273E54] dark:bg-[#132232] dark:text-white"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={altText}
                onChange={(e) => setAltText(e.target.value)}
                placeholder="Alt text for new upload..."
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs dark:border-[#273E54] dark:bg-[#132232] dark:text-white"
              />
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#046A38] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#03552d]">
                <Upload className="h-3.5 w-3.5" />
                {uploading ? 'Uploading...' : 'Upload Image'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => handleUpload(e.target.files)}
                />
              </label>
            </div>
          </div>
          {error && <p className="text-xs font-semibold text-red-600">{error}</p>}
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <p className="text-center text-sm text-slate-500">Loading media assets...</p>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
              {items.map((asset) => (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => {
                    onSelect(asset);
                    onClose();
                  }}
                  className="group overflow-hidden rounded-xl border border-slate-200 bg-white text-left transition hover:border-[#00558C] hover:shadow-md dark:border-[#273E54] dark:bg-[#0D1824]"
                >
                  <div className="relative aspect-[4/3] bg-slate-100 dark:bg-[#1A2D40]">
                    <MediaImage src={asset.url} alt={asset.altText} className="h-full w-full object-cover" />
                    <span className="absolute right-2 top-2 hidden rounded-full bg-[#046A38] p-1 text-white group-hover:block">
                      <Check className="h-3.5 w-3.5" />
                    </span>
                  </div>
                  <div className="p-2.5">
                    <p className="truncate text-xs font-bold text-[#003457] dark:text-white">{asset.originalName}</p>
                    <p className="truncate text-[10px] text-slate-500">{asset.altText}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
