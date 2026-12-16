import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import { createServer as createViteServer } from 'vite';
import {
  createContentRevision,
  createEventRevision,
  createListingRevision,
  createOfferRevision,
  getDb,
  getSiteConfig,
  initDatabase,
  mapAuditRow,
  mapContentRevisionRow,
  mapContentRow,
  mapEventRevisionRow,
  mapEventRow,
  mapListingRevisionRow,
  mapListingRow,
  mapMediaRow,
  mapOfferRevisionRow,
  mapOfferRow,
  mapSubmissionRow,
  recordAuditLog,
  todayYmd,
} from './server/db';
import {
  type AuthenticatedRequest,
  ROLE_CAPABILITIES,
  createSession,
  hashPassword,
  requireAuth,
  requireRoles,
  revokeSession,
  syncEnvBootstrapAdmin,
  verifyPassword,
} from './server/auth';
import {
  sanitizePlainText,
  sanitizeRichHtml,
  sanitizeSafeImageUrl,
  sanitizeSafeUrl,
  sanitizeSections,
  sanitizeSlug,
} from './server/sanitize';
import type {
  BusinessListing,
  ContentItem,
  ContentStatus,
  EventListing,
  ListingType,
  TravelOffer,
  TravelZoneSlug,
  UserRole,
} from './src/types/cms';

