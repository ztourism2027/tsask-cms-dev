import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { apiFetch } from '../../lib/api';
import { statusLabel } from '../../config/site';
import { sanitizeClientHtml } from '../../lib/sanitizeClientHtml';
import { SeoHead } from '../../components/public/SeoHead';
import { MediaImage } from '../../components/public/MediaImage';
import { PageSectionRenderer } from '../../components/public/PageSectionRenderer';
import type { ContentItem } from '../../types/cms';

export function CmsPrivatePreview() {
  const { id } = useParams<{ id: string }>();
  const { token } = useAuth();
  const [item, setItem] = useState<ContentItem | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token || !id) return;
    apiFetch<{ item: ContentItem }>(`/api/admin/pages/${id}/preview`, { token })
      .then((res) => setItem(res.item))
      .catch((err) => setError(err instanceof Error ? err.message : 'Preview unavailable.'));
  }, [token, id]);

  if (!token) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <SeoHead title="Private Preview" noindex />
        <p className="text-sm text-slate-600 dark:text-slate-300">Please sign in via the CMS first to view private previews.</p>
        <Link to="/admin" className="mt-4 inline-block rounded-lg bg-[#00558C] px-4 py-2 text-xs font-bold text-white">Go to CMS Sign In</Link>
      </div>
    );
  }

  if (error || !item) {
    return <div className="py-20 text-center text-sm text-slate-500">{error || 'Loading private preview...'}</div>;
  }

  return (
    <div className="bg-white dark:bg-[#081018] min-h-screen">
      <SeoHead title={`Preview: ${item.title}`} noindex />
      <div className="bg-amber-400 px-4 py-2 text-center text-xs font-extrabold uppercase tracking-wider text-slate-950">
        Private Editorial Preview — Status: {statusLabel(item.status)} (Not Indexed)
      </div>
      <div className="relative bg-[#003457] py-14 text-white">
        <MediaImage src={item.heroImageUrl} alt={item.heroImageAlt || item.title} className="absolute inset-0 h-full w-full object-cover opacity-45" />
        <div className="relative z-10 mx-auto max-w-5xl px-4 sm:px-6">
          <h1 className="text-3xl font-extrabold">{item.title}</h1>
          <p className="mt-2 text-sm text-slate-100">{item.excerpt}</p>
        </div>
      </div>
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 space-y-10">
        <div className="ts-prose dark:text-slate-200" dangerouslySetInnerHTML={{ __html: sanitizeClientHtml(item.bodyHtml) }} />
        <PageSectionRenderer sections={item.sections || []} />
      </div>
    </div>
  );
}
