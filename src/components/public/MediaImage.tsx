import { useState } from 'react';
import { Mountain } from 'lucide-react';
import { resolveAssetUrl } from '../../config/site';

interface MediaImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  loading?: 'eager' | 'lazy';
}

export function MediaImage({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackLabel,
  loading = 'lazy',
}: MediaImageProps) {
  const [failed, setFailed] = useState(false);
  const resolved = resolveAssetUrl(src);

  if (!resolved || failed) {
    return (
      <div
        role="img"
        aria-label={alt || fallbackLabel || 'Saskatchewan landscape illustration'}
        className={`flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-stone-200 via-stone-100 to-emerald-50 text-stone-600 dark:from-[#16212B] dark:via-[#111A22] dark:to-[#0F2922] dark:text-stone-300 p-6 text-center ${className}`}
      >
        <Mountain className="w-7 h-7 opacity-70" aria-hidden="true" />
        <span className="text-xs font-medium max-w-[24ch] leading-snug">
          {fallbackLabel || alt || 'Tourism Saskatchewan'}
        </span>
      </div>
    );
  }

  return (
    <img
      src={resolved}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
