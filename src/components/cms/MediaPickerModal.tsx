import { useEffect, useState } from 'react';
import { Search, Upload, X } from 'lucide-react';
import { fetchAdminMedia, uploadMediaAsset } from '../../lib/api';
import type { MediaAsset } from '../../types/cms';
import { useAuth } from '../../context/AuthContext';
import { MediaImage } from '../public/MediaImage';

interface MediaPickerModalProps {
  open: boolean;
  onClose: () => void;
  onSelect: (asset: MediaAsset) => void;
}

export function MediaPickerModal({ open, onClose, onSelect }: MediaPickerModalProps) {
  const { token, user } = useAuth();
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [altText, setAltText] = useState('');
  const [caption, setCaption] = useState('');
  const [file, setFile] = useState<File | null>(null);

  useEffect(() => {
    if (!open || !token) return;
    let active = true;
    setLoading(true);
    fetchAdminMedia(token, { q: search })
      .then((list) => {
        if (active) setAssets(list);
      })
      .catch((err) => {
        if (active) setError((err as Error).message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open, token, search]);

  if (!open) return null;

  const canUpload = user && ['administrator', 'editor', 'author'].includes(user.role);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !file) return;
    setError(null);
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('altText', altText);
      fd.append('caption', caption);
      fd.append('category', 'Uploads');
      const created = await uploadMediaAsset(token, fd);
      setAssets((prev) => [created, ...prev]);
      setFile(null);
      setAltText('');
      setCaption('');
      onSelect(created);
      onClose();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="media-picker-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
    >
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white dark:border-[#22303C] dark:bg-[#111A22]">
        <div className="flex items-center justify-between border-b border-stone-200 px-6 py-4 dark:border-[#22303C]">
          <h2
            id="media-picker-title"
            className="font-display text-xl font-semibold text-stone-900 dark:text-stone-50"
          >
            Select Media Library Asset
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close media picker"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-stone-600 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-[#192632]"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-300 bg-red-50 px-4 py-2.5 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
            >
              {error}
            </div>
          )}

          <div className="relative">
            <label htmlFor="picker-search" className="sr-only">
              Search media library
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400"
              aria-hidden="true"
            />
            <input
              id="picker-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by filename, alt text, or caption..."
              className="w-full rounded-lg border border-stone-300 bg-white py-2.5 pl-9 pr-4 text-sm text-stone-900 dark:border-[#2B3C4B] dark:bg-[#0B1117] dark:text-stone-100"
            />
          </div>

          {canUpload && (
            <form
              onSubmit={handleUpload}
              className="rounded-xl border border-stone-200 bg-stone-50 p-4 space-y-3 dark:border-[#22303C] dark:bg-[#0E161E]"
            >
              <p className="text-xs font-semibold text-stone-800 dark:text-stone-200">
                Upload New Image (JPEG, PNG, WebP · max 5 MB)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  className="text-xs text-stone-700 dark:text-stone-200 file:mr-2 file:rounded-md file:border-0 file:bg-stone-200 file:px-3 file:py-1.5 file:text-xs file:font-semibold dark:file:bg-[#192632] dark:file:text-stone-100"
                />
                <input
                  type="text"
                  required
                  value={altText}
                  onChange={(e) => setAltText(e.target.value)}
                  placeholder="Required descriptive alt text"
                  className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs text-stone-900 dark:border-[#2B3C4B] dark:bg-[#0B1117] dark:text-stone-100"
                />
                <button
                  type="submit"
                  disabled={uploading || !file}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#14532D] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#0F3F23] disabled:opacity-50 dark:bg-emerald-500 dark:text-[#052E16]"
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  {uploading ? 'Uploading...' : 'Upload & Select'}
                </button>
              </div>
            </form>
          )}

          {loading ? (
            <p className="text-sm text-stone-500 dark:text-stone-400">Loading media library...</p>
          ) : assets.length === 0 ? (
            <p className="text-sm text-stone-500 dark:text-stone-400">No matching media assets.</p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {assets.map((asset) => (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => {
                    onSelect(asset);
                    onClose();
                  }}
                  className="group text-left overflow-hidden rounded-xl border border-stone-200 bg-white hover:border-[#14532D] dark:border-[#22303C] dark:bg-[#0B1117] dark:hover:border-emerald-400 transition-colors"
                >
                  <div className="aspect-[4/3] overflow-hidden">
                    <MediaImage
                      src={asset.url}
                      alt={asset.altText || asset.originalName}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-3">
                    <p className="text-xs font-semibold text-stone-900 dark:text-stone-100 truncate">
                      {asset.originalName}
                    </p>
                    <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400 line-clamp-2">
                      {asset.altText}
                    </p>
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
