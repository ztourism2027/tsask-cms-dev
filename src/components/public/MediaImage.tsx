import { useState } from 'react';
import { resolveAssetUrl } from '../../config/site';

interface MediaImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  loading?: 'lazy' | 'eager';
}

export function MediaImage({ src, alt, className = '', loading = 'lazy' }: MediaImageProps) {
  const [errored, setErrored] = useState(false);
  const resolved = errored
    ? resolveAssetUrl('/official-media/homepage-banner-winter2.jpg')
    : resolveAssetUrl(src);

  return (
    <img
      src={resolved}
      alt={alt || 'Tourism Saskatchewan photography'}
      loading={loading}
      onError={() => setErrored(true)}
      className={className}
    />
  );
}
