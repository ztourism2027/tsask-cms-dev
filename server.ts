import 'dotenv/config';
import express from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import multer from 'multer';
import { createServer as createViteServer } from 'vite';
import {
  db,
  getSiteConfig,
  initDatabase,
  mapAuditRow,
  mapContentRow,
  mapEventRevisionRow,
  mapEventRow,
  mapListingRevisionRow,
  mapListingRow,
  mapMediaRow,
  mapOfferRevisionRow,
  mapOfferRow,
  mapOperatorSubmissionRow,
  mapPublicContentRow,
  mapPublicEventRow,
  mapPublicListingRow,
  mapPublicOfferRow,
  mapRevisionRow,
  mapUserRow,
  recordAuditLog,
  saveSiteConfig,
  createEventRevisionSnapshot,
  createListingRevisionSnapshot,
  createOfferRevisionSnapshot,
  createRevisionSnapshot,
} from './server/db.ts';
import {
  AuthenticatedRequest,
  ROLE_CAPABILITIES,
  createSession,
  hasAnyUsers,
  hashPassword,
  requireAuth,
  requireRoles,
  revokeSession,
  syncEnvBootstrapAdmin,
  verifyPassword,
} from './server/auth.ts';
import {
  sanitizePlainText,
  sanitizeRichHtml,
  sanitizeSafeImageUrl,
  sanitizeSafeUrl,
  sanitizeSections,
  sanitizeSlug,
} from './server/sanitize.ts';
import type {
  ContentStatus,
  ContentType,
  EventListing,
  GalleryImageItem,
  ListingCategory,
  NavLinkItem,
  SiteConfigPayload,
  SocialLinks,
  SubmissionUploadedImage,
  TravelOffer,
  TravelZoneSlug,
  UserRole,
} from './src/types/cms.ts';

const PORT = 3000;
const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

initDatabase();
syncEnvBootstrapAdmin();

// Rate limiter for auth, contact, and newsletter routes
const rateBuckets = new Map<string, number[]>();
function createRateLimiter(maxRequests: number, windowMs: number) {
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const key = `${req.path}:${req.ip || 'local'}`;
    const now = Date.now();
    const recent = (rateBuckets.get(key) || []).filter((ts) => now - ts < windowMs);
    if (recent.length >= maxRequests) {
      res.status(429).json({ error: 'Too many requests. Please wait a moment and try again.' });
      return;
    }
    recent.push(now);
    rateBuckets.set(key, recent);
    next();
  };
}

function verifyImageMagicBytes(filePath: string, mimeType: string): boolean {
  try {
    const fd = fs.openSync(filePath, 'r');
    const buf = Buffer.alloc(12);
    fs.readSync(fd, buf, 0, 12, 0);
    fs.closeSync(fd);

    if (mimeType === 'image/jpeg') {
      return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    }
    if (mimeType === 'image/png') {
      return (
        buf[0] === 0x89 &&
        buf[1] === 0x50 &&
        buf[2] === 0x4e &&
        buf[3] === 0x47 &&
        buf[4] === 0x0d &&
        buf[5] === 0x0a &&
        buf[6] === 0x1a &&
        buf[7] === 0x0a
      );
    }
    if (mimeType === 'image/webp') {
      return buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP';
    }
    return false;
  } catch {
    return false;
  }
}

