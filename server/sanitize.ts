import sanitizeHtml from 'sanitize-html';
import type { PageSection } from '../src/types/cms.ts';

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
];

const ALLOWED_ATTRIBUTES: sanitizeHtml.IOptions['allowedAttributes'] = {
  a: ['href', 'title', 'target', 'rel'],
  img: ['src', 'alt', 'title', 'width', 'height'],
  th: ['scope', 'colspan', 'rowspan'],
  td: ['colspan', 'rowspan'],
};

export function sanitizeRichHtml(input: unknown): string {
  if (typeof input !== 'string') return '';
  return sanitizeHtml(input, {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: ALLOWED_ATTRIBUTES,
    allowedSchemes: ['http', 'https', 'mailto'],
    allowedSchemesByTag: {
      img: ['http', 'https'],
    },
    allowProtocolRelative: false,
    transformTags: {
      a: (tagName, attribs) => {
        const safeHref = sanitizeSafeUrl(attribs.href);
        const next: Record<string, string> = {};
        if (safeHref) next.href = safeHref;
        if (attribs.title) next.title = attribs.title;
        if (attribs.target === '_blank') {
          next.target = '_blank';
          next.rel = 'noopener noreferrer';
        }
        return { tagName, attribs: next };
      },
      img: (tagName, attribs) => {
        const safeSrc = sanitizeSafeImageUrl(attribs.src);
        return {
          tagName,
          attribs: {
            src: safeSrc,
            alt: (attribs.alt || '').slice(0, 300),
          },
        };
      },
    },
  });
}

export function sanitizeSafeUrl(url: unknown): string {
  if (typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (['http:', 'https:', 'mailto:'].includes(parsed.protocol)) {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

export function sanitizeSafeImageUrl(url: unknown): string {
  if (typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (
    trimmed.startsWith('/official-media/') ||
    trimmed.startsWith('/src/assets/images/') ||
    trimmed.startsWith('/uploads/') ||
    trimmed.startsWith('./')
  ) {
    if (trimmed.includes('..')) return '';
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (['http:', 'https:'].includes(parsed.protocol)) {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

export function sanitizePlainText(input: unknown, maxLen = 500): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/<[^>]*>/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function sanitizeSlug(input: unknown): string {
  if (typeof input !== 'string') return '';
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 120);
}

const VALID_SECTION_TYPES = new Set([
  'hero',
  'text_image',
  'destination_cards',
  'feature_grid',
  'gallery',
  'cta',
  'editorial_highlight',
  'related_articles',
]);

export function sanitizeSections(raw: unknown): PageSection[] {
  if (!Array.isArray(raw)) return [];
  const result: PageSection[] = [];

  for (const item of raw.slice(0, 24)) {
    if (!item || typeof item !== 'object') continue;
    const s = item as Record<string, unknown>;
    const type = typeof s.type === 'string' && VALID_SECTION_TYPES.has(s.type) ? s.type : null;
    if (!type) continue;

    const section: PageSection = {
      id: sanitizePlainText(s.id || `sec-${result.length + 1}`, 64) || `sec-${result.length + 1}`,
      type: type as PageSection['type'],
      heading: sanitizePlainText(s.heading, 180),
      subheading: sanitizePlainText(s.subheading, 300),
      bodyHtml: sanitizeRichHtml(s.bodyHtml),
      imageUrl: sanitizeSafeImageUrl(s.imageUrl),
      imageAlt: sanitizePlainText(s.imageAlt, 240),
      imageCaption: sanitizePlainText(s.imageCaption, 240),
      alignment: s.alignment === 'right' ? 'right' : 'left',
      ctaLabel: sanitizePlainText(s.ctaLabel, 80),
      ctaUrl: sanitizeSafeUrl(s.ctaUrl),
      quoteAttribution: sanitizePlainText(s.quoteAttribution, 140),
    };

    if (Array.isArray(s.items)) {
      section.items = s.items.slice(0, 12).map((card, idx) => {
        const c = (card && typeof card === 'object' ? card : {}) as Record<string, unknown>;
        return {
          id: sanitizePlainText(c.id || `item-${idx + 1}`, 64) || `item-${idx + 1}`,
          title: sanitizePlainText(c.title, 140),
          subtitle: sanitizePlainText(c.subtitle, 140),
          description: sanitizePlainText(c.description, 450),
          imageUrl: sanitizeSafeImageUrl(c.imageUrl),
          imageAlt: sanitizePlainText(c.imageAlt, 240),
          linkUrl: sanitizeSafeUrl(c.linkUrl),
          linkLabel: sanitizePlainText(c.linkLabel, 60),
        };
      });
    }

    if (Array.isArray(s.gallery)) {
      section.gallery = s.gallery.slice(0, 12).map((img, idx) => {
        const g = (img && typeof img === 'object' ? img : {}) as Record<string, unknown>;
        return {
          id: sanitizePlainText(g.id || `gal-${idx + 1}`, 64) || `gal-${idx + 1}`,
          imageUrl: sanitizeSafeImageUrl(g.imageUrl),
          altText: sanitizePlainText(g.altText, 240),
          caption: sanitizePlainText(g.caption, 200),
        };
      });
    }

    result.push(section);
  }

  return result;
}