const PORT = Number(process.env.PORT) || 3000;
const VALID_ZONES = new Set<TravelZoneSlug>([
  'northern-lights-and-waterways',
  'unlimited-lakes-and-parkland',
  'prairie-life-and-city-lights',
  'living-skies-and-badlands',
]);
const VALID_LISTING_TYPES = new Set<ListingType>([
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
const VALID_CONTENT_TYPES = new Set(['destination', 'article', 'experience', 'campaign', 'page']);

// Rate limiter with periodic pruning
const rateBuckets = new Map<string, number[]>();
function createRateLimiter(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const key = `${req.path}:${req.ip || 'unknown'}`;
    const now = Date.now();
    const arr = (rateBuckets.get(key) || []).filter((t) => now - t < windowMs);
    if (arr.length >= maxRequests) {
      res.status(429).json({ error: 'Too many requests. Please try again in a minute.' });
      return;
    }
    arr.push(now);
    rateBuckets.set(key, arr);
    if (rateBuckets.size > 5000) {
      for (const [k, v] of rateBuckets.entries()) {
        if (v.every((t) => now - t >= windowMs)) rateBuckets.delete(k);
      }
    }
    next();
  };
}

// Uploads & magic bytes verification
const uploadsDir = path.resolve(process.cwd(), 'uploads');
fs.mkdirSync(uploadsDir, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadsDir),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      const safeExt = ext === '.png' ? '.png' : ext === '.webp' ? '.webp' : '.jpg';
      cb(null, `${crypto.randomUUID()}${safeExt}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPEG, PNG, and WebP images up to 5 MB are allowed.'));
    }
  },
});

function verifyImageMagicBytes(filePath: string): 'image/jpeg' | 'image/png' | 'image/webp' | null {
  try {
    const fd = fs.openSync(filePath, 'r');
    const buf = Buffer.alloc(12);
    const bytesRead = fs.readSync(fd, buf, 0, 12, 0);
    fs.closeSync(fd);
    if (bytesRead < 12) return null;
    if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
    if (
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47 &&
      buf[4] === 0x0d &&
      buf[5] === 0x0a &&
      buf[6] === 0x1a &&
      buf[7] === 0x0a
    ) {
      return 'image/png';
    }
    if (
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    ) {
      return 'image/webp';
    }
    return null;
  } catch {
    return null;
  }
}

// Workflow state machine
function computeWorkflowTransition(params: {
  currentStatus: ContentStatus;
  action: string;
  userRole: UserRole;
  isAuthorOwner: boolean;
  note?: string;
  scheduledPublishAt?: string;
  allowAdminDirectPublish?: boolean;
}): { ok: true; nextStatus: ContentStatus; reviewNote: string | null; scheduledPublishAt: string | null; publishedAtUpdate?: string } | { ok: false; status: number; error: string } {
  const { currentStatus, action, userRole, isAuthorOwner, note, scheduledPublishAt, allowAdminDirectPublish } = params;

  if (action === 'submit_review') {
    if (userRole === 'author' && !isAuthorOwner) {
      return { ok: false, status: 403, error: 'Authors can only submit their own drafts for review.' };
    }
    if (!['administrator', 'editor', 'author'].includes(userRole)) {
      return { ok: false, status: 403, error: 'Your role cannot submit items for review.' };
    }
    if (currentStatus !== 'draft' && !(currentStatus === 'archived' && ['administrator', 'editor'].includes(userRole))) {
      return { ok: false, status: 400, error: 'Only Draft items (or Archived items by Editors/Admins) can be submitted for review.' };
    }
    return { ok: true, nextStatus: 'in_review', reviewNote: note || null, scheduledPublishAt: null };
  }

  if (action === 'approve') {
    if (!['administrator', 'reviewer'].includes(userRole)) {
      return { ok: false, status: 403, error: 'Only Reviewers or Administrators can approve content.' };
    }
    if (currentStatus !== 'in_review') {
      return { ok: false, status: 400, error: 'Only items currently In Review can be approved.' };
    }
    return { ok: true, nextStatus: 'approved', reviewNote: note || null, scheduledPublishAt: null };
  }

  if (action === 'reject') {
    if (!['administrator', 'reviewer'].includes(userRole)) {
      return { ok: false, status: 403, error: 'Only Reviewers or Administrators can return content to draft.' };
    }
    if (!['in_review', 'approved'].includes(currentStatus)) {
      return { ok: false, status: 400, error: 'Only items In Review or Approved can be returned to draft.' };
    }
    if (!note || note.trim().length < 4) {
      return { ok: false, status: 400, error: 'A review note (minimum 4 characters) is required when returning to draft.' };
    }
    return { ok: true, nextStatus: 'draft', reviewNote: note.trim(), scheduledPublishAt: null };
  }

  if (action === 'schedule') {
    if (userRole !== 'administrator') {
      return { ok: false, status: 403, error: 'Only Administrators can schedule publication.' };
    }
    if (currentStatus !== 'approved' && !(allowAdminDirectPublish && ['draft', 'in_review', 'archived'].includes(currentStatus))) {
      return { ok: false, status: 400, error: 'Items must be Approved before scheduling publication.' };
    }
    if (!scheduledPublishAt || Number.isNaN(Date.parse(scheduledPublishAt)) || Date.parse(scheduledPublishAt) <= Date.now()) {
      return { ok: false, status: 400, error: 'Scheduled publication requires a valid future ISO date/time.' };
    }
    return { ok: true, nextStatus: 'scheduled', reviewNote: note || null, scheduledPublishAt: new Date(scheduledPublishAt).toISOString() };
  }

  if (action === 'publish') {
    if (userRole !== 'administrator') {
      return { ok: false, status: 403, error: 'Only Administrators can publish items live.' };
    }
    const allowedFromApproved = currentStatus === 'approved' || currentStatus === 'scheduled';
    if (!allowedFromApproved && !(allowAdminDirectPublish && ['draft', 'in_review', 'archived'].includes(currentStatus))) {
      return { ok: false, status: 400, error: 'Items must be Approved before publishing live.' };
    }
    return {
      ok: true,
      nextStatus: 'published',
      reviewNote: note || null,
      scheduledPublishAt: null,
      publishedAtUpdate: new Date().toISOString(),
    };
  }

  if (action === 'unpublish') {
    if (!['administrator', 'editor'].includes(userRole)) {
      return { ok: false, status: 403, error: 'Only Editors or Administrators can unpublish items.' };
    }
    return { ok: true, nextStatus: 'draft', reviewNote: note || null, scheduledPublishAt: null };
  }

  if (action === 'archive') {
    if (!['administrator', 'editor'].includes(userRole)) {
      return { ok: false, status: 403, error: 'Only Editors or Administrators can archive items.' };
    }
    return { ok: true, nextStatus: 'archived', reviewNote: note || null, scheduledPublishAt: null };
  }

  return { ok: false, status: 400, error: `Unsupported workflow action: ${action}` };
}

function runScheduledPublisher(): void {
  const db = getDb();
  const now = new Date().toISOString();
  const today = todayYmd();

  const duePages = db
    .prepare(`SELECT id, title FROM content_items WHERE status = 'scheduled' AND scheduled_publish_at <= ?`)
    .all(now) as { id: string; title: string }[];
  for (const p of duePages) {
    db.prepare(
      `UPDATE content_items SET status = 'published', scheduled_publish_at = NULL, published_at = COALESCE(published_at, ?), updated_at = ? WHERE id = ?`
    ).run(now, now, p.id);
    recordAuditLog({
      actorId: 'system-scheduler',
      actorName: 'Scheduled Publisher',
      actorRole: 'system',
      action: 'content.scheduled_published',
      entityType: 'content',
      entityId: p.id,
      details: `Auto-published scheduled page "${p.title}"`,
    });
  }

  const dueListings = db
    .prepare(`SELECT id, name FROM business_listings WHERE status = 'scheduled' AND scheduled_publish_at <= ?`)
    .all(now) as { id: string; name: string }[];
  for (const l of dueListings) {
    db.prepare(
      `UPDATE business_listings SET status = 'published', scheduled_publish_at = NULL, published_at = COALESCE(published_at, ?), updated_at = ? WHERE id = ?`
    ).run(now, now, l.id);
    recordAuditLog({
      actorId: 'system-scheduler',
      actorName: 'Scheduled Publisher',
      actorRole: 'system',
      action: 'listing.scheduled_published',
      entityType: 'listing',
      entityId: l.id,
      details: `Auto-published scheduled listing "${l.name}"`,
    });
  }

  const dueEvents = db
    .prepare(`SELECT id, title FROM event_listings WHERE status = 'scheduled' AND scheduled_publish_at <= ? AND end_date >= ?`)
    .all(now, today) as { id: string; title: string }[];
  for (const ev of dueEvents) {
    db.prepare(
      `UPDATE event_listings SET status = 'published', scheduled_publish_at = NULL, published_at = COALESCE(published_at, ?), updated_at = ? WHERE id = ?`
    ).run(now, now, ev.id);
    recordAuditLog({
      actorId: 'system-scheduler',
      actorName: 'Scheduled Publisher',
      actorRole: 'system',
      action: 'event.scheduled_published',
      entityType: 'event',
      entityId: ev.id,
      details: `Auto-published scheduled event "${ev.title}"`,
    });
  }

  const dueOffers = db
    .prepare(`SELECT id, title FROM travel_offers WHERE status = 'scheduled' AND scheduled_publish_at <= ? AND valid_until >= ?`)
    .all(now, today) as { id: string; title: string }[];
  for (const off of dueOffers) {
    db.prepare(
      `UPDATE travel_offers SET status = 'published', scheduled_publish_at = NULL, published_at = COALESCE(published_at, ?), updated_at = ? WHERE id = ?`
    ).run(now, now, off.id);
    recordAuditLog({
      actorId: 'system-scheduler',
      actorName: 'Scheduled Publisher',
      actorRole: 'system',
      action: 'offer.scheduled_published',
      entityType: 'offer',
      entityId: off.id,
      details: `Auto-published scheduled travel offer "${off.title}"`,
    });
  }
}

function toPublicContent(item: ContentItem) {
  return {
    id: item.id,
    slug: item.slug,
    title: item.title,
    contentType: item.contentType,
    region: item.region,
    category: item.category,
    excerpt: item.excerpt,
    bodyHtml: item.bodyHtml,
    heroImageUrl: item.heroImageUrl,
    heroImageAlt: item.heroImageAlt,
    sections: item.sections,
    seoTitle: item.seoTitle,
    seoDescription: item.seoDescription,
    publishedAt: item.publishedAt,
    updatedAt: item.updatedAt,
    authorName: item.authorName,
  };
}

function toPublicListing(item: BusinessListing) {
  return {
    id: item.id,
    slug: item.slug,
    name: item.name,
    listingType: item.listingType,
    subcategories: item.subcategories,
    travelZone: item.travelZone,
    community: item.community,
    shortDescription: item.shortDescription,
    fullDescriptionHtml: item.fullDescriptionHtml,
    primaryImageUrl: item.primaryImageUrl,
    primaryImageAlt: item.primaryImageAlt,
    gallery: item.gallery,
    address: item.address,
    postalCode: item.postalCode,
    latitude: item.latitude,
    longitude: item.longitude,
    phone: item.phone,
    email: item.email,
    websiteUrl: item.websiteUrl,
    socialLinks: item.socialLinks,
    seasonalAvailability: item.seasonalAvailability,
    openingHours: item.openingHours,
    amenities: item.amenities,
    activities: item.activities,
    accessibilityInfo: item.accessibilityInfo,
    seoTitle: item.seoTitle,
    seoDescription: item.seoDescription,
    publishedAt: item.publishedAt,
    updatedAt: item.updatedAt,
  };
}

function toPublicEvent(item: EventListing) {
  return {
    id: item.id,
    slug: item.slug,
    title: item.title,
    category: item.category,
    travelZone: item.travelZone,
    community: item.community,
    venueName: item.venueName,
    address: item.address,
    startDate: item.startDate,
    endDate: item.endDate,
    startTime: item.startTime,
    endTime: item.endTime,
    recurrenceInfo: item.recurrenceInfo,
    shortDescription: item.shortDescription,
    fullDescriptionHtml: item.fullDescriptionHtml,
    primaryImageUrl: item.primaryImageUrl,
    primaryImageAlt: item.primaryImageAlt,
    externalEventUrl: item.externalEventUrl,
    ticketUrl: item.ticketUrl,
    organizerName: item.organizerName,
    relatedListingId: item.relatedListingId,
    seoTitle: item.seoTitle,
    seoDescription: item.seoDescription,
    publishedAt: item.publishedAt,
    updatedAt: item.updatedAt,
  };
}

function toPublicOffer(item: TravelOffer) {
  return {
    id: item.id,
    slug: item.slug,
    title: item.title,
    offerCategory: item.offerCategory,
    travelZone: item.travelZone,
    shortDescription: item.shortDescription,
    fullDescriptionHtml: item.fullDescriptionHtml,
    eligibility: item.eligibility,
    priceOrSavings: item.priceOrSavings,
    validFrom: item.validFrom,
    validUntil: item.validUntil,
    promoImageUrl: item.promoImageUrl,
    promoImageAlt: item.promoImageAlt,
    bookingUrl: item.bookingUrl,
    operatorListingId: item.operatorListingId,
    operatorName: item.operatorName,
    seoTitle: item.seoTitle,
    seoDescription: item.seoDescription,
    publishedAt: item.publishedAt,
    updatedAt: item.updatedAt,
  };
}

async function startServer() {
  initDatabase();
  syncEnvBootstrapAdmin();
  runScheduledPublisher();
  const schedulerTimer = setInterval(runScheduledPublisher, 15_000);

  const app = express();
  app.set('trust proxy', 1);

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  app.use(express.json({ limit: '2mb' }));

  app.get('/healthz', (_req, res) => res.json({ status: 'ok' }));

  app.get('/uploads/:filename', (req, res) => {
    const filename = path.basename(req.params.filename || '');
    if (!/^[a-zA-Z0-9._-]+$/.test(filename)) {
      res.status(400).json({ error: 'Invalid filename' });
      return;
    }
    const target = path.join(uploadsDir, filename);
    if (!fs.existsSync(target)) {
      res.status(404).json({ error: 'File not found' });
      return;
    }
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.sendFile(target);
  });

  app.use(
    '/official-media',
    express.static(path.resolve(process.cwd(), 'public/official-media'), {
      maxAge: '1d',
      fallthrough: false,
    })
  );

  // SEO endpoints
  app.get('/robots.txt', (req, res) => {
    const origin = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
    res.type('text/plain').send(
      `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /preview\nDisallow: /api/admin\n\nSitemap: ${origin}/sitemap.xml\n`
    );
  });

  app.get('/sitemap.xml', (req, res) => {
    runScheduledPublisher();
    const db = getDb();
    const origin = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
    const today = todayYmd();
    const staticPaths = [
      '/',
      '/get-inspired',
      '/blog',
      '/photo-contest',
      '/videos',
      '/things-to-do',
      '/things-to-do/outdoor-activities',
      '/places-to-go',
      '/places-to-go/parks/provincial-parks',
      '/places-to-go/parks/national-parks',
      '/places-to-go/parks/regional-parks',
      '/trip-planning',
      '/trip-planning/experience-providers/events',
      '/trip-planning/travel-offers',
      '/explore-living-skies',
      '/contact-us',
      '/newsletter-signup',
      '/operator-submission',
      '/sitemap',
    ];
    const urls = new Set<string>(staticPaths);
    const pages = db.prepare(`SELECT slug, content_type FROM content_items WHERE status = 'published'`).all() as {
      slug: string;
      content_type: string;
    }[];
    for (const p of pages) {
      if (p.content_type === 'destination') urls.add(`/places-to-go/travel-zones/${p.slug}`);
      else if (p.content_type === 'article') urls.add(`/blog/${p.slug}`);
      else if (p.content_type === 'campaign') urls.add(`/campaigns/${p.slug}`);
      else if (p.content_type === 'experience') urls.add(`/things-to-do/${p.slug}`);
      else urls.add(`/page/${p.slug}`);
    }
    const listings = db.prepare(`SELECT slug FROM business_listings WHERE status = 'published'`).all() as { slug: string }[];
    for (const l of listings) urls.add(`/listings/${l.slug}`);
    const events = db
      .prepare(`SELECT slug FROM event_listings WHERE status = 'published' AND end_date >= ?`)
      .all(today) as { slug: string }[];
    for (const e of events) urls.add(`/events/${e.slug}`);
    const offers = db
      .prepare(`SELECT slug FROM travel_offers WHERE status = 'published' AND valid_until >= ?`)
      .all(today) as { slug: string }[];
    for (const o of offers) urls.add(`/travel-offers/${o.slug}`);

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${Array.from(
      urls
    )
      .map((u) => `  <url><loc>${origin}${u}</loc></url>`)
      .join('\n')}\n</urlset>`;
    res.type('application/xml').send(xml);
  });

  // ---------------------------------------------------------------------------
  // PUBLIC API (/api/public/*)
  // ---------------------------------------------------------------------------
  app.get('/api/public/site-config', (_req, res) => {
    res.json({ config: getSiteConfig() });
  });

  app.get('/api/public/pages', (req, res) => {
    runScheduledPublisher();
    const db = getDb();
    const type = typeof req.query.type === 'string' ? req.query.type : '';
    const region = typeof req.query.region === 'string' ? req.query.region : '';
    let sql = `SELECT * FROM content_items WHERE status = 'published'`;
    const params: unknown[] = [];
    if (type) {
      sql += ` AND content_type = ?`;
      params.push(type);
    }
    if (region) {
      sql += ` AND region = ?`;
      params.push(region);
    }
    sql += ` ORDER BY COALESCE(published_at, updated_at) DESC`;
    const rows = db.prepare(sql).all(...params) as Record<string, unknown>[];
    res.json({ items: rows.map((r) => toPublicContent(mapContentRow(r))) });
  });

  app.get('/api/public/pages/:slug', (req, res) => {
    runScheduledPublisher();
    const db = getDb();
    const slug = sanitizeSlug(req.params.slug);
    const row = db.prepare(`SELECT * FROM content_items WHERE slug = ? AND status = 'published'`).get(slug) as
      | Record<string, unknown>
      | undefined;
    if (!row) {
      res.status(404).json({ error: 'Page not found.' });
      return;
    }
    res.json({ item: toPublicContent(mapContentRow(row)) });
  });

  app.get('/api/public/stories', (req, res) => {
    runScheduledPublisher();
    const db = getDb();
    const q = sanitizePlainText(req.query.q, 120).toLowerCase();
    const zone = typeof req.query.zone === 'string' ? req.query.zone : '';
    const tag = typeof req.query.tag === 'string' ? req.query.tag : '';
    const sort = typeof req.query.sort === 'string' ? req.query.sort : 'newest';
    const page = Math.max(1, Number(req.query.page) || 1);
    const pageSize = Math.min(48, Math.max(1, Number(req.query.pageSize) || 12));

    const allPublished = (
      db.prepare(`SELECT * FROM content_items WHERE status = 'published' AND content_type = 'article'`).all() as Record<
        string,
        unknown
      >[]
    ).map(mapContentRow);

    const zones = Array.from(new Set(allPublished.map((s) => s.region).filter(Boolean)));
    const tags = Array.from(new Set(allPublished.map((s) => s.category).filter(Boolean)));

    let filtered = allPublished.filter((item) => {
      if (zone && item.region !== zone) return false;
      if (tag && item.category !== tag) return false;
      if (q) {
        const hay = `${item.title} ${item.excerpt} ${item.category} ${item.region}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sort === 'oldest') {
      filtered.sort((a, b) => (a.publishedAt || a.createdAt).localeCompare(b.publishedAt || b.createdAt));
    } else if (sort === 'title_asc') {
      filtered.sort((a, b) => a.title.localeCompare(b.title));
    } else {
      filtered.sort((a, b) => (b.publishedAt || b.createdAt).localeCompare(a.publishedAt || a.createdAt));
    }

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const sliced = filtered.slice((page - 1) * pageSize, page * pageSize).map(toPublicContent);
    res.json({ items: sliced, total, page, pageSize, totalPages, facets: { zones, tags } });
  });

  app.get('/api/public/listings', (req, res) => {
    runScheduledPublisher();
    const db = getDb();
    const category = typeof req.query.category === 'string' ? req.query.category : '';
    const zone = typeof req.query.zone === 'string' ? req.query.zone : '';
    const community = typeof req.query.community === 'string' ? req.query.community : '';
    const tag = typeof req.query.tag === 'string' ? req.query.tag : '';
    const q = sanitizePlainText(req.query.q, 120).toLowerCase();
    const sort = typeof req.query.sort === 'string' ? req.query.sort : 'name_asc';
    const page = Math.max(1, Number(req.query.page) || 1);
    const pageSize = Math.min(250, Math.max(1, Number(req.query.pageSize) || 12));

    const all = (
      db.prepare(`SELECT * FROM business_listings WHERE status = 'published'`).all() as Record<string, unknown>[]
    ).map(mapListingRow);

    const byCategory = category ? all.filter((l) => l.listingType === category) : all;
    const tags = Array.from(new Set(byCategory.flatMap((l) => l.subcategories))).sort();
    const amenities = Array.from(new Set(byCategory.flatMap((l) => l.amenities))).sort();
    const communities = Array.from(new Set(byCategory.map((l) => l.community).filter(Boolean))).sort();

    const filtered = byCategory.filter((l) => {
      if (zone && l.travelZone !== zone) return false;
      if (community && l.community !== community) return false;
      if (tag && !l.subcategories.includes(tag) && !l.amenities.includes(tag)) return false;
      if (q) {
        const hay = `${l.name} ${l.community} ${l.shortDescription} ${l.subcategories.join(' ')} ${l.amenities.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sort === 'name_desc') filtered.sort((a, b) => b.name.localeCompare(a.name));
    else if (sort === 'updated_desc') filtered.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    else filtered.sort((a, b) => a.name.localeCompare(b.name));

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const items = filtered.slice((page - 1) * pageSize, page * pageSize).map(toPublicListing);
    res.json({ items, total, page, pageSize, totalPages, facets: { tags, amenities, communities } });
  });

  app.get('/api/public/listings/:slug', (req, res) => {
    runScheduledPublisher();
    const db = getDb();
    const slug = sanitizeSlug(req.params.slug);
    const row = db.prepare(`SELECT * FROM business_listings WHERE slug = ? AND status = 'published'`).get(slug) as
      | Record<string, unknown>
      | undefined;
    if (!row) {
      res.status(404).json({ error: 'Listing not found.' });
      return;
    }
    const item = mapListingRow(row);
    const today = todayYmd();
    const relatedEvents = (
      db
        .prepare(
          `SELECT * FROM event_listings WHERE related_listing_id = ? AND status = 'published' AND end_date >= ? ORDER BY start_date ASC`
        )
        .all(item.id, today) as Record<string, unknown>[]
    ).map((r) => toPublicEvent(mapEventRow(r)));
    const relatedOffers = (
      db
        .prepare(
          `SELECT * FROM travel_offers WHERE operator_listing_id = ? AND status = 'published' AND valid_until >= ? ORDER BY valid_until ASC`
        )
        .all(item.id, today) as Record<string, unknown>[]
    ).map((r) => toPublicOffer(mapOfferRow(r)));

    res.json({ item: toPublicListing(item), relatedEvents, relatedOffers });
  });

  app.get('/api/public/events', (req, res) => {
    runScheduledPublisher();
    const db = getDb();
    const zone = typeof req.query.zone === 'string' ? req.query.zone : '';
    const category = typeof req.query.category === 'string' ? req.query.category : '';
    const includePast = req.query.includePast === 'true';
    const q = sanitizePlainText(req.query.q, 120).toLowerCase();
    const sort = typeof req.query.sort === 'string' ? req.query.sort : 'date_asc';
    const page = Math.max(1, Number(req.query.page) || 1);
    const pageSize = Math.min(250, Math.max(1, Number(req.query.pageSize) || 12));
    const today = todayYmd();

    const all = (
      db.prepare(`SELECT * FROM event_listings WHERE status = 'published'`).all() as Record<string, unknown>[]
    ).map(mapEventRow);
    const categories = Array.from(new Set(all.map((e) => e.category).filter(Boolean))).sort();

    const filtered = all.filter((e) => {
      if (!includePast && e.endDate < today) return false;
      if (zone && e.travelZone !== zone) return false;
      if (category && e.category !== category) return false;
      if (q) {
        const hay = `${e.title} ${e.community} ${e.venueName} ${e.shortDescription} ${e.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sort === 'date_desc') filtered.sort((a, b) => b.startDate.localeCompare(a.startDate));
    else if (sort === 'title_asc') filtered.sort((a, b) => a.title.localeCompare(b.title));
    else filtered.sort((a, b) => a.startDate.localeCompare(b.startDate));

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const items = filtered.slice((page - 1) * pageSize, page * pageSize).map(toPublicEvent);
    res.json({ items, total, page, pageSize, totalPages, facets: { categories } });
  });

  app.get('/api/public/events/:slug', (req, res) => {
    runScheduledPublisher();
    const db = getDb();
    const slug = sanitizeSlug(req.params.slug);
    const row = db.prepare(`SELECT * FROM event_listings WHERE slug = ? AND status = 'published'`).get(slug) as
      | Record<string, unknown>
      | undefined;
    if (!row) {
      res.status(404).json({ error: 'Event not found.' });
      return;
    }
    const item = mapEventRow(row);
    const isExpired = item.endDate < todayYmd();
    let relatedListing = null;
    if (item.relatedListingId) {
      const lrow = db
        .prepare(`SELECT * FROM business_listings WHERE id = ? AND status = 'published'`)
        .get(item.relatedListingId) as Record<string, unknown> | undefined;
      if (lrow) relatedListing = toPublicListing(mapListingRow(lrow));
    }
    res.json({ item: toPublicEvent(item), isExpired, relatedListing });
  });

  app.get('/api/public/offers', (req, res) => {
    runScheduledPublisher();
    const db = getDb();
    const zone = typeof req.query.zone === 'string' ? req.query.zone : '';
    const category = typeof req.query.category === 'string' ? req.query.category : '';
    const q = sanitizePlainText(req.query.q, 120).toLowerCase();
    const sort = typeof req.query.sort === 'string' ? req.query.sort : 'expiring_soon';
    const page = Math.max(1, Number(req.query.page) || 1);
    const pageSize = Math.min(250, Math.max(1, Number(req.query.pageSize) || 12));
    const today = todayYmd();

    const active = (
      db
        .prepare(`SELECT * FROM travel_offers WHERE status = 'published' AND valid_until >= ?`)
        .all(today) as Record<string, unknown>[]
    ).map(mapOfferRow);
    const categories = Array.from(new Set(active.map((o) => o.offerCategory).filter(Boolean))).sort();

    const filtered = active.filter((o) => {
      if (zone && o.travelZone !== zone) return false;
      if (category && o.offerCategory !== category) return false;
      if (q) {
        const hay = `${o.title} ${o.operatorName} ${o.shortDescription} ${o.priceOrSavings} ${o.offerCategory}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sort === 'title_asc') filtered.sort((a, b) => a.title.localeCompare(b.title));
    else if (sort === 'newest') filtered.sort((a, b) => (b.publishedAt || b.createdAt).localeCompare(a.publishedAt || a.createdAt));
    else filtered.sort((a, b) => a.validUntil.localeCompare(b.validUntil));

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const items = filtered.slice((page - 1) * pageSize, page * pageSize).map(toPublicOffer);
    res.json({ items, total, page, pageSize, totalPages, facets: { categories } });
  });

  app.get('/api/public/offers/:slug', (req, res) => {
    runScheduledPublisher();
    const db = getDb();
    const slug = sanitizeSlug(req.params.slug);
    const today = todayYmd();
    const row = db
      .prepare(`SELECT * FROM travel_offers WHERE slug = ? AND status = 'published' AND valid_until >= ?`)
      .get(slug, today) as Record<string, unknown> | undefined;
    if (!row) {
      res.status(404).json({ error: 'Travel offer not found or expired.' });
      return;
    }
    const item = mapOfferRow(row);
    let operatorListing = null;
    if (item.operatorListingId) {
      const lrow = db
        .prepare(`SELECT * FROM business_listings WHERE id = ? AND status = 'published'`)
        .get(item.operatorListingId) as Record<string, unknown> | undefined;
      if (lrow) operatorListing = toPublicListing(mapListingRow(lrow));
    }
    res.json({ item: toPublicOffer(item), operatorListing });
  });

  app.get('/api/public/search', (req, res) => {
    runScheduledPublisher();
    const db = getDb();
    const q = sanitizePlainText(req.query.q, 120).toLowerCase();
    const kind = typeof req.query.kind === 'string' ? req.query.kind : 'all';
    const zone = typeof req.query.zone === 'string' ? req.query.zone : '';
    const sort = typeof req.query.sort === 'string' ? req.query.sort : 'relevance';
    const page = Math.max(1, Number(req.query.page) || 1);
    const pageSize = Math.min(48, Math.max(1, Number(req.query.pageSize) || 12));
    const today = todayYmd();

    const hits: Array<{
      kind: 'page' | 'article' | 'destination' | 'listing' | 'event' | 'offer';
      id: string;
      slug: string;
      title: string;
      excerpt: string;
      imageUrl: string;
      imageAlt: string;
      travelZone: string;
      category: string;
      href: string;
      badge: string;
      metaDate?: string;
      score: number;
    }> = [];

    const scoreMatch = (title: string, body: string) => {
      if (!q) return 1;
      const tl = title.toLowerCase();
      const bl = body.toLowerCase();
      if (tl === q) return 100;
      if (tl.includes(q)) return 50;
      if (bl.includes(q)) return 20;
      return 0;
    };

    const pages = (
      db.prepare(`SELECT * FROM content_items WHERE status = 'published'`).all() as Record<string, unknown>[]
    ).map(mapContentRow);
    for (const p of pages) {
      const k =
        p.contentType === 'article' ? 'article' : p.contentType === 'destination' ? 'destination' : 'page';
      if (kind !== 'all' && kind !== k) continue;
      if (zone && p.region !== zone) continue;
      const sc = scoreMatch(p.title, `${p.excerpt} ${p.category} ${p.region}`);
      if (sc === 0) continue;
      const href =
        p.contentType === 'destination'
          ? `/places-to-go/travel-zones/${p.slug}`
          : p.contentType === 'article'
            ? `/blog/${p.slug}`
            : p.contentType === 'campaign'
              ? `/campaigns/${p.slug}`
              : p.contentType === 'experience'
                ? `/things-to-do/${p.slug}`
                : `/page/${p.slug}`;
      hits.push({
        kind: k,
        id: p.id,
        slug: p.slug,
        title: p.title,
        excerpt: p.excerpt,
        imageUrl: p.heroImageUrl,
        imageAlt: p.heroImageAlt,
        travelZone: p.region,
        category: p.category,
        href,
        badge: p.contentType === 'destination' ? 'Travel Zone' : p.contentType === 'article' ? 'Sask Story' : 'Guide',
        metaDate: p.publishedAt || p.updatedAt,
        score: sc,
      });
    }

    if (kind === 'all' || kind === 'listing') {
      const listings = (
        db.prepare(`SELECT * FROM business_listings WHERE status = 'published'`).all() as Record<string, unknown>[]
      ).map(mapListingRow);
      for (const l of listings) {
        if (zone && l.travelZone !== zone) continue;
        const sc = scoreMatch(l.name, `${l.shortDescription} ${l.community} ${l.subcategories.join(' ')}`);
        if (sc === 0) continue;
        hits.push({
          kind: 'listing',
          id: l.id,
          slug: l.slug,
          title: l.name,
          excerpt: l.shortDescription,
          imageUrl: l.primaryImageUrl,
          imageAlt: l.primaryImageAlt,
          travelZone: l.travelZone,
          category: l.listingType,
          href: `/listings/${l.slug}`,
          badge: l.community || 'Operator',
          score: sc,
        });
      }
    }

    if (kind === 'all' || kind === 'event') {
      const events = (
        db
          .prepare(`SELECT * FROM event_listings WHERE status = 'published' AND end_date >= ?`)
          .all(today) as Record<string, unknown>[]
      ).map(mapEventRow);
      for (const e of events) {
        if (zone && e.travelZone !== zone) continue;
        const sc = scoreMatch(e.title, `${e.shortDescription} ${e.community} ${e.venueName}`);
        if (sc === 0) continue;
        hits.push({
          kind: 'event',
          id: e.id,
          slug: e.slug,
          title: e.title,
          excerpt: e.shortDescription,
          imageUrl: e.primaryImageUrl,
          imageAlt: e.primaryImageAlt,
          travelZone: e.travelZone,
          category: e.category,
          href: `/events/${e.slug}`,
          badge: `${e.startDate}`,
          metaDate: e.startDate,
          score: sc,
        });
      }
    }

    if (kind === 'all' || kind === 'offer') {
      const offers = (
        db
          .prepare(`SELECT * FROM travel_offers WHERE status = 'published' AND valid_until >= ?`)
          .all(today) as Record<string, unknown>[]
      ).map(mapOfferRow);
      for (const o of offers) {
        if (zone && o.travelZone !== zone) continue;
        const sc = scoreMatch(o.title, `${o.shortDescription} ${o.operatorName} ${o.priceOrSavings}`);
        if (sc === 0) continue;
        hits.push({
          kind: 'offer',
          id: o.id,
          slug: o.slug,
          title: o.title,
          excerpt: o.shortDescription,
          imageUrl: o.promoImageUrl,
          imageAlt: o.promoImageAlt,
          travelZone: o.travelZone,
          category: o.offerCategory,
          href: `/travel-offers/${o.slug}`,
          badge: o.priceOrSavings || 'Travel Offer',
          metaDate: o.validUntil,
          score: sc,
        });
      }
    }

    if (sort === 'title_asc') hits.sort((a, b) => a.title.localeCompare(b.title));
    else if (sort === 'title_desc') hits.sort((a, b) => b.title.localeCompare(a.title));
    else hits.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));

    const total = hits.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const items = hits.slice((page - 1) * pageSize, page * pageSize).map(({ score: _s, ...rest }) => rest);
    res.json({ query: q, items, total, page, pageSize, totalPages });
  });

  app.get('/api/public/listings-directory-index', (_req, res) => {
    const db = getDb();
    const rows = db
      .prepare(
        `SELECT id, slug, name, listing_type, travel_zone, community, status FROM business_listings ORDER BY name ASC`
      )
      .all() as Array<{
      id: string;
      slug: string;
      name: string;
      listing_type: string;
      travel_zone: string;
      community: string;
      status: string;
    }>;
    res.json({
      items: rows.map((r) => ({
        id: r.id,
        slug: r.slug,
        name: r.name,
        listingType: r.listing_type,
        travelZone: r.travel_zone,
        community: r.community,
        status: r.status,
      })),
    });
  });

  app.post('/api/public/contact', createRateLimiter(10, 60_000), (req, res) => {
    const name = sanitizePlainText(req.body?.name, 120);
    const email = sanitizePlainText(req.body?.email, 160).toLowerCase();
    const topic = sanitizePlainText(req.body?.topic, 120) || 'General Travel Inquiry';
    const message = sanitizePlainText(req.body?.message, 2500);

    if (name.length < 2) {
      res.status(400).json({ error: 'Please provide your name (at least 2 characters).' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (message.length < 10) {
      res.status(400).json({ error: 'Message must be at least 10 characters.' });
      return;
    }

    const db = getDb();
    const id = `inq-${crypto.randomUUID()}`;
    db.prepare(
      `INSERT INTO contact_inquiries (id, name, email, topic, message, created_at) VALUES (?, ?, ?, ?, ?, ?)`
    ).run(id, name, email, topic, message, new Date().toISOString());

    res.status(201).json({
      id,
      message: 'Thank you for contacting Tourism Saskatchewan. Our visitor services team has recorded your inquiry.',
    });
  });

  app.post('/api/public/newsletter', createRateLimiter(10, 60_000), (req, res) => {
    const email = sanitizePlainText(req.body?.email, 160).toLowerCase();
    const firstName = sanitizePlainText(req.body?.firstName, 80);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    const db = getDb();
    db.prepare(
      `INSERT OR IGNORE INTO newsletter_subscriptions (id, email, first_name, created_at) VALUES (?, ?, ?, ?)`
    ).run(`nws-${crypto.randomUUID()}`, email, firstName, new Date().toISOString());
    res.status(201).json({ message: 'You are subscribed to Tourism Saskatchewan travel inspiration updates.' });
  });

  app.post(
    '/api/public/operator-submissions/upload',
    createRateLimiter(20, 60_000),
    (req, res, next) => {
      upload.single('file')(req, res, (err) => {
        if (err) {
          res.status(400).json({ error: err.message || 'Invalid image upload.' });
          return;
        }
        next();
      });
    },
    (req, res) => {
      if (!req.file) {
        res.status(400).json({ error: 'No image file provided.' });
        return;
      }
      const detected = verifyImageMagicBytes(req.file.path);
      if (!detected) {
        fs.unlinkSync(req.file.path);
        res.status(400).json({ error: 'File contents do not match a valid JPEG, PNG, or WebP image.' });
        return;
      }
      res.status(201).json({
        url: `/uploads/${req.file.filename}`,
        originalName: sanitizePlainText(req.file.originalname, 120),
        mimeType: detected,
        sizeBytes: req.file.size,
      });
    }
  );

  app.post('/api/public/operator-submissions', createRateLimiter(15, 60_000), (req, res) => {
    const b = req.body || {};
    const submissionType = ['new_listing', 'update_listing', 'deactivate_listing', 'travel_offer'].includes(
      b.submissionType
    )
      ? b.submissionType
      : 'new_listing';
    const operatingStatus = b.operatingStatus === 'inactive' ? 'inactive' : 'active';
    const businessName = sanitizePlainText(b.businessName, 160);
    const contactName = sanitizePlainText(b.contactName, 120);
    const contactEmail = sanitizePlainText(b.contactEmail, 160).toLowerCase();

    if (businessName.length < 2 || contactName.length < 2) {
      res.status(400).json({ error: 'Business name and contact name are required.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) {
      res.status(400).json({ error: 'Valid contact email is required.' });
      return;
    }

    const travelZone = VALID_ZONES.has(b.travelZone) ? b.travelZone : 'prairie-life-and-city-lights';
    const listingType = VALID_LISTING_TYPES.has(b.listingType) ? b.listingType : 'accommodations';
    const uploadedImages = Array.isArray(b.uploadedImages)
      ? b.uploadedImages.slice(0, 6).map((img: Record<string, unknown>) => ({
          url: sanitizeSafeImageUrl(img?.url),
          altText: sanitizePlainText(img?.altText, 200),
          originalName: sanitizePlainText(img?.originalName, 120),
        })).filter((img: { url: string }) => Boolean(img.url))
      : [];

    const db = getDb();
    const id = `sub-${crypto.randomUUID()}`;
    const referenceCode = `TS-SUB-${new Date().getFullYear()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO operator_submissions (
        id, reference_code, submission_type, operating_status, source_channel,
        target_listing_id, target_listing_name, business_name, contact_name, contact_email,
        contact_phone, website_url, travel_zone, community, address, listing_type,
        offer_title, offer_category, price_or_savings, valid_from, valid_until,
        short_description, full_details, eligibility, uploaded_images_json, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, 'external_portal', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending_review', ?, ?)`
    ).run(
      id,
      referenceCode,
      submissionType,
      operatingStatus,
      sanitizePlainText(b.targetListingId, 80) || null,
      sanitizePlainText(b.targetListingName, 160),
      businessName,
      contactName,
      contactEmail,
      sanitizePlainText(b.contactPhone, 40),
      sanitizeSafeUrl(b.websiteUrl),
      travelZone,
      sanitizePlainText(b.community, 100),
      sanitizePlainText(b.address, 200),
      listingType,
      sanitizePlainText(b.offerTitle, 180),
      sanitizePlainText(b.offerCategory, 80) || 'Stay & Explore',
      sanitizePlainText(b.priceOrSavings, 120),
      sanitizePlainText(b.validFrom, 20),
      sanitizePlainText(b.validUntil, 20),
      sanitizePlainText(b.shortDescription, 500),
      sanitizePlainText(b.fullDetails, 3000),
      sanitizePlainText(b.eligibility, 400),
      JSON.stringify(uploadedImages),
      now,
      now
    );

    const created = db.prepare(`SELECT * FROM operator_submissions WHERE id = ?`).get(id) as Record<string, unknown>;
    res.status(201).json({ item: mapSubmissionRow(created) });
  });

  // ---------------------------------------------------------------------------
  // AUTHENTICATION API (/api/auth/*)
  // ---------------------------------------------------------------------------
  app.get('/api/auth/status', (_req, res) => {
    const db = getDb();
    const row = db.prepare(`SELECT COUNT(*) AS c FROM users`).get() as { c: number };
    res.json({
      initialized: row.c > 0,
      roleCapabilities: ROLE_CAPABILITIES,
    });
  });

  app.post('/api/auth/bootstrap', createRateLimiter(10, 60_000), (req, res) => {
    const name = sanitizePlainText(req.body?.name, 120);
    const email = sanitizePlainText(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (name.length < 2) {
      res.status(400).json({ error: 'Administrator name must be at least 2 characters.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Valid email address required.' });
      return;
    }
    if (password.length < 10) {
      res.status(400).json({ error: 'Password must be at least 10 characters long.' });
      return;
    }

    const db = getDb();
    const tx = db.transaction(() => {
      const existing = db.prepare(`SELECT COUNT(*) AS c FROM users`).get() as { c: number };
      if (existing.c > 0) {
        return null;
      }
      const id = `usr-${crypto.randomUUID()}`;
      const { hash, salt } = hashPassword(password);
      const now = new Date().toISOString();
      db.prepare(
        `INSERT INTO users (id, email, name, role, password_hash, password_salt, created_at)
         VALUES (?, ?, ?, 'administrator', ?, ?, ?)`
      ).run(id, email, name, hash, salt, now);

      const session = createSession(id);
      recordAuditLog({
        actorId: id,
        actorName: name,
        actorRole: 'administrator',
        action: 'auth.bootstrap_admin',
        entityType: 'user',
        entityId: id,
        details: `Initialized first CMS Administrator (${email})`,
      });
      return {
        token: session.token,
        expiresAt: session.expiresAt,
        user: { id, email, name, role: 'administrator' as UserRole, createdAt: now },
      };
    });

    const result = tx();
    if (!result) {
      res.status(403).json({ error: 'CMS has already been initialized. Please sign in.' });
      return;
    }
    res.status(201).json(result);
  });

  app.post('/api/auth/login', createRateLimiter(20, 60_000), (req, res) => {
    const email = sanitizePlainText(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const db = getDb();
    const row = db
      .prepare(`SELECT id, email, name, role, password_hash, password_salt, created_at FROM users WHERE email = ?`)
      .get(email) as
      | {
          id: string;
          email: string;
          name: string;
          role: UserRole;
          password_hash: string;
          password_salt: string;
          created_at: string;
        }
      | undefined;

    if (!row || !verifyPassword(password, row.password_hash, row.password_salt)) {
      recordAuditLog({
        actorId: row?.id || null,
        actorName: email,
        actorRole: 'anonymous',
        action: 'auth.login_failed',
        entityType: 'user',
        entityId: row?.id || email,
        details: `Failed login attempt for ${email}`,
      });
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const session = createSession(row.id);
    recordAuditLog({
      actorId: row.id,
      actorName: row.name,
      actorRole: row.role,
      action: 'auth.login',
      entityType: 'user',
      entityId: row.id,
      details: `Signed in (${row.role})`,
    });

    res.json({
      token: session.token,
      expiresAt: session.expiresAt,
      user: {
        id: row.id,
        email: row.email,
        name: row.name,
        role: row.role,
        createdAt: row.created_at,
      },
    });
  });

  app.post('/api/auth/logout', requireAuth, (req: AuthenticatedRequest, res) => {
    if (req.authToken) revokeSession(req.authToken);
    if (req.cmsUser) {
      recordAuditLog({
        actorId: req.cmsUser.id,
        actorName: req.cmsUser.name,
        actorRole: req.cmsUser.role,
        action: 'auth.logout',
        entityType: 'user',
        entityId: req.cmsUser.id,
        details: 'Signed out of CMS',
      });
    }
    res.json({ ok: true });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json({
      user: req.cmsUser,
      roleCapabilities: ROLE_CAPABILITIES[req.cmsUser!.role],
    });
  });

  // ---------------------------------------------------------------------------
  // PROTECTED ADMIN CMS API (/api/admin/*)
  // ---------------------------------------------------------------------------
  app.use('/api/admin', requireAuth);

  app.get('/api/admin/dashboard', (_req, res) => {
    runScheduledPublisher();
    const db = getDb();
    const countByStatus = (table: string) => {
      const rows = db.prepare(`SELECT status, COUNT(*) AS c FROM ${table} GROUP BY status`).all() as Array<{
        status: string;
        c: number;
      }>;
      const map: Record<string, number> = {
        total: 0,
        draft: 0,
        in_review: 0,
        approved: 0,
        scheduled: 0,
        published: 0,
        archived: 0,
      };
      for (const r of rows) {
        map[r.status] = r.c;
        map.total += r.c;
      }
      return map;
    };

    const allListings = (db.prepare(`SELECT * FROM business_listings`).all() as Record<string, unknown>[]).map(
      mapListingRow
    );
    const listingsIncomplete = allListings.filter((l) => l.isIncomplete).length;
    const mediaCount = (db.prepare(`SELECT COUNT(*) AS c FROM media_assets`).get() as { c: number }).c;
    const pendingSubmissions = (
      db.prepare(`SELECT COUNT(*) AS c FROM operator_submissions WHERE status = 'pending_review'`).get() as {
        c: number;
      }
    ).c;

    const recentContent = (
      db.prepare(`SELECT id, title, status, updated_at, updated_by_name FROM content_items ORDER BY updated_at DESC LIMIT 5`).all() as Record<string, unknown>[]
    ).map((r) => ({
      entityType: 'content',
      id: String(r.id),
      title: String(r.title),
      status: String(r.status),
      updatedAt: String(r.updated_at),
      updatedByName: String(r.updated_by_name),
    }));
    const recentListings = (
      db.prepare(`SELECT id, name, status, updated_at, updated_by_name FROM business_listings ORDER BY updated_at DESC LIMIT 5`).all() as Record<string, unknown>[]
    ).map((r) => ({
      entityType: 'listing',
      id: String(r.id),
      title: String(r.name),
      status: String(r.status),
      updatedAt: String(r.updated_at),
      updatedByName: String(r.updated_by_name),
    }));
    const recentChanges = [...recentContent, ...recentListings]
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .slice(0, 10);

    const recentAudit = (
      db.prepare(`SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 10`).all() as Record<string, unknown>[]
    ).map(mapAuditRow);

    res.json({
      pages: countByStatus('content_items'),
      listings: countByStatus('business_listings'),
      events: countByStatus('event_listings'),
      offers: countByStatus('travel_offers'),
      listingsIncomplete,
      mediaCount,
      pendingSubmissions,
      recentChanges,
      recentAudit,
    });
  });

  app.get('/api/admin/site-config', (_req, res) => {
    res.json({ config: getSiteConfig() });
  });

  app.put('/api/admin/site-config', requireRoles('administrator', 'editor'), (req: AuthenticatedRequest, res) => {
    const current = getSiteConfig();
    const b = req.body || {};
    const links = Array.isArray(b.footerHelpfulLinks)
      ? b.footerHelpfulLinks.slice(0, 12).map((l: Record<string, unknown>) => ({
          label: sanitizePlainText(l.label, 80),
          href: sanitizeSafeUrl(l.href, { allowRelative: true }),
          external: Boolean(l.external),
          requiresDiscretion: Boolean(l.requiresDiscretion),
        })).filter((l: { label: string; href: string }) => l.label && l.href)
      : current.footerHelpfulLinks;

    const next = {
      heroHeading: sanitizePlainText(b.heroHeading, 140) || current.heroHeading,
      heroSubheading: sanitizePlainText(b.heroSubheading, 400) || current.heroSubheading,
      heroLocationTag: sanitizePlainText(b.heroLocationTag, 120) || current.heroLocationTag,
      heroImageUrl: sanitizeSafeImageUrl(b.heroImageUrl) || current.heroImageUrl,
      heroImageAlt: sanitizePlainText(b.heroImageAlt, 240) || current.heroImageAlt,
      splitBannerEyebrow: sanitizePlainText(b.splitBannerEyebrow, 80) || current.splitBannerEyebrow,
      splitBannerHeading: sanitizePlainText(b.splitBannerHeading, 140) || current.splitBannerHeading,
      splitBannerBody: sanitizePlainText(b.splitBannerBody, 500) || current.splitBannerBody,
      splitBannerCtaLabel: sanitizePlainText(b.splitBannerCtaLabel, 60) || current.splitBannerCtaLabel,
      splitBannerCtaHref: sanitizeSafeUrl(b.splitBannerCtaHref, { allowRelative: true }) || current.splitBannerCtaHref,
      splitBannerImageUrl: sanitizeSafeImageUrl(b.splitBannerImageUrl) || current.splitBannerImageUrl,
      splitBannerImageAlt: sanitizePlainText(b.splitBannerImageAlt, 240) || current.splitBannerImageAlt,
      zonesHeading: sanitizePlainText(b.zonesHeading, 140) || current.zonesHeading,
      zonesSubheading: sanitizePlainText(b.zonesSubheading, 400) || current.zonesSubheading,
      ctaBannerHeading: sanitizePlainText(b.ctaBannerHeading, 140) || current.ctaBannerHeading,
      ctaBannerImageUrl: sanitizeSafeImageUrl(b.ctaBannerImageUrl) || current.ctaBannerImageUrl,
      ctaBannerImageAlt: sanitizePlainText(b.ctaBannerImageAlt, 240) || current.ctaBannerImageAlt,
      exploreSaskTitle: sanitizePlainText(b.exploreSaskTitle, 100) || current.exploreSaskTitle,
      exploreSaskSubtitle: sanitizePlainText(b.exploreSaskSubtitle, 300) || current.exploreSaskSubtitle,
      crowdRiffEmbedId: /^[a-f0-9]{12,64}$/i.test(String(b.crowdRiffEmbedId || '').trim())
        ? String(b.crowdRiffEmbedId).trim()
        : '',
      newsletterHeading: sanitizePlainText(b.newsletterHeading, 120) || current.newsletterHeading,
      newsletterButtonLabel: sanitizePlainText(b.newsletterButtonLabel, 80) || current.newsletterButtonLabel,
      treatyAcknowledgement: sanitizePlainText(b.treatyAcknowledgement, 600) || current.treatyAcknowledgement,
      footerHelpfulLinks: links,
    };

    const db = getDb();
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO site_config (key, value_json, updated_by, updated_by_name, updated_at)
       VALUES ('public_site', ?, ?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_by = excluded.updated_by, updated_by_name = excluded.updated_by_name, updated_at = excluded.updated_at`
    ).run(JSON.stringify(next), req.cmsUser!.id, req.cmsUser!.name, now);

    recordAuditLog({
      actorId: req.cmsUser!.id,
      actorName: req.cmsUser!.name,
      actorRole: req.cmsUser!.role,
      action: 'site_config.updated',
      entityType: 'site_config',
      entityId: 'public_site',
      details: 'Updated homepage hero, campaign banners, and footer helpful links',
    });

    res.json({ config: next });
  });

  // ---------------------------------------------------------------------------
  // ADMIN PAGES & STORIES (/api/admin/pages*)
  // ---------------------------------------------------------------------------
  app.get('/api/admin/pages', (req, res) => {
    runScheduledPublisher();
    const db = getDb();
    const status = typeof req.query.status === 'string' ? req.query.status : '';
    const type = typeof req.query.type === 'string' ? req.query.type : '';
    const q = sanitizePlainText(req.query.q, 120).toLowerCase();

    const rows = (
      db.prepare(`SELECT * FROM content_items ORDER BY updated_at DESC`).all() as Record<string, unknown>[]
    ).map(mapContentRow);

    const items = rows.filter((p) => {
      if (status && p.status !== status) return false;
      if (type && p.contentType !== type) return false;
      if (q && !`${p.title} ${p.slug} ${p.category} ${p.region}`.toLowerCase().includes(q)) return false;
      return true;
    });
    res.json({ items });
  });

  app.get('/api/admin/pages/:id', (req, res) => {
    const db = getDb();
    const row = db.prepare(`SELECT * FROM content_items WHERE id = ?`).get(req.params.id) as
      | Record<string, unknown>
      | undefined;
    if (!row) {
      res.status(404).json({ error: 'Content item not found.' });
      return;
    }
    res.json({ item: mapContentRow(row) });
  });

  app.get('/api/admin/pages/:id/preview', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const db = getDb();
    const row = db.prepare(`SELECT * FROM content_items WHERE id = ?`).get(req.params.id) as
      | Record<string, unknown>
      | undefined;
    if (!row) {
      res.status(404).json({ error: 'Content item not found.' });
      return;
    }
    res.json({ item: mapContentRow(row) });
  });

  app.post('/api/admin/pages', requireRoles('administrator', 'editor', 'author'), (req: AuthenticatedRequest, res) => {
    const b = req.body || {};
    const title = sanitizePlainText(b.title, 200);
    if (title.length < 3) {
      res.status(400).json({ error: 'Title must be at least 3 characters.' });
      return;
    }
    const slug = sanitizeSlug(b.slug || title, 'page');
    const contentType = VALID_CONTENT_TYPES.has(b.contentType) ? b.contentType : 'article';
    const db = getDb();
    const dup = db.prepare(`SELECT id FROM content_items WHERE slug = ?`).get(slug);
    if (dup) {
      res.status(409).json({ error: `Slug "${slug}" already exists.` });
      return;
    }

    const id = `cnt-${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    const sections = sanitizeSections(b.sections);
    db.prepare(
      `INSERT INTO content_items (
        id, slug, title, content_type, region, category, excerpt, body_html,
        hero_image_url, hero_image_alt, sections_json, seo_title, seo_description,
        status, author_id, author_name, updated_by, updated_by_name, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      slug,
      title,
      contentType,
      sanitizePlainText(b.region, 80),
      sanitizePlainText(b.category, 80),
      sanitizePlainText(b.excerpt, 500),
      sanitizeRichHtml(b.bodyHtml),
      sanitizeSafeImageUrl(b.heroImageUrl),
      sanitizePlainText(b.heroImageAlt, 240),
      JSON.stringify(sections),
      sanitizePlainText(b.seoTitle, 160) || title,
      sanitizePlainText(b.seoDescription, 320),
      req.cmsUser!.id,
      req.cmsUser!.name,
      req.cmsUser!.id,
      req.cmsUser!.name,
      now,
      now
    );

    const item = mapContentRow(db.prepare(`SELECT * FROM content_items WHERE id = ?`).get(id) as Record<string, unknown>);
    const versionNumber = createContentRevision(item, 'Created draft', req.cmsUser!);
    recordAuditLog({
      actorId: req.cmsUser!.id,
      actorName: req.cmsUser!.name,
      actorRole: req.cmsUser!.role,
      action: 'content.created',
      entityType: 'content',
      entityId: id,
      details: `Created ${contentType} "${title}"`,
    });
    res.status(201).json({ item, versionNumber });
  });

  app.put('/api/admin/pages/:id', requireRoles('administrator', 'editor', 'author'), (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const row = db.prepare(`SELECT * FROM content_items WHERE id = ?`).get(req.params.id) as
      | Record<string, unknown>
      | undefined;
    if (!row) {
      res.status(404).json({ error: 'Content item not found.' });
      return;
    }
    const existing = mapContentRow(row);
    if (req.cmsUser!.role === 'author' && (existing.authorId !== req.cmsUser!.id || existing.status !== 'draft')) {
      res.status(403).json({ error: 'Authors can only edit their own drafts.' });
      return;
    }

    const b = req.body || {};
    const title = sanitizePlainText(b.title, 200) || existing.title;
    const slug = b.slug ? sanitizeSlug(b.slug, existing.slug) : existing.slug;
    const dup = db.prepare(`SELECT id FROM content_items WHERE slug = ? AND id != ?`).get(slug, existing.id);
    if (dup) {
      res.status(409).json({ error: `Slug "${slug}" is already used by another page.` });
      return;
    }

    const now = new Date().toISOString();
    db.prepare(
      `UPDATE content_items SET
        slug = ?, title = ?, content_type = ?, region = ?, category = ?, excerpt = ?, body_html = ?,
        hero_image_url = ?, hero_image_alt = ?, sections_json = ?, seo_title = ?, seo_description = ?,
        updated_by = ?, updated_by_name = ?, updated_at = ?
      WHERE id = ?`
    ).run(
      slug,
      title,
      VALID_CONTENT_TYPES.has(b.contentType) ? b.contentType : existing.contentType,
      b.region !== undefined ? sanitizePlainText(b.region, 80) : existing.region,
      b.category !== undefined ? sanitizePlainText(b.category, 80) : existing.category,
      b.excerpt !== undefined ? sanitizePlainText(b.excerpt, 500) : existing.excerpt,
      b.bodyHtml !== undefined ? sanitizeRichHtml(b.bodyHtml) : existing.bodyHtml,
      b.heroImageUrl !== undefined ? sanitizeSafeImageUrl(b.heroImageUrl) : existing.heroImageUrl,
      b.heroImageAlt !== undefined ? sanitizePlainText(b.heroImageAlt, 240) : existing.heroImageAlt,
      b.sections !== undefined ? JSON.stringify(sanitizeSections(b.sections)) : JSON.stringify(existing.sections),
      b.seoTitle !== undefined ? sanitizePlainText(b.seoTitle, 160) : existing.seoTitle,
      b.seoDescription !== undefined ? sanitizePlainText(b.seoDescription, 320) : existing.seoDescription,
      req.cmsUser!.id,
      req.cmsUser!.name,
      now,
      existing.id
    );

    const item = mapContentRow(
      db.prepare(`SELECT * FROM content_items WHERE id = ?`).get(existing.id) as Record<string, unknown>
    );
    const versionNumber = createContentRevision(
      item,
      sanitizePlainText(b.changeSummary, 160) || 'Updated content',
      req.cmsUser!
    );
    recordAuditLog({
      actorId: req.cmsUser!.id,
      actorName: req.cmsUser!.name,
      actorRole: req.cmsUser!.role,
      action: 'content.updated',
      entityType: 'content',
      entityId: existing.id,
      details: `Updated "${title}" (v${versionNumber})`,
    });
    res.json({ item, versionNumber });
  });

  app.post('/api/admin/pages/:id/duplicate', requireRoles('administrator', 'editor'), (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const row = db.prepare(`SELECT * FROM content_items WHERE id = ?`).get(req.params.id) as
      | Record<string, unknown>
      | undefined;
    if (!row) {
      res.status(404).json({ error: 'Content item not found.' });
      return;
    }
    const src = mapContentRow(row);
    const id = `cnt-${crypto.randomUUID()}`;
    const newSlug = `${src.slug}-copy-${crypto.randomBytes(2).toString('hex')}`.slice(0, 120);
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO content_items (
        id, slug, title, content_type, region, category, excerpt, body_html,
        hero_image_url, hero_image_alt, sections_json, seo_title, seo_description,
        status, author_id, author_name, updated_by, updated_by_name, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      newSlug,
      `${src.title} (Copy)`,
      src.contentType,
      src.region,
      src.category,
      src.excerpt,
      src.bodyHtml,
      src.heroImageUrl,
      src.heroImageAlt,
      JSON.stringify(src.sections),
      src.seoTitle,
      src.seoDescription,
      req.cmsUser!.id,
      req.cmsUser!.name,
      req.cmsUser!.id,
      req.cmsUser!.name,
      now,
      now
    );
    const item = mapContentRow(db.prepare(`SELECT * FROM content_items WHERE id = ?`).get(id) as Record<string, unknown>);
    createContentRevision(item, `Duplicated from ${src.slug}`, req.cmsUser!);
    recordAuditLog({
      actorId: req.cmsUser!.id,
      actorName: req.cmsUser!.name,
      actorRole: req.cmsUser!.role,
      action: 'content.duplicated',
      entityType: 'content',
      entityId: id,
      details: `Duplicated "${src.title}"`,
    });
    res.status(201).json({ item });
  });

  app.post('/api/admin/pages/:id/workflow', (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const row = db.prepare(`SELECT * FROM content_items WHERE id = ?`).get(req.params.id) as
      | Record<string, unknown>
      | undefined;
    if (!row) {
      res.status(404).json({ error: 'Content item not found.' });
      return;
    }
    const existing = mapContentRow(row);
    const action = sanitizePlainText(req.body?.action, 40);
    const note = sanitizePlainText(req.body?.note, 400);
    const scheduledPublishAt = typeof req.body?.scheduledPublishAt === 'string' ? req.body.scheduledPublishAt : undefined;

    const transition = computeWorkflowTransition({
      currentStatus: existing.status,
      action,
      userRole: req.cmsUser!.role,
      isAuthorOwner: existing.authorId === req.cmsUser!.id,
      note,
      scheduledPublishAt,
      allowAdminDirectPublish: false,
    });
    if (transition.ok === false) {
      res.status(transition.status).json({ error: transition.error });
      return;
    }

    const now = new Date().toISOString();
    db.prepare(
      `UPDATE content_items SET
        status = ?, review_note = ?, scheduled_publish_at = ?,
        published_at = COALESCE(?, published_at), updated_by = ?, updated_by_name = ?, updated_at = ?
      WHERE id = ?`
    ).run(
      transition.nextStatus,
      transition.reviewNote,
      transition.scheduledPublishAt,
      transition.publishedAtUpdate || null,
      req.cmsUser!.id,
      req.cmsUser!.name,
      now,
      existing.id
    );

    const item = mapContentRow(
      db.prepare(`SELECT * FROM content_items WHERE id = ?`).get(existing.id) as Record<string, unknown>
    );
    recordAuditLog({
      actorId: req.cmsUser!.id,
      actorName: req.cmsUser!.name,
      actorRole: req.cmsUser!.role,
      action: `workflow.content_${action}`,
      entityType: 'content',
      entityId: existing.id,
      details: `${existing.status} -> ${transition.nextStatus}${note ? ` (${note})` : ''}`,
    });
    res.json({ item });
  });

  app.get('/api/admin/pages/:id/revisions', (req, res) => {
    const db = getDb();
    const rows = db
      .prepare(`SELECT * FROM content_revisions WHERE content_id = ? ORDER BY version_number DESC`)
      .all(req.params.id) as Record<string, unknown>[];
    res.json({ revisions: rows.map(mapContentRevisionRow) });
  });

  app.post('/api/admin/pages/:id/restore/:revId', requireRoles('administrator', 'editor'), (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const revRow = db
      .prepare(`SELECT * FROM content_revisions WHERE id = ? AND content_id = ?`)
      .get(req.params.revId, req.params.id) as Record<string, unknown> | undefined;
    if (!revRow) {
      res.status(404).json({ error: 'Revision not found.' });
      return;
    }
    const rev = mapContentRevisionRow(revRow);
    const now = new Date().toISOString();
    db.prepare(
      `UPDATE content_items SET
        title = ?, excerpt = ?, body_html = ?, hero_image_url = ?, hero_image_alt = ?,
        sections_json = ?, seo_title = ?, seo_description = ?, updated_by = ?, updated_by_name = ?, updated_at = ?
      WHERE id = ?`
    ).run(
      rev.title,
      rev.excerpt,
      rev.bodyHtml,
      rev.heroImageUrl,
      rev.heroImageAlt,
      JSON.stringify(rev.sections),
      rev.seoTitle,
      rev.seoDescription,
      req.cmsUser!.id,
      req.cmsUser!.name,
      now,
      req.params.id
    );
    const item = mapContentRow(
      db.prepare(`SELECT * FROM content_items WHERE id = ?`).get(req.params.id) as Record<string, unknown>
    );
    const versionNumber = createContentRevision(item, `Restored from v${rev.versionNumber}`, req.cmsUser!);
    recordAuditLog({
      actorId: req.cmsUser!.id,
      actorName: req.cmsUser!.name,
      actorRole: req.cmsUser!.role,
      action: 'revision.content_restored',
      entityType: 'content',
      entityId: item.id,
      details: `Restored "${item.title}" from v${rev.versionNumber} as v${versionNumber}`,
    });
    res.json({ item, versionNumber });
  });

  // ---------------------------------------------------------------------------
  // ADMIN BUSINESS LISTINGS (/api/admin/listings*)
  // ---------------------------------------------------------------------------
  app.get('/api/admin/listings', (req, res) => {
    runScheduledPublisher();
    const db = getDb();
    const status = typeof req.query.status === 'string' ? req.query.status : '';
    const type = typeof req.query.type === 'string' ? req.query.type : '';
    const zone = typeof req.query.zone === 'string' ? req.query.zone : '';
    const incompleteOnly = req.query.incomplete === 'true';
    const q = sanitizePlainText(req.query.q, 120).toLowerCase();

    const rows = (
      db.prepare(`SELECT * FROM business_listings ORDER BY updated_at DESC`).all() as Record<string, unknown>[]
    ).map(mapListingRow);

    const items = rows.filter((l) => {
      if (status && l.status !== status) return false;
      if (type && l.listingType !== type) return false;
      if (zone && l.travelZone !== zone) return false;
      if (incompleteOnly && !l.isIncomplete) return false;
      if (q && !`${l.name} ${l.community} ${l.slug} ${l.listingType}`.toLowerCase().includes(q)) return false;
      return true;
    });
    res.json({ items });
  });

  app.get('/api/admin/listings/:id', (req, res) => {
    const db = getDb();
    const row = db.prepare(`SELECT * FROM business_listings WHERE id = ?`).get(req.params.id) as
      | Record<string, unknown>
      | undefined;
    if (!row) {
      res.status(404).json({ error: 'Listing not found.' });
      return;
    }
    res.json({ item: mapListingRow(row) });
  });

  app.get('/api/admin/listings/:id/preview', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const db = getDb();
    const row = db.prepare(`SELECT * FROM business_listings WHERE id = ?`).get(req.params.id) as
      | Record<string, unknown>
      | undefined;
    if (!row) {
      res.status(404).json({ error: 'Listing not found.' });
      return;
    }
    res.json({ item: mapListingRow(row) });
  });

  app.post('/api/admin/listings', requireRoles('administrator', 'editor', 'author'), (req: AuthenticatedRequest, res) => {
    const b = req.body || {};
    const name = sanitizePlainText(b.name, 160);
    if (name.length < 3) {
      res.status(400).json({ error: 'Operator name must be at least 3 characters.' });
      return;
    }
    if (!VALID_LISTING_TYPES.has(b.listingType)) {
      res.status(400).json({ error: 'Valid listing category is required.' });
      return;
    }
    if (!VALID_ZONES.has(b.travelZone)) {
      res.status(400).json({ error: 'Valid Travel Zone is required.' });
      return;
    }
    const slug = sanitizeSlug(b.slug || name, 'listing');
    const db = getDb();
    if (db.prepare(`SELECT id FROM business_listings WHERE slug = ?`).get(slug)) {
      res.status(409).json({ error: `Slug "${slug}" already exists.` });
      return;
    }

    const id = `lst-${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    const gallery = Array.isArray(b.gallery)
      ? b.gallery.slice(0, 12).map((g: Record<string, unknown>) => ({
          url: sanitizeSafeImageUrl(g.url),
          alt: sanitizePlainText(g.alt, 200),
          caption: sanitizePlainText(g.caption, 160),
        })).filter((g: { url: string }) => Boolean(g.url))
      : [];

    db.prepare(
      `INSERT INTO business_listings (
        id, slug, name, listing_type, subcategories_json, travel_zone, community,
        short_description, full_description_html, primary_image_url, primary_image_alt,
        gallery_json, address, postal_code, latitude, longitude, phone, email, website_url,
        social_links_json, seasonal_availability, opening_hours, amenities_json, activities_json,
        accessibility_info, seo_title, seo_description, status,
        author_id, author_name, updated_by, updated_by_name, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      slug,
      name,
      b.listingType,
      JSON.stringify(Array.isArray(b.subcategories) ? b.subcategories.map((s: unknown) => sanitizePlainText(s, 60)).filter(Boolean) : []),
      b.travelZone,
      sanitizePlainText(b.community, 100),
      sanitizePlainText(b.shortDescription, 500),
      sanitizeRichHtml(b.fullDescriptionHtml),
      sanitizeSafeImageUrl(b.primaryImageUrl),
      sanitizePlainText(b.primaryImageAlt, 240),
      JSON.stringify(gallery),
      sanitizePlainText(b.address, 200),
      sanitizePlainText(b.postalCode, 20),
      typeof b.latitude === 'number' ? b.latitude : null,
      typeof b.longitude === 'number' ? b.longitude : null,
      sanitizePlainText(b.phone, 40),
      sanitizePlainText(b.email, 160),
      sanitizeSafeUrl(b.websiteUrl),
      JSON.stringify({
        facebook: sanitizeSafeUrl(b.socialLinks?.facebook),
        instagram: sanitizeSafeUrl(b.socialLinks?.instagram),
        youtube: sanitizeSafeUrl(b.socialLinks?.youtube),
      }),
      sanitizePlainText(b.seasonalAvailability, 120),
      sanitizePlainText(b.openingHours, 160),
      JSON.stringify(Array.isArray(b.amenities) ? b.amenities.map((s: unknown) => sanitizePlainText(s, 60)).filter(Boolean) : []),
      JSON.stringify(Array.isArray(b.activities) ? b.activities.map((s: unknown) => sanitizePlainText(s, 60)).filter(Boolean) : []),
      sanitizePlainText(b.accessibilityInfo, 400),
      sanitizePlainText(b.seoTitle, 160) || name,
      sanitizePlainText(b.seoDescription, 320),
      req.cmsUser!.id,
      req.cmsUser!.name,
      req.cmsUser!.id,
      req.cmsUser!.name,
      now,
      now
    );

    const item = mapListingRow(
      db.prepare(`SELECT * FROM business_listings WHERE id = ?`).get(id) as Record<string, unknown>
    );
    const versionNumber = createListingRevision(item, 'Created draft listing', req.cmsUser!);
    recordAuditLog({
      actorId: req.cmsUser!.id,
      actorName: req.cmsUser!.name,
      actorRole: req.cmsUser!.role,
      action: 'listing.created',
      entityType: 'listing',
      entityId: id,
      details: `Created listing "${name}"`,
    });
    res.status(201).json({ item, versionNumber });
  });

  app.put('/api/admin/listings/:id', requireRoles('administrator', 'editor', 'author'), (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const row = db.prepare(`SELECT * FROM business_listings WHERE id = ?`).get(req.params.id) as
      | Record<string, unknown>
      | undefined;
    if (!row) {
      res.status(404).json({ error: 'Listing not found.' });
      return;
    }
    const existing = mapListingRow(row);
    if (req.cmsUser!.role === 'author' && (existing.authorId !== req.cmsUser!.id || existing.status !== 'draft')) {
      res.status(403).json({ error: 'Authors can only edit their own drafts.' });
      return;
    }

    const b = req.body || {};
    const name = sanitizePlainText(b.name, 160) || existing.name;
    const slug = b.slug ? sanitizeSlug(b.slug, existing.slug) : existing.slug;
    if (db.prepare(`SELECT id FROM business_listings WHERE slug = ? AND id != ?`).get(slug, existing.id)) {
      res.status(409).json({ error: `Slug "${slug}" is already in use.` });
      return;
    }

    const gallery = Array.isArray(b.gallery)
      ? b.gallery.slice(0, 12).map((g: Record<string, unknown>) => ({
          url: sanitizeSafeImageUrl(g.url),
          alt: sanitizePlainText(g.alt, 200),
          caption: sanitizePlainText(g.caption, 160),
        })).filter((g: { url: string }) => Boolean(g.url))
      : existing.gallery;

    const now = new Date().toISOString();
    db.prepare(
      `UPDATE business_listings SET
        slug = ?, name = ?, listing_type = ?, subcategories_json = ?, travel_zone = ?, community = ?,
        short_description = ?, full_description_html = ?, primary_image_url = ?, primary_image_alt = ?,
        gallery_json = ?, address = ?, postal_code = ?, latitude = ?, longitude = ?, phone = ?, email = ?,
        website_url = ?, social_links_json = ?, seasonal_availability = ?, opening_hours = ?,
        amenities_json = ?, activities_json = ?, accessibility_info = ?, seo_title = ?, seo_description = ?,
        updated_by = ?, updated_by_name = ?, updated_at = ?
      WHERE id = ?`
    ).run(
      slug,
      name,
      VALID_LISTING_TYPES.has(b.listingType) ? b.listingType : existing.listingType,
      JSON.stringify(Array.isArray(b.subcategories) ? b.subcategories.map((s: unknown) => sanitizePlainText(s, 60)).filter(Boolean) : existing.subcategories),
      VALID_ZONES.has(b.travelZone) ? b.travelZone : existing.travelZone,
      b.community !== undefined ? sanitizePlainText(b.community, 100) : existing.community,
      b.shortDescription !== undefined ? sanitizePlainText(b.shortDescription, 500) : existing.shortDescription,
      b.fullDescriptionHtml !== undefined ? sanitizeRichHtml(b.fullDescriptionHtml) : existing.fullDescriptionHtml,
      b.primaryImageUrl !== undefined ? sanitizeSafeImageUrl(b.primaryImageUrl) : existing.primaryImageUrl,
      b.primaryImageAlt !== undefined ? sanitizePlainText(b.primaryImageAlt, 240) : existing.primaryImageAlt,
      JSON.stringify(gallery),
      b.address !== undefined ? sanitizePlainText(b.address, 200) : existing.address,
      b.postalCode !== undefined ? sanitizePlainText(b.postalCode, 20) : existing.postalCode,
      b.latitude !== undefined ? (typeof b.latitude === 'number' ? b.latitude : null) : existing.latitude,
      b.longitude !== undefined ? (typeof b.longitude === 'number' ? b.longitude : null) : existing.longitude,
      b.phone !== undefined ? sanitizePlainText(b.phone, 40) : existing.phone,
      b.email !== undefined ? sanitizePlainText(b.email, 160) : existing.email,
      b.websiteUrl !== undefined ? sanitizeSafeUrl(b.websiteUrl) : existing.websiteUrl,
      JSON.stringify(b.socialLinks ? {
        facebook: sanitizeSafeUrl(b.socialLinks.facebook),
        instagram: sanitizeSafeUrl(b.socialLinks.instagram),
        youtube: sanitizeSafeUrl(b.socialLinks.youtube),
      } : existing.socialLinks),
      b.seasonalAvailability !== undefined ? sanitizePlainText(b.seasonalAvailability, 120) : existing.seasonalAvailability,
      b.openingHours !== undefined ? sanitizePlainText(b.openingHours, 160) : existing.openingHours,
      JSON.stringify(Array.isArray(b.amenities) ? b.amenities.map((s: unknown) => sanitizePlainText(s, 60)).filter(Boolean) : existing.amenities),
      JSON.stringify(Array.isArray(b.activities) ? b.activities.map((s: unknown) => sanitizePlainText(s, 60)).filter(Boolean) : existing.activities),
      b.accessibilityInfo !== undefined ? sanitizePlainText(b.accessibilityInfo, 400) : existing.accessibilityInfo,
      b.seoTitle !== undefined ? sanitizePlainText(b.seoTitle, 160) : existing.seoTitle,
      b.seoDescription !== undefined ? sanitizePlainText(b.seoDescription, 320) : existing.seoDescription,
      req.cmsUser!.id,
      req.cmsUser!.name,
      now,
      existing.id
    );

    const item = mapListingRow(
      db.prepare(`SELECT * FROM business_listings WHERE id = ?`).get(existing.id) as Record<string, unknown>
    );
    const versionNumber = createListingRevision(
      item,
      sanitizePlainText(b.changeSummary, 160) || 'Updated listing details',
      req.cmsUser!
    );
    recordAuditLog({
      actorId: req.cmsUser!.id,
      actorName: req.cmsUser!.name,
      actorRole: req.cmsUser!.role,
      action: 'listing.updated',
      entityType: 'listing',
      entityId: existing.id,
      details: `Updated listing "${name}" (v${versionNumber})`,
    });
    res.json({ item, versionNumber });
  });

  app.post('/api/admin/listings/:id/workflow', (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const row = db.prepare(`SELECT * FROM business_listings WHERE id = ?`).get(req.params.id) as
      | Record<string, unknown>
      | undefined;
    if (!row) {
      res.status(404).json({ error: 'Listing not found.' });
      return;
    }
    const existing = mapListingRow(row);
    const action = sanitizePlainText(req.body?.action, 40);
    const note = sanitizePlainText(req.body?.note, 400);
    const scheduledPublishAt = typeof req.body?.scheduledPublishAt === 'string' ? req.body.scheduledPublishAt : undefined;

    const transition = computeWorkflowTransition({
      currentStatus: existing.status,
      action,
      userRole: req.cmsUser!.role,
      isAuthorOwner: existing.authorId === req.cmsUser!.id,
      note,
      scheduledPublishAt,
      allowAdminDirectPublish: false,
    });
    if (transition.ok === false) {
      res.status(transition.status).json({ error: transition.error });
      return;
    }

    const now = new Date().toISOString();
    db.prepare(
      `UPDATE business_listings SET
        status = ?, review_note = ?, scheduled_publish_at = ?,
        published_at = COALESCE(?, published_at), updated_by = ?, updated_by_name = ?, updated_at = ?
      WHERE id = ?`
    ).run(
      transition.nextStatus,
      transition.reviewNote,
      transition.scheduledPublishAt,
      transition.publishedAtUpdate || null,
      req.cmsUser!.id,
      req.cmsUser!.name,
      now,
      existing.id
    );

    const item = mapListingRow(
      db.prepare(`SELECT * FROM business_listings WHERE id = ?`).get(existing.id) as Record<string, unknown>
    );
    recordAuditLog({
      actorId: req.cmsUser!.id,
      actorName: req.cmsUser!.name,
      actorRole: req.cmsUser!.role,
      action: `workflow.listing_${action}`,
      entityType: 'listing',
      entityId: existing.id,
      details: `${existing.status} -> ${transition.nextStatus}${note ? ` (${note})` : ''}`,
    });
    res.json({ item });
  });

  app.get('/api/admin/listings/:id/revisions', (req, res) => {
    const db = getDb();
    const rows = db
      .prepare(`SELECT * FROM listing_revisions WHERE listing_id = ? ORDER BY version_number DESC`)
      .all(req.params.id) as Record<string, unknown>[];
    res.json({ revisions: rows.map(mapListingRevisionRow) });
  });

  app.post('/api/admin/listings/:id/restore/:revId', requireRoles('administrator', 'editor'), (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const existingRow = db.prepare(`SELECT * FROM business_listings WHERE id = ?`).get(req.params.id) as
      | Record<string, unknown>
      | undefined;
    const revRow = db
      .prepare(`SELECT * FROM listing_revisions WHERE id = ? AND listing_id = ?`)
      .get(req.params.revId, req.params.id) as Record<string, unknown> | undefined;
    if (!existingRow || !revRow) {
      res.status(404).json({ error: 'Listing or revision not found.' });
      return;
    }
    const existing = mapListingRow(existingRow);
    const rev = mapListingRevisionRow(revRow);
    const s = rev.snapshot;
    const now = new Date().toISOString();

    db.prepare(
      `UPDATE business_listings SET
        name = ?, listing_type = ?, subcategories_json = ?, travel_zone = ?, community = ?,
        short_description = ?, full_description_html = ?, primary_image_url = ?, primary_image_alt = ?,
        gallery_json = ?, address = ?, postal_code = ?, latitude = ?, longitude = ?, phone = ?, email = ?,
        website_url = ?, social_links_json = ?, seasonal_availability = ?, opening_hours = ?,
        amenities_json = ?, activities_json = ?, accessibility_info = ?, seo_title = ?, seo_description = ?,
        updated_by = ?, updated_by_name = ?, updated_at = ?
      WHERE id = ?`
    ).run(
      s.name || existing.name,
      VALID_LISTING_TYPES.has(s.listingType as ListingType) ? s.listingType : existing.listingType,
      JSON.stringify(s.subcategories || existing.subcategories),
      VALID_ZONES.has(s.travelZone as TravelZoneSlug) ? s.travelZone : existing.travelZone,
      s.community ?? existing.community,
      s.shortDescription ?? existing.shortDescription,
      s.fullDescriptionHtml ?? existing.fullDescriptionHtml,
      s.primaryImageUrl ?? existing.primaryImageUrl,
      s.primaryImageAlt ?? existing.primaryImageAlt,
      JSON.stringify(s.gallery || existing.gallery),
      s.address ?? existing.address,
      s.postalCode ?? existing.postalCode,
      s.latitude ?? null,
      s.longitude ?? null,
      s.phone ?? existing.phone,
      s.email ?? existing.email,
      s.websiteUrl ?? existing.websiteUrl,
      JSON.stringify(s.socialLinks || existing.socialLinks),
      s.seasonalAvailability ?? existing.seasonalAvailability,
      s.openingHours ?? existing.openingHours,
      JSON.stringify(s.amenities || existing.amenities),
      JSON.stringify(s.activities || existing.activities),
      s.accessibilityInfo ?? existing.accessibilityInfo,
      s.seoTitle ?? existing.seoTitle,
      s.seoDescription ?? existing.seoDescription,
      req.cmsUser!.id,
      req.cmsUser!.name,
      now,
      existing.id
    );

    const item = mapListingRow(
      db.prepare(`SELECT * FROM business_listings WHERE id = ?`).get(existing.id) as Record<string, unknown>
    );
    const versionNumber = createListingRevision(item, `Restored from v${rev.versionNumber}`, req.cmsUser!);
    recordAuditLog({
      actorId: req.cmsUser!.id,
      actorName: req.cmsUser!.name,
      actorRole: req.cmsUser!.role,
      action: 'revision.listing_restored',
      entityType: 'listing',
      entityId: item.id,
      details: `Restored "${item.name}" from v${rev.versionNumber} as v${versionNumber}`,
    });
    res.json({ item, versionNumber });
  });

  // ---------------------------------------------------------------------------
  // ADMIN EVENTS (/api/admin/events*)
  // ---------------------------------------------------------------------------
  app.get('/api/admin/events', (req, res) => {
    runScheduledPublisher();
    const db = getDb();
    const status = typeof req.query.status === 'string' ? req.query.status : '';
    const zone = typeof req.query.zone === 'string' ? req.query.zone : '';
    const q = sanitizePlainText(req.query.q, 120).toLowerCase();
    const rows = (
      db.prepare(`SELECT * FROM event_listings ORDER BY start_date ASC`).all() as Record<string, unknown>[]
    ).map(mapEventRow);
    const items = rows.filter((e) => {
      if (status && e.status !== status) return false;
      if (zone && e.travelZone !== zone) return false;
      if (q && !`${e.title} ${e.community} ${e.venueName} ${e.category}`.toLowerCase().includes(q)) return false;
      return true;
    });
    res.json({ items });
  });

  app.get('/api/admin/events/:id', (req, res) => {
    const db = getDb();
    const row = db.prepare(`SELECT * FROM event_listings WHERE id = ?`).get(req.params.id) as
      | Record<string, unknown>
      | undefined;
    if (!row) {
      res.status(404).json({ error: 'Event not found.' });
      return;
    }
    res.json({ item: mapEventRow(row) });
  });

  app.post('/api/admin/events', requireRoles('administrator', 'editor', 'author'), (req: AuthenticatedRequest, res) => {
    const b = req.body || {};
    const title = sanitizePlainText(b.title, 200);
    if (title.length < 3) {
      res.status(400).json({ error: 'Event title must be at least 3 characters.' });
      return;
    }
    const startDate = sanitizePlainText(b.startDate, 20);
    const endDate = sanitizePlainText(b.endDate, 20);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || !/^\d{4}-\d{2}-\d{2}$/.test(endDate) || endDate < startDate) {
      res.status(400).json({ error: 'Valid startDate and endDate (YYYY-MM-DD, endDate >= startDate) are required.' });
      return;
    }
    if (!VALID_ZONES.has(b.travelZone)) {
      res.status(400).json({ error: 'Valid Travel Zone is required.' });
      return;
    }
    const slug = sanitizeSlug(b.slug || title, 'event');
    const db = getDb();
    if (db.prepare(`SELECT id FROM event_listings WHERE slug = ?`).get(slug)) {
      res.status(409).json({ error: `Slug "${slug}" already exists.` });
      return;
    }

    const id = `evt-${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO event_listings (
        id, slug, title, category, travel_zone, community, venue_name, address,
        start_date, end_date, start_time, end_time, recurrence_info,
        short_description, full_description_html, primary_image_url, primary_image_alt,
        external_event_url, ticket_url, organizer_name, related_listing_id,
        seo_title, seo_description, status, author_id, author_name, updated_by, updated_by_name, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      slug,
      title,
      sanitizePlainText(b.category, 80) || 'Festival & Culture',
      b.travelZone,
      sanitizePlainText(b.community, 100),
      sanitizePlainText(b.venueName, 160),
      sanitizePlainText(b.address, 200),
      startDate,
      endDate,
      sanitizePlainText(b.startTime, 40),
      sanitizePlainText(b.endTime, 40),
      sanitizePlainText(b.recurrenceInfo, 120),
      sanitizePlainText(b.shortDescription, 500),
      sanitizeRichHtml(b.fullDescriptionHtml),
      sanitizeSafeImageUrl(b.primaryImageUrl),
      sanitizePlainText(b.primaryImageAlt, 240),
      sanitizeSafeUrl(b.externalEventUrl),
      sanitizeSafeUrl(b.ticketUrl),
      sanitizePlainText(b.organizerName, 140),
      b.relatedListingId ? sanitizePlainText(b.relatedListingId, 80) : null,
      sanitizePlainText(b.seoTitle, 160) || title,
      sanitizePlainText(b.seoDescription, 320),
      req.cmsUser!.id,
      req.cmsUser!.name,
      req.cmsUser!.id,
      req.cmsUser!.name,
      now,
      now
    );

    const item = mapEventRow(db.prepare(`SELECT * FROM event_listings WHERE id = ?`).get(id) as Record<string, unknown>);
    const versionNumber = createEventRevision(item, 'Created draft event', req.cmsUser!);
    recordAuditLog({
      actorId: req.cmsUser!.id,
      actorName: req.cmsUser!.name,
      actorRole: req.cmsUser!.role,
      action: 'event.created',
      entityType: 'event',
      entityId: id,
      details: `Created event "${title}"`,
    });
    res.status(201).json({ item, versionNumber });
  });

  app.put('/api/admin/events/:id', requireRoles('administrator', 'editor', 'author'), (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const row = db.prepare(`SELECT * FROM event_listings WHERE id = ?`).get(req.params.id) as
      | Record<string, unknown>
      | undefined;
    if (!row) {
      res.status(404).json({ error: 'Event not found.' });
      return;
    }
    const existing = mapEventRow(row);
    if (req.cmsUser!.role === 'author' && (existing.authorId !== req.cmsUser!.id || existing.status !== 'draft')) {
      res.status(403).json({ error: 'Authors can only edit their own drafts.' });
      return;
    }

    const b = req.body || {};
    const title = sanitizePlainText(b.title, 200) || existing.title;
    const startDate = b.startDate ? sanitizePlainText(b.startDate, 20) : existing.startDate;
    const endDate = b.endDate ? sanitizePlainText(b.endDate, 20) : existing.endDate;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || !/^\d{4}-\d{2}-\d{2}$/.test(endDate) || endDate < startDate) {
      res.status(400).json({ error: 'endDate must be >= startDate (YYYY-MM-DD).' });
      return;
    }
    const slug = b.slug ? sanitizeSlug(b.slug, existing.slug) : existing.slug;
    if (db.prepare(`SELECT id FROM event_listings WHERE slug = ? AND id != ?`).get(slug, existing.id)) {
      res.status(409).json({ error: `Slug "${slug}" already exists.` });
      return;
    }

    const now = new Date().toISOString();
    db.prepare(
      `UPDATE event_listings SET
        slug = ?, title = ?, category = ?, travel_zone = ?, community = ?, venue_name = ?, address = ?,
        start_date = ?, end_date = ?, start_time = ?, end_time = ?, recurrence_info = ?,
        short_description = ?, full_description_html = ?, primary_image_url = ?, primary_image_alt = ?,
        external_event_url = ?, ticket_url = ?, organizer_name = ?, related_listing_id = ?,
        seo_title = ?, seo_description = ?, updated_by = ?, updated_by_name = ?, updated_at = ?
      WHERE id = ?`
    ).run(
      slug,
      title,
      b.category !== undefined ? sanitizePlainText(b.category, 80) : existing.category,
      VALID_ZONES.has(b.travelZone) ? b.travelZone : existing.travelZone,
      b.community !== undefined ? sanitizePlainText(b.community, 100) : existing.community,
      b.venueName !== undefined ? sanitizePlainText(b.venueName, 160) : existing.venueName,
      b.address !== undefined ? sanitizePlainText(b.address, 200) : existing.address,
      startDate,
      endDate,
      b.startTime !== undefined ? sanitizePlainText(b.startTime, 40) : existing.startTime,
      b.endTime !== undefined ? sanitizePlainText(b.endTime, 40) : existing.endTime,
      b.recurrenceInfo !== undefined ? sanitizePlainText(b.recurrenceInfo, 120) : existing.recurrenceInfo,
      b.shortDescription !== undefined ? sanitizePlainText(b.shortDescription, 500) : existing.shortDescription,
      b.fullDescriptionHtml !== undefined ? sanitizeRichHtml(b.fullDescriptionHtml) : existing.fullDescriptionHtml,
      b.primaryImageUrl !== undefined ? sanitizeSafeImageUrl(b.primaryImageUrl) : existing.primaryImageUrl,
      b.primaryImageAlt !== undefined ? sanitizePlainText(b.primaryImageAlt, 240) : existing.primaryImageAlt,
      b.externalEventUrl !== undefined ? sanitizeSafeUrl(b.externalEventUrl) : existing.externalEventUrl,
      b.ticketUrl !== undefined ? sanitizeSafeUrl(b.ticketUrl) : existing.ticketUrl,
      b.organizerName !== undefined ? sanitizePlainText(b.organizerName, 140) : existing.organizerName,
      b.relatedListingId !== undefined ? (b.relatedListingId ? sanitizePlainText(b.relatedListingId, 80) : null) : existing.relatedListingId,
      b.seoTitle !== undefined ? sanitizePlainText(b.seoTitle, 160) : existing.seoTitle,
      b.seoDescription !== undefined ? sanitizePlainText(b.seoDescription, 320) : existing.seoDescription,
      req.cmsUser!.id,
      req.cmsUser!.name,
      now,
      existing.id
    );

    const item = mapEventRow(
      db.prepare(`SELECT * FROM event_listings WHERE id = ?`).get(existing.id) as Record<string, unknown>
    );
    const versionNumber = createEventRevision(item, 'Updated event', req.cmsUser!);
    recordAuditLog({
      actorId: req.cmsUser!.id,
      actorName: req.cmsUser!.name,
      actorRole: req.cmsUser!.role,
      action: 'event.updated',
      entityType: 'event',
      entityId: existing.id,
      details: `Updated event "${title}" (v${versionNumber})`,
    });
    res.json({ item, versionNumber });
  });

  app.post('/api/admin/events/:id/workflow', (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const row = db.prepare(`SELECT * FROM event_listings WHERE id = ?`).get(req.params.id) as
      | Record<string, unknown>
      | undefined;
    if (!row) {
      res.status(404).json({ error: 'Event not found.' });
      return;
    }
    const existing = mapEventRow(row);
    const action = sanitizePlainText(req.body?.action, 40);
    const note = sanitizePlainText(req.body?.note, 400);
    const scheduledPublishAt = typeof req.body?.scheduledPublishAt === 'string' ? req.body.scheduledPublishAt : undefined;

    if ((action === 'publish' || action === 'schedule') && existing.endDate < todayYmd()) {
      res.status(400).json({ error: 'Cannot publish or schedule an event whose end date is in the past.' });
      return;
    }

    const transition = computeWorkflowTransition({
      currentStatus: existing.status,
      action,
      userRole: req.cmsUser!.role,
      isAuthorOwner: existing.authorId === req.cmsUser!.id,
      note,
      scheduledPublishAt,
      allowAdminDirectPublish: true,
    });
    if (transition.ok === false) {
      res.status(transition.status).json({ error: transition.error });
      return;
    }

    const now = new Date().toISOString();
    db.prepare(
      `UPDATE event_listings SET
        status = ?, review_note = ?, scheduled_publish_at = ?,
        published_at = COALESCE(?, published_at), updated_by = ?, updated_by_name = ?, updated_at = ?
      WHERE id = ?`
    ).run(
      transition.nextStatus,
      transition.reviewNote,
      transition.scheduledPublishAt,
      transition.publishedAtUpdate || null,
      req.cmsUser!.id,
      req.cmsUser!.name,
      now,
      existing.id
    );

    const item = mapEventRow(
      db.prepare(`SELECT * FROM event_listings WHERE id = ?`).get(existing.id) as Record<string, unknown>
    );
    createEventRevision(item, `Workflow: ${existing.status} -> ${transition.nextStatus}`, req.cmsUser!);
    recordAuditLog({
      actorId: req.cmsUser!.id,
      actorName: req.cmsUser!.name,
      actorRole: req.cmsUser!.role,
      action: `workflow.event_${action}`,
      entityType: 'event',
      entityId: existing.id,
      details: `${existing.status} -> ${transition.nextStatus}`,
    });
    res.json({ item });
  });

  app.get('/api/admin/events/:id/revisions', (req, res) => {
    const db = getDb();
    const rows = db
      .prepare(`SELECT * FROM event_revisions WHERE event_id = ? ORDER BY version_number DESC`)
      .all(req.params.id) as Record<string, unknown>[];
    res.json({ revisions: rows.map(mapEventRevisionRow) });
  });

  app.post('/api/admin/events/:id/revisions/:revId/restore', requireRoles('administrator', 'editor'), (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const existingRow = db.prepare(`SELECT * FROM event_listings WHERE id = ?`).get(req.params.id) as
      | Record<string, unknown>
      | undefined;
    const revRow = db
      .prepare(`SELECT * FROM event_revisions WHERE id = ? AND event_id = ?`)
      .get(req.params.revId, req.params.id) as Record<string, unknown> | undefined;
    if (!existingRow || !revRow) {
      res.status(404).json({ error: 'Event or revision not found.' });
      return;
    }
    const existing = mapEventRow(existingRow);
    const rev = mapEventRevisionRow(revRow);
    const s = rev.snapshot;
    const now = new Date().toISOString();

    db.prepare(
      `UPDATE event_listings SET
        title = ?, category = ?, travel_zone = ?, community = ?, venue_name = ?, address = ?,
        start_date = ?, end_date = ?, start_time = ?, end_time = ?, recurrence_info = ?,
        short_description = ?, full_description_html = ?, primary_image_url = ?, primary_image_alt = ?,
        external_event_url = ?, ticket_url = ?, organizer_name = ?, related_listing_id = ?,
        seo_title = ?, seo_description = ?, updated_by = ?, updated_by_name = ?, updated_at = ?
      WHERE id = ?`
    ).run(
      s.title || existing.title,
      s.category ?? existing.category,
      VALID_ZONES.has(s.travelZone as TravelZoneSlug) ? s.travelZone : existing.travelZone,
      s.community ?? existing.community,
      s.venueName ?? existing.venueName,
      s.address ?? existing.address,
      s.startDate || existing.startDate,
      s.endDate || existing.endDate,
      s.startTime ?? existing.startTime,
      s.endTime ?? existing.endTime,
      s.recurrenceInfo ?? existing.recurrenceInfo,
      s.shortDescription ?? existing.shortDescription,
      s.fullDescriptionHtml ?? existing.fullDescriptionHtml,
      s.primaryImageUrl ?? existing.primaryImageUrl,
      s.primaryImageAlt ?? existing.primaryImageAlt,
      s.externalEventUrl ?? existing.externalEventUrl,
      s.ticketUrl ?? existing.ticketUrl,
      s.organizerName ?? existing.organizerName,
      s.relatedListingId ?? null,
      s.seoTitle ?? existing.seoTitle,
      s.seoDescription ?? existing.seoDescription,
      req.cmsUser!.id,
      req.cmsUser!.name,
      now,
      existing.id
    );

    const item = mapEventRow(
      db.prepare(`SELECT * FROM event_listings WHERE id = ?`).get(existing.id) as Record<string, unknown>
    );
    const versionNumber = createEventRevision(item, `Restored from v${rev.versionNumber}`, req.cmsUser!);
    recordAuditLog({
      actorId: req.cmsUser!.id,
      actorName: req.cmsUser!.name,
      actorRole: req.cmsUser!.role,
      action: 'revision.event_restored',
      entityType: 'event',
      entityId: item.id,
      details: `Restored "${item.title}" from v${rev.versionNumber} as v${versionNumber}`,
    });
    res.json({ item, versionNumber });
  });

  app.delete('/api/admin/events/:id', requireRoles('administrator', 'editor'), (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const row = db.prepare(`SELECT title FROM event_listings WHERE id = ?`).get(req.params.id) as
      | { title: string }
      | undefined;
    if (!row) {
      res.status(404).json({ error: 'Event not found.' });
      return;
    }
    db.prepare(`DELETE FROM event_listings WHERE id = ?`).run(req.params.id);
    recordAuditLog({
      actorId: req.cmsUser!.id,
      actorName: req.cmsUser!.name,
      actorRole: req.cmsUser!.role,
      action: 'event.deleted',
      entityType: 'event',
      entityId: req.params.id,
      details: `Deleted event "${row.title}"`,
    });
    res.json({ ok: true });
  });

  // ---------------------------------------------------------------------------
  // ADMIN TRAVEL OFFERS (/api/admin/offers*)
  // ---------------------------------------------------------------------------
  app.get('/api/admin/offers', (req, res) => {
    runScheduledPublisher();
    const db = getDb();
    const status = typeof req.query.status === 'string' ? req.query.status : '';
    const zone = typeof req.query.zone === 'string' ? req.query.zone : '';
    const q = sanitizePlainText(req.query.q, 120).toLowerCase();
    const rows = (
      db.prepare(`SELECT * FROM travel_offers ORDER BY valid_until ASC`).all() as Record<string, unknown>[]
    ).map(mapOfferRow);
    const items = rows.filter((o) => {
      if (status && o.status !== status) return false;
      if (zone && o.travelZone !== zone) return false;
      if (q && !`${o.title} ${o.operatorName} ${o.offerCategory} ${o.priceOrSavings}`.toLowerCase().includes(q)) return false;
      return true;
    });
    res.json({ items });
  });

  app.get('/api/admin/offers/:id', (req, res) => {
    const db = getDb();
    const row = db.prepare(`SELECT * FROM travel_offers WHERE id = ?`).get(req.params.id) as
      | Record<string, unknown>
      | undefined;
    if (!row) {
      res.status(404).json({ error: 'Travel offer not found.' });
      return;
    }
    res.json({ item: mapOfferRow(row) });
  });

  app.post('/api/admin/offers', requireRoles('administrator', 'editor', 'author'), (req: AuthenticatedRequest, res) => {
    const b = req.body || {};
    const title = sanitizePlainText(b.title, 200);
    if (title.length < 3) {
      res.status(400).json({ error: 'Offer title must be at least 3 characters.' });
      return;
    }
    const validFrom = sanitizePlainText(b.validFrom, 20);
    const validUntil = sanitizePlainText(b.validUntil, 20);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(validFrom) || !/^\d{4}-\d{2}-\d{2}$/.test(validUntil) || validUntil < validFrom) {
      res.status(400).json({ error: 'Valid validFrom and validUntil dates (YYYY-MM-DD, validUntil >= validFrom) are required.' });
      return;
    }
    if (!VALID_ZONES.has(b.travelZone)) {
      res.status(400).json({ error: 'Valid Travel Zone is required.' });
      return;
    }
    const slug = sanitizeSlug(b.slug || title, 'offer');
    const db = getDb();
    if (db.prepare(`SELECT id FROM travel_offers WHERE slug = ?`).get(slug)) {
      res.status(409).json({ error: `Slug "${slug}" already exists.` });
      return;
    }

    const id = `off-${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO travel_offers (
        id, slug, title, offer_category, travel_zone, short_description, full_description_html,
        eligibility, price_or_savings, valid_from, valid_until, promo_image_url, promo_image_alt,
        booking_url, operator_listing_id, operator_name, seo_title, seo_description,
        status, author_id, author_name, updated_by, updated_by_name, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      slug,
      title,
      sanitizePlainText(b.offerCategory, 80) || 'Stay & Explore',
      b.travelZone,
      sanitizePlainText(b.shortDescription, 500),
      sanitizeRichHtml(b.fullDescriptionHtml),
      sanitizePlainText(b.eligibility, 400),
      sanitizePlainText(b.priceOrSavings, 120),
      validFrom,
      validUntil,
      sanitizeSafeImageUrl(b.promoImageUrl),
      sanitizePlainText(b.promoImageAlt, 240),
      sanitizeSafeUrl(b.bookingUrl),
      b.operatorListingId ? sanitizePlainText(b.operatorListingId, 80) : null,
      sanitizePlainText(b.operatorName, 160),
      sanitizePlainText(b.seoTitle, 160) || title,
      sanitizePlainText(b.seoDescription, 320),
      req.cmsUser!.id,
      req.cmsUser!.name,
      req.cmsUser!.id,
      req.cmsUser!.name,
      now,
      now
    );

    const item = mapOfferRow(db.prepare(`SELECT * FROM travel_offers WHERE id = ?`).get(id) as Record<string, unknown>);
    const versionNumber = createOfferRevision(item, 'Created draft offer', req.cmsUser!);
    recordAuditLog({
      actorId: req.cmsUser!.id,
      actorName: req.cmsUser!.name,
      actorRole: req.cmsUser!.role,
      action: 'offer.created',
      entityType: 'offer',
      entityId: id,
      details: `Created offer "${title}"`,
    });
    res.status(201).json({ item, versionNumber });
  });

  app.put('/api/admin/offers/:id', requireRoles('administrator', 'editor', 'author'), (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const row = db.prepare(`SELECT * FROM travel_offers WHERE id = ?`).get(req.params.id) as
      | Record<string, unknown>
      | undefined;
    if (!row) {
      res.status(404).json({ error: 'Travel offer not found.' });
      return;
    }
    const existing = mapOfferRow(row);
    if (req.cmsUser!.role === 'author' && (existing.authorId !== req.cmsUser!.id || existing.status !== 'draft')) {
      res.status(403).json({ error: 'Authors can only edit their own drafts.' });
      return;
    }

    const b = req.body || {};
    const title = sanitizePlainText(b.title, 200) || existing.title;
    const validFrom = b.validFrom ? sanitizePlainText(b.validFrom, 20) : existing.validFrom;
    const validUntil = b.validUntil ? sanitizePlainText(b.validUntil, 20) : existing.validUntil;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(validFrom) || !/^\d{4}-\d{2}-\d{2}$/.test(validUntil) || validUntil < validFrom) {
      res.status(400).json({ error: 'validUntil must be >= validFrom (YYYY-MM-DD).' });
      return;
    }
    const slug = b.slug ? sanitizeSlug(b.slug, existing.slug) : existing.slug;
    if (db.prepare(`SELECT id FROM travel_offers WHERE slug = ? AND id != ?`).get(slug, existing.id)) {
      res.status(409).json({ error: `Slug "${slug}" already exists.` });
      return;
    }

    const now = new Date().toISOString();
    db.prepare(
      `UPDATE travel_offers SET
        slug = ?, title = ?, offer_category = ?, travel_zone = ?, short_description = ?, full_description_html = ?,
        eligibility = ?, price_or_savings = ?, valid_from = ?, valid_until = ?, promo_image_url = ?, promo_image_alt = ?,
        booking_url = ?, operator_listing_id = ?, operator_name = ?, seo_title = ?, seo_description = ?,
        updated_by = ?, updated_by_name = ?, updated_at = ?
      WHERE id = ?`
    ).run(
      slug,
      title,
      b.offerCategory !== undefined ? sanitizePlainText(b.offerCategory, 80) : existing.offerCategory,
      VALID_ZONES.has(b.travelZone) ? b.travelZone : existing.travelZone,
      b.shortDescription !== undefined ? sanitizePlainText(b.shortDescription, 500) : existing.shortDescription,
      b.fullDescriptionHtml !== undefined ? sanitizeRichHtml(b.fullDescriptionHtml) : existing.fullDescriptionHtml,
      b.eligibility !== undefined ? sanitizePlainText(b.eligibility, 400) : existing.eligibility,
      b.priceOrSavings !== undefined ? sanitizePlainText(b.priceOrSavings, 120) : existing.priceOrSavings,
      validFrom,
      validUntil,
      b.promoImageUrl !== undefined ? sanitizeSafeImageUrl(b.promoImageUrl) : existing.promoImageUrl,
      b.promoImageAlt !== undefined ? sanitizePlainText(b.promoImageAlt, 240) : existing.promoImageAlt,
      b.bookingUrl !== undefined ? sanitizeSafeUrl(b.bookingUrl) : existing.bookingUrl,
      b.operatorListingId !== undefined ? (b.operatorListingId ? sanitizePlainText(b.operatorListingId, 80) : null) : existing.operatorListingId,
      b.operatorName !== undefined ? sanitizePlainText(b.operatorName, 160) : existing.operatorName,
      b.seoTitle !== undefined ? sanitizePlainText(b.seoTitle, 160) : existing.seoTitle,
      b.seoDescription !== undefined ? sanitizePlainText(b.seoDescription, 320) : existing.seoDescription,
      req.cmsUser!.id,
      req.cmsUser!.name,
      now,
      existing.id
    );

    const item = mapOfferRow(
      db.prepare(`SELECT * FROM travel_offers WHERE id = ?`).get(existing.id) as Record<string, unknown>
    );
    const versionNumber = createOfferRevision(item, 'Updated travel offer', req.cmsUser!);
    recordAuditLog({
      actorId: req.cmsUser!.id,
      actorName: req.cmsUser!.name,
      actorRole: req.cmsUser!.role,
      action: 'offer.updated',
      entityType: 'offer',
      entityId: existing.id,
      details: `Updated offer "${title}" (v${versionNumber})`,
    });
    res.json({ item, versionNumber });
  });

  app.post('/api/admin/offers/:id/workflow', (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const row = db.prepare(`SELECT * FROM travel_offers WHERE id = ?`).get(req.params.id) as
      | Record<string, unknown>
      | undefined;
    if (!row) {
      res.status(404).json({ error: 'Travel offer not found.' });
      return;
    }
    const existing = mapOfferRow(row);
    const action = sanitizePlainText(req.body?.action, 40);
    const note = sanitizePlainText(req.body?.note, 400);
    const scheduledPublishAt = typeof req.body?.scheduledPublishAt === 'string' ? req.body.scheduledPublishAt : undefined;

    if ((action === 'publish' || action === 'schedule') && existing.validUntil < todayYmd()) {
      res.status(400).json({ error: 'Expired travel offers (validUntil in the past) cannot be published or scheduled.' });
      return;
    }

    const transition = computeWorkflowTransition({
      currentStatus: existing.status,
      action,
      userRole: req.cmsUser!.role,
      isAuthorOwner: existing.authorId === req.cmsUser!.id,
      note,
      scheduledPublishAt,
      allowAdminDirectPublish: true,
    });
    if (transition.ok === false) {
      res.status(transition.status).json({ error: transition.error });
      return;
    }

    const now = new Date().toISOString();
    db.prepare(
      `UPDATE travel_offers SET
        status = ?, review_note = ?, scheduled_publish_at = ?,
        published_at = COALESCE(?, published_at), updated_by = ?, updated_by_name = ?, updated_at = ?
      WHERE id = ?`
    ).run(
      transition.nextStatus,
      transition.reviewNote,
      transition.scheduledPublishAt,
      transition.publishedAtUpdate || null,
      req.cmsUser!.id,
      req.cmsUser!.name,
      now,
      existing.id
    );

    const item = mapOfferRow(
      db.prepare(`SELECT * FROM travel_offers WHERE id = ?`).get(existing.id) as Record<string, unknown>
    );
    createOfferRevision(item, `Workflow: ${existing.status} -> ${transition.nextStatus}`, req.cmsUser!);
    recordAuditLog({
      actorId: req.cmsUser!.id,
      actorName: req.cmsUser!.name,
      actorRole: req.cmsUser!.role,
      action: `workflow.offer_${action}`,
      entityType: 'offer',
      entityId: existing.id,
      details: `${existing.status} -> ${transition.nextStatus}`,
    });
    res.json({ item });
  });

  app.get('/api/admin/offers/:id/revisions', (req, res) => {
    const db = getDb();
    const rows = db
      .prepare(`SELECT * FROM offer_revisions WHERE offer_id = ? ORDER BY version_number DESC`)
      .all(req.params.id) as Record<string, unknown>[];
    res.json({ revisions: rows.map(mapOfferRevisionRow) });
  });

  app.post('/api/admin/offers/:id/revisions/:revId/restore', requireRoles('administrator', 'editor'), (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const existingRow = db.prepare(`SELECT * FROM travel_offers WHERE id = ?`).get(req.params.id) as
      | Record<string, unknown>
      | undefined;
    const revRow = db
      .prepare(`SELECT * FROM offer_revisions WHERE id = ? AND offer_id = ?`)
      .get(req.params.revId, req.params.id) as Record<string, unknown> | undefined;
    if (!existingRow || !revRow) {
      res.status(404).json({ error: 'Offer or revision not found.' });
      return;
    }
    const existing = mapOfferRow(existingRow);
    const rev = mapOfferRevisionRow(revRow);
    const s = rev.snapshot;
    const now = new Date().toISOString();

    db.prepare(
      `UPDATE travel_offers SET
        title = ?, offer_category = ?, travel_zone = ?, short_description = ?, full_description_html = ?,
        eligibility = ?, price_or_savings = ?, valid_from = ?, valid_until = ?, promo_image_url = ?, promo_image_alt = ?,
        booking_url = ?, operator_listing_id = ?, operator_name = ?, seo_title = ?, seo_description = ?,
        updated_by = ?, updated_by_name = ?, updated_at = ?
      WHERE id = ?`
    ).run(
      s.title || existing.title,
      s.offerCategory ?? existing.offerCategory,
      VALID_ZONES.has(s.travelZone as TravelZoneSlug) ? s.travelZone : existing.travelZone,
      s.shortDescription ?? existing.shortDescription,
      s.fullDescriptionHtml ?? existing.fullDescriptionHtml,
      s.eligibility ?? existing.eligibility,
      s.priceOrSavings ?? existing.priceOrSavings,
      s.validFrom || existing.validFrom,
      s.validUntil || existing.validUntil,
      s.promoImageUrl ?? existing.promoImageUrl,
      s.promoImageAlt ?? existing.promoImageAlt,
      s.bookingUrl ?? existing.bookingUrl,
      s.operatorListingId ?? null,
      s.operatorName ?? existing.operatorName,
      s.seoTitle ?? existing.seoTitle,
      s.seoDescription ?? existing.seoDescription,
      req.cmsUser!.id,
      req.cmsUser!.name,
      now,
      existing.id
    );

    const item = mapOfferRow(
      db.prepare(`SELECT * FROM travel_offers WHERE id = ?`).get(existing.id) as Record<string, unknown>
    );
    const versionNumber = createOfferRevision(item, `Restored from v${rev.versionNumber}`, req.cmsUser!);
    recordAuditLog({
      actorId: req.cmsUser!.id,
      actorName: req.cmsUser!.name,
      actorRole: req.cmsUser!.role,
      action: 'revision.offer_restored',
      entityType: 'offer',
      entityId: item.id,
      details: `Restored "${item.title}" from v${rev.versionNumber} as v${versionNumber}`,
    });
    res.json({ item, versionNumber });
  });

  app.delete('/api/admin/offers/:id', requireRoles('administrator', 'editor'), (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const row = db.prepare(`SELECT title FROM travel_offers WHERE id = ?`).get(req.params.id) as
      | { title: string }
      | undefined;
    if (!row) {
      res.status(404).json({ error: 'Travel offer not found.' });
      return;
    }
    db.prepare(`DELETE FROM travel_offers WHERE id = ?`).run(req.params.id);
    recordAuditLog({
      actorId: req.cmsUser!.id,
      actorName: req.cmsUser!.name,
      actorRole: req.cmsUser!.role,
      action: 'offer.deleted',
      entityType: 'offer',
      entityId: req.params.id,
      details: `Deleted offer "${row.title}"`,
    });
    res.json({ ok: true });
  });

  // ---------------------------------------------------------------------------
  // ADMIN OPERATOR SUBMISSIONS (/api/admin/submissions*)
  // ---------------------------------------------------------------------------
  app.get('/api/admin/submissions', (req, res) => {
    const db = getDb();
    const status = typeof req.query.status === 'string' ? req.query.status : '';
    const submissionType = typeof req.query.submissionType === 'string' ? req.query.submissionType : '';
    const operatingStatus = typeof req.query.operatingStatus === 'string' ? req.query.operatingStatus : '';
    const q = sanitizePlainText(req.query.q, 120).toLowerCase();

    const rows = (
      db
        .prepare(
          `SELECT * FROM operator_submissions ORDER BY CASE WHEN status = 'pending_review' THEN 0 ELSE 1 END, created_at DESC`
        )
        .all() as Record<string, unknown>[]
    ).map(mapSubmissionRow);

    const items = rows.filter((s) => {
      if (status && s.status !== status) return false;
      if (submissionType && s.submissionType !== submissionType) return false;
      if (operatingStatus && s.operatingStatus !== operatingStatus) return false;
      if (q && !`${s.businessName} ${s.referenceCode} ${s.community} ${s.contactName}`.toLowerCase().includes(q)) return false;
      return true;
    });
    res.json({ items });
  });

  app.post('/api/admin/submissions', requireRoles('administrator', 'editor', 'author'), (req: AuthenticatedRequest, res) => {
    const b = req.body || {};
    const businessName = sanitizePlainText(b.businessName, 160);
    const contactName = sanitizePlainText(b.contactName, 120);
    const contactEmail = sanitizePlainText(b.contactEmail, 160).toLowerCase();
    if (businessName.length < 2 || contactName.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) {
      res.status(400).json({ error: 'Valid business name, contact name, and email are required.' });
      return;
    }
    const db = getDb();
    const id = `sub-${crypto.randomUUID()}`;
    const referenceCode = `TS-SUB-${new Date().getFullYear()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const now = new Date().toISOString();
    const submissionType = ['new_listing', 'update_listing', 'deactivate_listing', 'travel_offer'].includes(
      b.submissionType
    )
      ? b.submissionType
      : 'new_listing';

    db.prepare(
      `INSERT INTO operator_submissions (
        id, reference_code, submission_type, operating_status, source_channel,
        target_listing_id, target_listing_name, business_name, contact_name, contact_email,
        contact_phone, website_url, travel_zone, community, address, listing_type,
        offer_title, offer_category, price_or_savings, valid_from, valid_until,
        short_description, full_details, eligibility, uploaded_images_json, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, 'cms_intake', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending_review', ?, ?)`
    ).run(
      id,
      referenceCode,
      submissionType,
      b.operatingStatus === 'inactive' ? 'inactive' : 'active',
      sanitizePlainText(b.targetListingId, 80) || null,
      sanitizePlainText(b.targetListingName, 160),
      businessName,
      contactName,
      contactEmail,
      sanitizePlainText(b.contactPhone, 40),
      sanitizeSafeUrl(b.websiteUrl),
      VALID_ZONES.has(b.travelZone) ? b.travelZone : 'prairie-life-and-city-lights',
      sanitizePlainText(b.community, 100),
      sanitizePlainText(b.address, 200),
      VALID_LISTING_TYPES.has(b.listingType) ? b.listingType : 'accommodations',
      sanitizePlainText(b.offerTitle, 180),
      sanitizePlainText(b.offerCategory, 80) || 'Stay & Explore',
      sanitizePlainText(b.priceOrSavings, 120),
      sanitizePlainText(b.validFrom, 20),
      sanitizePlainText(b.validUntil, 20),
      sanitizePlainText(b.shortDescription, 500),
      sanitizePlainText(b.fullDetails, 3000),
      sanitizePlainText(b.eligibility, 400),
      JSON.stringify(Array.isArray(b.uploadedImages) ? b.uploadedImages.slice(0, 6) : []),
      now,
      now
    );
    const created = mapSubmissionRow(
      db.prepare(`SELECT * FROM operator_submissions WHERE id = ?`).get(id) as Record<string, unknown>
    );
    recordAuditLog({
      actorId: req.cmsUser!.id,
      actorName: req.cmsUser!.name,
      actorRole: req.cmsUser!.role,
      action: 'submission.created',
      entityType: 'submission',
      entityId: id,
      details: `Staff intake ${referenceCode} for "${businessName}"`,
    });
    res.status(201).json({ item: created });
  });

  app.post(
    '/api/admin/submissions/:id/review',
    requireRoles('administrator', 'editor', 'reviewer'),
    (req: AuthenticatedRequest, res) => {
      const decision = sanitizePlainText(req.body?.decision, 40);
      const reviewNote = sanitizePlainText(req.body?.reviewNote, 400);
      if (!['approve_publish', 'approve_draft', 'reject'].includes(decision)) {
        res.status(400).json({ error: 'Decision must be approve_publish, approve_draft, or reject.' });
        return;
      }
      // SEC-01 fix: only Administrator can approve_publish live
      if (decision === 'approve_publish' && req.cmsUser!.role !== 'administrator') {
        res.status(403).json({
          error: 'Only Administrators can publish submissions live directly. Editors and Reviewers may Approve as Draft.',
        });
        return;
      }

      const db = getDb();
      const row = db.prepare(`SELECT * FROM operator_submissions WHERE id = ?`).get(req.params.id) as
        | Record<string, unknown>
        | undefined;
      if (!row) {
        res.status(404).json({ error: 'Submission not found.' });
        return;
      }
      const sub = mapSubmissionRow(row);
      const now = new Date().toISOString();

      const tx = db.transaction(() => {
        if (decision === 'reject') {
          db.prepare(
            `UPDATE operator_submissions SET status = 'rejected', review_note = ?, reviewed_by = ?, reviewed_by_name = ?, reviewed_at = ?, updated_at = ? WHERE id = ?`
          ).run(reviewNote || 'Returned by editorial reviewer', req.cmsUser!.id, req.cmsUser!.name, now, now, sub.id);
          return { appliedEntityType: null, appliedEntityId: null, outcome: 'rejected' };
        }

        const targetStatus: ContentStatus = decision === 'approve_publish' ? 'published' : 'draft';
        const publishedAt = targetStatus === 'published' ? now : null;
        const firstImg = sub.uploadedImages[0];

        // Deactivation cascade
        if (sub.submissionType === 'deactivate_listing' || sub.operatingStatus === 'inactive') {
          const listingRow = (sub.targetListingId
            ? db.prepare(`SELECT * FROM business_listings WHERE id = ?`).get(sub.targetListingId)
            : db.prepare(`SELECT * FROM business_listings WHERE LOWER(name) = LOWER(?)`).get(sub.businessName)) as
            | Record<string, unknown>
            | undefined;

          if (listingRow) {
            const listing = mapListingRow(listingRow);
            db.prepare(
              `UPDATE business_listings SET status = 'archived', scheduled_publish_at = NULL, updated_by = ?, updated_by_name = ?, updated_at = ? WHERE id = ?`
            ).run(req.cmsUser!.id, req.cmsUser!.name, now, listing.id);
            const updatedListing = mapListingRow(
              db.prepare(`SELECT * FROM business_listings WHERE id = ?`).get(listing.id) as Record<string, unknown>
            );
            createListingRevision(updatedListing, `Archived via intake ${sub.referenceCode}`, req.cmsUser!);

            const linkedOffers = db
              .prepare(`SELECT * FROM travel_offers WHERE operator_listing_id = ? AND status = 'published'`)
              .all(listing.id) as Record<string, unknown>[];
            for (const oRow of linkedOffers) {
              const off = mapOfferRow(oRow);
              db.prepare(
                `UPDATE travel_offers SET status = 'archived', scheduled_publish_at = NULL, updated_by = ?, updated_by_name = ?, updated_at = ? WHERE id = ?`
              ).run(req.cmsUser!.id, req.cmsUser!.name, now, off.id);
              const updatedOffer = mapOfferRow(
                db.prepare(`SELECT * FROM travel_offers WHERE id = ?`).get(off.id) as Record<string, unknown>
              );
              createOfferRevision(updatedOffer, `Auto-archived on operator deactivation (${sub.referenceCode})`, req.cmsUser!);
            }

            db.prepare(
              `UPDATE operator_submissions SET status = ?, review_note = ?, reviewed_by = ?, reviewed_by_name = ?, reviewed_at = ?, result_entity_type = 'listing', result_entity_id = ?, updated_at = ? WHERE id = ?`
            ).run(
              decision === 'approve_publish' ? 'approved_published' : 'approved_draft',
              reviewNote,
              req.cmsUser!.id,
              req.cmsUser!.name,
              now,
              listing.id,
              now,
              sub.id
            );
            return { appliedEntityType: 'listing', appliedEntityId: listing.id, outcome: 'deactivated_cascade' };
          }
        }

        if (sub.submissionType === 'travel_offer') {
          const offerId = `off-${crypto.randomUUID()}`;
          const baseSlug = sanitizeSlug(sub.offerTitle || sub.businessName, 'offer');
          const slug = db.prepare(`SELECT id FROM travel_offers WHERE slug = ?`).get(baseSlug)
            ? `${baseSlug}-${crypto.randomBytes(2).toString('hex')}`
            : baseSlug;
          const validFrom = sub.validFrom || todayYmd();
          const validUntil = sub.validUntil && sub.validUntil >= validFrom ? sub.validUntil : `${new Date().getFullYear() + 1}-12-31`;
          db.prepare(
            `INSERT INTO travel_offers (
              id, slug, title, offer_category, travel_zone, short_description, full_description_html,
              eligibility, price_or_savings, valid_from, valid_until, promo_image_url, promo_image_alt,
              booking_url, operator_listing_id, operator_name, seo_title, seo_description,
              status, published_at, author_id, author_name, updated_by, updated_by_name, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          ).run(
            offerId,
            slug,
            sub.offerTitle || `${sub.businessName} Special Offer`,
            sub.offerCategory || 'Stay & Explore',
            sub.travelZone,
            sub.shortDescription,
            `<p>${sanitizePlainText(sub.fullDetails || sub.shortDescription, 3000)}</p>`,
            sub.eligibility,
            sub.priceOrSavings,
            validFrom,
            validUntil,
            firstImg?.url || '/official-media/offer-alt-hotel-saskatoon-park-stay.jpg',
            firstImg?.altText || sub.offerTitle || sub.businessName,
            sub.websiteUrl,
            sub.targetListingId || null,
            sub.businessName,
            sub.offerTitle || sub.businessName,
            sub.shortDescription,
            targetStatus,
            publishedAt,
            req.cmsUser!.id,
            req.cmsUser!.name,
            req.cmsUser!.id,
            req.cmsUser!.name,
            now,
            now
          );
          const createdOffer = mapOfferRow(
            db.prepare(`SELECT * FROM travel_offers WHERE id = ?`).get(offerId) as Record<string, unknown>
          );
          createOfferRevision(createdOffer, `Approved from intake ${sub.referenceCode}`, req.cmsUser!);
          db.prepare(
            `UPDATE operator_submissions SET status = ?, review_note = ?, reviewed_by = ?, reviewed_by_name = ?, reviewed_at = ?, result_entity_type = 'offer', result_entity_id = ?, updated_at = ? WHERE id = ?`
          ).run(
            decision === 'approve_publish' ? 'approved_published' : 'approved_draft',
            reviewNote,
            req.cmsUser!.id,
            req.cmsUser!.name,
            now,
            offerId,
            now,
            sub.id
          );
          return { appliedEntityType: 'offer', appliedEntityId: offerId, outcome: targetStatus };
        }

        // Update existing or create new listing
        if (sub.submissionType === 'update_listing' && sub.targetListingId) {
          const existingRow = db.prepare(`SELECT * FROM business_listings WHERE id = ?`).get(sub.targetListingId) as
            | Record<string, unknown>
            | undefined;
          if (existingRow) {
            const ex = mapListingRow(existingRow);
            db.prepare(
              `UPDATE business_listings SET
                name = ?, community = ?, address = ?, phone = ?, website_url = ?,
                short_description = ?, full_description_html = ?, status = ?, published_at = COALESCE(?, published_at),
                updated_by = ?, updated_by_name = ?, updated_at = ?
              WHERE id = ?`
            ).run(
              sub.businessName || ex.name,
              sub.community || ex.community,
              sub.address || ex.address,
              sub.contactPhone || ex.phone,
              sub.websiteUrl || ex.websiteUrl,
              sub.shortDescription || ex.shortDescription,
              sub.fullDetails ? `<p>${sanitizePlainText(sub.fullDetails, 3000)}</p>` : ex.fullDescriptionHtml,
              targetStatus,
              publishedAt,
              req.cmsUser!.id,
              req.cmsUser!.name,
              now,
              ex.id
            );
            const upd = mapListingRow(
              db.prepare(`SELECT * FROM business_listings WHERE id = ?`).get(ex.id) as Record<string, unknown>
            );
            createListingRevision(upd, `Updated from intake ${sub.referenceCode}`, req.cmsUser!);
            db.prepare(
              `UPDATE operator_submissions SET status = ?, review_note = ?, reviewed_by = ?, reviewed_by_name = ?, reviewed_at = ?, result_entity_type = 'listing', result_entity_id = ?, updated_at = ? WHERE id = ?`
            ).run(
              decision === 'approve_publish' ? 'approved_published' : 'approved_draft',
              reviewNote,
              req.cmsUser!.id,
              req.cmsUser!.name,
              now,
              ex.id,
              now,
              sub.id
            );
            return { appliedEntityType: 'listing', appliedEntityId: ex.id, outcome: targetStatus };
          }
        }

        const listingId = `lst-${crypto.randomUUID()}`;
        const baseSlug = sanitizeSlug(sub.businessName, 'operator');
        const slug = db.prepare(`SELECT id FROM business_listings WHERE slug = ?`).get(baseSlug)
          ? `${baseSlug}-${crypto.randomBytes(2).toString('hex')}`
          : baseSlug;
        db.prepare(
          `INSERT INTO business_listings (
            id, slug, name, listing_type, subcategories_json, travel_zone, community,
            short_description, full_description_html, primary_image_url, primary_image_alt,
            gallery_json, address, phone, email, website_url, seo_title, seo_description,
            status, published_at, author_id, author_name, updated_by, updated_by_name, created_at, updated_at
          ) VALUES (?, ?, ?, ?, '[]', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).run(
          listingId,
          slug,
          sub.businessName,
          sub.listingType,
          sub.travelZone,
          sub.community,
          sub.shortDescription,
          `<p>${sanitizePlainText(sub.fullDetails || sub.shortDescription, 3000)}</p>`,
          firstImg?.url || '/official-media/homepage-banner-winter2.jpg',
          firstImg?.altText || sub.businessName,
          JSON.stringify(sub.uploadedImages.map((u) => ({ url: u.url, alt: u.altText || sub.businessName }))),
          sub.address,
          sub.contactPhone,
          sub.contactEmail,
          sub.websiteUrl,
          sub.businessName,
          sub.shortDescription,
          targetStatus,
          publishedAt,
          req.cmsUser!.id,
          req.cmsUser!.name,
          req.cmsUser!.id,
          req.cmsUser!.name,
          now,
          now
        );
        const createdListing = mapListingRow(
          db.prepare(`SELECT * FROM business_listings WHERE id = ?`).get(listingId) as Record<string, unknown>
        );
        createListingRevision(createdListing, `Created from intake ${sub.referenceCode}`, req.cmsUser!);
        db.prepare(
          `UPDATE operator_submissions SET status = ?, review_note = ?, reviewed_by = ?, reviewed_by_name = ?, reviewed_at = ?, result_entity_type = 'listing', result_entity_id = ?, updated_at = ? WHERE id = ?`
        ).run(
          decision === 'approve_publish' ? 'approved_published' : 'approved_draft',
          reviewNote,
          req.cmsUser!.id,
          req.cmsUser!.name,
          now,
          listingId,
          now,
          sub.id
        );
        return { appliedEntityType: 'listing', appliedEntityId: listingId, outcome: targetStatus };
      });

      const outcome = tx();
      const updated = mapSubmissionRow(
        db.prepare(`SELECT * FROM operator_submissions WHERE id = ?`).get(sub.id) as Record<string, unknown>
      );
      recordAuditLog({
        actorId: req.cmsUser!.id,
        actorName: req.cmsUser!.name,
        actorRole: req.cmsUser!.role,
        action: `submission.${decision}`,
        entityType: 'submission',
        entityId: sub.id,
        details: `${sub.referenceCode} (${sub.businessName}) -> ${outcome.outcome}`,
      });
      res.json({ item: updated, ...outcome });
    }
  );

  app.delete('/api/admin/submissions/:id', requireRoles('administrator', 'editor'), (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const row = db.prepare(`SELECT reference_code FROM operator_submissions WHERE id = ?`).get(req.params.id) as
      | { reference_code: string }
      | undefined;
    if (!row) {
      res.status(404).json({ error: 'Submission not found.' });
      return;
    }
    db.prepare(`DELETE FROM operator_submissions WHERE id = ?`).run(req.params.id);
    recordAuditLog({
      actorId: req.cmsUser!.id,
      actorName: req.cmsUser!.name,
      actorRole: req.cmsUser!.role,
      action: 'submission.deleted',
      entityType: 'submission',
      entityId: req.params.id,
      details: `Deleted submission ${row.reference_code}`,
    });
    res.json({ ok: true });
  });

  // ---------------------------------------------------------------------------
  // ADMIN MEDIA, AUDIT & USERS (/api/admin/media*, /audit, /users*)
  // ---------------------------------------------------------------------------
  app.get('/api/admin/media', (req, res) => {
    const db = getDb();
    const q = sanitizePlainText(req.query.q, 120).toLowerCase();
    const category = typeof req.query.category === 'string' ? req.query.category : '';
    const rows = (
      db.prepare(`SELECT * FROM media_assets ORDER BY created_at DESC`).all() as Record<string, unknown>[]
    ).map(mapMediaRow);
    const items = rows.filter((m) => {
      if (category && m.category !== category) return false;
      if (q && !`${m.originalName} ${m.altText} ${m.caption} ${m.category}`.toLowerCase().includes(q)) return false;
      return true;
    });
    res.json({ items });
  });

  app.post(
    '/api/admin/media/upload',
    requireRoles('administrator', 'editor', 'author'),
    (req, res, next) => {
      upload.single('file')(req, res, (err) => {
        if (err) {
          res.status(400).json({ error: err.message || 'Upload failed.' });
          return;
        }
        next();
      });
    },
    (req: AuthenticatedRequest, res) => {
      if (!req.file) {
        res.status(400).json({ error: 'Please select a JPEG, PNG, or WebP file.' });
        return;
      }
      const detected = verifyImageMagicBytes(req.file.path);
      if (!detected) {
        fs.unlinkSync(req.file.path);
        res.status(400).json({ error: 'File contents do not match JPEG, PNG, or WebP.' });
        return;
      }
      const altText = sanitizePlainText(req.body?.altText, 240);
      if (altText.length < 4) {
        fs.unlinkSync(req.file.path);
        res.status(400).json({ error: 'Accessible alt text (at least 4 characters) is required.' });
        return;
      }

      const db = getDb();
      const id = `med-${crypto.randomUUID()}`;
      const now = new Date().toISOString();
      const url = `/uploads/${req.file.filename}`;
      db.prepare(
        `INSERT INTO media_assets (
          id, filename, original_name, url, mime_type, size_bytes, alt_text, caption, category,
          uploaded_by, uploaded_by_name, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        id,
        req.file.filename,
        sanitizePlainText(req.file.originalname, 120),
        url,
        detected,
        req.file.size,
        altText,
        sanitizePlainText(req.body?.caption, 240),
        sanitizePlainText(req.body?.category, 60) || 'General',
        req.cmsUser!.id,
        req.cmsUser!.name,
        now
      );

      const item = mapMediaRow(db.prepare(`SELECT * FROM media_assets WHERE id = ?`).get(id) as Record<string, unknown>);
      recordAuditLog({
        actorId: req.cmsUser!.id,
        actorName: req.cmsUser!.name,
        actorRole: req.cmsUser!.role,
        action: 'media.uploaded',
        entityType: 'media',
        entityId: id,
        details: `Uploaded ${item.originalName} (${item.category})`,
      });
      res.status(201).json({ item });
    }
  );

  app.put('/api/admin/media/:id', requireRoles('administrator', 'editor'), (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const row = db.prepare(`SELECT * FROM media_assets WHERE id = ?`).get(req.params.id) as
      | Record<string, unknown>
      | undefined;
    if (!row) {
      res.status(404).json({ error: 'Media asset not found.' });
      return;
    }
    const altText = sanitizePlainText(req.body?.altText, 240);
    if (altText.length < 4) {
      res.status(400).json({ error: 'Accessible alt text (minimum 4 characters) is required.' });
      return;
    }
    db.prepare(`UPDATE media_assets SET alt_text = ?, caption = ?, category = ? WHERE id = ?`).run(
      altText,
      sanitizePlainText(req.body?.caption, 240),
      sanitizePlainText(req.body?.category, 60) || 'General',
      req.params.id
    );
    const item = mapMediaRow(
      db.prepare(`SELECT * FROM media_assets WHERE id = ?`).get(req.params.id) as Record<string, unknown>
    );
    recordAuditLog({
      actorId: req.cmsUser!.id,
      actorName: req.cmsUser!.name,
      actorRole: req.cmsUser!.role,
      action: 'media.updated',
      entityType: 'media',
      entityId: item.id,
      details: `Updated metadata for ${item.originalName}`,
    });
    res.json({ item });
  });

  app.delete('/api/admin/media/:id', requireRoles('administrator', 'editor'), (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const row = db.prepare(`SELECT * FROM media_assets WHERE id = ?`).get(req.params.id) as
      | Record<string, unknown>
      | undefined;
    if (!row) {
      res.status(404).json({ error: 'Media asset not found.' });
      return;
    }
    const item = mapMediaRow(row);
    db.prepare(`DELETE FROM media_assets WHERE id = ?`).run(req.params.id);
    if (item.url.startsWith('/uploads/')) {
      const filePath = path.join(uploadsDir, path.basename(item.url));
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }
    recordAuditLog({
      actorId: req.cmsUser!.id,
      actorName: req.cmsUser!.name,
      actorRole: req.cmsUser!.role,
      action: 'media.deleted',
      entityType: 'media',
      entityId: item.id,
      details: `Deleted media asset ${item.originalName}`,
    });
    res.json({ ok: true });
  });

  app.get('/api/admin/audit', requireRoles('administrator', 'editor', 'reviewer'), (req, res) => {
    const db = getDb();
    const actionPrefix = sanitizePlainText(req.query.action, 40);
    const rows = actionPrefix && actionPrefix !== 'all'
      ? (db
          .prepare(`SELECT * FROM audit_logs WHERE action LIKE ? ORDER BY created_at DESC LIMIT 120`)
          .all(`${actionPrefix}%`) as Record<string, unknown>[])
      : (db.prepare(`SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 120`).all() as Record<string, unknown>[]);
    res.json({ items: rows.map(mapAuditRow) });
  });

  app.get('/api/admin/users', requireRoles('administrator'), (_req, res) => {
    const db = getDb();
    const rows = db
      .prepare(`SELECT id, email, name, role, created_at FROM users ORDER BY created_at ASC`)
      .all() as Array<{ id: string; email: string; name: string; role: UserRole; created_at: string }>;
    res.json({
      users: rows.map((u) => ({ id: u.id, email: u.email, name: u.name, role: u.role, createdAt: u.created_at })),
      roleCapabilities: ROLE_CAPABILITIES,
    });
  });

  app.post('/api/admin/users', requireRoles('administrator'), (req: AuthenticatedRequest, res) => {
    const name = sanitizePlainText(req.body?.name, 120);
    const email = sanitizePlainText(req.body?.email, 160).toLowerCase();
    const role = req.body?.role as UserRole;
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Valid name and email are required.' });
      return;
    }
    if (!['administrator', 'editor', 'reviewer', 'author'].includes(role)) {
      res.status(400).json({ error: 'Invalid role specified.' });
      return;
    }
    if (password.length < 10) {
      res.status(400).json({ error: 'Password must be at least 10 characters.' });
      return;
    }

    const db = getDb();
    if (db.prepare(`SELECT id FROM users WHERE email = ?`).get(email)) {
      res.status(409).json({ error: `A user with email ${email} already exists.` });
      return;
    }

    const id = `usr-${crypto.randomUUID()}`;
    const { hash, salt } = hashPassword(password);
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO users (id, email, name, role, password_hash, password_salt, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(id, email, name, role, hash, salt, now);

    recordAuditLog({
      actorId: req.cmsUser!.id,
      actorName: req.cmsUser!.name,
      actorRole: req.cmsUser!.role,
      action: 'user.created',
      entityType: 'user',
      entityId: id,
      details: `Created ${role} user ${email}`,
    });

    res.status(201).json({ user: { id, email, name, role, createdAt: now } });
  });

  app.post('/api/admin/users/seed-sandbox', requireRoles('administrator'), (req: AuthenticatedRequest, res) => {
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (password.length < 10) {
      res.status(400).json({ error: 'Sandbox password must be at least 10 characters.' });
      return;
    }

    const db = getDb();
    const now = new Date().toISOString();
    const sandboxUsers: Array<{ email: string; name: string; role: UserRole }> = [
      { email: 'author@demo.tourismsask.local', name: 'Demo Author', role: 'author' },
      { email: 'editor@demo.tourismsask.local', name: 'Demo Editor', role: 'editor' },
      { email: 'reviewer@demo.tourismsask.local', name: 'Demo Reviewer', role: 'reviewer' },
    ];

    const created: Array<{ email: string; role: UserRole }> = [];
    for (const su of sandboxUsers) {
      const existing = db.prepare(`SELECT id FROM users WHERE email = ?`).get(su.email) as { id: string } | undefined;
      const { hash, salt } = hashPassword(password);
      if (existing) {
        db.prepare(`UPDATE users SET password_hash = ?, password_salt = ? WHERE id = ?`).run(hash, salt, existing.id);
      } else {
        db.prepare(
          `INSERT INTO users (id, email, name, role, password_hash, password_salt, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`
        ).run(`usr-${crypto.randomUUID()}`, su.email, su.name, su.role, hash, salt, now);
      }
      created.push({ email: su.email, role: su.role });
    }

    recordAuditLog({
      actorId: req.cmsUser!.id,
      actorName: req.cmsUser!.name,
      actorRole: req.cmsUser!.role,
      action: 'user.sandbox_seeded',
      entityType: 'user',
      entityId: 'sandbox',
      details: 'Provisioned Author, Editor, and Reviewer demo accounts',
    });

    res.json({ created });
  });

  // API 404 catch-all
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Vite dev middleware or production static files
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Tourism Saskatchewan server listening on http://0.0.0.0:${PORT}`);
  });

  const shutdown = () => {
    clearInterval(schedulerTimer);
    server.close(() => process.exit(0));
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
