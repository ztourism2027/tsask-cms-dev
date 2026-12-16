import sanitizeHtml from 'sanitize-html';
import type { PageSection } from '../src/types/cms';

const ALLOWED_TAGS = [
  'h2',
  'h3',
  'h4',
  'p',
  'br',
  'strong',
  'b',
  'em',
  'i',
  'ul',
  'ol',
  'li',
  'blockquote',
  'a',
  'table',
  'thead',
  'tbody',
  'tr',
  'th',
  'td',
  'figure',
  'figcaption',
  'img',
  'hr',
];

export function sanitizeRichHtml(input: unknown): string {
  const raw = typeof input === 'string' ? input : '';
  if (!raw.trim()) return '';
  return sanitizeHtml(raw, {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: {
      a: ['href', 'target', 'rel', 'title'],
      img: ['src', 'alt', 'title', 'width', 'height'],
      th: ['colspan', 'rowspan'],
      td: ['colspan', 'rowspan'],
    },
    allowedSchemes: ['http', 'https', 'mailto', 'tel'],
    allowedSchemesByTag: {
      img: ['http', 'https'],
    },
    allowProtocolRelative: false,
    transformTags: {
      a: (tagName, attribs) => {
        const href = sanitizeSafeUrl(attribs.href || '', { allowRelative: true, allowMailTel: true });
        const next: Record<string, string> = { href: href || '#' };
        if (attribs.title) next.title = sanitizePlainText(attribs.title, 120);
        if (attribs.target === '_blank' || href.startsWith('http')) {
          next.target = '_blank';
          next.rel = 'noopener noreferrer';
        }
        return { tagName, attribs: next };
      },
      img: (tagName: string, attribs: sanitizeHtml.Attributes): sanitizeHtml.Tag => {
        const src = sanitizeSafeImageUrl(attribs.src || '');
        if (!src) {
          return { tagName: 'span', attribs: {} };
        }
        return {
          tagName,
          attribs: {
            src,
            alt: sanitizePlainText(attribs.alt || 'Tourism Saskatchewan photography', 240),
          },
        };
      },
    },
  });
}

export function sanitizePlainText(input: unknown, maxLen = 500): string {
  if (typeof input !== 'string') return '';
  const stripped = input
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/<[^>]*>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return stripped.slice(0, maxLen);
}

export function sanitizeSlug(input: unknown, fallback = 'item'): string {
  const raw = typeof input === 'string' ? input : '';
  const cleaned = raw
    .toLowerCase()
    .trim()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
  return cleaned || fallback;
}

export function sanitizeSafeUrl(
  input: unknown,
  opts: { allowRelative?: boolean; allowMailTel?: boolean } = {}
): string {
  const raw = typeof input === 'string' ? input.trim() : '';
  if (!raw) return '';
  const lower = raw.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('data:') ||
    lower.startsWith('vbscript:')
  ) {
    return '';
  }
  if (opts.allowRelative && (raw.startsWith('/') && !raw.startsWith('//'))) {
    return raw.slice(0, 500);
  }
  if (opts.allowMailTel && (lower.startsWith('mailto:') || lower.startsWith('tel:'))) {
    return raw.slice(0, 300);
  }
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString().slice(0, 500);
    }
    return '';
  } catch {
    return '';
  }
}

export function sanitizeSafeImageUrl(input: unknown): string {
  const raw = typeof input === 'string' ? input.trim() : '';
  if (!raw) return '';
  if (raw.startsWith('/official-media/') || raw.startsWith('/uploads/')) {
    return raw.replace(/\.\./g, '').slice(0, 500);
  }
  return sanitizeSafeUrl(raw, { allowRelative: false, allowMailTel: false });
}

export function sanitizeSections(input: unknown): PageSection[] {
  if (!Array.isArray(input)) return [];
  const validTypes = new Set([
    'hero',
    'text_image',
    'destination_cards',
    'feature_grid',
    'gallery',
    'cta',
    'editorial_highlight',
    'related_articles',
  ]);
  const out: PageSection[] = [];
  for (let i = 0; i < Math.min(input.length, 30); i++) {
    const row = input[i] as Record<string, unknown>;
    if (!row || typeof row !== 'object') continue;
    const type = typeof row.type === 'string' && validTypes.has(row.type) ? row.type : 'text_image';
    const items = Array.isArray(row.items)
      ? row.items.slice(0, 24).map((it) => {
          const item = (it || {}) as Record<string, unknown>;
          return {
            title: sanitizePlainText(item.title, 180),
            subtitle: sanitizePlainText(item.subtitle, 200),
            description: sanitizePlainText(item.description, 600),
            imageUrl: sanitizeSafeImageUrl(item.imageUrl),
            imageAlt: sanitizePlainText(item.imageAlt, 240),
            href: sanitizeSafeUrl(item.href, { allowRelative: true }),
            tag: sanitizePlainText(item.tag, 60),
          };
        })
      : [];

    out.push({
      id: sanitizePlainText(row.id, 64) || `sec-${i + 1}`,
      type: type as PageSection['type'],
      heading: sanitizePlainText(row.heading, 200),
      subheading: sanitizePlainText(row.subheading, 300),
      body: sanitizeRichHtml(row.body),
      imageUrl: sanitizeSafeImageUrl(row.imageUrl),
      imageAlt: sanitizePlainText(row.imageAlt, 240),
      ctaLabel: sanitizePlainText(row.ctaLabel, 80),
      ctaHref: sanitizeSafeUrl(row.ctaHref, { allowRelative: true }),
      secondaryCtaLabel: sanitizePlainText(row.secondaryCtaLabel, 80),
      secondaryCtaHref: sanitizeSafeUrl(row.secondaryCtaHref, { allowRelative: true }),
      layout: row.layout === 'right' || row.layout === 'center' ? row.layout : 'left',
      theme: row.theme === 'dark' || row.theme === 'brand' ? row.theme : 'light',
      items,
    });
  }
  return out;
}
