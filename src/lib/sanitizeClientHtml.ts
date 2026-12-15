import { SITE_CONFIG, resolveAssetUrl } from '../config/site';

const ALLOWED_TAGS = new Set([
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'p',
  'br',
  'hr',
  'strong',
  'b',
  'em',
  'i',
  'u',
  'ul',
  'ol',
  'li',
  'blockquote',
  'a',
  'table',
  'thead',
  'tbody',
  'tfoot',
  'tr',
  'th',
  'td',
  'figure',
  'figcaption',
  'img',
  'div',
  'span',
  'small',
  'sup',
  'sub',
]);

const ALLOWED_ATTRS: Record<string, Set<string>> = {
  '*': new Set(['class', 'title', 'aria-label']),
  a: new Set(['href', 'title', 'target', 'rel', 'class', 'aria-label']),
  img: new Set(['src', 'alt', 'title', 'width', 'height', 'loading', 'class']),
  th: new Set(['scope', 'colspan', 'rowspan', 'class']),
  td: new Set(['colspan', 'rowspan', 'class']),
};

function sanitizeHref(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('#')) return trimmed;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    const base = SITE_CONFIG.basePath;
    if (base && trimmed !== base && !trimmed.startsWith(`${base}/`)) {
      return `${base}${trimmed}`;
    }
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (['http:', 'https:', 'mailto:', 'tel:'].includes(parsed.protocol)) {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

function sanitizeImgSrc(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    if (trimmed.includes('..')) return null;
    return resolveAssetUrl(trimmed);
  }
  try {
    const parsed = new URL(trimmed);
    if (['http:', 'https:'].includes(parsed.protocol)) {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

function cleanNode(node: Node, doc: Document): Node | null {
  if (node.nodeType === Node.TEXT_NODE) {
    return doc.createTextNode(node.textContent || '');
  }
  if (node.nodeType !== Node.ELEMENT_NODE) {
    return null;
  }

  const el = node as Element;
  const tag = el.tagName.toLowerCase();

  // Drop dangerous embedded/executable subtrees completely
  if (['script', 'style', 'iframe', 'object', 'embed', 'svg', 'math', 'form', 'input', 'textarea', 'button', 'select', 'meta', 'link', 'base'].includes(tag)) {
    return null;
  }

  if (!ALLOWED_TAGS.has(tag)) {
    // Unwrap disallowed non-executable wrapper tags while preserving safe children
    const frag = doc.createDocumentFragment();
    for (const child of Array.from(el.childNodes)) {
      const cleanedChild = cleanNode(child, doc);
      if (cleanedChild) frag.appendChild(cleanedChild);
    }
    return frag;
  }

  const cleanEl = doc.createElement(tag);
  const tagAllowed = ALLOWED_ATTRS[tag] || ALLOWED_ATTRS['*'];

  for (const attr of Array.from(el.attributes)) {
    const name = attr.name.toLowerCase();
    if (name.startsWith('on') || name === 'style' || name === 'srcdoc') continue;
    if (!tagAllowed.has(name)) continue;

    if (tag === 'a' && name === 'href') {
      const safe = sanitizeHref(attr.value);
      if (safe) cleanEl.setAttribute('href', safe);
      continue;
    }
    if (tag === 'img' && name === 'src') {
      const safe = sanitizeImgSrc(attr.value);
      if (safe) cleanEl.setAttribute('src', safe);
      continue;
    }
    cleanEl.setAttribute(name, attr.value);
  }

  if (tag === 'a' && cleanEl.getAttribute('target') === '_blank') {
    cleanEl.setAttribute('rel', 'noopener noreferrer');
  }

  for (const child of Array.from(el.childNodes)) {
    const cleanedChild = cleanNode(child, doc);
    if (cleanedChild) cleanEl.appendChild(cleanedChild);
  }

  return cleanEl;
}

/**
 * Defense-in-depth client HTML sanitizer + GitHub Pages subpath URL rewriter.
 * Strips scripts, iframes, inline event handlers, and unsafe protocols, and
 * ensures root-relative links/images resolve cleanly under VITE_BASE_PATH.
 */
export function sanitizeClientHtml(rawHtml: string | undefined | null): string {
  if (!rawHtml) return '';
  if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
    return rawHtml
      .replace(/<(script|style|iframe|object|embed|svg|math|form)[\s\S]*?<\/\1>/gi, '')
      .replace(/<(script|style|iframe|object|embed|svg|math|form|input|textarea|button|select|meta|link|base)\b[^>]*\/?>/gi, '')
      .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
      .replace(/\b(href|src)\s*=\s*(?:"\s*(?:javascript|vbscript|data):[^"]*"|'\s*(?:javascript|vbscript|data):[^']*')/gi, '');
  }
  const parser = new DOMParser();
  const parsed = parser.parseFromString(rawHtml, 'text/html');
  const outDoc = document.implementation.createHTMLDocument('');
  const container = outDoc.createElement('div');

  for (const child of Array.from(parsed.body.childNodes)) {
    const cleaned = cleanNode(child, outDoc);
    if (cleaned) container.appendChild(cleaned);
  }

  return container.innerHTML;
}
