import { useCallback, useEffect, useState } from 'react';
import { Save, Search, Trash2, Upload } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  deleteMediaAsset,
  fetchAdminMedia,
  updateMediaMetadata,
  uploadMediaAsset,
} from '../../lib/api';
import type { MediaAsset } from '../../types/cms';
import { formatIsoDate } from '../../config/site';
import { CmsLayout } from '../../components/cms/CmsLayout';
import { MediaImage } from '../../components/public/MediaImage';
import { SeoHead } from '../../components/public/SeoHead';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function CmsMediaLibrary() {
  const { token, user } = useAuth();
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Upload form
  const [file, setFile] = useState<File | null>(null);
  const [altText, setAltText] = useState('');
  const [caption, setCaption] = useState('');
  const [category, setCategory] = useState('Uploads');
  const [uploading, setUploading] = useState(false);

  // Inline metadata edit
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editAlt, setEditAlt] = useState('');
  const [editCaption, setEditCaption] = useState('');
  const [editCategory, setEditCategory] = useState('');

  const loadAssets = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const list = await fetchAdminMedia(token, { q: query, category: categoryFilter });
      setAssets(list);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [token, query, categoryFilter]);

  useEffect(() => {
    void loadAssets();
  }, [loadAssets]);

  const canUpload = user && ['administrator', 'editor', 'author'].includes(user.role);
  const canManage = user && ['administrator', 'editor'].includes(user.role);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !file) return;
    setError(null);
    setNotice(null);
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('altText', altText);
      fd.append('caption', caption);
      fd.append('category', category);
      const created = await uploadMediaAsset(token, fd);
      setAssets((prev) => [created, ...prev]);
      setFile(null);
      setAltText('');
      setCaption('');
      setNotice(`Stored "${created.originalName}" on server storage (${formatBytes(created.sizeBytes)}).`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const handleSaveMeta = async (id: string) => {
    if (!token) return;
    setError(null);
    try {
      const updated = await updateMediaMetadata(token, id, {
        altText: editAlt,
        caption: editCaption,
        category: editCategory,
      });
      setAssets((prev) => prev.map((a) => (a.id === id ? updated : a)));
      setEditingId(null);
      setNotice('Updated media accessibility metadata.');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!token) return;
    setError(null);
    try {
      await deleteMediaAsset(token, id);
      setAssets((prev) => prev.filter((a) => a.id !== id));
      setNotice('Removed media asset from library.');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <CmsLayout title="Media Library">
      <SeoHead
        title="CMS Media Library"
        description="Manage approved images, alternative text, and uploads."
        pathname="/admin/media"
        noIndex
      />

      {error && (
        <div
          role="alert"
          className="mb-5 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
        >
          {error}
        </div>
      )}
      {notice && (
        <div
          role="status"
          className="mb-5 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200"
        >
          {notice}
        </div>
      )}

      {/* Validated Upload Form */}
      {canUpload && (
        <form
          onSubmit={handleUpload}
          className="mb-8 rounded-xl border border-stone-200 bg-white p-6 space-y-4 dark:border-[#22303C] dark:bg-[#111A22]"
        >
          <div>
            <h2 className="font-display text-lg font-semibold text-stone-900 dark:text-stone-50">
              Upload Approved Image
            </h2>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
              Accepts JPEG, PNG, or WebP up to 5 MB. Files are validated by MIME type and binary
              signature bytes on the server before saving.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label htmlFor="media-file" className="block text-xs font-semibold text-stone-700 dark:text-stone-200">
                Image File
              </label>
              <input
                id="media-file"
                type="file"
                required
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="mt-1.5 w-full text-xs text-stone-700 dark:text-stone-200 file:mr-2 file:rounded-md file:border-0 file:bg-stone-200 file:px-3 file:py-2 file:text-xs file:font-semibold dark:file:bg-[#192632] dark:file:text-stone-100"
              />
            </div>
            <div>
              <label htmlFor="media-alt" className="block text-xs font-semibold text-stone-700 dark:text-stone-200">
                Descriptive Alt Text (required)
              </label>
              <input
                id="media-alt"
                type="text"
                required
                value={altText}
                onChange={(e) => setAltText(e.target.value)}
                placeholder="Describe what appears in the photograph"
                className="mt-1.5 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 dark:border-[#2B3C4B] dark:bg-[#0B1117] dark:text-stone-100"
              />
            </div>
            <div>
              <label htmlFor="media-cap" className="block text-xs font-semibold text-stone-700 dark:text-stone-200">
                Caption (optional)
              </label>
              <input
                id="media-cap"
                type="text"
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Location or credit caption"
                className="mt-1.5 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 dark:border-[#2B3C4B] dark:bg-[#0B1117] dark:text-stone-100"
              />
            </div>
            <div className="flex items-end gap-2">
              <div className="flex-1">
                <label htmlFor="media-cat" className="block text-xs font-semibold text-stone-700 dark:text-stone-200">
                  Category
                </label>
                <select
                  id="media-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 dark:border-[#2B3C4B] dark:bg-[#0B1117] dark:text-stone-100"
                >
                  <option>Uploads</option>
                  <option>Landscapes</option>
                  <option>Regions</option>
                  <option>Cities</option>
                  <option>Culture</option>
                </select>
              </div>
              <button
                type="submit"
                disabled={uploading || !file}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#14532D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F3F23] disabled:opacity-50 dark:bg-emerald-500 dark:text-[#052E16] whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                {uploading ? 'Uploading...' : 'Upload'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Search & Category Filter */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <label htmlFor="media-search" className="sr-only">
            Search media assets
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400"
            aria-hidden="true"
          />
          <input
            id="media-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search media by filename, alt text, or caption..."
            className="w-full rounded-lg border border-stone-300 bg-white py-2.5 pl-9 pr-4 text-sm text-stone-900 dark:border-[#2B3C4B] dark:bg-[#111A22] dark:text-stone-100"
          />
        </div>
        <select
          aria-label="Filter media by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 dark:border-[#2B3C4B] dark:bg-[#111A22] dark:text-stone-100"
        >
          <option value="all">All Categories</option>
          <option value="Landscapes">Landscapes</option>
          <option value="Regions">Regions</option>
          <option value="Cities">Cities</option>
          <option value="Culture">Culture</option>
          <option value="Uploads">Uploads</option>
        </select>
      </div>

      {/* Media Grid */}
      {loading ? (
        <p className="text-sm text-stone-500 dark:text-stone-400">Loading media library...</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {assets.map((asset) => {
            const isEditing = editingId === asset.id;
            return (
              <article
                key={asset.id}
                className="flex flex-col overflow-hidden rounded-xl border border-stone-200 bg-white dark:border-[#22303C] dark:bg-[#111A22]"
              >
                <div className="aspect-[4/3] overflow-hidden border-b border-stone-100 dark:border-[#1E2C38]">
                  <MediaImage
                    src={asset.url}
                    alt={asset.altText || asset.originalName}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex flex-1 flex-col p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-stone-900 dark:text-stone-100 truncate">
                        {asset.originalName}
                      </p>
                      <p className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                        {asset.category} · {formatBytes(asset.sizeBytes)} ·{' '}
                        {formatIsoDate(asset.createdAt)}
                      </p>
                    </div>
                  </div>

                  {isEditing ? (
                    <div className="space-y-2 pt-1">
                      <input
                        type="text"
                        value={editAlt}
                        onChange={(e) => setEditAlt(e.target.value)}
                        placeholder="Alt text"
                        className="w-full rounded border border-stone-300 bg-white px-2.5 py-1.5 text-xs dark:border-[#2B3C4B] dark:bg-[#0B1117]"
                      />
                      <input
                        type="text"
                        value={editCaption}
                        onChange={(e) => setEditCaption(e.target.value)}
                        placeholder="Caption"
                        className="w-full rounded border border-stone-300 bg-white px-2.5 py-1.5 text-xs dark:border-[#2B3C4B] dark:bg-[#0B1117]"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => void handleSaveMeta(asset.id)}
                          className="inline-flex items-center gap-1 rounded-md bg-[#14532D] px-3 py-1.5 text-xs font-semibold text-white dark:bg-emerald-500 dark:text-[#052E16]"
                        >
                          <Save className="w-3 h-3" aria-hidden="true" />
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="rounded-md border border-stone-300 px-3 py-1.5 text-xs text-stone-600 dark:border-[#2B3C4B] dark:text-stone-300"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <p className="text-xs text-stone-700 dark:text-stone-300 leading-relaxed flex-1">
                        <strong>Alt:</strong> {asset.altText}
                      </p>
                      {asset.caption && (
                        <p className="text-xs text-stone-500 dark:text-stone-400">
                          {asset.caption}
                        </p>
                      )}
                      {canManage && (
                        <div className="flex items-center justify-between pt-2 border-t border-stone-100 dark:border-[#1E2C38]">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(asset.id);
                              setEditAlt(asset.altText);
                              setEditCaption(asset.caption);
                              setEditCategory(asset.category);
                            }}
                            className="text-xs font-semibold text-[#14532D] dark:text-emerald-400 hover:underline"
                          >
                            Edit Metadata
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(asset.id)}
                            aria-label={`Delete ${asset.originalName}`}
                            className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:underline dark:text-red-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            Delete
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </CmsLayout>
  );
}