const ALLOWED_UPLOAD_MIMES = new Map<string, string>([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
]);

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
    filename: (_req, file, cb) => {
      const ext = ALLOWED_UPLOAD_MIMES.get(file.mimetype) || '.bin';
      cb(null, `${crypto.randomUUID()}${ext}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_UPLOAD_MIMES.has(file.mimetype)) {
      cb(new Error('Unsupported file type. Only JPEG, PNG, and WebP images are permitted.'));
      return;
    }
    cb(null, true);
  },
});

const VALID_CONTENT_TYPES = new Set<ContentType>(['destination', 'article', 'experience', 'campaign', 'page']);
const VALID_LISTING_TYPES = new Set<ListingCategory>([
  'accommodations',
  'attractions',
  'outdoor-adventure',
  'camping',
  'food-and-entertainment',
  'golf',
  'shopping',
  'spas-and-wellness',
  'tours-and-sightseeing',
]);
const VALID_ZONES = new Set<TravelZoneSlug>([
  'living-skies-and-badlands',
  'northern-lights-and-waterways',
  'prairie-life-and-city-lights',
  'unlimited-lakes-and-parkland',
]);

function todayYmd(): string {
  return new Date().toISOString().slice(0, 10);
}

function isValidYmd(v: unknown): v is string {
  return typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
}

function sanitizeStringArray(raw: unknown, maxItems = 20, maxLen = 80): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(0, maxItems)
    .map((x) => sanitizePlainText(x, maxLen))
    .filter(Boolean);
}

function sanitizeGallery(raw: unknown): GalleryImageItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, 12).map((item, idx) => {
    const g = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
    return {
      id: sanitizePlainText(g.id || `gal-${idx + 1}`, 64) || `gal-${idx + 1}`,
      imageUrl: sanitizeSafeImageUrl(g.imageUrl),
      altText: sanitizePlainText(g.altText, 240),
      caption: sanitizePlainText(g.caption, 200),
    };
  }).filter((g) => Boolean(g.imageUrl));
}

function sanitizeSocialLinks(raw: unknown): SocialLinks {
  const s = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const out: SocialLinks = {};
  const fb = sanitizeSafeUrl(s.facebook);
  const ig = sanitizeSafeUrl(s.instagram);
  const yt = sanitizeSafeUrl(s.youtube);
  const tt = sanitizeSafeUrl(s.tiktok);
  if (fb) out.facebook = fb;
  if (ig) out.instagram = ig;
  if (yt) out.youtube = yt;
  if (tt) out.tiktok = tt;
  return out;
}

// Server-side scheduled publisher covering pages, listings, events, and non-expired offers
function runScheduledPublisher(): void {
  const nowIso = new Date().toISOString();
  const today = todayYmd();

  const tables: Array<{ table: string; label: string; extraWhere?: string }> = [
    { table: 'content_items', label: 'content' },
    { table: 'business_listings', label: 'listing' },
    { table: 'event_listings', label: 'event', extraWhere: `AND end_date >= '${today}'` },
    { table: 'travel_offers', label: 'offer', extraWhere: `AND valid_until >= '${today}'` },
  ];

  for (const t of tables) {
    const due = db
      .prepare(
        `SELECT id, slug FROM ${t.table} WHERE status = 'scheduled' AND scheduled_publish_at IS NOT NULL AND scheduled_publish_at <= ? ${t.extraWhere || ''}`
      )
      .all(nowIso) as Array<{ id: string; slug: string }>;

    if (due.length === 0) continue;
    const upd = db.prepare(
      `UPDATE ${t.table} SET status = 'published', published_at = ?, scheduled_publish_at = NULL, updated_at = ? WHERE id = ?`
    );
    for (const row of due) {
      upd.run(nowIso, nowIso, row.id);
      recordAuditLog({
        actorId: 'system-scheduler',
        actorName: 'Server Scheduler',
        actorRole: 'system',
        action: `${t.label}.scheduled_published`,
        entityType: t.label,
        entityId: row.id,
        details: `Automatically published scheduled ${t.label} (slug: ${row.slug}).`,
      });
    }
  }
}

setInterval(runScheduledPublisher, 15_000);
runScheduledPublisher();

function getCanonicalOrigin(req: express.Request): string {
  const configured = process.env.APP_URL?.trim();
  if (configured && /^https?:\/\//i.test(configured)) {
    return configured.replace(/\/+$/, '');
  }
  const proto = (req.headers['x-forwarded-proto'] as string)?.split(',')[0]?.trim() || req.protocol || 'http';
  const host = (req.headers['x-forwarded-host'] as string)?.split(',')[0]?.trim() || req.get('host') || `localhost:${PORT}`;
  return `${proto}://${host}`;
}

function xmlEscape(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function getPublicRouteForContent(item: { content_type: string; slug: string }): string {
  switch (item.content_type) {
    case 'destination':
      return `/places-to-go/travel-zones/${item.slug}`;
    case 'article':
      return `/blog/${item.slug}`;
    case 'campaign':
      return `/campaigns/${item.slug}`;
    case 'experience':
      return `/things-to-do/${item.slug}`;
    default:
      return `/page/${item.slug}`;
  }
}

// Reusable workflow transition validator
function computeWorkflowTransition(params: {
  userRole: UserRole;
  userName: string;
  userId: string;
  authorId: string;
  currentStatus: ContentStatus;
  publishedAt: string | null;
  scheduledPublishAt: string | null;
  reviewNote: string | null;
  action: string;
  note: string;
  scheduledInput: string;
  expiredError?: string | null;
  allowAdminDirectPublish?: boolean;
}):
  | { ok: true; nextStatus: ContentStatus; nextPublishedAt: string | null; nextScheduledAt: string | null; nextReviewNote: string | null }
  | { ok: false; httpStatus: number; error: string } {
  const { userRole, userName, userId, authorId, currentStatus, action, note, scheduledInput, expiredError } = params;
  const now = new Date().toISOString();
  let nextStatus = currentStatus;
  let nextPublishedAt = params.publishedAt;
  let nextScheduledAt = params.scheduledPublishAt;
  let nextReviewNote = params.reviewNote;

  if (action === 'submit_review') {
    if (!['administrator', 'editor', 'author'].includes(userRole)) {
      return { ok: false, httpStatus: 403, error: 'Your role cannot submit records for review.' };
    }
    if (userRole === 'author' && authorId !== userId) {
      return { ok: false, httpStatus: 403, error: 'Authors can only submit their own drafts for review.' };
    }
    if (!['draft', 'archived'].includes(currentStatus)) {
      return { ok: false, httpStatus: 400, error: 'Only Draft or Archived items can be submitted for review.' };
    }
    nextStatus = 'in_review';
    nextReviewNote = note || 'Submitted for editorial review.';
  } else if (action === 'approve') {
    if (!['administrator', 'reviewer'].includes(userRole)) {
      return { ok: false, httpStatus: 403, error: 'Only Reviewers and Administrators may approve submissions.' };
    }
    if (currentStatus !== 'in_review') {
      return { ok: false, httpStatus: 400, error: 'Only items currently In Review can be approved.' };
    }
    nextStatus = 'approved';
    nextReviewNote = note || `Approved by ${userName}.`;
  } else if (action === 'reject') {
    if (!['administrator', 'reviewer'].includes(userRole)) {
      return { ok: false, httpStatus: 403, error: 'Only Reviewers and Administrators may return items to draft.' };
    }
    if (!['in_review', 'approved'].includes(currentStatus)) {
      return { ok: false, httpStatus: 400, error: 'Only In Review or Approved items can be returned to draft.' };
    }
    if (!note) {
      return { ok: false, httpStatus: 400, error: 'Please provide a revision note when returning an item to draft.' };
    }
    nextStatus = 'draft';
    nextScheduledAt = null;
    nextReviewNote = `Revision requested by ${userName}: ${note}`;
  } else if (action === 'publish') {
    if (userRole !== 'administrator') {
      return { ok: false, httpStatus: 403, error: 'Only Administrators are authorized to publish live.' };
    }
    const allowedFrom: ContentStatus[] = params.allowAdminDirectPublish
      ? ['draft', 'in_review', 'approved', 'scheduled', 'archived']
      : ['approved', 'scheduled'];
    if (!allowedFrom.includes(currentStatus)) {
      return { ok: false, httpStatus: 400, error: 'Items must be Approved before publishing live.' };
    }
    if (expiredError) {
      return { ok: false, httpStatus: 400, error: expiredError };
    }
    nextStatus = 'published';
    nextPublishedAt = now;
    nextScheduledAt = null;
    nextReviewNote = note || `Published by ${userName}.`;
  } else if (action === 'schedule') {
    if (userRole !== 'administrator') {
      return { ok: false, httpStatus: 403, error: 'Only Administrators may schedule publication.' };
    }
    if (currentStatus !== 'approved') {
      return { ok: false, httpStatus: 400, error: 'Items must be Approved before scheduling publication.' };
    }
    if (expiredError) {
      return { ok: false, httpStatus: 400, error: expiredError };
    }
    const parsed = new Date(scheduledInput);
    if (!scheduledInput || Number.isNaN(parsed.getTime()) || parsed.getTime() <= Date.now()) {
      return { ok: false, httpStatus: 400, error: 'Provide a valid future date and time for scheduled publication.' };
    }
    nextStatus = 'scheduled';
    nextScheduledAt = parsed.toISOString();
    nextReviewNote = note || `Scheduled for publication at ${parsed.toISOString()}.`;
  } else if (action === 'unpublish' || action === 'archive') {
    if (!['administrator', 'editor'].includes(userRole)) {
      return { ok: false, httpStatus: 403, error: 'Only Administrators and Editors may unpublish or archive items.' };
    }
    nextStatus = action === 'unpublish' ? 'draft' : 'archived';
    nextScheduledAt = null;
    nextReviewNote = note || `${action === 'unpublish' ? 'Unpublished to draft' : 'Archived'} by ${userName}.`;
  } else {
    return { ok: false, httpStatus: 400, error: 'Unsupported workflow action.' };
  }

  return { ok: true, nextStatus, nextPublishedAt, nextScheduledAt, nextReviewNote };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  app.use(express.json({ limit: '2mb' }));

  // Serve uploaded media safely with path confinement
  app.get('/uploads/:filename', (req, res) => {
    const filename = path.basename(req.params.filename || '');
    if (!/^[a-zA-Z0-9._-]+$/.test(filename)) {
      res.status(400).json({ error: 'Invalid filename.' });
      return;
    }
    const resolved = path.resolve(UPLOADS_DIR, filename);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).json({ error: 'Asset not found.' });
      return;
    }
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.sendFile(resolved);
  });

  // Serve authorized official Tourism Saskatchewan photography stored locally in /public/official-media
  app.use(
    '/official-media',
    express.static(path.resolve(process.cwd(), 'public', 'official-media'), {
      maxAge: '1d',
      fallthrough: false,
    })
  );

  // ---------------------------------------------------------------------------
  // SEO: Dynamic robots.txt & sitemap.xml (Published Public Records Only)
  // ---------------------------------------------------------------------------
  app.get('/robots.txt', (req, res) => {
    const origin = getCanonicalOrigin(req);
    const body = [
      '# Tourism Saskatchewan — Robots Policy',
      '# Note: robots.txt guides crawlers only and is not an access control.',
      'User-agent: *',
      'Allow: /',
      'Disallow: /admin',
      'Disallow: /preview',
      'Disallow: /api/admin',
      '',
      `Sitemap: ${origin}/sitemap.xml`,
      '',
    ].join('\n');
    res.type('text/plain').send(body);
  });

  app.get('/sitemap.xml', (req, res) => {
    runScheduledPublisher();
    const origin = getCanonicalOrigin(req);
    const today = todayYmd();

    const staticPublicRoutes = [
      '/',
      '/blog',
      '/photo-contest',
      '/videos',
      '/newsletter-signup',
      '/get-inspired/passion-pursuits/birding',
      '/get-inspired/passion-pursuits/dark-skies',
      '/get-inspired/passion-pursuits/indigenous-experiences',
      '/get-inspired/passion-pursuits/snowmobiling',
      '/things-to-do',
      '/things-to-do/outdoor-activities',
      '/things-to-do/outdoor-activities/biking',
      '/things-to-do/outdoor-activities/birdwatching',
      '/things-to-do/outdoor-activities/camping',
      '/things-to-do/outdoor-activities/canoe-and-paddling',
      '/things-to-do/outdoor-activities/dog-sledding',
      '/things-to-do/outdoor-activities/extreme-adventures',
      '/things-to-do/outdoor-activities/golf',
      '/things-to-do/outdoor-activities/hiking',
      '/things-to-do/outdoor-activities/horseback-riding',
      '/things-to-do/outdoor-activities/ice-skating',
      '/things-to-do/outdoor-activities/skiing-and-snowboarding',
      '/things-to-do/outdoor-activities/snowmobiling',
      '/things-to-do/outdoor-activities/snowshoeing',
      '/things-to-do/outdoor-activities/stargazing',
      '/things-to-do/outdoor-activities/water-activities',
      '/things-to-do/outdoor-activities/wildlife-viewing',
      '/things-to-do/attractions-and-sightseeing',
      '/things-to-do/attractions-and-sightseeing/games-and-recreation',
      '/things-to-do/attractions-and-sightseeing/natural-attractions',
      '/things-to-do/attractions-and-sightseeing/shopping',
      '/things-to-do/attractions-and-sightseeing/tours',
      '/things-to-do/sports',
      '/things-to-do/arts-and-heritage',
      '/things-to-do/arts-and-heritage/art-galleries',
      '/things-to-do/arts-and-heritage/museums-and-heritage-sites',
      '/things-to-do/arts-and-heritage/theatre-and-performing-arts',
      '/things-to-do/food-and-drink',
      '/things-to-do/food-and-drink/breweries-and-distilleries',
      '/things-to-do/food-and-drink/restaurants',
      '/things-to-do/spas-and-wellness',
      '/places-to-go',
      '/places-to-go/travel-zones/learn-about-travel-zones',
      '/places-to-go/parks/national-parks',
      '/places-to-go/parks/provincial-parks',
      '/places-to-go/parks/regional-parks',
      '/explore-living-skies',
      '/trip-planning',
      '/trip-planning/experience-providers/accommodations',
      '/trip-planning/experience-providers/attractions',
      '/trip-planning/experience-providers/outdoor-adventure',
      '/trip-planning/experience-providers/events',
      '/trip-planning/experience-providers/camping',
      '/trip-planning/experience-providers/food-and-entertainment',
      '/trip-planning/experience-providers/golf',
      '/trip-planning/experience-providers/shopping',
      '/trip-planning/experience-providers/spas-and-wellness',
      '/trip-planning/experience-providers/tours-and-sightseeing',
      '/trip-planning/travel-offers',
      '/trip-planning/visitor-info/know-before-you-go',
      '/trip-planning/visitor-info/about-saskatchewan',
      '/trip-planning/visitor-info/accessibility',
      '/trip-planning/visitor-info/faqs',
      '/trip-planning/visitor-info/getting-here-and-around',
      '/trip-planning/visitor-info/maps-and-guides',
      '/trip-planning/visitor-info/visitor-centres',
      '/trip-planning/visitor-info/weather-and-climate',
      '/search',
      '/about-us',
      '/contact-us',
      '/terms-and-conditions',
      '/privacy-policy',
      '/accessibility',
      '/sitemap',
      '/travel-media',
      '/travel-trade',
    ];

    const urlEntries = new Map<string, string>();
    for (const r of staticPublicRoutes) urlEntries.set(`${origin}${r}`, today);

    const publishedPages = db
      .prepare(`SELECT slug, content_type, updated_at FROM content_items WHERE status = 'published'`)
      .all() as Array<{ slug: string; content_type: string; updated_at: string }>;
    for (const p of publishedPages) {
      urlEntries.set(`${origin}${getPublicRouteForContent(p)}`, (p.updated_at || today).slice(0, 10));
    }

    const publishedListings = db
      .prepare(`SELECT slug, updated_at FROM business_listings WHERE status = 'published'`)
      .all() as Array<{ slug: string; updated_at: string }>;
    for (const l of publishedListings) {
      urlEntries.set(`${origin}/listings/${l.slug}`, (l.updated_at || today).slice(0, 10));
    }

    // Only upcoming / active published events in sitemap
    const publishedEvents = db
      .prepare(`SELECT slug, updated_at FROM event_listings WHERE status = 'published' AND end_date >= ?`)
      .all(today) as Array<{ slug: string; updated_at: string }>;
    for (const e of publishedEvents) {
      urlEntries.set(`${origin}/events/${e.slug}`, (e.updated_at || today).slice(0, 10));
    }

    // Only non-expired published offers in sitemap
    const publishedOffers = db
      .prepare(`SELECT slug, updated_at FROM travel_offers WHERE status = 'published' AND valid_until >= ?`)
      .all(today) as Array<{ slug: string; updated_at: string }>;
    for (const o of publishedOffers) {
      urlEntries.set(`${origin}/travel-offers/${o.slug}`, (o.updated_at || today).slice(0, 10));
    }

    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...Array.from(urlEntries.entries()).map(
        ([loc, lastmod]) =>
          `  <url>\n    <loc>${xmlEscape(loc)}</loc>\n    <lastmod>${xmlEscape(lastmod)}</lastmod>\n  </url>`
      ),
      '</urlset>',
      '',
    ].join('\n');

    res.type('application/xml').send(xml);
  });

  // ---------------------------------------------------------------------------
  // PUBLIC API (Strictly Published & Non-Expired Public Data Only)
  // ---------------------------------------------------------------------------
  app.get('/api/public/site-config', (_req, res) => {
    res.json({ config: getSiteConfig() });
  });

  app.get('/api/public/pages', (req, res) => {
    runScheduledPublisher();
    const typeFilter = typeof req.query.type === 'string' ? req.query.type : '';
    const regionFilter = typeof req.query.region === 'string' ? req.query.region : '';

    let sql = `SELECT * FROM content_items WHERE status = 'published'`;
    const params: unknown[] = [];
    if (typeFilter && VALID_CONTENT_TYPES.has(typeFilter as ContentType)) {
      sql += ` AND content_type = ?`;
      params.push(typeFilter);
    }
    if (regionFilter) {
      sql += ` AND LOWER(region) LIKE ?`;
      params.push(`%${regionFilter.toLowerCase()}%`);
    }
    sql += ` ORDER BY published_at DESC, updated_at DESC`;
    const rows = db.prepare(sql).all(...params) as Array<Record<string, unknown>>;
    res.json({ items: rows.map(mapPublicContentRow) });
  });

  app.get('/api/public/pages/:slug', (req, res) => {
    runScheduledPublisher();
    const slug = sanitizeSlug(req.params.slug);
    const row = slug
      ? (db.prepare(`SELECT * FROM content_items WHERE slug = ? AND status = 'published'`).get(slug) as
          | Record<string, unknown>
          | undefined)
      : undefined;
    if (!row) {
      res.status(404).json({ error: 'Published page not found.' });
      return;
    }
    res.json({ item: mapPublicContentRow(row) });
  });

  // Public Sask Stories (Blog) with search, travel zone, tag filters, facets & numbered pagination
  app.get('/api/public/stories', (req, res) => {
    runScheduledPublisher();
    const q = sanitizePlainText(req.query.q, 120).toLowerCase();
    const zone = sanitizePlainText(req.query.zone, 80).toLowerCase();
    const tag = sanitizePlainText(req.query.tag, 80).toLowerCase();
    const sortParam = typeof req.query.sort === 'string' ? req.query.sort : 'newest';
    const page = Math.max(1, Number(req.query.page) || 1);
    const pageSize = Math.min(48, Math.max(1, Number(req.query.pageSize) || 12));
    const offset = (page - 1) * pageSize;

    // Compute facets across all published articles
    const allPublished = db
      .prepare(`SELECT region, category FROM content_items WHERE status = 'published' AND content_type = 'article'`)
      .all() as Array<{ region: string; category: string }>;
    const zoneSet = new Set<string>();
    const tagCounts = new Map<string, number>();
    for (const r of allPublished) {
      if (r.region && r.region !== 'All Travel Zones') zoneSet.add(r.region);
      for (const t of String(r.category || '').split('·').map((s) => s.trim()).filter(Boolean)) {
        tagCounts.set(t, (tagCounts.get(t) || 0) + 1);
      }
    }
    const sortedTags = Array.from(tagCounts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 24)
      .map(([name]) => name);

    let where = `WHERE status = 'published' AND content_type = 'article'`;
    const params: unknown[] = [];

    if (zone && zone !== 'all') {
      where += ` AND LOWER(region) LIKE ?`;
      params.push(`%${zone}%`);
    }
    if (tag && tag !== 'all') {
      where += ` AND LOWER(category) LIKE ?`;
      params.push(`%${tag}%`);
    }
    if (q) {
      const like = `%${q}%`;
      where += ` AND (LOWER(title) LIKE ? OR LOWER(excerpt) LIKE ? OR LOWER(category) LIKE ? OR LOWER(region) LIKE ? OR LOWER(body_html) LIKE ?)`;
      params.push(like, like, like, like, like);
    }

    const orderBy =
      sortParam === 'oldest'
        ? 'ORDER BY published_at ASC, title ASC'
        : sortParam === 'title_asc'
          ? 'ORDER BY title ASC'
          : 'ORDER BY published_at DESC, updated_at DESC';

    const total = (db.prepare(`SELECT COUNT(*) as c FROM content_items ${where}`).get(...params) as { c: number }).c;
    const rows = db
      .prepare(`SELECT * FROM content_items ${where} ${orderBy} LIMIT ? OFFSET ?`)
      .all(...params, pageSize, offset) as Array<Record<string, unknown>>;

    res.json({
      items: rows.map(mapPublicContentRow),
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
      facets: {
        zones: Array.from(zoneSet).sort(),
        tags: sortedTags,
      },
    });
  });

  // Public Business & Operator Listings (filterable by category, zone, tag, community, search + facets & pagination)
  app.get('/api/public/listings', (req, res) => {
    runScheduledPublisher();
    const category = typeof req.query.category === 'string' ? req.query.category : '';
    const zone = typeof req.query.zone === 'string' ? req.query.zone : '';
    const community = sanitizePlainText(req.query.community, 80).toLowerCase();
    const tag = sanitizePlainText(req.query.tag, 80).toLowerCase();
    const q = sanitizePlainText(req.query.q, 120).toLowerCase();
    const page = Math.max(1, Number(req.query.page) || 1);
    const pageSize = Math.min(250, Math.max(1, Number(req.query.pageSize) || 12));
    const offset = (page - 1) * pageSize;

    // Build dynamic facets for the active category (or all listings)
    const facetWhere =
      category && VALID_LISTING_TYPES.has(category as ListingCategory)
        ? `WHERE status = 'published' AND listing_type = ?`
        : `WHERE status = 'published'`;
    const facetParams = category && VALID_LISTING_TYPES.has(category as ListingCategory) ? [category] : [];
    const facetRows = db
      .prepare(`SELECT subcategories_json, amenities_json, activities_json, community FROM business_listings ${facetWhere}`)
      .all(...facetParams) as Array<{
      subcategories_json: string;
      amenities_json: string;
      activities_json: string;
      community: string;
    }>;

    const tagCounts = new Map<string, number>();
    const amenityCounts = new Map<string, number>();
    const commSet = new Set<string>();
    for (const r of facetRows) {
      if (r.community) commSet.add(r.community);
      try {
        for (const s of JSON.parse(r.subcategories_json || '[]') as string[]) {
          if (s) tagCounts.set(s, (tagCounts.get(s) || 0) + 1);
        }
        for (const a of JSON.parse(r.amenities_json || '[]') as string[]) {
          if (a) amenityCounts.set(a, (amenityCounts.get(a) || 0) + 1);
        }
      } catch {
        // ignore malformed json
      }
    }

    let where = `WHERE status = 'published'`;
    const params: unknown[] = [];

    if (category && VALID_LISTING_TYPES.has(category as ListingCategory)) {
      where += ` AND listing_type = ?`;
      params.push(category);
    }
    if (zone && VALID_ZONES.has(zone as TravelZoneSlug)) {
      where += ` AND travel_zone = ?`;
      params.push(zone);
    }
    if (community) {
      where += ` AND LOWER(community) LIKE ?`;
      params.push(`%${community}%`);
    }
    if (tag && tag !== 'all') {
      const likeTag = `%${tag}%`;
      where += ` AND (LOWER(subcategories_json) LIKE ? OR LOWER(amenities_json) LIKE ? OR LOWER(activities_json) LIKE ?)`;
      params.push(likeTag, likeTag, likeTag);
    }
    if (q) {
      const like = `%${q}%`;
      where += ` AND (LOWER(name) LIKE ? OR LOWER(short_description) LIKE ? OR LOWER(community) LIKE ? OR LOWER(amenities_json) LIKE ? OR LOWER(activities_json) LIKE ? OR LOWER(subcategories_json) LIKE ?)`;
      params.push(like, like, like, like, like, like);
    }

    const sortParam = typeof req.query.sort === 'string' ? req.query.sort : 'name_asc';
    const orderBy =
      sortParam === 'name_desc'
        ? 'ORDER BY name DESC'
        : sortParam === 'updated_desc'
          ? 'ORDER BY updated_at DESC, name ASC'
          : 'ORDER BY name ASC';

    const total = (db.prepare(`SELECT COUNT(*) as c FROM business_listings ${where}`).get(...params) as { c: number }).c;
    const rows = db
      .prepare(`SELECT * FROM business_listings ${where} ${orderBy} LIMIT ? OFFSET ?`)
      .all(...params, pageSize, offset) as Array<Record<string, unknown>>;

    res.json({
      items: rows.map(mapPublicListingRow),
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
      facets: {
        tags: Array.from(tagCounts.entries())
          .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
          .slice(0, 20)
          .map(([k]) => k),
        amenities: Array.from(amenityCounts.entries())
          .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
          .slice(0, 16)
          .map(([k]) => k),
        communities: Array.from(commSet).sort().slice(0, 30),
      },
    });
  });

  app.get('/api/public/listings/:slug', (req, res) => {
    runScheduledPublisher();
    const slug = sanitizeSlug(req.params.slug);
    const row = slug
      ? (db.prepare(`SELECT * FROM business_listings WHERE slug = ? AND status = 'published'`).get(slug) as
          | Record<string, unknown>
          | undefined)
      : undefined;
    if (!row) {
      res.status(404).json({ error: 'Published listing not found.' });
      return;
    }

    const listing = mapPublicListingRow(row);
    const today = todayYmd();

    const relatedEvents = (
      db
        .prepare(
          `SELECT * FROM event_listings WHERE related_listing_id = ? AND status = 'published' AND end_date >= ? ORDER BY start_date ASC`
        )
        .all(listing.id, today) as Array<Record<string, unknown>>
    ).map(mapPublicEventRow);

    const relatedOffers = (
      db
        .prepare(
          `SELECT * FROM travel_offers WHERE operator_listing_id = ? AND status = 'published' AND valid_until >= ? ORDER BY valid_until ASC`
        )
        .all(listing.id, today) as Array<Record<string, unknown>>
    ).map(mapPublicOfferRow);

    res.json({ item: listing, relatedEvents, relatedOffers });
  });

  // Public Events (Upcoming by default; expired excluded unless includePast=true)
  app.get('/api/public/events', (req, res) => {
    runScheduledPublisher();
    const zone = typeof req.query.zone === 'string' ? req.query.zone : '';
    const category = sanitizePlainText(req.query.category, 60);
    const q = sanitizePlainText(req.query.q, 120).toLowerCase();
    const includePast = req.query.includePast === 'true';
    const page = Math.max(1, Number(req.query.page) || 1);
    const pageSize = Math.min(250, Math.max(1, Number(req.query.pageSize) || 12));
    const offset = (page - 1) * pageSize;
    const today = todayYmd();

    let where = `WHERE status = 'published'`;
    const params: unknown[] = [];

    if (!includePast) {
      where += ` AND end_date >= ?`;
      params.push(today);
    }
    if (zone && VALID_ZONES.has(zone as TravelZoneSlug)) {
      where += ` AND travel_zone = ?`;
      params.push(zone);
    }
    if (category && category !== 'all') {
      where += ` AND LOWER(category) = ?`;
      params.push(category.toLowerCase());
    }
    if (q) {
      const like = `%${q}%`;
      where += ` AND (LOWER(title) LIKE ? OR LOWER(short_description) LIKE ? OR LOWER(community) LIKE ? OR LOWER(venue_name) LIKE ?)`;
      params.push(like, like, like, like);
    }

    const sortParam = typeof req.query.sort === 'string' ? req.query.sort : 'date_asc';
    const orderBy =
      sortParam === 'date_desc'
        ? 'ORDER BY start_date DESC, title ASC'
        : sortParam === 'title_asc'
          ? 'ORDER BY title ASC'
          : 'ORDER BY start_date ASC, title ASC';

    const catRows = db
      .prepare(`SELECT DISTINCT category FROM event_listings WHERE status = 'published' AND end_date >= ? ORDER BY category ASC`)
      .all(today) as Array<{ category: string }>;

    const total = (db.prepare(`SELECT COUNT(*) as c FROM event_listings ${where}`).get(...params) as { c: number }).c;
    const rows = db
      .prepare(`SELECT * FROM event_listings ${where} ${orderBy} LIMIT ? OFFSET ?`)
      .all(...params, pageSize, offset) as Array<Record<string, unknown>>;

    res.json({
      items: rows.map(mapPublicEventRow),
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
      facets: {
        categories: catRows.map((r) => r.category).filter(Boolean),
      },
    });
  });

  app.get('/api/public/events/:slug', (req, res) => {
    runScheduledPublisher();
    const slug = sanitizeSlug(req.params.slug);
    const row = slug
      ? (db.prepare(`SELECT * FROM event_listings WHERE slug = ? AND status = 'published'`).get(slug) as
          | Record<string, unknown>
          | undefined)
      : undefined;
    if (!row) {
      res.status(404).json({ error: 'Published event not found.' });
      return;
    }
    const event = mapPublicEventRow(row);
    const isExpired = event.endDate < todayYmd();
    let relatedListing = null;
    if (event.relatedListingId) {
      const lr = db
        .prepare(`SELECT * FROM business_listings WHERE id = ? AND status = 'published'`)
        .get(event.relatedListingId) as Record<string, unknown> | undefined;
      if (lr) relatedListing = mapPublicListingRow(lr);
    }
    res.json({ item: event, isExpired, relatedListing });
  });

  // Public Travel Offers (Strictly Active Non-Expired Offers Only!)
  app.get('/api/public/offers', (req, res) => {
    runScheduledPublisher();
    const zone = typeof req.query.zone === 'string' ? req.query.zone : '';
    const category = sanitizePlainText(req.query.category, 60);
    const q = sanitizePlainText(req.query.q, 120).toLowerCase();
    const page = Math.max(1, Number(req.query.page) || 1);
    const pageSize = Math.min(250, Math.max(1, Number(req.query.pageSize) || 12));
    const offset = (page - 1) * pageSize;
    const today = todayYmd();

    let where = `WHERE status = 'published' AND valid_until >= ?`;
    const params: unknown[] = [today];

    if (zone && VALID_ZONES.has(zone as TravelZoneSlug)) {
      where += ` AND travel_zone = ?`;
      params.push(zone);
    }
    if (category && category !== 'all') {
      where += ` AND LOWER(offer_category) = ?`;
      params.push(category.toLowerCase());
    }
    if (q) {
      const like = `%${q}%`;
      where += ` AND (LOWER(title) LIKE ? OR LOWER(short_description) LIKE ? OR LOWER(operator_name) LIKE ? OR LOWER(offer_category) LIKE ?)`;
      params.push(like, like, like, like);
    }

    const sortParam = typeof req.query.sort === 'string' ? req.query.sort : 'expiring_soon';
    const orderBy =
      sortParam === 'title_asc'
        ? 'ORDER BY title ASC'
        : sortParam === 'newest'
          ? 'ORDER BY published_at DESC, updated_at DESC'
          : 'ORDER BY valid_until ASC, title ASC';

    const catRows = db
      .prepare(`SELECT DISTINCT offer_category FROM travel_offers WHERE status = 'published' AND valid_until >= ? ORDER BY offer_category ASC`)
      .all(today) as Array<{ offer_category: string }>;

    const total = (db.prepare(`SELECT COUNT(*) as c FROM travel_offers ${where}`).get(...params) as { c: number }).c;
    const rows = db
      .prepare(`SELECT * FROM travel_offers ${where} ${orderBy} LIMIT ? OFFSET ?`)
      .all(...params, pageSize, offset) as Array<Record<string, unknown>>;

    res.json({
      items: rows.map(mapPublicOfferRow),
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
      facets: {
        categories: catRows.map((r) => r.offer_category).filter(Boolean),
      },
    });
  });

  app.get('/api/public/offers/:slug', (req, res) => {
    runScheduledPublisher();
    const slug = sanitizeSlug(req.params.slug);
    const today = todayYmd();
    // Expired offers are never publicly served as active deals
    const row = slug
      ? (db
          .prepare(`SELECT * FROM travel_offers WHERE slug = ? AND status = 'published' AND valid_until >= ?`)
          .get(slug, today) as Record<string, unknown> | undefined)
      : undefined;
    if (!row) {
      res.status(404).json({ error: 'Active travel offer not found.' });
      return;
    }
    const offer = mapPublicOfferRow(row);
    let operatorListing = null;
    if (offer.operatorListingId) {
      const lr = db
        .prepare(`SELECT * FROM business_listings WHERE id = ? AND status = 'published'`)
        .get(offer.operatorListingId) as Record<string, unknown> | undefined;
      if (lr) operatorListing = mapPublicListingRow(lr);
    }
    res.json({ item: offer, operatorListing });
  });

  // Unified Public Site Search across Published Pages, Listings, Active Events & Active Offers
  app.get('/api/public/search', (req, res) => {
    runScheduledPublisher();
    const q = sanitizePlainText(req.query.q, 120);
    const kind = sanitizePlainText(req.query.kind, 40) || 'all';
    const zone = typeof req.query.zone === 'string' ? req.query.zone : '';
    const page = Math.max(1, Number(req.query.page) || 1);
    const pageSize = Math.min(48, Math.max(1, Number(req.query.pageSize) || 12));
    const today = todayYmd();
    const like = `%${q.toLowerCase()}%`;

    interface UnifiedHit {
      id: string;
      kind: 'page' | 'listing' | 'event' | 'offer';
      subType: string;
      title: string;
      excerpt: string;
      region: string;
      imageUrl: string;
      imageAlt: string;
      url: string;
      dateLabel: string;
    }

    const hits: UnifiedHit[] = [];

    if (kind === 'all' || kind === 'page' || kind === 'article' || kind === 'destination') {
      let sql = `SELECT * FROM content_items WHERE status = 'published'`;
      const p: unknown[] = [];
      if (kind === 'article' || kind === 'destination') {
        sql += ` AND content_type = ?`;
        p.push(kind);
      }
      if (q) {
        sql += ` AND (LOWER(title) LIKE ? OR LOWER(excerpt) LIKE ? OR LOWER(region) LIKE ? OR LOWER(body_html) LIKE ?)`;
        p.push(like, like, like, like);
      }
      const rows = db.prepare(sql).all(...p) as Array<Record<string, unknown>>;
      for (const r of rows) {
        const mapped = mapPublicContentRow(r);
        hits.push({
          id: mapped.id,
          kind: 'page',
          subType: mapped.category || mapped.contentType,
          title: mapped.title,
          excerpt: mapped.excerpt,
          region: mapped.region || 'Saskatchewan',
          imageUrl: mapped.heroImageUrl,
          imageAlt: mapped.heroImageAlt,
          url: getPublicRouteForContent({ content_type: mapped.contentType, slug: mapped.slug }),
          dateLabel: mapped.publishedAt,
        });
      }
    }

    if (kind === 'all' || kind === 'listing') {
      let sql = `SELECT * FROM business_listings WHERE status = 'published'`;
      const p: unknown[] = [];
      if (zone && VALID_ZONES.has(zone as TravelZoneSlug)) {
        sql += ` AND travel_zone = ?`;
        p.push(zone);
      }
      if (q) {
        sql += ` AND (LOWER(name) LIKE ? OR LOWER(short_description) LIKE ? OR LOWER(community) LIKE ? OR LOWER(amenities_json) LIKE ?)`;
        p.push(like, like, like, like);
      }
      const rows = db.prepare(sql).all(...p) as Array<Record<string, unknown>>;
      for (const r of rows) {
        const mapped = mapPublicListingRow(r);
        hits.push({
          id: mapped.id,
          kind: 'listing',
          subType: mapped.listingType.replace(/-/g, ' '),
          title: mapped.name,
          excerpt: mapped.shortDescription,
          region: mapped.community || mapped.travelZone,
          imageUrl: mapped.primaryImageUrl,
          imageAlt: mapped.primaryImageAlt,
          url: `/listings/${mapped.slug}`,
          dateLabel: mapped.updatedAt,
        });
      }
    }

    if (kind === 'all' || kind === 'event') {
      let sql = `SELECT * FROM event_listings WHERE status = 'published' AND end_date >= ?`;
      const p: unknown[] = [today];
      if (zone && VALID_ZONES.has(zone as TravelZoneSlug)) {
        sql += ` AND travel_zone = ?`;
        p.push(zone);
      }
      if (q) {
        sql += ` AND (LOWER(title) LIKE ? OR LOWER(short_description) LIKE ? OR LOWER(community) LIKE ?)`;
        p.push(like, like, like);
      }
      const rows = db.prepare(sql).all(...p) as Array<Record<string, unknown>>;
      for (const r of rows) {
        const mapped = mapPublicEventRow(r);
        hits.push({
          id: mapped.id,
          kind: 'event',
          subType: mapped.category || 'Event',
          title: mapped.title,
          excerpt: mapped.shortDescription,
          region: mapped.community,
          imageUrl: mapped.primaryImageUrl,
          imageAlt: mapped.primaryImageAlt,
          url: `/events/${mapped.slug}`,
          dateLabel: mapped.startDate,
        });
      }
    }

    if (kind === 'all' || kind === 'offer') {
      let sql = `SELECT * FROM travel_offers WHERE status = 'published' AND valid_until >= ?`;
      const p: unknown[] = [today];
      if (zone && VALID_ZONES.has(zone as TravelZoneSlug)) {
        sql += ` AND travel_zone = ?`;
        p.push(zone);
      }
      if (q) {
        sql += ` AND (LOWER(title) LIKE ? OR LOWER(short_description) LIKE ? OR LOWER(operator_name) LIKE ?)`;
        p.push(like, like, like);
      }
      const rows = db.prepare(sql).all(...p) as Array<Record<string, unknown>>;
      for (const r of rows) {
        const mapped = mapPublicOfferRow(r);
        hits.push({
          id: mapped.id,
          kind: 'offer',
          subType: mapped.offerCategory || 'Travel Offer',
          title: mapped.title,
          excerpt: mapped.shortDescription,
          region: mapped.operatorName || mapped.travelZone,
          imageUrl: mapped.promoImageUrl,
          imageAlt: mapped.promoImageAlt,
          url: `/travel-offers/${mapped.slug}`,
          dateLabel: mapped.validUntil,
        });
      }
    }

    const sortParam = typeof req.query.sort === 'string' ? req.query.sort : 'relevance';
    if (sortParam === 'title_asc') {
      hits.sort((a, b) => a.title.localeCompare(b.title));
    } else if (sortParam === 'title_desc') {
      hits.sort((a, b) => b.title.localeCompare(a.title));
    }

    const total = hits.length;
    const start = (page - 1) * pageSize;
    const items = hits.slice(start, start + pageSize);

    res.json({
      query: q,
      items,
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    });
  });

  app.post('/api/public/contact', createRateLimiter(10, 60_000), (req, res) => {
    const name = sanitizePlainText(req.body?.name, 120);
    const email = sanitizePlainText(req.body?.email, 160).toLowerCase();
    const topic = sanitizePlainText(req.body?.topic, 120) || 'General Travel Information';
    const message = sanitizePlainText(req.body?.message, 2000);

    if (!name || name.length < 2) {
      res.status(400).json({ error: 'Please enter your name.' });
      return;
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (!message || message.length < 10) {
      res.status(400).json({ error: 'Please include a message of at least 10 characters.' });
      return;
    }

    const id = `inq-${crypto.randomUUID()}`;
    db.prepare(`INSERT INTO contact_inquiries (id, name, email, topic, message, created_at) VALUES (?, ?, ?, ?, ?, ?)`).run(
      id,
      name,
      email,
      topic,
      message,
      new Date().toISOString()
    );

    res.status(201).json({
      id,
      message: 'Thank you for contacting Tourism Saskatchewan (isolated demonstration environment). Your inquiry has been saved.',
    });
  });

  // Public lightweight index of published operator listings for existing operator update/deactivation form
  app.get('/api/public/listings-directory-index', (_req, res) => {
    const rows = db
      .prepare(
        `SELECT id, slug, name, listing_type, travel_zone, community, address, phone, email, website_url, short_description
         FROM business_listings WHERE status = 'published' ORDER BY name ASC`
      )
      .all() as Array<Record<string, unknown>>;
    res.json({
      items: rows.map((r) => ({
        id: String(r.id),
        slug: String(r.slug),
        name: String(r.name),
        listingType: String(r.listing_type),
        travelZone: String(r.travel_zone),
        community: String(r.community || ''),
        address: String(r.address || ''),
        phone: String(r.phone || ''),
        email: String(r.email || ''),
        websiteUrl: String(r.website_url || ''),
        shortDescription: String(r.short_description || ''),
      })),
    });
  });

  // Public Operator Portal: Upload photo attachment (strict MIME + magic-byte validation)
  app.post('/api/public/operator-submissions/upload', createRateLimiter(20, 60_000), (req, res) => {
    upload.single('file')(req, res, (err) => {
      if (err) {
        res.status(400).json({ error: err.message || 'Image upload failed.' });
        return;
      }
      const file = req.file;
      if (!file) {
        res.status(400).json({ error: 'No image file received.' });
        return;
      }
      if (!verifyImageMagicBytes(file.path, file.mimetype)) {
        fs.unlinkSync(file.path);
        res.status(400).json({ error: 'Uploaded file must be a valid JPEG, PNG, or WebP image.' });
        return;
      }
      const url = `/uploads/${file.filename}`;
      const originalName = sanitizePlainText(file.originalname, 180) || file.filename;
      res.status(201).json({ url, originalName, mimeType: file.mimetype, sizeBytes: file.size });
    });
  });

  // Public Operator Portal: Submit new listing, update listing, mark business inactive, or submit travel offer
  app.post('/api/public/operator-submissions', createRateLimiter(15, 60_000), (req, res) => {
    const allowedTypes = new Set(['new_listing', 'update_listing', 'deactivate_listing', 'travel_offer']);
    const submissionType = allowedTypes.has(req.body?.submissionType) ? String(req.body.submissionType) : 'new_listing';
    const operatingStatus = req.body?.operatingStatus === 'inactive' || submissionType === 'deactivate_listing' ? 'inactive' : 'active';
    const businessName = sanitizePlainText(req.body?.businessName, 180);
    const contactName = sanitizePlainText(req.body?.contactName, 120);
    const contactEmail = sanitizePlainText(req.body?.contactEmail, 160).toLowerCase();
    const contactPhone = sanitizePlainText(req.body?.contactPhone, 40);
    const websiteUrl = sanitizeSafeUrl(req.body?.websiteUrl);
    const travelZone = VALID_ZONES.has(req.body?.travelZone) ? String(req.body.travelZone) : 'prairie-life-and-city-lights';
    const community = sanitizePlainText(req.body?.community, 120);
    const address = sanitizePlainText(req.body?.address, 220);
    const listingType = VALID_LISTING_TYPES.has(req.body?.listingType) ? String(req.body.listingType) : 'accommodations';
    const targetListingId = req.body?.targetListingId ? sanitizePlainText(req.body.targetListingId, 80) : null;
    let targetListingName = sanitizePlainText(req.body?.targetListingName, 180);
    if (targetListingId) {
      const existingLst = db.prepare('SELECT name FROM business_listings WHERE id = ?').get(targetListingId) as { name: string } | undefined;
      if (existingLst) targetListingName = existingLst.name;
    }

    if (!businessName || businessName.length < 2) {
      res.status(400).json({ error: 'Business / operator name is required.' });
      return;
    }
    if (!contactName || contactName.length < 2) {
      res.status(400).json({ error: 'Contact person name is required.' });
      return;
    }
    if (!contactEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) {
      res.status(400).json({ error: 'Please provide a valid contact email address.' });
      return;
    }

    const rawImages = Array.isArray(req.body?.uploadedImages) ? req.body.uploadedImages.slice(0, 6) : [];
    const uploadedImages: SubmissionUploadedImage[] = rawImages
      .map((img: Record<string, unknown>) => ({
        url: sanitizeSafeImageUrl(img?.url),
        altText: sanitizePlainText(img?.altText, 200) || businessName,
        originalName: sanitizePlainText(img?.originalName, 160) || 'operator-photo.jpg',
      }))
      .filter((img: SubmissionUploadedImage) => Boolean(img.url));

    const id = `sub-${crypto.randomUUID()}`;
    const refNum = Math.floor(1000 + Math.random() * 9000);
    const referenceCode = `TS-SUB-${todayYmd().slice(0, 4)}-${refNum}`;
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO operator_submissions (
        id, reference_code, submission_type, operating_status, source_channel,
        target_listing_id, target_listing_name, business_name, contact_name, contact_email,
        contact_phone, website_url, travel_zone, community, address, listing_type,
        offer_title, offer_category, price_or_savings, valid_from, valid_until,
        short_description, full_details, eligibility, uploaded_images_json,
        status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, 'external_portal', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending_review', ?, ?)
    `).run(
      id,
      referenceCode,
      submissionType,
      operatingStatus,
      targetListingId,
      targetListingName,
      businessName,
      contactName,
      contactEmail,
      contactPhone,
      websiteUrl,
      travelZone,
      community,
      address,
      listingType,
      sanitizePlainText(req.body?.offerTitle, 180),
      sanitizePlainText(req.body?.offerCategory, 80) || 'Stay & Explore',
      sanitizePlainText(req.body?.priceOrSavings, 120),
      isValidYmd(req.body?.validFrom) ? req.body.validFrom : '',
      isValidYmd(req.body?.validUntil) ? req.body.validUntil : '',
      sanitizePlainText(req.body?.shortDescription, 500),
      sanitizePlainText(req.body?.fullDetails, 4000),
      sanitizePlainText(req.body?.eligibility, 400),
      JSON.stringify(uploadedImages),
      now,
      now
    );

    recordAuditLog({
      actorId: null,
      actorName: `${contactName} (External Operator)`,
      actorRole: 'operator',
      action: 'submission.received',
      entityType: 'submission',
      entityId: id,
      details: `Received ${submissionType} (${operatingStatus}) from "${businessName}" [${referenceCode}].`,
    });

    const created = db.prepare('SELECT * FROM operator_submissions WHERE id = ?').get(id) as Record<string, unknown>;
    res.status(201).json({ item: mapOperatorSubmissionRow(created) });
  });

  app.post('/api/public/newsletter', createRateLimiter(10, 60_000), (req, res) => {
    const email = sanitizePlainText(req.body?.email, 160).toLowerCase();
    const firstName = sanitizePlainText(req.body?.firstName, 80);
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    db.prepare(
      `INSERT OR IGNORE INTO newsletter_subscriptions (id, email, first_name, created_at) VALUES (?, ?, ?, ?)`
    ).run(`sub-${crypto.randomUUID()}`, email, firstName, new Date().toISOString());

    res.status(201).json({
      message: 'Subscribed in the demonstration database. No external marketing emails will be sent from this prototype.',
    });
  });

  // ---------------------------------------------------------------------------
  // AUTHENTICATION API
  // ---------------------------------------------------------------------------
  app.get('/api/auth/status', (_req, res) => {
    res.json({
      initialized: hasAnyUsers(),
      envConfigured: Boolean(process.env.CMS_ADMIN_EMAIL && process.env.CMS_ADMIN_PASSWORD),
      roleCapabilities: ROLE_CAPABILITIES,
    });
  });

  app.post('/api/auth/bootstrap', createRateLimiter(10, 60_000), (req, res) => {
    if (hasAnyUsers()) {
      res.status(403).json({ error: 'CMS workspace is already initialized. Please sign in.' });
      return;
    }
    const name = sanitizePlainText(req.body?.name, 120);
    const email = sanitizePlainText(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!name || name.length < 2) {
      res.status(400).json({ error: 'Please enter an administrator display name.' });
      return;
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (password.length < 10) {
      res.status(400).json({ error: 'Password must be at least 10 characters long.' });
      return;
    }

    const userId = `usr-${crypto.randomUUID()}`;
    const { hash, salt } = hashPassword(password);
    const now = new Date().toISOString();

    try {
      db.transaction(() => {
        if (hasAnyUsers()) throw new Error('ALREADY_INITIALIZED');
        db.prepare(
          `INSERT INTO users (id, email, name, role, password_hash, password_salt, created_at) VALUES (?, ?, ?, 'administrator', ?, ?, ?)`
        ).run(userId, email, name, hash, salt, now);
      })();
    } catch (err) {
      if ((err as Error).message === 'ALREADY_INITIALIZED') {
        res.status(403).json({ error: 'CMS workspace is already initialized.' });
        return;
      }
      res.status(500).json({ error: 'Unable to initialize administrator account.' });
      return;
    }

    const session = createSession(userId);
    const userRow = db
      .prepare('SELECT id, email, name, role, created_at FROM users WHERE id = ?')
      .get(userId) as Record<string, unknown>;

    recordAuditLog({
      actorId: userId,
      actorName: name,
      actorRole: 'administrator',
      action: 'auth.bootstrap_admin',
      entityType: 'user',
      entityId: userId,
      details: `Initialized initial CMS Administrator account (${email}).`,
    });

    res.status(201).json({ token: session.token, expiresAt: session.expiresAt, user: mapUserRow(userRow) });
  });

  app.post('/api/auth/login', createRateLimiter(20, 60_000), (req, res) => {
    const email = sanitizePlainText(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const row = db
      .prepare('SELECT id, email, name, role, password_hash, password_salt, created_at FROM users WHERE email = ?')
      .get(email) as (Record<string, unknown> & { password_hash: string; password_salt: string }) | undefined;

    if (!row || !verifyPassword(password, row.password_hash, row.password_salt)) {
      recordAuditLog({
        actorId: null,
        actorName: email || 'unknown',
        actorRole: 'anonymous',
        action: 'auth.login_failed',
        entityType: 'session',
        entityId: email || 'unknown',
        details: 'Rejected sign-in attempt with invalid credentials.',
      });
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const user = mapUserRow(row);
    const session = createSession(user.id);
    recordAuditLog({
      actorId: user.id,
      actorName: user.name,
      actorRole: user.role,
      action: 'auth.login',
      entityType: 'session',
      entityId: user.id,
      details: `Signed in as ${user.role}.`,
    });
    res.json({ token: session.token, expiresAt: session.expiresAt, user });
  });

  app.post('/api/auth/logout', requireAuth, (req: AuthenticatedRequest, res) => {
    if (req.sessionTokenHash) revokeSession(req.sessionTokenHash);
    if (req.user) {
      recordAuditLog({
        actorId: req.user.id,
        actorName: req.user.name,
        actorRole: req.user.role,
        action: 'auth.logout',
        entityType: 'session',
        entityId: req.user.id,
        details: 'Signed out and revoked session token.',
      });
    }
    res.json({ ok: true });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json({ user: req.user, roleCapabilities: ROLE_CAPABILITIES });
  });

  // ---------------------------------------------------------------------------
  // PROTECTED CMS DASHBOARD (Aggregates Pages, Listings, Events & Offers)
  // ---------------------------------------------------------------------------
  app.get('/api/admin/dashboard', requireAuth, (_req, res) => {
    runScheduledPublisher();
    const sumQuery = (tbl: string) =>
      db
        .prepare(`
          SELECT
            COUNT(*) as total,
            SUM(CASE WHEN status = 'draft' THEN 1 ELSE 0 END) as draft_c,
            SUM(CASE WHEN status = 'in_review' THEN 1 ELSE 0 END) as review_c,
            SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) as approved_c,
            SUM(CASE WHEN status = 'scheduled' THEN 1 ELSE 0 END) as sched_c,
            SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END) as pub_c,
            SUM(CASE WHEN status = 'archived' THEN 1 ELSE 0 END) as arch_c
          FROM ${tbl}
        `)
        .get() as Record<string, number>;

    const c = sumQuery('content_items');
    const l = sumQuery('business_listings');
    const e = sumQuery('event_listings');
    const o = sumQuery('travel_offers');

    const incompleteListings = (
      db
        .prepare(`
          SELECT COUNT(*) as c FROM business_listings
          WHERE address = '' OR phone = '' OR primary_image_alt = '' OR short_description = ''
        `)
        .get() as { c: number }
    ).c;

    const mediaCount = (db.prepare('SELECT COUNT(*) as c FROM media_assets').get() as { c: number }).c;

    const recentChanges = db
      .prepare(`
        SELECT id, 'content' as entity_type, title, slug, content_type as sub_type, status, updated_at, updated_by_name FROM content_items
        UNION ALL
        SELECT id, 'listing' as entity_type, name as title, slug, listing_type as sub_type, status, updated_at, updated_by_name FROM business_listings
        UNION ALL
        SELECT id, 'event' as entity_type, title, slug, category as sub_type, status, updated_at, updated_by_name FROM event_listings
        UNION ALL
        SELECT id, 'offer' as entity_type, title, slug, offer_category as sub_type, status, updated_at, updated_by_name FROM travel_offers
        ORDER BY updated_at DESC
        LIMIT 10
      `)
      .all() as Array<Record<string, unknown>>;

    const recentAudit = db
      .prepare(`SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 10`)
      .all() as Array<Record<string, unknown>>;

    res.json({
      totalItems: (c.total || 0) + (l.total || 0) + (e.total || 0) + (o.total || 0),
      draftCount: (c.draft_c || 0) + (l.draft_c || 0) + (e.draft_c || 0) + (o.draft_c || 0),
      inReviewCount: (c.review_c || 0) + (l.review_c || 0) + (e.review_c || 0) + (o.review_c || 0),
      approvedCount: (c.approved_c || 0) + (l.approved_c || 0) + (e.approved_c || 0) + (o.approved_c || 0),
      scheduledCount: (c.sched_c || 0) + (l.sched_c || 0) + (e.sched_c || 0) + (o.sched_c || 0),
      publishedCount: (c.pub_c || 0) + (l.pub_c || 0) + (e.pub_c || 0) + (o.pub_c || 0),
      archivedCount: (c.arch_c || 0) + (l.arch_c || 0) + (e.arch_c || 0) + (o.arch_c || 0),
      mediaCount,
      listingsTotal: l.total || 0,
      listingsPublished: l.pub_c || 0,
      listingsIncomplete: incompleteListings,
      eventsTotal: e.total || 0,
      eventsPublished: e.pub_c || 0,
      offersTotal: o.total || 0,
      offersPublished: o.pub_c || 0,
      recentChanges: recentChanges.map((r) => ({
        id: String(r.id),
        entityType: r.entity_type as 'content' | 'listing' | 'event' | 'offer',
        title: String(r.title),
        slug: String(r.slug),
        subType: String(r.sub_type),
        status: r.status as ContentStatus,
        updatedAt: String(r.updated_at),
        updatedByName: String(r.updated_by_name),
      })),
      recentAudit: recentAudit.map(mapAuditRow),
    });
  });

  // ---------------------------------------------------------------------------
  // PROTECTED CMS: PAGES & ARTICLES API
  // ---------------------------------------------------------------------------
  app.get('/api/admin/pages', requireAuth, (req, res) => {
    runScheduledPublisher();
    const statusFilter = typeof req.query.status === 'string' ? req.query.status : '';
    const typeFilter = typeof req.query.type === 'string' ? req.query.type : '';
    const search = sanitizePlainText(req.query.q, 100).toLowerCase();

    let sql = 'SELECT * FROM content_items WHERE 1=1';
    const params: unknown[] = [];
    if (statusFilter && statusFilter !== 'all') {
      sql += ' AND status = ?';
      params.push(statusFilter);
    }
    if (typeFilter && typeFilter !== 'all') {
      sql += ' AND content_type = ?';
      params.push(typeFilter);
    }
    if (search) {
      sql += ' AND (LOWER(title) LIKE ? OR LOWER(slug) LIKE ? OR LOWER(region) LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    sql += ' ORDER BY updated_at DESC';
    const rows = db.prepare(sql).all(...params) as Array<Record<string, unknown>>;
    res.json({ items: rows.map(mapContentRow) });
  });

  app.get('/api/admin/pages/:id', requireAuth, (req, res) => {
    const row = db.prepare('SELECT * FROM content_items WHERE id = ?').get(req.params.id) as
      | Record<string, unknown>
      | undefined;
    if (!row) {
      res.status(404).json({ error: 'Content record not found.' });
      return;
    }
    res.json({ item: mapContentRow(row) });
  });

  app.get('/api/admin/pages/:id/preview', requireAuth, (req, res) => {
    const row = db.prepare('SELECT * FROM content_items WHERE id = ?').get(req.params.id) as
      | Record<string, unknown>
      | undefined;
    if (!row) {
      res.status(404).json({ error: 'Preview record not found.' });
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    res.json({ item: mapContentRow(row) });
  });

  app.post('/api/admin/pages', requireAuth, requireRoles('administrator', 'editor', 'author'), (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const title = sanitizePlainText(req.body?.title, 180);
    const slug = sanitizeSlug(req.body?.slug || title);
    const contentType = VALID_CONTENT_TYPES.has(req.body?.contentType) ? (req.body.contentType as ContentType) : 'page';

    if (!title || title.length < 3 || !slug) {
      res.status(400).json({ error: 'Title (min 3 chars) and valid URL slug are required.' });
      return;
    }
    if (db.prepare('SELECT id FROM content_items WHERE slug = ?').get(slug)) {
      res.status(409).json({ error: `Slug "${slug}" is already in use.` });
      return;
    }

    const id = `cnt-${crypto.randomUUID()}`;
    const region = sanitizePlainText(req.body?.region, 120);
    const category = sanitizePlainText(req.body?.category, 120);
    const excerpt = sanitizePlainText(req.body?.excerpt, 500);
    const bodyHtml = sanitizeRichHtml(req.body?.bodyHtml || '<p></p>');
    const heroImageUrl = sanitizeSafeImageUrl(req.body?.heroImageUrl);
    const heroImageAlt = sanitizePlainText(req.body?.heroImageAlt, 240);
    const sectionsJson = JSON.stringify(sanitizeSections(req.body?.sections));
    const seoTitle = sanitizePlainText(req.body?.seoTitle, 160) || `${title} | Tourism Saskatchewan`;
    const seoDescription = sanitizePlainText(req.body?.seoDescription, 240) || excerpt;
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO content_items (
        id, slug, title, content_type, region, category, excerpt, body_html,
        hero_image_url, hero_image_alt, sections_json, seo_title, seo_description,
        status, author_id, author_name, updated_by, updated_by_name, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?, ?, ?, ?, ?)
    `).run(id, slug, title, contentType, region, category, excerpt, bodyHtml, heroImageUrl, heroImageAlt, sectionsJson, seoTitle, seoDescription, user.id, user.name, user.id, user.name, now, now);

    createRevisionSnapshot({
      contentId: id,
      title,
      slug,
      excerpt,
      bodyHtml,
      heroImageUrl,
      heroImageAlt,
      sectionsJson,
      seoTitle,
      seoDescription,
      statusAtSave: 'draft',
      changeSummary: 'Created initial draft',
      createdBy: user.id,
      createdByName: user.name,
    });
    recordAuditLog({
      actorId: user.id,
      actorName: user.name,
      actorRole: user.role,
      action: 'content.created',
      entityType: 'content',
      entityId: id,
      details: `Created draft "${title}" (slug: ${slug}).`,
    });

    const created = db.prepare('SELECT * FROM content_items WHERE id = ?').get(id) as Record<string, unknown>;
    res.status(201).json({ item: mapContentRow(created) });
  });

  app.put('/api/admin/pages/:id', requireAuth, requireRoles('administrator', 'editor', 'author'), (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const existing = db.prepare('SELECT * FROM content_items WHERE id = ?').get(req.params.id) as Record<string, unknown> | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Content item not found.' });
      return;
    }
    if (user.role === 'author' && (String(existing.author_id) !== user.id || String(existing.status) !== 'draft')) {
      res.status(403).json({ error: 'Authors can only edit their own items while in Draft status.' });
      return;
    }

    const title = sanitizePlainText(req.body?.title ?? existing.title, 180);
    const slug = sanitizeSlug(req.body?.slug ?? existing.slug);
    const contentType = VALID_CONTENT_TYPES.has(req.body?.contentType) ? (req.body.contentType as ContentType) : (existing.content_type as ContentType);
    if (!title || title.length < 3 || !slug) {
      res.status(400).json({ error: 'Title and valid slug are required.' });
      return;
    }
    if (db.prepare('SELECT id FROM content_items WHERE slug = ? AND id != ?').get(slug, req.params.id)) {
      res.status(409).json({ error: `Slug "${slug}" is already assigned to another page.` });
      return;
    }

    const region = sanitizePlainText(req.body?.region ?? existing.region, 120);
    const category = sanitizePlainText(req.body?.category ?? existing.category, 120);
    const excerpt = sanitizePlainText(req.body?.excerpt ?? existing.excerpt, 500);
    const bodyHtml = sanitizeRichHtml(req.body?.bodyHtml ?? existing.body_html);
    const heroImageUrl = sanitizeSafeImageUrl(req.body?.heroImageUrl ?? existing.hero_image_url);
    const heroImageAlt = sanitizePlainText(req.body?.heroImageAlt ?? existing.hero_image_alt, 240);
    const sectionsJson = JSON.stringify(
      sanitizeSections(req.body?.sections !== undefined ? req.body.sections : JSON.parse(String(existing.sections_json || '[]')))
    );
    const seoTitle = sanitizePlainText(req.body?.seoTitle ?? existing.seo_title, 160);
    const seoDescription = sanitizePlainText(req.body?.seoDescription ?? existing.seo_description, 240);
    const changeSummary = sanitizePlainText(req.body?.changeSummary, 200) || 'Saved content edits';
    const now = new Date().toISOString();

    db.prepare(`
      UPDATE content_items
      SET slug = ?, title = ?, content_type = ?, region = ?, category = ?,
          excerpt = ?, body_html = ?, hero_image_url = ?, hero_image_alt = ?,
          sections_json = ?, seo_title = ?, seo_description = ?,
          updated_by = ?, updated_by_name = ?, updated_at = ?
      WHERE id = ?
    `).run(slug, title, contentType, region, category, excerpt, bodyHtml, heroImageUrl, heroImageAlt, sectionsJson, seoTitle, seoDescription, user.id, user.name, now, req.params.id);

    const versionNumber = createRevisionSnapshot({
      contentId: req.params.id,
      title,
      slug,
      excerpt,
      bodyHtml,
      heroImageUrl,
      heroImageAlt,
      sectionsJson,
      seoTitle,
      seoDescription,
      statusAtSave: String(existing.status),
      changeSummary,
      createdBy: user.id,
      createdByName: user.name,
    });
    recordAuditLog({
      actorId: user.id,
      actorName: user.name,
      actorRole: user.role,
      action: 'content.updated',
      entityType: 'content',
      entityId: req.params.id,
      details: `Saved revision v${versionNumber} of "${title}".`,
    });

    const updated = db.prepare('SELECT * FROM content_items WHERE id = ?').get(req.params.id) as Record<string, unknown>;
    res.json({ item: mapContentRow(updated), versionNumber });
  });

  app.post('/api/admin/pages/:id/duplicate', requireAuth, requireRoles('administrator', 'editor'), (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const source = db.prepare('SELECT * FROM content_items WHERE id = ?').get(req.params.id) as Record<string, unknown> | undefined;
    if (!source) {
      res.status(404).json({ error: 'Source content item not found.' });
      return;
    }
    const newId = `cnt-${crypto.randomUUID()}`;
    const newSlug = sanitizeSlug(`${source.slug}-copy-${crypto.randomBytes(3).toString('hex')}`);
    const newTitle = `${String(source.title)} (Copy)`;
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO content_items (
        id, slug, title, content_type, region, category, excerpt, body_html,
        hero_image_url, hero_image_alt, sections_json, seo_title, seo_description,
        status, author_id, author_name, updated_by, updated_by_name, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?, ?, ?, ?, ?)
    `).run(newId, newSlug, newTitle, source.content_type, source.region, source.category, source.excerpt, source.body_html, source.hero_image_url, source.hero_image_alt, source.sections_json, source.seo_title, source.seo_description, user.id, user.name, user.id, user.name, now, now);

    recordAuditLog({
      actorId: user.id,
      actorName: user.name,
      actorRole: user.role,
      action: 'content.duplicated',
      entityType: 'content',
      entityId: newId,
      details: `Duplicated "${source.title}" into "${newTitle}".`,
    });
    const created = db.prepare('SELECT * FROM content_items WHERE id = ?').get(newId) as Record<string, unknown>;
    res.status(201).json({ item: mapContentRow(created) });
  });

  app.post('/api/admin/pages/:id/workflow', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const row = db.prepare('SELECT * FROM content_items WHERE id = ?').get(req.params.id) as Record<string, unknown> | undefined;
    if (!row) {
      res.status(404).json({ error: 'Content item not found.' });
      return;
    }
    const result = computeWorkflowTransition({
      userRole: user.role,
      userName: user.name,
      userId: user.id,
      authorId: String(row.author_id),
      currentStatus: String(row.status) as ContentStatus,
      publishedAt: row.published_at ? String(row.published_at) : null,
      scheduledPublishAt: row.scheduled_publish_at ? String(row.scheduled_publish_at) : null,
      reviewNote: row.review_note ? String(row.review_note) : null,
      action: sanitizePlainText(req.body?.action, 40),
      note: sanitizePlainText(req.body?.note, 400),
      scheduledInput: typeof req.body?.scheduledPublishAt === 'string' ? req.body.scheduledPublishAt.trim() : '',
    });
    if (!result.ok) {
      res.status(result.httpStatus).json({ error: result.error });
      return;
    }
    const now = new Date().toISOString();
    db.prepare(`
      UPDATE content_items SET status = ?, review_note = ?, published_at = ?, scheduled_publish_at = ?, updated_by = ?, updated_by_name = ?, updated_at = ?
      WHERE id = ?
    `).run(result.nextStatus, result.nextReviewNote, result.nextPublishedAt, result.nextScheduledAt, user.id, user.name, now, req.params.id);

    recordAuditLog({
      actorId: user.id,
      actorName: user.name,
      actorRole: user.role,
      action: `workflow.${sanitizePlainText(req.body?.action, 40)}`,
      entityType: 'content',
      entityId: req.params.id,
      details: `Content "${row.title}" transitioned ${row.status} -> ${result.nextStatus}.`,
    });
    const updated = db.prepare('SELECT * FROM content_items WHERE id = ?').get(req.params.id) as Record<string, unknown>;
    res.json({ item: mapContentRow(updated) });
  });

  app.get('/api/admin/pages/:id/revisions', requireAuth, (req, res) => {
    const rows = db.prepare('SELECT * FROM content_revisions WHERE content_id = ? ORDER BY version_number DESC').all(req.params.id) as Array<Record<string, unknown>>;
    res.json({ revisions: rows.map(mapRevisionRow) });
  });

  app.post('/api/admin/pages/:id/restore/:revId', requireAuth, requireRoles('administrator', 'editor'), (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const rev = db.prepare('SELECT * FROM content_revisions WHERE id = ? AND content_id = ?').get(req.params.revId, req.params.id) as Record<string, unknown> | undefined;
    if (!rev) {
      res.status(404).json({ error: 'Revision snapshot not found.' });
      return;
    }
    const now = new Date().toISOString();
    db.prepare(`
      UPDATE content_items
      SET title = ?, excerpt = ?, body_html = ?, hero_image_url = ?, hero_image_alt = ?,
          sections_json = ?, seo_title = ?, seo_description = ?, updated_by = ?, updated_by_name = ?, updated_at = ?
      WHERE id = ?
    `).run(rev.title, rev.excerpt, rev.body_html, rev.hero_image_url, rev.hero_image_alt, rev.sections_json, rev.seo_title, rev.seo_description, user.id, user.name, now, req.params.id);

    const newVersion = createRevisionSnapshot({
      contentId: req.params.id,
      title: String(rev.title),
      slug: String(rev.slug),
      excerpt: String(rev.excerpt || ''),
      bodyHtml: String(rev.body_html || ''),
      heroImageUrl: String(rev.hero_image_url || ''),
      heroImageAlt: String(rev.hero_image_alt || ''),
      sectionsJson: String(rev.sections_json || '[]'),
      seoTitle: String(rev.seo_title || ''),
      seoDescription: String(rev.seo_description || ''),
      statusAtSave: String(rev.status_at_save),
      changeSummary: `Restored from revision v${rev.version_number}`,
      createdBy: user.id,
      createdByName: user.name,
    });
    recordAuditLog({
      actorId: user.id,
      actorName: user.name,
      actorRole: user.role,
      action: 'revision.restored',
      entityType: 'content',
      entityId: req.params.id,
      details: `Restored content revision v${rev.version_number} as v${newVersion}.`,
    });
    const updated = db.prepare('SELECT * FROM content_items WHERE id = ?').get(req.params.id) as Record<string, unknown>;
    res.json({ item: mapContentRow(updated), restoredVersion: Number(rev.version_number), newVersion });
  });

  // ---------------------------------------------------------------------------
  // PROTECTED CMS: BUSINESS & TOURISM OPERATOR LISTINGS API
  // ---------------------------------------------------------------------------
  app.get('/api/admin/listings', requireAuth, (req, res) => {
    runScheduledPublisher();
    const status = typeof req.query.status === 'string' ? req.query.status : '';
    const type = typeof req.query.type === 'string' ? req.query.type : '';
    const zone = typeof req.query.zone === 'string' ? req.query.zone : '';
    const incompleteOnly = req.query.incomplete === 'true';
    const q = sanitizePlainText(req.query.q, 100).toLowerCase();

    let sql = 'SELECT * FROM business_listings WHERE 1=1';
    const params: unknown[] = [];

    if (status && status !== 'all') {
      sql += ' AND status = ?';
      params.push(status);
    }
    if (type && type !== 'all' && VALID_LISTING_TYPES.has(type as ListingCategory)) {
      sql += ' AND listing_type = ?';
      params.push(type);
    }
    if (zone && zone !== 'all' && VALID_ZONES.has(zone as TravelZoneSlug)) {
      sql += ' AND travel_zone = ?';
      params.push(zone);
    }
    if (incompleteOnly) {
      sql += ` AND (address = '' OR phone = '' OR primary_image_alt = '' OR short_description = '')`;
    }
    if (q) {
      const like = `%${q}%`;
      sql += ' AND (LOWER(name) LIKE ? OR LOWER(slug) LIKE ? OR LOWER(community) LIKE ?)';
      params.push(like, like, like);
    }
    sql += ' ORDER BY updated_at DESC';

    const rows = db.prepare(sql).all(...params) as Array<Record<string, unknown>>;
    res.json({ items: rows.map(mapListingRow) });
  });

  app.get('/api/admin/listings/:id', requireAuth, (req, res) => {
    const row = db.prepare('SELECT * FROM business_listings WHERE id = ?').get(req.params.id) as Record<string, unknown> | undefined;
    if (!row) {
      res.status(404).json({ error: 'Business listing not found.' });
      return;
    }
    res.json({ item: mapListingRow(row) });
  });

  app.get('/api/admin/listings/:id/preview', requireAuth, (req, res) => {
    const row = db.prepare('SELECT * FROM business_listings WHERE id = ?').get(req.params.id) as Record<string, unknown> | undefined;
    if (!row) {
      res.status(404).json({ error: 'Listing preview not found.' });
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    res.json({ item: mapListingRow(row) });
  });

  app.post('/api/admin/listings', requireAuth, requireRoles('administrator', 'editor', 'author'), (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const name = sanitizePlainText(req.body?.name, 180);
    const slug = sanitizeSlug(req.body?.slug || name);
    const listingType = VALID_LISTING_TYPES.has(req.body?.listingType) ? (req.body.listingType as ListingCategory) : null;
    const travelZone = VALID_ZONES.has(req.body?.travelZone) ? (req.body.travelZone as TravelZoneSlug) : null;

    if (!name || name.length < 3 || !slug) {
      res.status(400).json({ error: 'Business name (min 3 chars) and valid URL slug are required.' });
      return;
    }
    if (!listingType || !travelZone) {
      res.status(400).json({ error: 'Valid Experience Provider category and Travel Zone are required.' });
      return;
    }
    if (db.prepare('SELECT id FROM business_listings WHERE slug = ?').get(slug)) {
      res.status(409).json({ error: `Listing slug "${slug}" is already in use.` });
      return;
    }

    const id = `lst-${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    const lat = req.body?.latitude !== '' && req.body?.latitude !== null && req.body?.latitude !== undefined ? Number(req.body.latitude) : null;
    const lng = req.body?.longitude !== '' && req.body?.longitude !== null && req.body?.longitude !== undefined ? Number(req.body.longitude) : null;

    db.prepare(`
      INSERT INTO business_listings (
        id, slug, name, listing_type, subcategories_json, travel_zone, community,
        short_description, full_description_html, primary_image_url, primary_image_alt,
        gallery_json, address, postal_code, latitude, longitude, phone, email,
        website_url, social_links_json, seasonal_availability, opening_hours,
        amenities_json, activities_json, accessibility_info, seo_title, seo_description,
        status, author_id, author_name, updated_by, updated_by_name, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      slug,
      name,
      listingType,
      JSON.stringify(sanitizeStringArray(req.body?.subcategories)),
      travelZone,
      sanitizePlainText(req.body?.community, 100),
      sanitizePlainText(req.body?.shortDescription, 500),
      sanitizeRichHtml(req.body?.fullDescriptionHtml || '<p></p>'),
      sanitizeSafeImageUrl(req.body?.primaryImageUrl),
      sanitizePlainText(req.body?.primaryImageAlt, 240),
      JSON.stringify(sanitizeGallery(req.body?.gallery)),
      sanitizePlainText(req.body?.address, 200),
      sanitizePlainText(req.body?.postalCode, 20),
      Number.isFinite(lat) ? lat : null,
      Number.isFinite(lng) ? lng : null,
      sanitizePlainText(req.body?.phone, 40),
      sanitizePlainText(req.body?.email, 160).toLowerCase(),
      sanitizeSafeUrl(req.body?.websiteUrl),
      JSON.stringify(sanitizeSocialLinks(req.body?.socialLinks)),
      sanitizePlainText(req.body?.seasonalAvailability, 140),
      sanitizePlainText(req.body?.openingHours, 200),
      JSON.stringify(sanitizeStringArray(req.body?.amenities)),
      JSON.stringify(sanitizeStringArray(req.body?.activities)),
      sanitizePlainText(req.body?.accessibilityInfo, 600),
      sanitizePlainText(req.body?.seoTitle, 160) || `${name} | Tourism Saskatchewan`,
      sanitizePlainText(req.body?.seoDescription, 240) || sanitizePlainText(req.body?.shortDescription, 240),
      user.id,
      user.name,
      user.id,
      user.name,
      now,
      now
    );

    const createdRow = db.prepare('SELECT * FROM business_listings WHERE id = ?').get(id) as Record<string, unknown>;
    const created = mapListingRow(createdRow);

    createListingRevisionSnapshot({
      listingId: id,
      name: created.name,
      slug: created.slug,
      snapshot: created,
      statusAtSave: 'draft',
      changeSummary: 'Created draft business listing',
      createdBy: user.id,
      createdByName: user.name,
    });
    recordAuditLog({
      actorId: user.id,
      actorName: user.name,
      actorRole: user.role,
      action: 'listing.created',
      entityType: 'listing',
      entityId: id,
      details: `Created draft ${listingType} listing "${name}" in ${travelZone}.`,
    });

    res.status(201).json({ item: created });
  });

  app.put('/api/admin/listings/:id', requireAuth, requireRoles('administrator', 'editor', 'author'), (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const existingRow = db.prepare('SELECT * FROM business_listings WHERE id = ?').get(req.params.id) as Record<string, unknown> | undefined;
    if (!existingRow) {
      res.status(404).json({ error: 'Business listing not found.' });
      return;
    }
    if (user.role === 'author' && (String(existingRow.author_id) !== user.id || String(existingRow.status) !== 'draft')) {
      res.status(403).json({ error: 'Authors can only modify their own listings while in Draft status.' });
      return;
    }

    const name = sanitizePlainText(req.body?.name ?? existingRow.name, 180);
    const slug = sanitizeSlug(req.body?.slug ?? existingRow.slug);
    const listingType = VALID_LISTING_TYPES.has(req.body?.listingType)
      ? (req.body.listingType as ListingCategory)
      : (existingRow.listing_type as ListingCategory);
    const travelZone = VALID_ZONES.has(req.body?.travelZone)
      ? (req.body.travelZone as TravelZoneSlug)
      : (existingRow.travel_zone as TravelZoneSlug);

    if (!name || name.length < 3 || !slug) {
      res.status(400).json({ error: 'Business name and valid slug are required.' });
      return;
    }
    if (db.prepare('SELECT id FROM business_listings WHERE slug = ? AND id != ?').get(slug, req.params.id)) {
      res.status(409).json({ error: `Listing slug "${slug}" is already used by another operator.` });
      return;
    }

    const lat = req.body?.latitude !== '' && req.body?.latitude !== null && req.body?.latitude !== undefined ? Number(req.body.latitude) : null;
    const lng = req.body?.longitude !== '' && req.body?.longitude !== null && req.body?.longitude !== undefined ? Number(req.body.longitude) : null;
    const changeSummary = sanitizePlainText(req.body?.changeSummary, 200) || 'Updated business listing';
    const now = new Date().toISOString();

    db.prepare(`
      UPDATE business_listings
      SET slug = ?, name = ?, listing_type = ?, subcategories_json = ?, travel_zone = ?,
          community = ?, short_description = ?, full_description_html = ?,
          primary_image_url = ?, primary_image_alt = ?, gallery_json = ?,
          address = ?, postal_code = ?, latitude = ?, longitude = ?,
          phone = ?, email = ?, website_url = ?, social_links_json = ?,
          seasonal_availability = ?, opening_hours = ?, amenities_json = ?,
          activities_json = ?, accessibility_info = ?, seo_title = ?, seo_description = ?,
          updated_by = ?, updated_by_name = ?, updated_at = ?
      WHERE id = ?
    `).run(
      slug,
      name,
      listingType,
      JSON.stringify(sanitizeStringArray(req.body?.subcategories)),
      travelZone,
      sanitizePlainText(req.body?.community, 100),
      sanitizePlainText(req.body?.shortDescription, 500),
      sanitizeRichHtml(req.body?.fullDescriptionHtml),
      sanitizeSafeImageUrl(req.body?.primaryImageUrl),
      sanitizePlainText(req.body?.primaryImageAlt, 240),
      JSON.stringify(sanitizeGallery(req.body?.gallery)),
      sanitizePlainText(req.body?.address, 200),
      sanitizePlainText(req.body?.postalCode, 20),
      Number.isFinite(lat) ? lat : null,
      Number.isFinite(lng) ? lng : null,
      sanitizePlainText(req.body?.phone, 40),
      sanitizePlainText(req.body?.email, 160).toLowerCase(),
      sanitizeSafeUrl(req.body?.websiteUrl),
      JSON.stringify(sanitizeSocialLinks(req.body?.socialLinks)),
      sanitizePlainText(req.body?.seasonalAvailability, 140),
      sanitizePlainText(req.body?.openingHours, 200),
      JSON.stringify(sanitizeStringArray(req.body?.amenities)),
      JSON.stringify(sanitizeStringArray(req.body?.activities)),
      sanitizePlainText(req.body?.accessibilityInfo, 600),
      sanitizePlainText(req.body?.seoTitle, 160),
      sanitizePlainText(req.body?.seoDescription, 240),
      user.id,
      user.name,
      now,
      req.params.id
    );

    const updatedRow = db.prepare('SELECT * FROM business_listings WHERE id = ?').get(req.params.id) as Record<string, unknown>;
    const updated = mapListingRow(updatedRow);
    const versionNumber = createListingRevisionSnapshot({
      listingId: updated.id,
      name: updated.name,
      slug: updated.slug,
      snapshot: updated,
      statusAtSave: updated.status,
      changeSummary,
      createdBy: user.id,
      createdByName: user.name,
    });
    recordAuditLog({
      actorId: user.id,
      actorName: user.name,
      actorRole: user.role,
      action: 'listing.updated',
      entityType: 'listing',
      entityId: updated.id,
      details: `Updated listing "${updated.name}" (revision v${versionNumber}).`,
    });

    res.json({ item: updated, versionNumber });
  });

  app.post('/api/admin/listings/:id/workflow', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const row = db.prepare('SELECT * FROM business_listings WHERE id = ?').get(req.params.id) as Record<string, unknown> | undefined;
    if (!row) {
      res.status(404).json({ error: 'Business listing not found.' });
      return;
    }
    const result = computeWorkflowTransition({
      userRole: user.role,
      userName: user.name,
      userId: user.id,
      authorId: String(row.author_id),
      currentStatus: String(row.status) as ContentStatus,
      publishedAt: row.published_at ? String(row.published_at) : null,
      scheduledPublishAt: row.scheduled_publish_at ? String(row.scheduled_publish_at) : null,
      reviewNote: row.review_note ? String(row.review_note) : null,
      action: sanitizePlainText(req.body?.action, 40),
      note: sanitizePlainText(req.body?.note, 400),
      scheduledInput: typeof req.body?.scheduledPublishAt === 'string' ? req.body.scheduledPublishAt.trim() : '',
    });
    if (!result.ok) {
      res.status(result.httpStatus).json({ error: result.error });
      return;
    }
    const now = new Date().toISOString();
    db.prepare(`
      UPDATE business_listings
      SET status = ?, review_note = ?, published_at = ?, scheduled_publish_at = ?, updated_by = ?, updated_by_name = ?, updated_at = ?
      WHERE id = ?
    `).run(result.nextStatus, result.nextReviewNote, result.nextPublishedAt, result.nextScheduledAt, user.id, user.name, now, req.params.id);

    recordAuditLog({
      actorId: user.id,
      actorName: user.name,
      actorRole: user.role,
      action: `listing.workflow.${sanitizePlainText(req.body?.action, 40)}`,
      entityType: 'listing',
      entityId: req.params.id,
      details: `Listing "${row.name}" transitioned ${row.status} -> ${result.nextStatus}.`,
    });
    const updated = db.prepare('SELECT * FROM business_listings WHERE id = ?').get(req.params.id) as Record<string, unknown>;
    res.json({ item: mapListingRow(updated) });
  });

  app.get('/api/admin/listings/:id/revisions', requireAuth, (req, res) => {
    const rows = db
      .prepare('SELECT * FROM listing_revisions WHERE listing_id = ? ORDER BY version_number DESC')
      .all(req.params.id) as Array<Record<string, unknown>>;
    res.json({ revisions: rows.map(mapListingRevisionRow) });
  });

  app.post('/api/admin/listings/:id/restore/:revId', requireAuth, requireRoles('administrator', 'editor'), (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const rev = db
      .prepare('SELECT * FROM listing_revisions WHERE id = ? AND listing_id = ?')
      .get(req.params.revId, req.params.id) as Record<string, unknown> | undefined;
    if (!rev) {
      res.status(404).json({ error: 'Listing revision not found.' });
      return;
    }
    const snap = JSON.parse(String(rev.snapshot_json || '{}')) as Record<string, unknown>;
    const now = new Date().toISOString();

    db.prepare(`
      UPDATE business_listings
      SET name = ?, short_description = ?, full_description_html = ?,
          primary_image_url = ?, primary_image_alt = ?, address = ?, phone = ?, email = ?,
          website_url = ?, seasonal_availability = ?, opening_hours = ?,
          accessibility_info = ?, seo_title = ?, seo_description = ?,
          updated_by = ?, updated_by_name = ?, updated_at = ?
      WHERE id = ?
    `).run(
      sanitizePlainText(snap.name || rev.name, 180),
      sanitizePlainText(snap.shortDescription, 500),
      sanitizeRichHtml(snap.fullDescriptionHtml),
      sanitizeSafeImageUrl(snap.primaryImageUrl),
      sanitizePlainText(snap.primaryImageAlt, 240),
      sanitizePlainText(snap.address, 200),
      sanitizePlainText(snap.phone, 40),
      sanitizePlainText(snap.email, 160),
      sanitizeSafeUrl(snap.websiteUrl),
      sanitizePlainText(snap.seasonalAvailability, 140),
      sanitizePlainText(snap.openingHours, 200),
      sanitizePlainText(snap.accessibilityInfo, 600),
      sanitizePlainText(snap.seoTitle, 160),
      sanitizePlainText(snap.seoDescription, 240),
      user.id,
      user.name,
      now,
      req.params.id
    );

    const updated = mapListingRow(db.prepare('SELECT * FROM business_listings WHERE id = ?').get(req.params.id) as Record<string, unknown>);
    const newVersion = createListingRevisionSnapshot({
      listingId: updated.id,
      name: updated.name,
      slug: updated.slug,
      snapshot: updated,
      statusAtSave: updated.status,
      changeSummary: `Restored from listing revision v${rev.version_number}`,
      createdBy: user.id,
      createdByName: user.name,
    });
    recordAuditLog({
      actorId: user.id,
      actorName: user.name,
      actorRole: user.role,
      action: 'listing.revision_restored',
      entityType: 'listing',
      entityId: updated.id,
      details: `Restored listing "${updated.name}" from v${rev.version_number} as v${newVersion}.`,
    });
    res.json({ item: updated, restoredVersion: Number(rev.version_number), newVersion });
  });

  // ---------------------------------------------------------------------------
  // PROTECTED CMS: EVENTS MANAGEMENT API (With Expired-Event Validation)
  // ---------------------------------------------------------------------------
  app.get('/api/admin/events', requireAuth, (req, res) => {
    runScheduledPublisher();
    const status = typeof req.query.status === 'string' ? req.query.status : '';
    const zone = typeof req.query.zone === 'string' ? req.query.zone : '';
    const q = sanitizePlainText(req.query.q, 100).toLowerCase();

    let sql = 'SELECT * FROM event_listings WHERE 1=1';
    const params: unknown[] = [];
    if (status && status !== 'all') {
      sql += ' AND status = ?';
      params.push(status);
    }
    if (zone && zone !== 'all' && VALID_ZONES.has(zone as TravelZoneSlug)) {
      sql += ' AND travel_zone = ?';
      params.push(zone);
    }
    if (q) {
      const like = `%${q}%`;
      sql += ' AND (LOWER(title) LIKE ? OR LOWER(community) LIKE ? OR LOWER(venue_name) LIKE ?)';
      params.push(like, like, like);
    }
    sql += ' ORDER BY start_date DESC';
    const rows = db.prepare(sql).all(...params) as Array<Record<string, unknown>>;
    res.json({ items: rows.map(mapEventRow) });
  });

  app.get('/api/admin/events/:id', requireAuth, (req, res) => {
    const row = db.prepare('SELECT * FROM event_listings WHERE id = ?').get(req.params.id) as Record<string, unknown> | undefined;
    if (!row) {
      res.status(404).json({ error: 'Event not found.' });
      return;
    }
    res.json({ item: mapEventRow(row) });
  });

  app.post('/api/admin/events', requireAuth, requireRoles('administrator', 'editor', 'author'), (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const title = sanitizePlainText(req.body?.title, 180);
    const slug = sanitizeSlug(req.body?.slug || title);
    const travelZone = VALID_ZONES.has(req.body?.travelZone) ? (req.body.travelZone as TravelZoneSlug) : null;
    const startDate = req.body?.startDate;
    const endDate = req.body?.endDate || startDate;

    if (!title || title.length < 3 || !slug || !travelZone) {
      res.status(400).json({ error: 'Title, valid slug, and Travel Zone are required.' });
      return;
    }
    if (!isValidYmd(startDate) || !isValidYmd(endDate) || endDate < startDate) {
      res.status(400).json({ error: 'Valid Start Date and End Date (YYYY-MM-DD, end >= start) are required.' });
      return;
    }
    if (db.prepare('SELECT id FROM event_listings WHERE slug = ?').get(slug)) {
      res.status(409).json({ error: `Event slug "${slug}" is already in use.` });
      return;
    }

    const id = `evt-${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    const relatedListingId = req.body?.relatedListingId ? sanitizePlainText(req.body.relatedListingId, 80) : null;

    db.prepare(`
      INSERT INTO event_listings (
        id, slug, title, category, travel_zone, community, venue_name, address,
        start_date, end_date, start_time, end_time, recurrence_info,
        short_description, full_description_html, primary_image_url, primary_image_alt,
        external_event_url, ticket_url, organizer_name, related_listing_id,
        seo_title, seo_description, status, author_id, author_name, updated_by, updated_by_name, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      slug,
      title,
      sanitizePlainText(req.body?.category, 80) || 'Festival & Culture',
      travelZone,
      sanitizePlainText(req.body?.community, 100),
      sanitizePlainText(req.body?.venueName, 140),
      sanitizePlainText(req.body?.address, 200),
      startDate,
      endDate,
      sanitizePlainText(req.body?.startTime, 20),
      sanitizePlainText(req.body?.endTime, 20),
      sanitizePlainText(req.body?.recurrenceInfo, 120),
      sanitizePlainText(req.body?.shortDescription, 500),
      sanitizeRichHtml(req.body?.fullDescriptionHtml || '<p></p>'),
      sanitizeSafeImageUrl(req.body?.primaryImageUrl),
      sanitizePlainText(req.body?.primaryImageAlt, 240),
      sanitizeSafeUrl(req.body?.externalEventUrl),
      sanitizeSafeUrl(req.body?.ticketUrl),
      sanitizePlainText(req.body?.organizerName, 140),
      relatedListingId,
      sanitizePlainText(req.body?.seoTitle, 160) || `${title} | Events | Tourism Saskatchewan`,
      sanitizePlainText(req.body?.seoDescription, 240) || sanitizePlainText(req.body?.shortDescription, 240),
      user.id,
      user.name,
      user.id,
      user.name,
      now,
      now
    );

    recordAuditLog({
      actorId: user.id,
      actorName: user.name,
      actorRole: user.role,
      action: 'event.created',
      entityType: 'event',
      entityId: id,
      details: `Created draft event "${title}" (${startDate} to ${endDate}).`,
    });
    const created = db.prepare('SELECT * FROM event_listings WHERE id = ?').get(id) as Record<string, unknown>;
    const mapped = mapEventRow(created);
    createEventRevisionSnapshot({
      eventId: mapped.id,
      title: mapped.title,
      slug: mapped.slug,
      snapshot: mapped,
      statusAtSave: mapped.status,
      changeSummary: sanitizePlainText(req.body?.changeSummary, 240) || 'Initial draft created',
      createdBy: user.id,
      createdByName: user.name,
    });
    res.status(201).json({ item: mapped });
  });

  app.put('/api/admin/events/:id', requireAuth, requireRoles('administrator', 'editor', 'author'), (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const existing = db.prepare('SELECT * FROM event_listings WHERE id = ?').get(req.params.id) as Record<string, unknown> | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Event not found.' });
      return;
    }
    if (user.role === 'author' && (String(existing.author_id) !== user.id || String(existing.status) !== 'draft')) {
      res.status(403).json({ error: 'Authors can only edit their own events while in Draft status.' });
      return;
    }

    const title = sanitizePlainText(req.body?.title ?? existing.title, 180);
    const slug = sanitizeSlug(req.body?.slug ?? existing.slug);
    const startDate = req.body?.startDate ?? existing.start_date;
    const endDate = req.body?.endDate ?? existing.end_date;
    if (!title || !slug || !isValidYmd(startDate) || !isValidYmd(endDate) || endDate < startDate) {
      res.status(400).json({ error: 'Title, slug, and valid Start/End Dates are required.' });
      return;
    }
    if (db.prepare('SELECT id FROM event_listings WHERE slug = ? AND id != ?').get(slug, req.params.id)) {
      res.status(409).json({ error: `Event slug "${slug}" is already in use.` });
      return;
    }

    const travelZone = VALID_ZONES.has(req.body?.travelZone) ? req.body.travelZone : existing.travel_zone;
    const relatedListingId = req.body?.relatedListingId ? sanitizePlainText(req.body.relatedListingId, 80) : null;
    const now = new Date().toISOString();

    db.prepare(`
      UPDATE event_listings
      SET slug = ?, title = ?, category = ?, travel_zone = ?, community = ?, venue_name = ?, address = ?,
          start_date = ?, end_date = ?, start_time = ?, end_time = ?, recurrence_info = ?,
          short_description = ?, full_description_html = ?, primary_image_url = ?, primary_image_alt = ?,
          external_event_url = ?, ticket_url = ?, organizer_name = ?, related_listing_id = ?,
          seo_title = ?, seo_description = ?, updated_by = ?, updated_by_name = ?, updated_at = ?
      WHERE id = ?
    `).run(
      slug,
      title,
      sanitizePlainText(req.body?.category, 80),
      travelZone,
      sanitizePlainText(req.body?.community, 100),
      sanitizePlainText(req.body?.venueName, 140),
      sanitizePlainText(req.body?.address, 200),
      startDate,
      endDate,
      sanitizePlainText(req.body?.startTime, 20),
      sanitizePlainText(req.body?.endTime, 20),
      sanitizePlainText(req.body?.recurrenceInfo, 120),
      sanitizePlainText(req.body?.shortDescription, 500),
      sanitizeRichHtml(req.body?.fullDescriptionHtml),
      sanitizeSafeImageUrl(req.body?.primaryImageUrl),
      sanitizePlainText(req.body?.primaryImageAlt, 240),
      sanitizeSafeUrl(req.body?.externalEventUrl),
      sanitizeSafeUrl(req.body?.ticketUrl),
      sanitizePlainText(req.body?.organizerName, 140),
      relatedListingId,
      sanitizePlainText(req.body?.seoTitle, 160),
      sanitizePlainText(req.body?.seoDescription, 240),
      user.id,
      user.name,
      now,
      req.params.id
    );

    recordAuditLog({
      actorId: user.id,
      actorName: user.name,
      actorRole: user.role,
      action: 'event.updated',
      entityType: 'event',
      entityId: req.params.id,
      details: `Updated event "${title}".`,
    });
    const updated = db.prepare('SELECT * FROM event_listings WHERE id = ?').get(req.params.id) as Record<string, unknown>;
    const mapped = mapEventRow(updated);
    const versionNumber = createEventRevisionSnapshot({
      eventId: mapped.id,
      title: mapped.title,
      slug: mapped.slug,
      snapshot: mapped,
      statusAtSave: mapped.status,
      changeSummary: sanitizePlainText(req.body?.changeSummary, 240) || 'Updated event details',
      createdBy: user.id,
      createdByName: user.name,
    });
    res.json({ item: mapped, versionNumber });
  });

  app.post('/api/admin/events/:id/workflow', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const row = db.prepare('SELECT * FROM event_listings WHERE id = ?').get(req.params.id) as Record<string, unknown> | undefined;
    if (!row) {
      res.status(404).json({ error: 'Event not found.' });
      return;
    }
    const isPastEvent = String(row.end_date) < todayYmd();
    const result = computeWorkflowTransition({
      userRole: user.role,
      userName: user.name,
      userId: user.id,
      authorId: String(row.author_id),
      currentStatus: String(row.status) as ContentStatus,
      publishedAt: row.published_at ? String(row.published_at) : null,
      scheduledPublishAt: row.scheduled_publish_at ? String(row.scheduled_publish_at) : null,
      reviewNote: row.review_note ? String(row.review_note) : null,
      action: sanitizePlainText(req.body?.action, 40),
      note: sanitizePlainText(req.body?.note, 400),
      scheduledInput: typeof req.body?.scheduledPublishAt === 'string' ? req.body.scheduledPublishAt.trim() : '',
      expiredError: isPastEvent ? 'Cannot publish an event whose end date has already passed.' : null,
      allowAdminDirectPublish: true,
    });
    if (!result.ok) {
      res.status(result.httpStatus).json({ error: result.error });
      return;
    }
    const now = new Date().toISOString();
    db.prepare(`
      UPDATE event_listings
      SET status = ?, review_note = ?, published_at = ?, scheduled_publish_at = ?, updated_by = ?, updated_by_name = ?, updated_at = ?
      WHERE id = ?
    `).run(result.nextStatus, result.nextReviewNote, result.nextPublishedAt, result.nextScheduledAt, user.id, user.name, now, req.params.id);

    recordAuditLog({
      actorId: user.id,
      actorName: user.name,
      actorRole: user.role,
      action: `event.workflow.${sanitizePlainText(req.body?.action, 40)}`,
      entityType: 'event',
      entityId: req.params.id,
      details: `Event "${row.title}" transitioned ${row.status} -> ${result.nextStatus}.`,
    });
    const updated = db.prepare('SELECT * FROM event_listings WHERE id = ?').get(req.params.id) as Record<string, unknown>;
    const mapped = mapEventRow(updated);
    createEventRevisionSnapshot({
      eventId: mapped.id,
      title: mapped.title,
      slug: mapped.slug,
      snapshot: mapped,
      statusAtSave: mapped.status,
      changeSummary: `Status changed to ${mapped.status.replace('_', ' ')}`,
      createdBy: user.id,
      createdByName: user.name,
    });
    res.json({ item: mapped });
  });

  app.get('/api/admin/events/:id/revisions', requireAuth, (req, res) => {
    const rows = db
      .prepare('SELECT * FROM event_revisions WHERE event_id = ? ORDER BY version_number DESC')
      .all(req.params.id) as Array<Record<string, unknown>>;
    res.json({ revisions: rows.map(mapEventRevisionRow) });
  });

  app.post('/api/admin/events/:id/revisions/:revId/restore', requireAuth, requireRoles('administrator', 'editor'), (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const rev = db
      .prepare('SELECT * FROM event_revisions WHERE id = ? AND event_id = ?')
      .get(req.params.revId, req.params.id) as Record<string, unknown> | undefined;
    if (!rev) {
      res.status(404).json({ error: 'Event revision not found.' });
      return;
    }
    const mappedRev = mapEventRevisionRow(rev);
    const snap = mappedRev.snapshot;
    const now = new Date().toISOString();
    db.prepare(`
      UPDATE event_listings
      SET title = ?, category = ?, travel_zone = ?, community = ?, venue_name = ?, address = ?,
          start_date = ?, end_date = ?, start_time = ?, end_time = ?, recurrence_info = ?,
          short_description = ?, full_description_html = ?, primary_image_url = ?, primary_image_alt = ?,
          external_event_url = ?, ticket_url = ?, organizer_name = ?, related_listing_id = ?,
          seo_title = ?, seo_description = ?, updated_by = ?, updated_by_name = ?, updated_at = ?
      WHERE id = ?
    `).run(
      sanitizePlainText(snap.title, 180),
      sanitizePlainText(snap.category, 80),
      VALID_ZONES.has(snap.travelZone) ? snap.travelZone : 'all',
      sanitizePlainText(snap.community, 100),
      sanitizePlainText(snap.venueName, 140),
      sanitizePlainText(snap.address, 200),
      isValidYmd(snap.startDate) ? snap.startDate : '',
      isValidYmd(snap.endDate) ? snap.endDate : '',
      sanitizePlainText(snap.startTime, 40),
      sanitizePlainText(snap.endTime, 40),
      sanitizePlainText(snap.recurrenceInfo, 160),
      sanitizePlainText(snap.shortDescription, 500),
      sanitizeRichHtml(snap.fullDescriptionHtml),
      sanitizeSafeImageUrl(snap.primaryImageUrl),
      sanitizePlainText(snap.primaryImageAlt, 240),
      sanitizeSafeUrl(snap.externalEventUrl),
      sanitizeSafeUrl(snap.ticketUrl),
      sanitizePlainText(snap.organizerName, 140),
      snap.relatedListingId || null,
      sanitizePlainText(snap.seoTitle, 160),
      sanitizePlainText(snap.seoDescription, 240),
      user.id,
      user.name,
      now,
      req.params.id
    );
    const restoredRow = db.prepare('SELECT * FROM event_listings WHERE id = ?').get(req.params.id) as Record<string, unknown>;
    const mapped = mapEventRow(restoredRow);
    const newVersion = createEventRevisionSnapshot({
      eventId: mapped.id,
      title: mapped.title,
      slug: mapped.slug,
      snapshot: mapped,
      statusAtSave: mapped.status,
      changeSummary: `Reverted to v${rev.version_number}`,
      createdBy: user.id,
      createdByName: user.name,
    });
    recordAuditLog({
      actorId: user.id,
      actorName: user.name,
      actorRole: user.role,
      action: 'event.revision.restored',
      entityType: 'event',
      entityId: req.params.id,
      details: `Reverted event "${mapped.title}" to revision v${rev.version_number} (saved as v${newVersion}).`,
    });
    res.json({ item: mapped, restoredVersion: Number(rev.version_number), newVersion });
  });

  app.delete('/api/admin/events/:id', requireAuth, requireRoles('administrator', 'editor'), (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const existing = db.prepare('SELECT id, title, slug FROM event_listings WHERE id = ?').get(req.params.id) as
      | { id: string; title: string; slug: string }
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Event not found.' });
      return;
    }
    db.prepare('DELETE FROM event_listings WHERE id = ?').run(req.params.id);
    recordAuditLog({
      actorId: user.id,
      actorName: user.name,
      actorRole: user.role,
      action: 'event.deleted',
      entityType: 'event',
      entityId: existing.id,
      details: `Deleted event "${existing.title}" (${existing.slug}).`,
    });
    res.json({ ok: true, id: existing.id });
  });

  // ---------------------------------------------------------------------------
  // PROTECTED CMS: TRAVEL OFFERS MANAGEMENT API (With Strict Expiry Guard)
  // ---------------------------------------------------------------------------
  app.get('/api/admin/offers', requireAuth, (req, res) => {
    runScheduledPublisher();
    const status = typeof req.query.status === 'string' ? req.query.status : '';
    const zone = typeof req.query.zone === 'string' ? req.query.zone : '';
    const q = sanitizePlainText(req.query.q, 100).toLowerCase();

    let sql = 'SELECT * FROM travel_offers WHERE 1=1';
    const params: unknown[] = [];
    if (status && status !== 'all') {
      sql += ' AND status = ?';
      params.push(status);
    }
    if (zone && zone !== 'all' && VALID_ZONES.has(zone as TravelZoneSlug)) {
      sql += ' AND travel_zone = ?';
      params.push(zone);
    }
    if (q) {
      const like = `%${q}%`;
      sql += ' AND (LOWER(title) LIKE ? OR LOWER(operator_name) LIKE ? OR LOWER(offer_category) LIKE ? OR LOWER(short_description) LIKE ?)';
      params.push(like, like, like, like);
    }
    sql += ' ORDER BY updated_at DESC, valid_until ASC';
    const rows = db.prepare(sql).all(...params) as Array<Record<string, unknown>>;
    res.json({ items: rows.map(mapOfferRow) });
  });

  app.get('/api/admin/offers/:id', requireAuth, (req, res) => {
    const row = db.prepare('SELECT * FROM travel_offers WHERE id = ?').get(req.params.id) as Record<string, unknown> | undefined;
    if (!row) {
      res.status(404).json({ error: 'Travel offer not found.' });
      return;
    }
    res.json({ item: mapOfferRow(row) });
  });

  app.post('/api/admin/offers', requireAuth, requireRoles('administrator', 'editor', 'author'), (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const title = sanitizePlainText(req.body?.title, 180);
    const slug = sanitizeSlug(req.body?.slug || title);
    const travelZone = VALID_ZONES.has(req.body?.travelZone) ? (req.body.travelZone as TravelZoneSlug) : null;
    const validFrom = req.body?.validFrom;
    const validUntil = req.body?.validUntil;

    if (!title || title.length < 3 || !slug || !travelZone) {
      res.status(400).json({ error: 'Offer title, valid slug, and Travel Zone are required.' });
      return;
    }
    if (!isValidYmd(validFrom) || !isValidYmd(validUntil) || validUntil < validFrom) {
      res.status(400).json({ error: 'Valid From and Valid Until dates (YYYY-MM-DD, until >= from) are required.' });
      return;
    }
    if (db.prepare('SELECT id FROM travel_offers WHERE slug = ?').get(slug)) {
      res.status(409).json({ error: `Offer slug "${slug}" is already in use.` });
      return;
    }

    const id = `off-${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    const operatorListingId = req.body?.operatorListingId ? sanitizePlainText(req.body.operatorListingId, 80) : null;

    db.prepare(`
      INSERT INTO travel_offers (
        id, slug, title, offer_category, travel_zone, short_description, full_description_html,
        eligibility, price_or_savings, valid_from, valid_until, promo_image_url, promo_image_alt,
        booking_url, operator_listing_id, operator_name, seo_title, seo_description,
        status, author_id, author_name, updated_by, updated_by_name, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      slug,
      title,
      sanitizePlainText(req.body?.offerCategory, 80) || 'Stay & Explore',
      travelZone,
      sanitizePlainText(req.body?.shortDescription, 500),
      sanitizeRichHtml(req.body?.fullDescriptionHtml || '<p></p>'),
      sanitizePlainText(req.body?.eligibility, 400),
      sanitizePlainText(req.body?.priceOrSavings, 120),
      validFrom,
      validUntil,
      sanitizeSafeImageUrl(req.body?.promoImageUrl),
      sanitizePlainText(req.body?.promoImageAlt, 240),
      sanitizeSafeUrl(req.body?.bookingUrl),
      operatorListingId,
      sanitizePlainText(req.body?.operatorName, 140),
      sanitizePlainText(req.body?.seoTitle, 160) || `${title} | Travel Offers | Tourism Saskatchewan`,
      sanitizePlainText(req.body?.seoDescription, 240) || sanitizePlainText(req.body?.shortDescription, 240),
      user.id,
      user.name,
      user.id,
      user.name,
      now,
      now
    );

    recordAuditLog({
      actorId: user.id,
      actorName: user.name,
      actorRole: user.role,
      action: 'offer.created',
      entityType: 'offer',
      entityId: id,
      details: `Created draft travel offer "${title}" (valid ${validFrom} to ${validUntil}).`,
    });
    const createdRow = db.prepare('SELECT * FROM travel_offers WHERE id = ?').get(id) as Record<string, unknown>;
    const createdOffer = mapOfferRow(createdRow);
    createOfferRevisionSnapshot({
      offerId: id,
      title: createdOffer.title,
      slug: createdOffer.slug,
      snapshot: createdOffer,
      statusAtSave: createdOffer.status,
      changeSummary: sanitizePlainText(req.body?.changeSummary, 240) || 'Initial draft created',
      createdBy: user.id,
      createdByName: user.name,
    });
    res.status(201).json({ item: createdOffer });
  });

  app.put('/api/admin/offers/:id', requireAuth, requireRoles('administrator', 'editor', 'author'), (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const existing = db.prepare('SELECT * FROM travel_offers WHERE id = ?').get(req.params.id) as Record<string, unknown> | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Travel offer not found.' });
      return;
    }
    if (user.role === 'author' && (String(existing.author_id) !== user.id || String(existing.status) !== 'draft')) {
      res.status(403).json({ error: 'Authors can only edit their own travel offers while in Draft status.' });
      return;
    }

    const title = sanitizePlainText(req.body?.title ?? existing.title, 180);
    const slug = sanitizeSlug(req.body?.slug ?? existing.slug);
    const validFrom = req.body?.validFrom ?? existing.valid_from;
    const validUntil = req.body?.validUntil ?? existing.valid_until;
    if (!title || !slug || !isValidYmd(validFrom) || !isValidYmd(validUntil) || validUntil < validFrom) {
      res.status(400).json({ error: 'Title, slug, and valid offer date range are required.' });
      return;
    }
    if (db.prepare('SELECT id FROM travel_offers WHERE slug = ? AND id != ?').get(slug, req.params.id)) {
      res.status(409).json({ error: `Offer slug "${slug}" is already in use.` });
      return;
    }

    const travelZone = VALID_ZONES.has(req.body?.travelZone) ? req.body.travelZone : existing.travel_zone;
    const operatorListingId = req.body?.operatorListingId ? sanitizePlainText(req.body.operatorListingId, 80) : null;
    const now = new Date().toISOString();

    db.prepare(`
      UPDATE travel_offers
      SET slug = ?, title = ?, offer_category = ?, travel_zone = ?, short_description = ?,
          full_description_html = ?, eligibility = ?, price_or_savings = ?,
          valid_from = ?, valid_until = ?, promo_image_url = ?, promo_image_alt = ?,
          booking_url = ?, operator_listing_id = ?, operator_name = ?,
          seo_title = ?, seo_description = ?, updated_by = ?, updated_by_name = ?, updated_at = ?
      WHERE id = ?
    `).run(
      slug,
      title,
      sanitizePlainText(req.body?.offerCategory, 80),
      travelZone,
      sanitizePlainText(req.body?.shortDescription, 500),
      sanitizeRichHtml(req.body?.fullDescriptionHtml),
      sanitizePlainText(req.body?.eligibility, 400),
      sanitizePlainText(req.body?.priceOrSavings, 120),
      validFrom,
      validUntil,
      sanitizeSafeImageUrl(req.body?.promoImageUrl),
      sanitizePlainText(req.body?.promoImageAlt, 240),
      sanitizeSafeUrl(req.body?.bookingUrl),
      operatorListingId,
      sanitizePlainText(req.body?.operatorName, 140),
      sanitizePlainText(req.body?.seoTitle, 160),
      sanitizePlainText(req.body?.seoDescription, 240),
      user.id,
      user.name,
      now,
      req.params.id
    );

    const updatedRow = db.prepare('SELECT * FROM travel_offers WHERE id = ?').get(req.params.id) as Record<string, unknown>;
    const updatedOffer = mapOfferRow(updatedRow);
    const versionNumber = createOfferRevisionSnapshot({
      offerId: req.params.id,
      title: updatedOffer.title,
      slug: updatedOffer.slug,
      snapshot: updatedOffer,
      statusAtSave: updatedOffer.status,
      changeSummary: sanitizePlainText(req.body?.changeSummary, 240) || 'Updated travel offer details',
      createdBy: user.id,
      createdByName: user.name,
    });

    recordAuditLog({
      actorId: user.id,
      actorName: user.name,
      actorRole: user.role,
      action: 'offer.updated',
      entityType: 'offer',
      entityId: req.params.id,
      details: `Updated travel offer "${title}" (saved v${versionNumber}).`,
    });
    res.json({ item: updatedOffer, versionNumber });
  });

  app.post('/api/admin/offers/:id/workflow', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const row = db.prepare('SELECT * FROM travel_offers WHERE id = ?').get(req.params.id) as Record<string, unknown> | undefined;
    if (!row) {
      res.status(404).json({ error: 'Travel offer not found.' });
      return;
    }
    const isExpiredOffer = String(row.valid_until) < todayYmd();
    const result = computeWorkflowTransition({
      userRole: user.role,
      userName: user.name,
      userId: user.id,
      authorId: String(row.author_id),
      currentStatus: String(row.status) as ContentStatus,
      publishedAt: row.published_at ? String(row.published_at) : null,
      scheduledPublishAt: row.scheduled_publish_at ? String(row.scheduled_publish_at) : null,
      reviewNote: row.review_note ? String(row.review_note) : null,
      action: sanitizePlainText(req.body?.action, 40),
      note: sanitizePlainText(req.body?.note, 400),
      scheduledInput: typeof req.body?.scheduledPublishAt === 'string' ? req.body.scheduledPublishAt.trim() : '',
      expiredError: isExpiredOffer
        ? 'Cannot publish an expired travel offer. Update the validity dates first with operator approval.'
        : null,
      allowAdminDirectPublish: true,
    });
    if (!result.ok) {
      res.status(result.httpStatus).json({ error: result.error });
      return;
    }
    const now = new Date().toISOString();
    db.prepare(`
      UPDATE travel_offers
      SET status = ?, review_note = ?, published_at = ?, scheduled_publish_at = ?, updated_by = ?, updated_by_name = ?, updated_at = ?
      WHERE id = ?
    `).run(result.nextStatus, result.nextReviewNote, result.nextPublishedAt, result.nextScheduledAt, user.id, user.name, now, req.params.id);

    const updatedRow = db.prepare('SELECT * FROM travel_offers WHERE id = ?').get(req.params.id) as Record<string, unknown>;
    const updatedOffer = mapOfferRow(updatedRow);
    createOfferRevisionSnapshot({
      offerId: req.params.id,
      title: updatedOffer.title,
      slug: updatedOffer.slug,
      snapshot: updatedOffer,
      statusAtSave: updatedOffer.status,
      changeSummary: `Workflow: ${String(row.status)} → ${result.nextStatus}`,
      createdBy: user.id,
      createdByName: user.name,
    });

    recordAuditLog({
      actorId: user.id,
      actorName: user.name,
      actorRole: user.role,
      action: `offer.workflow.${sanitizePlainText(req.body?.action, 40)}`,
      entityType: 'offer',
      entityId: req.params.id,
      details: `Offer "${row.title}" transitioned ${row.status} -> ${result.nextStatus}.`,
    });
    res.json({ item: updatedOffer });
  });

  app.get('/api/admin/offers/:id/revisions', requireAuth, (req, res) => {
    const existing = db.prepare('SELECT id FROM travel_offers WHERE id = ?').get(req.params.id);
    if (!existing) {
      res.status(404).json({ error: 'Travel offer not found.' });
      return;
    }
    const rows = db
      .prepare('SELECT * FROM offer_revisions WHERE offer_id = ? ORDER BY version_number DESC')
      .all(req.params.id) as Array<Record<string, unknown>>;
    res.json({ revisions: rows.map(mapOfferRevisionRow) });
  });

  app.post('/api/admin/offers/:id/revisions/:revId/restore', requireAuth, requireRoles('administrator', 'editor'), (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const existing = db.prepare('SELECT * FROM travel_offers WHERE id = ?').get(req.params.id) as Record<string, unknown> | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Travel offer not found.' });
      return;
    }
    const revRow = db
      .prepare('SELECT * FROM offer_revisions WHERE id = ? AND offer_id = ?')
      .get(req.params.revId, req.params.id) as Record<string, unknown> | undefined;
    if (!revRow) {
      res.status(404).json({ error: 'Travel offer revision not found.' });
      return;
    }
    const rev = mapOfferRevisionRow(revRow);
    const snap = rev.snapshot;
    const now = new Date().toISOString();

    const slugConflict = db.prepare('SELECT id FROM travel_offers WHERE slug = ? AND id != ?').get(snap.slug, req.params.id);
    const safeSlug = slugConflict ? String(existing.slug) : snap.slug;

    db.prepare(`
      UPDATE travel_offers
      SET slug = ?, title = ?, offer_category = ?, travel_zone = ?, short_description = ?,
          full_description_html = ?, eligibility = ?, price_or_savings = ?,
          valid_from = ?, valid_until = ?, promo_image_url = ?, promo_image_alt = ?,
          booking_url = ?, operator_listing_id = ?, operator_name = ?,
          seo_title = ?, seo_description = ?, updated_by = ?, updated_by_name = ?, updated_at = ?
      WHERE id = ?
    `).run(
      safeSlug,
      sanitizePlainText(snap.title, 180) || String(existing.title),
      sanitizePlainText(snap.offerCategory, 80) || String(existing.offer_category),
      VALID_ZONES.has(snap.travelZone) ? snap.travelZone : String(existing.travel_zone),
      sanitizePlainText(snap.shortDescription, 500),
      sanitizeRichHtml(snap.fullDescriptionHtml),
      sanitizePlainText(snap.eligibility, 400),
      sanitizePlainText(snap.priceOrSavings, 120),
      isValidYmd(snap.validFrom) ? snap.validFrom : String(existing.valid_from),
      isValidYmd(snap.validUntil) ? snap.validUntil : String(existing.valid_until),
      sanitizeSafeImageUrl(snap.promoImageUrl),
      sanitizePlainText(snap.promoImageAlt, 240),
      sanitizeSafeUrl(snap.bookingUrl),
      snap.operatorListingId || null,
      sanitizePlainText(snap.operatorName, 140),
      sanitizePlainText(snap.seoTitle, 160),
      sanitizePlainText(snap.seoDescription, 240),
      user.id,
      user.name,
      now,
      req.params.id
    );

    const restoredRow = db.prepare('SELECT * FROM travel_offers WHERE id = ?').get(req.params.id) as Record<string, unknown>;
    const restoredOffer = mapOfferRow(restoredRow);
    const newVersion = createOfferRevisionSnapshot({
      offerId: req.params.id,
      title: restoredOffer.title,
      slug: restoredOffer.slug,
      snapshot: restoredOffer,
      statusAtSave: restoredOffer.status,
      changeSummary: `Reverted to version v${rev.versionNumber}`,
      createdBy: user.id,
      createdByName: user.name,
    });

    recordAuditLog({
      actorId: user.id,
      actorName: user.name,
      actorRole: user.role,
      action: 'offer.revision.restored',
      entityType: 'offer',
      entityId: req.params.id,
      details: `Reverted travel offer "${restoredOffer.title}" to v${rev.versionNumber} (recorded as v${newVersion}).`,
    });
    res.json({ item: restoredOffer, restoredVersion: rev.versionNumber, newVersion });
  });

  app.delete('/api/admin/offers/:id', requireAuth, requireRoles('administrator', 'editor'), (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const existing = db.prepare('SELECT id, title, slug FROM travel_offers WHERE id = ?').get(req.params.id) as
      | { id: string; title: string; slug: string }
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Travel offer not found.' });
      return;
    }
    db.prepare('DELETE FROM travel_offers WHERE id = ?').run(req.params.id);
    recordAuditLog({
      actorId: user.id,
      actorName: user.name,
      actorRole: user.role,
      action: 'offer.deleted',
      entityType: 'offer',
      entityId: existing.id,
      details: `Deleted travel offer "${existing.title}" (${existing.slug}).`,
    });
    res.json({ ok: true, id: existing.id });
  });

  // ---------------------------------------------------------------------------
  // OPERATOR INTAKE & REVIEW QUEUE (External Portal + CMS Unified Form)
  // ---------------------------------------------------------------------------
  app.get('/api/admin/submissions', requireAuth, (req, res) => {
    const status = sanitizePlainText(req.query.status, 40);
    const submissionType = sanitizePlainText(req.query.submissionType, 40);
    const operatingStatus = sanitizePlainText(req.query.operatingStatus, 20);
    const q = sanitizePlainText(req.query.q, 120).toLowerCase();

    let sql = 'SELECT * FROM operator_submissions WHERE 1=1';
    const params: unknown[] = [];

    if (status && status !== 'all') {
      sql += ' AND status = ?';
      params.push(status);
    }
    if (submissionType && submissionType !== 'all') {
      sql += ' AND submission_type = ?';
      params.push(submissionType);
    }
    if (operatingStatus && operatingStatus !== 'all') {
      sql += ' AND operating_status = ?';
      params.push(operatingStatus);
    }
    if (q) {
      const like = `%${q}%`;
      sql += ' AND (LOWER(reference_code) LIKE ? OR LOWER(business_name) LIKE ? OR LOWER(contact_name) LIKE ? OR LOWER(community) LIKE ? OR LOWER(offer_title) LIKE ?)';
      params.push(like, like, like, like, like);
    }
    sql += ` ORDER BY CASE WHEN status = 'pending_review' THEN 0 ELSE 1 END, created_at DESC`;
    const rows = db.prepare(sql).all(...params) as Array<Record<string, unknown>>;
    res.json({ items: rows.map(mapOperatorSubmissionRow) });
  });

  app.post('/api/admin/submissions', requireAuth, requireRoles('administrator', 'editor', 'author'), (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const allowedTypes = new Set(['new_listing', 'update_listing', 'deactivate_listing', 'travel_offer']);
    const submissionType = allowedTypes.has(req.body?.submissionType) ? String(req.body.submissionType) : 'new_listing';
    const operatingStatus = req.body?.operatingStatus === 'inactive' || submissionType === 'deactivate_listing' ? 'inactive' : 'active';
    const businessName = sanitizePlainText(req.body?.businessName, 180);
    const contactName = sanitizePlainText(req.body?.contactName, 120) || user.name;
    const contactEmail = sanitizePlainText(req.body?.contactEmail, 160).toLowerCase() || user.email;
    const contactPhone = sanitizePlainText(req.body?.contactPhone, 40);
    const websiteUrl = sanitizeSafeUrl(req.body?.websiteUrl);
    const travelZone = VALID_ZONES.has(req.body?.travelZone) ? String(req.body.travelZone) : 'prairie-life-and-city-lights';
    const community = sanitizePlainText(req.body?.community, 120);
    const address = sanitizePlainText(req.body?.address, 220);
    const listingType = VALID_LISTING_TYPES.has(req.body?.listingType) ? String(req.body.listingType) : 'accommodations';
    const targetListingId = req.body?.targetListingId ? sanitizePlainText(req.body.targetListingId, 80) : null;
    let targetListingName = sanitizePlainText(req.body?.targetListingName, 180);
    if (targetListingId) {
      const existingLst = db.prepare('SELECT name FROM business_listings WHERE id = ?').get(targetListingId) as { name: string } | undefined;
      if (existingLst) targetListingName = existingLst.name;
    }

    if (!businessName || businessName.length < 2) {
      res.status(400).json({ error: 'Business / operator name is required.' });
      return;
    }

    const rawImages = Array.isArray(req.body?.uploadedImages) ? req.body.uploadedImages.slice(0, 6) : [];
    const uploadedImages: SubmissionUploadedImage[] = rawImages
      .map((img: Record<string, unknown>) => ({
        url: sanitizeSafeImageUrl(img?.url),
        altText: sanitizePlainText(img?.altText, 200) || businessName,
        originalName: sanitizePlainText(img?.originalName, 160) || 'operator-photo.jpg',
      }))
      .filter((img: SubmissionUploadedImage) => Boolean(img.url));

    const id = `sub-${crypto.randomUUID()}`;
    const refNum = Math.floor(1000 + Math.random() * 9000);
    const referenceCode = `TS-SUB-${todayYmd().slice(0, 4)}-${refNum}`;
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO operator_submissions (
        id, reference_code, submission_type, operating_status, source_channel,
        target_listing_id, target_listing_name, business_name, contact_name, contact_email,
        contact_phone, website_url, travel_zone, community, address, listing_type,
        offer_title, offer_category, price_or_savings, valid_from, valid_until,
        short_description, full_details, eligibility, uploaded_images_json,
        status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, 'cms_intake', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending_review', ?, ?)
    `).run(
      id,
      referenceCode,
      submissionType,
      operatingStatus,
      targetListingId,
      targetListingName,
      businessName,
      contactName,
      contactEmail,
      contactPhone,
      websiteUrl,
      travelZone,
      community,
      address,
      listingType,
      sanitizePlainText(req.body?.offerTitle, 180),
      sanitizePlainText(req.body?.offerCategory, 80) || 'Stay & Explore',
      sanitizePlainText(req.body?.priceOrSavings, 120),
      isValidYmd(req.body?.validFrom) ? req.body.validFrom : '',
      isValidYmd(req.body?.validUntil) ? req.body.validUntil : '',
      sanitizePlainText(req.body?.shortDescription, 500),
      sanitizePlainText(req.body?.fullDetails, 4000),
      sanitizePlainText(req.body?.eligibility, 400),
      JSON.stringify(uploadedImages),
      now,
      now
    );

    recordAuditLog({
      actorId: user.id,
      actorName: user.name,
      actorRole: user.role,
      action: 'submission.created_cms',
      entityType: 'submission',
      entityId: id,
      details: `CMS staff entered ${submissionType} (${operatingStatus}) for "${businessName}" [${referenceCode}].`,
    });

    const created = db.prepare('SELECT * FROM operator_submissions WHERE id = ?').get(id) as Record<string, unknown>;
    res.status(201).json({ item: mapOperatorSubmissionRow(created) });
  });

  app.post('/api/admin/submissions/:id/review', requireAuth, requireRoles('administrator', 'editor'), (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const subRow = db.prepare('SELECT * FROM operator_submissions WHERE id = ?').get(req.params.id) as Record<string, unknown> | undefined;
    if (!subRow) {
      res.status(404).json({ error: 'Operator submission not found.' });
      return;
    }
    const sub = mapOperatorSubmissionRow(subRow);
    const decision = sanitizePlainText(req.body?.decision, 30);
    if (!['approve_publish', 'approve_draft', 'reject'].includes(decision)) {
      res.status(400).json({ error: 'Decision must be approve_publish, approve_draft, or reject.' });
      return;
    }
    const reviewNote = sanitizePlainText(req.body?.reviewNote, 500);
    const now = new Date().toISOString();

    if (decision === 'reject') {
      db.prepare(`
        UPDATE operator_submissions
        SET status = 'rejected', review_note = ?, reviewed_by = ?, reviewed_by_name = ?, reviewed_at = ?, updated_at = ?
        WHERE id = ?
      `).run(reviewNote || 'Submission declined by Tourism Saskatchewan reviewer.', user.id, user.name, now, now, sub.id);

      recordAuditLog({
        actorId: user.id,
        actorName: user.name,
        actorRole: user.role,
        action: 'submission.rejected',
        entityType: 'submission',
        entityId: sub.id,
        details: `Rejected submission ${sub.referenceCode} ("${sub.businessName}").`,
      });
      const updatedSub = db.prepare('SELECT * FROM operator_submissions WHERE id = ?').get(sub.id) as Record<string, unknown>;
      res.json({ item: mapOperatorSubmissionRow(updatedSub), outcome: 'rejected' });
      return;
    }

    const targetStatus: ContentStatus = decision === 'approve_publish' ? 'published' : 'draft';
    let appliedEntityType: 'listing' | 'offer' | null = null;
    let appliedEntityId: string | null = null;
    let outcomeMessage = '';

    const toParagraphHtml = (raw: string, fallback: string) => {
      const cleaned = (raw || fallback || '').trim();
      if (!cleaned) return '<p></p>';
      const escaped = cleaned
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
      return escaped
        .split(/\n{2,}/)
        .map((p) => `<p>${p.replace(/\n/g, '<br />')}</p>`)
        .join('');
    };

    // Case 1: Business marked Inactive / Deactivation request -> remove ad from public site & archive linked offers
    if (sub.submissionType === 'deactivate_listing' || sub.operatingStatus === 'inactive') {
      let listingRow = sub.targetListingId
        ? (db.prepare('SELECT * FROM business_listings WHERE id = ?').get(sub.targetListingId) as Record<string, unknown> | undefined)
        : undefined;
      if (!listingRow && sub.businessName) {
        listingRow = db
          .prepare('SELECT * FROM business_listings WHERE LOWER(name) = ? LIMIT 1')
          .get(sub.businessName.toLowerCase()) as Record<string, unknown> | undefined;
      }

      if (listingRow) {
        const listingId = String(listingRow.id);
        db.prepare(`
          UPDATE business_listings
          SET status = 'archived', review_note = ?, updated_by = ?, updated_by_name = ?, updated_at = ?
          WHERE id = ?
        `).run(
          reviewNote || `Deactivated via operator submission ${sub.referenceCode} (business marked inactive).`,
          user.id,
          user.name,
          now,
          listingId
        );
        const archivedRow = db.prepare('SELECT * FROM business_listings WHERE id = ?').get(listingId) as Record<string, unknown>;
        const archivedListing = mapListingRow(archivedRow);
        createListingRevisionSnapshot({
          listingId,
          name: archivedListing.name,
          slug: archivedListing.slug,
          snapshot: archivedListing,
          statusAtSave: 'archived',
          changeSummary: `Deactivated / removed from public site via ${sub.referenceCode}`,
          createdBy: user.id,
          createdByName: user.name,
        });

        // Also archive any published travel offers tied to this inactive operator listing
        const linkedOffers = db
          .prepare(`SELECT * FROM travel_offers WHERE operator_listing_id = ? AND status = 'published'`)
          .all(listingId) as Array<Record<string, unknown>>;
        for (const lo of linkedOffers) {
          db.prepare(`
            UPDATE travel_offers
            SET status = 'archived', review_note = ?, updated_by = ?, updated_by_name = ?, updated_at = ?
            WHERE id = ?
          `).run(`Operator marked inactive (${sub.referenceCode}).`, user.id, user.name, now, String(lo.id));
          const updatedLo = mapOfferRow(
            db.prepare('SELECT * FROM travel_offers WHERE id = ?').get(String(lo.id)) as Record<string, unknown>
          );
          createOfferRevisionSnapshot({
            offerId: String(lo.id),
            title: updatedLo.title,
            slug: updatedLo.slug,
            snapshot: updatedLo,
            statusAtSave: 'archived',
            changeSummary: `Offer archived because operator was deactivated (${sub.referenceCode})`,
            createdBy: user.id,
            createdByName: user.name,
          });
        }

        appliedEntityType = 'listing';
        appliedEntityId = listingId;
        outcomeMessage = `Listing "${archivedListing.name}" archived and removed from the public website (${linkedOffers.length} linked offer(s) also archived).`;
      } else {
        outcomeMessage = `Deactivation request ${sub.referenceCode} approved and recorded in CMS archive.`;
      }
    } else if (sub.submissionType === 'travel_offer') {
      // Case 2: Travel Offer intake -> create Travel Offer record (published or draft) + baseline v1 snapshot
      const offerTitle = sub.offerTitle || `${sub.businessName} — Featured Travel Offer`;
      let baseSlug = sanitizeSlug(offerTitle) || `offer-${Date.now()}`;
      if (db.prepare('SELECT id FROM travel_offers WHERE slug = ?').get(baseSlug)) {
        baseSlug = `${baseSlug}-${Math.floor(100 + Math.random() * 900)}`;
      }
      const offerId = `offer-${crypto.randomUUID()}`;
      const today = todayYmd();
      const defaultUntilDate = new Date();
      defaultUntilDate.setMonth(defaultUntilDate.getMonth() + 6);
      const validFrom = isValidYmd(sub.validFrom) ? sub.validFrom : today;
      const validUntil = isValidYmd(sub.validUntil) && sub.validUntil >= validFrom
        ? sub.validUntil
        : defaultUntilDate.toISOString().slice(0, 10);
      const primaryImg = sub.uploadedImages[0];
      const promoImageUrl = primaryImg?.url || '/official-media/dsc07566-large.jpg';
      const promoImageAlt = primaryImg?.altText || offerTitle;

      db.prepare(`
        INSERT INTO travel_offers (
          id, slug, title, offer_category, travel_zone, short_description, full_description_html,
          eligibility, price_or_savings, valid_from, valid_until, promo_image_url, promo_image_alt,
          booking_url, operator_listing_id, operator_name, seo_title, seo_description,
          status, review_note, published_at, author_id, author_name, updated_by, updated_by_name, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        offerId,
        baseSlug,
        offerTitle,
        sub.offerCategory || 'Stay & Explore',
        sub.travelZone,
        sub.shortDescription || `Special travel offer from ${sub.businessName}.`,
        sanitizeRichHtml(toParagraphHtml(sub.fullDetails, sub.shortDescription)),
        sub.eligibility || 'Subject to operator availability. Contact operator directly to book.',
        sub.priceOrSavings || 'Special Offer',
        validFrom,
        validUntil,
        sanitizeSafeImageUrl(promoImageUrl),
        sanitizePlainText(promoImageAlt, 240),
        sanitizeSafeUrl(sub.websiteUrl),
        sub.targetListingId || null,
        sub.businessName,
        `${offerTitle} | Travel Offers | Tourism Saskatchewan`,
        sanitizePlainText(sub.shortDescription || offerTitle, 240),
        targetStatus,
        reviewNote || `Approved from operator submission ${sub.referenceCode}`,
        targetStatus === 'published' ? now : null,
        user.id,
        user.name,
        user.id,
        user.name,
        now,
        now
      );

      const createdOffer = mapOfferRow(
        db.prepare('SELECT * FROM travel_offers WHERE id = ?').get(offerId) as Record<string, unknown>
      );
      createOfferRevisionSnapshot({
        offerId,
        title: createdOffer.title,
        slug: createdOffer.slug,
        snapshot: createdOffer,
        statusAtSave: createdOffer.status,
        changeSummary: `Created from approved operator submission ${sub.referenceCode}`,
        createdBy: user.id,
        createdByName: user.name,
      });

      appliedEntityType = 'offer';
      appliedEntityId = offerId;
      outcomeMessage = `Travel Offer "${createdOffer.title}" created and set to ${targetStatus}.`;
    } else {
      // Case 3: New or Updated Operator Listing
      const existingRow =
        sub.submissionType === 'update_listing' && sub.targetListingId
          ? (db.prepare('SELECT * FROM business_listings WHERE id = ?').get(sub.targetListingId) as Record<string, unknown> | undefined)
          : undefined;

      const uploadedGallery = sub.uploadedImages.map((img) => ({
        url: img.url,
        alt: img.altText || sub.businessName,
        caption: img.originalName || '',
      }));

      if (existingRow) {
        const listingId = String(existingRow.id);
        const existingListing = mapListingRow(existingRow);
        const nextPrimaryUrl = sub.uploadedImages[0]?.url || existingListing.primaryImageUrl;
        const nextPrimaryAlt = sub.uploadedImages[0]?.altText || existingListing.primaryImageAlt || sub.businessName;
        const mergedGallery = uploadedGallery.length > 0 ? [...uploadedGallery, ...existingListing.gallery].slice(0, 10) : existingListing.gallery;

        db.prepare(`
          UPDATE business_listings
          SET name = ?, listing_type = ?, travel_zone = ?, community = ?,
              short_description = ?, full_description_html = ?,
              primary_image_url = ?, primary_image_alt = ?, gallery_json = ?,
              address = ?, phone = ?, email = ?, website_url = ?,
              status = ?, review_note = ?, published_at = COALESCE(published_at, ?),
              updated_by = ?, updated_by_name = ?, updated_at = ?
          WHERE id = ?
        `).run(
          sub.businessName || existingListing.name,
          sub.listingType || existingListing.listingType,
          sub.travelZone || existingListing.travelZone,
          sub.community || existingListing.community,
          sub.shortDescription || existingListing.shortDescription,
          sub.fullDetails ? sanitizeRichHtml(toParagraphHtml(sub.fullDetails, sub.shortDescription)) : existingListing.fullDescriptionHtml,
          sanitizeSafeImageUrl(nextPrimaryUrl),
          sanitizePlainText(nextPrimaryAlt, 240),
          JSON.stringify(mergedGallery),
          sub.address || existingListing.address,
          sub.contactPhone || existingListing.phone,
          sub.contactEmail || existingListing.email,
          sub.websiteUrl || existingListing.websiteUrl,
          targetStatus,
          reviewNote || `Updated from operator submission ${sub.referenceCode}`,
          targetStatus === 'published' ? now : null,
          user.id,
          user.name,
          now,
          listingId
        );

        const updatedListing = mapListingRow(
          db.prepare('SELECT * FROM business_listings WHERE id = ?').get(listingId) as Record<string, unknown>
        );
        createListingRevisionSnapshot({
          listingId,
          name: updatedListing.name,
          slug: updatedListing.slug,
          snapshot: updatedListing,
          statusAtSave: updatedListing.status,
          changeSummary: `Updated from approved operator submission ${sub.referenceCode}`,
          createdBy: user.id,
          createdByName: user.name,
        });

        appliedEntityType = 'listing';
        appliedEntityId = listingId;
        outcomeMessage = `Operator listing "${updatedListing.name}" updated and set to ${targetStatus}.`;
      } else {
        let baseSlug = sanitizeSlug(sub.businessName) || `operator-${Date.now()}`;
        if (db.prepare('SELECT id FROM business_listings WHERE slug = ?').get(baseSlug)) {
          baseSlug = `${baseSlug}-${Math.floor(100 + Math.random() * 900)}`;
        }
        const listingId = `lst-${crypto.randomUUID()}`;
        const primaryImg = sub.uploadedImages[0];
        const primaryUrl = primaryImg?.url || '/official-media/20190601_elkridge_summer_campaign_0595-small.jpg';
        const primaryAlt = primaryImg?.altText || sub.businessName;

        db.prepare(`
          INSERT INTO business_listings (
            id, slug, name, listing_type, subcategories_json, travel_zone, community,
            short_description, full_description_html, primary_image_url, primary_image_alt,
            gallery_json, address, postal_code, latitude, longitude, phone, email,
            website_url, social_links_json, seasonal_availability, opening_hours,
            amenities_json, activities_json, accessibility_info, seo_title, seo_description,
            status, review_note, published_at, author_id, author_name, updated_by, updated_by_name, created_at, updated_at
          ) VALUES (?, ?, ?, ?, '[]', ?, ?, ?, ?, ?, ?, ?, ?, '', NULL, NULL, ?, ?, ?, '{}', 'Year-round', '', '[]', '[]', '', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          listingId,
          baseSlug,
          sub.businessName,
          sub.listingType,
          sub.travelZone,
          sub.community,
          sub.shortDescription || `${sub.businessName} in ${sub.community || 'Saskatchewan'}.`,
          sanitizeRichHtml(toParagraphHtml(sub.fullDetails, sub.shortDescription)),
          sanitizeSafeImageUrl(primaryUrl),
          sanitizePlainText(primaryAlt, 240),
          JSON.stringify(uploadedGallery),
          sub.address,
          sub.contactPhone,
          sub.contactEmail,
          sanitizeSafeUrl(sub.websiteUrl),
          `${sub.businessName} | Tourism Saskatchewan`,
          sanitizePlainText(sub.shortDescription || sub.businessName, 240),
          targetStatus,
          reviewNote || `Created from operator submission ${sub.referenceCode}`,
          targetStatus === 'published' ? now : null,
          user.id,
          user.name,
          user.id,
          user.name,
          now,
          now
        );

        const createdListing = mapListingRow(
          db.prepare('SELECT * FROM business_listings WHERE id = ?').get(listingId) as Record<string, unknown>
        );
        createListingRevisionSnapshot({
          listingId,
          name: createdListing.name,
          slug: createdListing.slug,
          snapshot: createdListing,
          statusAtSave: createdListing.status,
          changeSummary: `Created from approved operator submission ${sub.referenceCode}`,
          createdBy: user.id,
          createdByName: user.name,
        });

        appliedEntityType = 'listing';
        appliedEntityId = listingId;
        outcomeMessage = `New operator listing "${createdListing.name}" created and set to ${targetStatus}.`;
      }
    }

    const finalSubStatus = decision === 'approve_publish' ? 'approved_published' : 'approved_draft';
    db.prepare(`
      UPDATE operator_submissions
      SET status = ?, review_note = ?, reviewed_by = ?, reviewed_by_name = ?, reviewed_at = ?,
          result_entity_type = ?, result_entity_id = ?, updated_at = ?
      WHERE id = ?
    `).run(finalSubStatus, reviewNote || outcomeMessage, user.id, user.name, now, appliedEntityType, appliedEntityId, now, sub.id);

    recordAuditLog({
      actorId: user.id,
      actorName: user.name,
      actorRole: user.role,
      action: `submission.${finalSubStatus}`,
      entityType: 'submission',
      entityId: sub.id,
      details: `${sub.referenceCode}: ${outcomeMessage}`,
    });

    const updatedSub = db.prepare('SELECT * FROM operator_submissions WHERE id = ?').get(sub.id) as Record<string, unknown>;
    res.json({
      item: mapOperatorSubmissionRow(updatedSub),
      appliedEntityType,
      appliedEntityId,
      outcome: outcomeMessage,
    });
  });

  app.delete('/api/admin/submissions/:id', requireAuth, requireRoles('administrator', 'editor'), (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const existing = db.prepare('SELECT id, reference_code, business_name FROM operator_submissions WHERE id = ?').get(req.params.id) as
      | { id: string; reference_code: string; business_name: string }
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Operator submission not found.' });
      return;
    }
    db.prepare('DELETE FROM operator_submissions WHERE id = ?').run(req.params.id);
    recordAuditLog({
      actorId: user.id,
      actorName: user.name,
      actorRole: user.role,
      action: 'submission.deleted',
      entityType: 'submission',
      entityId: existing.id,
      details: `Deleted operator submission ${existing.reference_code} ("${existing.business_name}").`,
    });
    res.json({ ok: true, id: existing.id });
  });

  // ---------------------------------------------------------------------------
  // MEDIA LIBRARY, AUDIT TRAIL & USER MANAGEMENT
  // ---------------------------------------------------------------------------
  app.get('/api/admin/media', requireAuth, (req, res) => {
    const q = sanitizePlainText(req.query.q, 100).toLowerCase();
    const category = sanitizePlainText(req.query.category, 60);
    let sql = 'SELECT * FROM media_assets WHERE 1=1';
    const params: unknown[] = [];
    if (category && category !== 'all') {
      sql += ' AND category = ?';
      params.push(category);
    }
    if (q) {
      sql += ' AND (LOWER(original_name) LIKE ? OR LOWER(alt_text) LIKE ? OR LOWER(caption) LIKE ?)';
      params.push(`%${q}%`, `%${q}%`, `%${q}%`);
    }
    sql += ' ORDER BY created_at DESC';
    const rows = db.prepare(sql).all(...params) as Array<Record<string, unknown>>;
    res.json({ assets: rows.map(mapMediaRow) });
  });

  app.post('/api/admin/media/upload', requireAuth, requireRoles('administrator', 'editor', 'author'), (req: AuthenticatedRequest, res) => {
    upload.single('file')(req, res, (err) => {
      if (err) {
        res.status(400).json({ error: err.message || 'Upload validation failed.' });
        return;
      }
      const file = req.file;
      if (!file) {
        res.status(400).json({ error: 'No image file received.' });
        return;
      }
      if (!verifyImageMagicBytes(file.path, file.mimetype)) {
        fs.unlinkSync(file.path);
        res.status(400).json({ error: 'File content does not match a valid JPEG, PNG, or WebP signature.' });
        return;
      }
      const user = req.user!;
      const altText = sanitizePlainText(req.body?.altText, 240);
      const caption = sanitizePlainText(req.body?.caption, 240);
      const category = sanitizePlainText(req.body?.category, 60) || 'Uploads';
      if (!altText || altText.length < 4) {
        fs.unlinkSync(file.path);
        res.status(400).json({ error: 'Descriptive alternative text (at least 4 characters) is required.' });
        return;
      }

      const id = `med-${crypto.randomUUID()}`;
      const url = `/uploads/${file.filename}`;
      db.prepare(`
        INSERT INTO media_assets (
          id, filename, original_name, url, mime_type, size_bytes,
          alt_text, caption, category, uploaded_by, uploaded_by_name, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(id, file.filename, sanitizePlainText(file.originalname, 180), url, file.mimetype, file.size, altText, caption, category, user.id, user.name, new Date().toISOString());

      recordAuditLog({
        actorId: user.id,
        actorName: user.name,
        actorRole: user.role,
        action: 'media.uploaded',
        entityType: 'media',
        entityId: id,
        details: `Uploaded "${file.originalname}" (${file.mimetype}, ${file.size} bytes).`,
      });
      const row = db.prepare('SELECT * FROM media_assets WHERE id = ?').get(id) as Record<string, unknown>;
      res.status(201).json({ asset: mapMediaRow(row) });
    });
  });

  app.put('/api/admin/media/:id', requireAuth, requireRoles('administrator', 'editor'), (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const existing = db.prepare('SELECT * FROM media_assets WHERE id = ?').get(req.params.id) as Record<string, unknown> | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Media asset not found.' });
      return;
    }
    const altText = sanitizePlainText(req.body?.altText, 240);
    const caption = sanitizePlainText(req.body?.caption, 240);
    const category = sanitizePlainText(req.body?.category, 60) || String(existing.category);
    if (!altText || altText.length < 4) {
      res.status(400).json({ error: 'Descriptive alt text is required.' });
      return;
    }
    db.prepare('UPDATE media_assets SET alt_text = ?, caption = ?, category = ? WHERE id = ?').run(altText, caption, category, req.params.id);
    recordAuditLog({
      actorId: user.id,
      actorName: user.name,
      actorRole: user.role,
      action: 'media.updated',
      entityType: 'media',
      entityId: req.params.id,
      details: `Updated metadata for "${existing.original_name}".`,
    });
    const updated = db.prepare('SELECT * FROM media_assets WHERE id = ?').get(req.params.id) as Record<string, unknown>;
    res.json({ asset: mapMediaRow(updated) });
  });

  app.delete('/api/admin/media/:id', requireAuth, requireRoles('administrator', 'editor'), (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const existing = db.prepare('SELECT * FROM media_assets WHERE id = ?').get(req.params.id) as Record<string, unknown> | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Media asset not found.' });
      return;
    }
    const url = String(existing.url || '');
    if (url.startsWith('/uploads/')) {
      const resolved = path.resolve(UPLOADS_DIR, path.basename(url));
      if (resolved.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(resolved)) fs.unlinkSync(resolved);
    }
    db.prepare('DELETE FROM media_assets WHERE id = ?').run(req.params.id);
    recordAuditLog({
      actorId: user.id,
      actorName: user.name,
      actorRole: user.role,
      action: 'media.deleted',
      entityType: 'media',
      entityId: req.params.id,
      details: `Deleted media asset "${existing.original_name}".`,
    });
    res.json({ ok: true });
  });

  app.get('/api/admin/audit', requireAuth, (req, res) => {
    const actionFilter = sanitizePlainText(req.query.action, 60);
    let sql = 'SELECT * FROM audit_logs WHERE 1=1';
    const params: unknown[] = [];
    if (actionFilter && actionFilter !== 'all') {
      sql += ' AND action LIKE ?';
      params.push(`${actionFilter}%`);
    }
    sql += ' ORDER BY created_at DESC LIMIT 120';
    const rows = db.prepare(sql).all(...params) as Array<Record<string, unknown>>;
    res.json({ logs: rows.map(mapAuditRow) });
  });

  app.get('/api/admin/users', requireAuth, requireRoles('administrator'), (_req, res) => {
    const rows = db.prepare('SELECT id, email, name, role, created_at FROM users ORDER BY created_at ASC').all() as Array<Record<string, unknown>>;
    res.json({ users: rows.map(mapUserRow), roleCapabilities: ROLE_CAPABILITIES });
  });

  app.post('/api/admin/users', requireAuth, requireRoles('administrator'), (req: AuthenticatedRequest, res) => {
    const admin = req.user!;
    const name = sanitizePlainText(req.body?.name, 120);
    const email = sanitizePlainText(req.body?.email, 160).toLowerCase();
    const role = req.body?.role as UserRole;
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!name || name.length < 2 || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Valid name and email are required.' });
      return;
    }
    if (!['administrator', 'editor', 'reviewer', 'author'].includes(role) || password.length < 10) {
      res.status(400).json({ error: 'Valid role and password (10+ characters) are required.' });
      return;
    }
    if (db.prepare('SELECT id FROM users WHERE email = ?').get(email)) {
      res.status(409).json({ error: 'An account with that email already exists.' });
      return;
    }

    const id = `usr-${crypto.randomUUID()}`;
    const { hash, salt } = hashPassword(password);
    db.prepare(`INSERT INTO users (id, email, name, role, password_hash, password_salt, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`).run(
      id,
      email,
      name,
      role,
      hash,
      salt,
      new Date().toISOString()
    );
    recordAuditLog({
      actorId: admin.id,
      actorName: admin.name,
      actorRole: admin.role,
      action: 'user.created',
      entityType: 'user',
      entityId: id,
      details: `Created ${role} account for ${name} (${email}).`,
    });
    const created = db.prepare('SELECT id, email, name, role, created_at FROM users WHERE id = ?').get(id) as Record<string, unknown>;
    res.status(201).json({ user: mapUserRow(created) });
  });

  app.post('/api/admin/users/seed-sandbox', requireAuth, requireRoles('administrator'), (req: AuthenticatedRequest, res) => {
    const admin = req.user!;
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (password.length < 10) {
      res.status(400).json({ error: 'Provide a temporary sandbox password of at least 10 characters.' });
      return;
    }
    const templates: Array<{ email: string; name: string; role: UserRole }> = [
      { email: 'author@demo.tourismsask.local', name: 'Avery Chen (Demo Author)', role: 'author' },
      { email: 'editor@demo.tourismsask.local', name: 'Jordan Makokis (Demo Editor)', role: 'editor' },
      { email: 'reviewer@demo.tourismsask.local', name: 'Priya Patel (Demo Reviewer)', role: 'reviewer' },
    ];
    let createdCount = 0;
    for (const tpl of templates) {
      if (db.prepare('SELECT id FROM users WHERE email = ?').get(tpl.email)) continue;
      const { hash, salt } = hashPassword(password);
      db.prepare(`INSERT INTO users (id, email, name, role, password_hash, password_salt, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`).run(
        `usr-${crypto.randomUUID()}`,
        tpl.email,
        tpl.name,
        tpl.role,
        hash,
        salt,
        new Date().toISOString()
      );
      createdCount += 1;
    }
    recordAuditLog({
      actorId: admin.id,
      actorName: admin.name,
      actorRole: admin.role,
      action: 'user.sandbox_provisioned',
      entityType: 'user',
      entityId: 'sandbox-roles',
      details: `Provisioned ${createdCount} sandbox role accounts.`,
    });
    const rows = db.prepare('SELECT id, email, name, role, created_at FROM users ORDER BY created_at ASC').all() as Array<Record<string, unknown>>;
    res.status(201).json({ createdCount, users: rows.map(mapUserRow) });
  });

  // ---------------------------------------------------------------------------
  // PROTECTED CMS: SITE SETTINGS & REUSABLE NAVIGATION CONTENT
  // ---------------------------------------------------------------------------
  app.get('/api/admin/site-config', requireAuth, (_req, res) => {
    res.json({ config: getSiteConfig() });
  });

  app.put('/api/admin/site-config', requireAuth, requireRoles('administrator', 'editor'), (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const current = getSiteConfig();
    const b = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;

    const rawLinks = Array.isArray(b.footerHelpfulLinks) ? b.footerHelpfulLinks : current.footerHelpfulLinks;
    const footerHelpfulLinks: NavLinkItem[] = rawLinks
      .slice(0, 12)
      .map((item) => {
        const obj = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
        const label = sanitizePlainText(obj.label, 80);
        const href = sanitizeSafeUrl(obj.href);
        if (!label || !href) return null;
        return {
          label,
          href,
          external: Boolean(obj.external || /^https?:\/\//i.test(href)),
          requiresDiscretion: Boolean(obj.requiresDiscretion),
        } as NavLinkItem;
      })
      .filter((x): x is NavLinkItem => Boolean(x));

    const nextPayload: SiteConfigPayload = {
      heroHeading: sanitizePlainText(b.heroHeading, 120) || current.heroHeading,
      heroSubheading: sanitizePlainText(b.heroSubheading, 240) || current.heroSubheading,
      heroLocationLabel: sanitizePlainText(b.heroLocationLabel, 140) || current.heroLocationLabel,
      heroImageUrl: sanitizeSafeImageUrl(b.heroImageUrl) || current.heroImageUrl,
      heroImageAlt: sanitizePlainText(b.heroImageAlt, 240) || current.heroImageAlt,
      splitBannerHeading: sanitizePlainText(b.splitBannerHeading, 120) || current.splitBannerHeading,
      splitBannerBody: sanitizePlainText(b.splitBannerBody, 500) || current.splitBannerBody,
      splitBannerCtaLabel: sanitizePlainText(b.splitBannerCtaLabel, 60) || current.splitBannerCtaLabel,
      splitBannerCtaUrl: sanitizeSafeUrl(b.splitBannerCtaUrl) || current.splitBannerCtaUrl,
      splitBannerImageUrl: sanitizeSafeImageUrl(b.splitBannerImageUrl) || current.splitBannerImageUrl,
      splitBannerImageAlt: sanitizePlainText(b.splitBannerImageAlt, 240) || current.splitBannerImageAlt,
      travelZonesHeading: sanitizePlainText(b.travelZonesHeading, 120) || current.travelZonesHeading,
      travelZonesSubheading: sanitizePlainText(b.travelZonesSubheading, 240) || current.travelZonesSubheading,
      ctaBannerHeading: sanitizePlainText(b.ctaBannerHeading, 120) || current.ctaBannerHeading,
      communityGalleryTitle: sanitizePlainText(b.communityGalleryTitle, 80) || current.communityGalleryTitle,
      newsletterHeading: sanitizePlainText(b.newsletterHeading, 100) || current.newsletterHeading,
      newsletterBody: sanitizePlainText(b.newsletterBody, 240) || current.newsletterBody,
      newsletterButtonLabel: sanitizePlainText(b.newsletterButtonLabel, 40) || current.newsletterButtonLabel,
      treatyLandAcknowledgement: sanitizePlainText(b.treatyLandAcknowledgement, 800) || current.treatyLandAcknowledgement,
      footerHelpfulLinks: footerHelpfulLinks.length > 0 ? footerHelpfulLinks : current.footerHelpfulLinks,
    };

    const saved = saveSiteConfig(nextPayload, user.id, user.name);
    recordAuditLog({
      actorId: user.id,
      actorName: user.name,
      actorRole: user.role,
      action: 'site_config.updated',
      entityType: 'site_config',
      entityId: 'public_site',
      details: `Updated public site homepage banners, newsletter block, treaty acknowledgement, and ${saved.footerHelpfulLinks.length} footer helpful links.`,
    });

    res.json({ config: saved });
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({ server: { middlewareMode: true }, appType: 'spa' });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Tourism Saskatchewan Replica & Enterprise CMS running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
