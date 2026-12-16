import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import Database from 'better-sqlite3';
import type {
  AuditLogEntry,
  BusinessListing,
  ContentItem,
  ContentRevision,
  ContentStatus,
  EventListing,
  EventRevision,
  ListingRevision,
  MediaAsset,
  OfferRevision,
  OperatorSubmission,
  SiteConfigPayload,
  TravelOffer,
} from '../src/types/cms';
import {
  DEFAULT_SITE_CONFIG,
  SEED_CONTENT_ITEMS,
  SEED_EVENTS,
  SEED_LISTINGS,
  SEED_MEDIA_ASSETS,
  SEED_OFFERS,
  SEED_SUBMISSIONS,
} from './seedData';

let dbInstance: Database.Database | null = null;

export function getDb(): Database.Database {
  if (dbInstance) return dbInstance;
  const dataDir = path.resolve(process.cwd(), 'data');
  fs.mkdirSync(dataDir, { recursive: true });
  const dbPath = path.join(dataDir, 'cms.db');
  dbInstance = new Database(dbPath);
  dbInstance.pragma('journal_mode = WAL');
  dbInstance.pragma('foreign_keys = ON');
  return dbInstance;
}

export function todayYmd(): string {
  return new Date().toISOString().slice(0, 10);
}

export function initDatabase(): void {
  const db = getDb();

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('administrator','editor','reviewer','author')),
      password_hash TEXT NOT NULL,
      password_salt TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS content_items (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      content_type TEXT NOT NULL CHECK (content_type IN ('destination','article','experience','campaign','page')),
      region TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT '',
      excerpt TEXT NOT NULL DEFAULT '',
      body_html TEXT NOT NULL DEFAULT '',
      hero_image_url TEXT NOT NULL DEFAULT '',
      hero_image_alt TEXT NOT NULL DEFAULT '',
      sections_json TEXT NOT NULL DEFAULT '[]',
      seo_title TEXT NOT NULL DEFAULT '',
      seo_description TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','in_review','approved','scheduled','published','archived')),
      review_note TEXT,
      scheduled_publish_at TEXT,
      published_at TEXT,
      author_id TEXT NOT NULL,
      author_name TEXT NOT NULL DEFAULT 'Editorial Team',
      updated_by TEXT NOT NULL,
      updated_by_name TEXT NOT NULL DEFAULT 'Editorial Team',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_content_status ON content_items(status);
    CREATE INDEX IF NOT EXISTS idx_content_type ON content_items(content_type);
    CREATE INDEX IF NOT EXISTS idx_content_slug ON content_items(slug);

    CREATE TABLE IF NOT EXISTS content_revisions (
      id TEXT PRIMARY KEY,
      content_id TEXT NOT NULL REFERENCES content_items(id) ON DELETE CASCADE,
      version_number INTEGER NOT NULL,
      title TEXT NOT NULL,
      slug TEXT NOT NULL,
      excerpt TEXT NOT NULL DEFAULT '',
      body_html TEXT NOT NULL DEFAULT '',
      hero_image_url TEXT NOT NULL DEFAULT '',
      hero_image_alt TEXT NOT NULL DEFAULT '',
      sections_json TEXT NOT NULL DEFAULT '[]',
      seo_title TEXT NOT NULL DEFAULT '',
      seo_description TEXT NOT NULL DEFAULT '',
      status_at_save TEXT NOT NULL,
      change_summary TEXT NOT NULL DEFAULT '',
      created_by TEXT NOT NULL,
      created_by_name TEXT NOT NULL DEFAULT 'Editorial Team',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(content_id, version_number)
    );
    CREATE INDEX IF NOT EXISTS idx_revisions_content ON content_revisions(content_id, version_number DESC);

    CREATE TABLE IF NOT EXISTS business_listings (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      listing_type TEXT NOT NULL CHECK (listing_type IN (
        'accommodations','attractions','outdoor-adventure','camping',
        'food-and-entertainment','golf','shopping','spas-and-wellness','tours-and-sightseeing'
      )),
      subcategories_json TEXT NOT NULL DEFAULT '[]',
      travel_zone TEXT NOT NULL CHECK (travel_zone IN (
        'northern-lights-and-waterways','unlimited-lakes-and-parkland',
        'prairie-life-and-city-lights','living-skies-and-badlands'
      )),
      community TEXT NOT NULL DEFAULT '',
      short_description TEXT NOT NULL DEFAULT '',
      full_description_html TEXT NOT NULL DEFAULT '',
      primary_image_url TEXT NOT NULL DEFAULT '',
      primary_image_alt TEXT NOT NULL DEFAULT '',
      gallery_json TEXT NOT NULL DEFAULT '[]',
      address TEXT NOT NULL DEFAULT '',
      postal_code TEXT NOT NULL DEFAULT '',
      latitude REAL,
      longitude REAL,
      phone TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      website_url TEXT NOT NULL DEFAULT '',
      social_links_json TEXT NOT NULL DEFAULT '{}',
      seasonal_availability TEXT NOT NULL DEFAULT '',
      opening_hours TEXT NOT NULL DEFAULT '',
      amenities_json TEXT NOT NULL DEFAULT '[]',
      activities_json TEXT NOT NULL DEFAULT '[]',
      accessibility_info TEXT NOT NULL DEFAULT '',
      seo_title TEXT NOT NULL DEFAULT '',
      seo_description TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','in_review','approved','scheduled','published','archived')),
      review_note TEXT,
      scheduled_publish_at TEXT,
      published_at TEXT,
      author_id TEXT NOT NULL,
      author_name TEXT NOT NULL DEFAULT 'Editorial Team',
      updated_by TEXT NOT NULL,
      updated_by_name TEXT NOT NULL DEFAULT 'Editorial Team',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_listings_status_type ON business_listings(status, listing_type);
    CREATE INDEX IF NOT EXISTS idx_listings_zone ON business_listings(travel_zone);
    CREATE INDEX IF NOT EXISTS idx_listings_slug ON business_listings(slug);

    CREATE TABLE IF NOT EXISTS listing_revisions (
      id TEXT PRIMARY KEY,
      listing_id TEXT NOT NULL REFERENCES business_listings(id) ON DELETE CASCADE,
      version_number INTEGER NOT NULL,
      name TEXT NOT NULL,
      slug TEXT NOT NULL,
      snapshot_json TEXT NOT NULL,
      status_at_save TEXT NOT NULL,
      change_summary TEXT NOT NULL DEFAULT '',
      created_by TEXT NOT NULL,
      created_by_name TEXT NOT NULL DEFAULT 'Editorial Team',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(listing_id, version_number)
    );
    CREATE INDEX IF NOT EXISTS idx_listing_revisions ON listing_revisions(listing_id, version_number DESC);

    CREATE TABLE IF NOT EXISTS event_listings (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Festival & Culture',
      travel_zone TEXT NOT NULL CHECK (travel_zone IN (
        'northern-lights-and-waterways','unlimited-lakes-and-parkland',
        'prairie-life-and-city-lights','living-skies-and-badlands'
      )),
      community TEXT NOT NULL DEFAULT '',
      venue_name TEXT NOT NULL DEFAULT '',
      address TEXT NOT NULL DEFAULT '',
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      start_time TEXT NOT NULL DEFAULT '',
      end_time TEXT NOT NULL DEFAULT '',
      recurrence_info TEXT NOT NULL DEFAULT '',
      short_description TEXT NOT NULL DEFAULT '',
      full_description_html TEXT NOT NULL DEFAULT '',
      primary_image_url TEXT NOT NULL DEFAULT '',
      primary_image_alt TEXT NOT NULL DEFAULT '',
      external_event_url TEXT NOT NULL DEFAULT '',
      ticket_url TEXT NOT NULL DEFAULT '',
      organizer_name TEXT NOT NULL DEFAULT '',
      related_listing_id TEXT REFERENCES business_listings(id) ON DELETE SET NULL,
      seo_title TEXT NOT NULL DEFAULT '',
      seo_description TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','in_review','approved','scheduled','published','archived')),
      review_note TEXT,
      scheduled_publish_at TEXT,
      published_at TEXT,
      author_id TEXT NOT NULL,
      author_name TEXT NOT NULL DEFAULT 'Editorial Team',
      updated_by TEXT NOT NULL,
      updated_by_name TEXT NOT NULL DEFAULT 'Editorial Team',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_events_status_dates ON event_listings(status, start_date, end_date);
    CREATE INDEX IF NOT EXISTS idx_events_slug ON event_listings(slug);

    CREATE TABLE IF NOT EXISTS event_revisions (
      id TEXT PRIMARY KEY,
      event_id TEXT NOT NULL REFERENCES event_listings(id) ON DELETE CASCADE,
      version_number INTEGER NOT NULL,
      title TEXT NOT NULL,
      slug TEXT NOT NULL,
      snapshot_json TEXT NOT NULL,
      status_at_save TEXT NOT NULL,
      change_summary TEXT NOT NULL DEFAULT '',
      created_by TEXT NOT NULL,
      created_by_name TEXT NOT NULL DEFAULT 'Editorial Team',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(event_id, version_number)
    );
    CREATE INDEX IF NOT EXISTS idx_event_revisions ON event_revisions(event_id, version_number DESC);

    CREATE TABLE IF NOT EXISTS travel_offers (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      offer_category TEXT NOT NULL DEFAULT 'Stay & Explore',
      travel_zone TEXT NOT NULL CHECK (travel_zone IN (
        'northern-lights-and-waterways','unlimited-lakes-and-parkland',
        'prairie-life-and-city-lights','living-skies-and-badlands'
      )),
      short_description TEXT NOT NULL DEFAULT '',
      full_description_html TEXT NOT NULL DEFAULT '',
      eligibility TEXT NOT NULL DEFAULT '',
      price_or_savings TEXT NOT NULL DEFAULT '',
      valid_from TEXT NOT NULL,
      valid_until TEXT NOT NULL,
      promo_image_url TEXT NOT NULL DEFAULT '',
      promo_image_alt TEXT NOT NULL DEFAULT '',
      booking_url TEXT NOT NULL DEFAULT '',
      operator_listing_id TEXT REFERENCES business_listings(id) ON DELETE SET NULL,
      operator_name TEXT NOT NULL DEFAULT '',
      seo_title TEXT NOT NULL DEFAULT '',
      seo_description TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','in_review','approved','scheduled','published','archived')),
      review_note TEXT,
      scheduled_publish_at TEXT,
      published_at TEXT,
      author_id TEXT NOT NULL,
      author_name TEXT NOT NULL DEFAULT 'Editorial Team',
      updated_by TEXT NOT NULL,
      updated_by_name TEXT NOT NULL DEFAULT 'Editorial Team',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_offers_status_valid ON travel_offers(status, valid_until);
    CREATE INDEX IF NOT EXISTS idx_offers_slug ON travel_offers(slug);

    CREATE TABLE IF NOT EXISTS offer_revisions (
      id TEXT PRIMARY KEY,
      offer_id TEXT NOT NULL REFERENCES travel_offers(id) ON DELETE CASCADE,
      version_number INTEGER NOT NULL,
      title TEXT NOT NULL,
      slug TEXT NOT NULL,
      snapshot_json TEXT NOT NULL,
      status_at_save TEXT NOT NULL,
      change_summary TEXT NOT NULL DEFAULT '',
      created_by TEXT NOT NULL,
      created_by_name TEXT NOT NULL DEFAULT 'Editorial Team',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(offer_id, version_number)
    );
    CREATE INDEX IF NOT EXISTS idx_offer_revisions ON offer_revisions(offer_id, version_number DESC);

    CREATE TABLE IF NOT EXISTS operator_submissions (
      id TEXT PRIMARY KEY,
      reference_code TEXT NOT NULL UNIQUE,
      submission_type TEXT NOT NULL CHECK (submission_type IN ('new_listing','update_listing','deactivate_listing','travel_offer')),
      operating_status TEXT NOT NULL DEFAULT 'active' CHECK (operating_status IN ('active','inactive')),
      source_channel TEXT NOT NULL DEFAULT 'external_portal' CHECK (source_channel IN ('external_portal','cms_intake')),
      target_listing_id TEXT,
      target_listing_name TEXT NOT NULL DEFAULT '',
      business_name TEXT NOT NULL,
      contact_name TEXT NOT NULL,
      contact_email TEXT NOT NULL,
      contact_phone TEXT NOT NULL DEFAULT '',
      website_url TEXT NOT NULL DEFAULT '',
      travel_zone TEXT NOT NULL DEFAULT 'prairie-life-and-city-lights',
      community TEXT NOT NULL DEFAULT '',
      address TEXT NOT NULL DEFAULT '',
      listing_type TEXT NOT NULL DEFAULT 'accommodations',
      offer_title TEXT NOT NULL DEFAULT '',
      offer_category TEXT NOT NULL DEFAULT 'Stay & Explore',
      price_or_savings TEXT NOT NULL DEFAULT '',
      valid_from TEXT NOT NULL DEFAULT '',
      valid_until TEXT NOT NULL DEFAULT '',
      short_description TEXT NOT NULL DEFAULT '',
      full_details TEXT NOT NULL DEFAULT '',
      eligibility TEXT NOT NULL DEFAULT '',
      uploaded_images_json TEXT NOT NULL DEFAULT '[]',
      status TEXT NOT NULL DEFAULT 'pending_review' CHECK (status IN ('pending_review','approved_published','approved_draft','rejected')),
      review_note TEXT NOT NULL DEFAULT '',
      reviewed_by TEXT,
      reviewed_by_name TEXT,
      reviewed_at TEXT,
      result_entity_type TEXT,
      result_entity_id TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_submissions_status ON operator_submissions(status, created_at DESC);

    CREATE TABLE IF NOT EXISTS media_assets (
      id TEXT PRIMARY KEY,
      filename TEXT NOT NULL,
      original_name TEXT NOT NULL,
      url TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      size_bytes INTEGER NOT NULL,
      alt_text TEXT NOT NULL DEFAULT '',
      caption TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT 'General',
      uploaded_by TEXT NOT NULL,
      uploaded_by_name TEXT NOT NULL DEFAULT 'Editorial Team',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      actor_id TEXT,
      actor_name TEXT NOT NULL,
      actor_role TEXT NOT NULL,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      details TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at DESC);

    CREATE TABLE IF NOT EXISTS contact_inquiries (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      topic TEXT NOT NULL DEFAULT 'General Travel Inquiry',
      message TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS newsletter_subscriptions (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      first_name TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS site_config (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      updated_by TEXT NOT NULL DEFAULT 'system-seed',
      updated_by_name TEXT NOT NULL DEFAULT 'System',
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  seedInitialRecords();
}

function safeParseJson<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== 'string' || !raw.trim()) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function mapContentRow(row: Record<string, unknown>): ContentItem {
  return {
    id: String(row.id),
    slug: String(row.slug),
    title: String(row.title),
    contentType: row.content_type as ContentItem['contentType'],
    region: String(row.region || ''),
    category: String(row.category || ''),
    excerpt: String(row.excerpt || ''),
    bodyHtml: String(row.body_html || ''),
    heroImageUrl: String(row.hero_image_url || ''),
    heroImageAlt: String(row.hero_image_alt || ''),
    sections: safeParseJson(row.sections_json, []),
    seoTitle: String(row.seo_title || ''),
    seoDescription: String(row.seo_description || ''),
    status: row.status as ContentStatus,
    reviewNote: row.review_note ? String(row.review_note) : null,
    scheduledPublishAt: row.scheduled_publish_at ? String(row.scheduled_publish_at) : null,
    publishedAt: row.published_at ? String(row.published_at) : null,
    authorId: String(row.author_id),
    authorName: String(row.author_name || 'Editorial Team'),
    updatedBy: String(row.updated_by),
    updatedByName: String(row.updated_by_name || 'Editorial Team'),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function mapContentRevisionRow(row: Record<string, unknown>): ContentRevision {
  return {
    id: String(row.id),
    contentId: String(row.content_id),
    versionNumber: Number(row.version_number),
    title: String(row.title),
    slug: String(row.slug),
    excerpt: String(row.excerpt || ''),
    bodyHtml: String(row.body_html || ''),
    heroImageUrl: String(row.hero_image_url || ''),
    heroImageAlt: String(row.hero_image_alt || ''),
    sections: safeParseJson(row.sections_json, []),
    seoTitle: String(row.seo_title || ''),
    seoDescription: String(row.seo_description || ''),
    statusAtSave: row.status_at_save as ContentStatus,
    changeSummary: String(row.change_summary || ''),
    createdBy: String(row.created_by),
    createdByName: String(row.created_by_name || 'Editorial Team'),
    createdAt: String(row.created_at),
  };
}

export function isListingIncomplete(row: Partial<BusinessListing>): boolean {
  return (
    !String(row.address || '').trim() ||
    !String(row.phone || '').trim() ||
    !String(row.primaryImageAlt || '').trim() ||
    !String(row.shortDescription || '').trim()
  );
}

export function mapListingRow(row: Record<string, unknown>): BusinessListing {
  const mapped: BusinessListing = {
    id: String(row.id),
    slug: String(row.slug),
    name: String(row.name),
    listingType: row.listing_type as BusinessListing['listingType'],
    subcategories: safeParseJson(row.subcategories_json, []),
    travelZone: row.travel_zone as BusinessListing['travelZone'],
    community: String(row.community || ''),
    shortDescription: String(row.short_description || ''),
    fullDescriptionHtml: String(row.full_description_html || ''),
    primaryImageUrl: String(row.primary_image_url || ''),
    primaryImageAlt: String(row.primary_image_alt || ''),
    gallery: safeParseJson(row.gallery_json, []),
    address: String(row.address || ''),
    postalCode: String(row.postal_code || ''),
    latitude: row.latitude === null || row.latitude === undefined ? null : Number(row.latitude),
    longitude: row.longitude === null || row.longitude === undefined ? null : Number(row.longitude),
    phone: String(row.phone || ''),
    email: String(row.email || ''),
    websiteUrl: String(row.website_url || ''),
    socialLinks: safeParseJson(row.social_links_json, {}),
    seasonalAvailability: String(row.seasonal_availability || ''),
    openingHours: String(row.opening_hours || ''),
    amenities: safeParseJson(row.amenities_json, []),
    activities: safeParseJson(row.activities_json, []),
    accessibilityInfo: String(row.accessibility_info || ''),
    seoTitle: String(row.seo_title || ''),
    seoDescription: String(row.seo_description || ''),
    status: row.status as ContentStatus,
    reviewNote: row.review_note ? String(row.review_note) : null,
    scheduledPublishAt: row.scheduled_publish_at ? String(row.scheduled_publish_at) : null,
    publishedAt: row.published_at ? String(row.published_at) : null,
    authorId: String(row.author_id),
    authorName: String(row.author_name || 'Editorial Team'),
    updatedBy: String(row.updated_by),
    updatedByName: String(row.updated_by_name || 'Editorial Team'),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
  mapped.isIncomplete = isListingIncomplete(mapped);
  return mapped;
}

export function mapListingRevisionRow(row: Record<string, unknown>): ListingRevision {
  return {
    id: String(row.id),
    listingId: String(row.listing_id),
    versionNumber: Number(row.version_number),
    name: String(row.name),
    slug: String(row.slug),
    snapshot: safeParseJson(row.snapshot_json, {}),
    statusAtSave: row.status_at_save as ContentStatus,
    changeSummary: String(row.change_summary || ''),
    createdBy: String(row.created_by),
    createdByName: String(row.created_by_name || 'Editorial Team'),
    createdAt: String(row.created_at),
  };
}

export function mapEventRow(row: Record<string, unknown>): EventListing {
  return {
    id: String(row.id),
    slug: String(row.slug),
    title: String(row.title),
    category: String(row.category || 'Festival & Culture'),
    travelZone: row.travel_zone as EventListing['travelZone'],
    community: String(row.community || ''),
    venueName: String(row.venue_name || ''),
    address: String(row.address || ''),
    startDate: String(row.start_date),
    endDate: String(row.end_date),
    startTime: String(row.start_time || ''),
    endTime: String(row.end_time || ''),
    recurrenceInfo: String(row.recurrence_info || ''),
    shortDescription: String(row.short_description || ''),
    fullDescriptionHtml: String(row.full_description_html || ''),
    primaryImageUrl: String(row.primary_image_url || ''),
    primaryImageAlt: String(row.primary_image_alt || ''),
    externalEventUrl: String(row.external_event_url || ''),
    ticketUrl: String(row.ticket_url || ''),
    organizerName: String(row.organizer_name || ''),
    relatedListingId: row.related_listing_id ? String(row.related_listing_id) : null,
    seoTitle: String(row.seo_title || ''),
    seoDescription: String(row.seo_description || ''),
    status: row.status as ContentStatus,
    reviewNote: row.review_note ? String(row.review_note) : null,
    scheduledPublishAt: row.scheduled_publish_at ? String(row.scheduled_publish_at) : null,
    publishedAt: row.published_at ? String(row.published_at) : null,
    authorId: String(row.author_id),
    authorName: String(row.author_name || 'Editorial Team'),
    updatedBy: String(row.updated_by),
    updatedByName: String(row.updated_by_name || 'Editorial Team'),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function mapEventRevisionRow(row: Record<string, unknown>): EventRevision {
  return {
    id: String(row.id),
    eventId: String(row.event_id),
    versionNumber: Number(row.version_number),
    title: String(row.title),
    slug: String(row.slug),
    snapshot: safeParseJson(row.snapshot_json, {}),
    statusAtSave: row.status_at_save as ContentStatus,
    changeSummary: String(row.change_summary || ''),
    createdBy: String(row.created_by),
    createdByName: String(row.created_by_name || 'Editorial Team'),
    createdAt: String(row.created_at),
  };
}

export function mapOfferRow(row: Record<string, unknown>): TravelOffer {
  return {
    id: String(row.id),
    slug: String(row.slug),
    title: String(row.title),
    offerCategory: String(row.offer_category || 'Stay & Explore'),
    travelZone: row.travel_zone as TravelOffer['travelZone'],
    shortDescription: String(row.short_description || ''),
    fullDescriptionHtml: String(row.full_description_html || ''),
    eligibility: String(row.eligibility || ''),
    priceOrSavings: String(row.price_or_savings || ''),
    validFrom: String(row.valid_from),
    validUntil: String(row.valid_until),
    promoImageUrl: String(row.promo_image_url || ''),
    promoImageAlt: String(row.promo_image_alt || ''),
    bookingUrl: String(row.booking_url || ''),
    operatorListingId: row.operator_listing_id ? String(row.operator_listing_id) : null,
    operatorName: String(row.operator_name || ''),
    seoTitle: String(row.seo_title || ''),
    seoDescription: String(row.seo_description || ''),
    status: row.status as ContentStatus,
    reviewNote: row.review_note ? String(row.review_note) : null,
    scheduledPublishAt: row.scheduled_publish_at ? String(row.scheduled_publish_at) : null,
    publishedAt: row.published_at ? String(row.published_at) : null,
    authorId: String(row.author_id),
    authorName: String(row.author_name || 'Editorial Team'),
    updatedBy: String(row.updated_by),
    updatedByName: String(row.updated_by_name || 'Editorial Team'),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function mapOfferRevisionRow(row: Record<string, unknown>): OfferRevision {
  return {
    id: String(row.id),
    offerId: String(row.offer_id),
    versionNumber: Number(row.version_number),
    title: String(row.title),
    slug: String(row.slug),
    snapshot: safeParseJson(row.snapshot_json, {}),
    statusAtSave: row.status_at_save as ContentStatus,
    changeSummary: String(row.change_summary || ''),
    createdBy: String(row.created_by),
    createdByName: String(row.created_by_name || 'Editorial Team'),
    createdAt: String(row.created_at),
  };
}

export function mapSubmissionRow(row: Record<string, unknown>): OperatorSubmission {
  return {
    id: String(row.id),
    referenceCode: String(row.reference_code),
    submissionType: row.submission_type as OperatorSubmission['submissionType'],
    operatingStatus: (row.operating_status || 'active') as OperatorSubmission['operatingStatus'],
    sourceChannel: (row.source_channel || 'external_portal') as OperatorSubmission['sourceChannel'],
    targetListingId: row.target_listing_id ? String(row.target_listing_id) : null,
    targetListingName: String(row.target_listing_name || ''),
    businessName: String(row.business_name),
    contactName: String(row.contact_name),
    contactEmail: String(row.contact_email),
    contactPhone: String(row.contact_phone || ''),
    websiteUrl: String(row.website_url || ''),
    travelZone: row.travel_zone as OperatorSubmission['travelZone'],
    community: String(row.community || ''),
    address: String(row.address || ''),
    listingType: row.listing_type as OperatorSubmission['listingType'],
    offerTitle: String(row.offer_title || ''),
    offerCategory: String(row.offer_category || 'Stay & Explore'),
    priceOrSavings: String(row.price_or_savings || ''),
    validFrom: String(row.valid_from || ''),
    validUntil: String(row.valid_until || ''),
    shortDescription: String(row.short_description || ''),
    fullDetails: String(row.full_details || ''),
    eligibility: String(row.eligibility || ''),
    uploadedImages: safeParseJson(row.uploaded_images_json, []),
    status: row.status as OperatorSubmission['status'],
    reviewNote: String(row.review_note || ''),
    reviewedBy: row.reviewed_by ? String(row.reviewed_by) : null,
    reviewedByName: row.reviewed_by_name ? String(row.reviewed_by_name) : null,
    reviewedAt: row.reviewed_at ? String(row.reviewed_at) : null,
    resultEntityType: row.result_entity_type ? String(row.result_entity_type) : null,
    resultEntityId: row.result_entity_id ? String(row.result_entity_id) : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function mapMediaRow(row: Record<string, unknown>): MediaAsset {
  return {
    id: String(row.id),
    filename: String(row.filename),
    originalName: String(row.original_name),
    url: String(row.url),
    mimeType: String(row.mime_type),
    sizeBytes: Number(row.size_bytes),
    altText: String(row.alt_text || ''),
    caption: String(row.caption || ''),
    category: String(row.category || 'General'),
    uploadedBy: String(row.uploaded_by),
    uploadedByName: String(row.uploaded_by_name || 'Editorial Team'),
    createdAt: String(row.created_at),
  };
}

export function mapAuditRow(row: Record<string, unknown>): AuditLogEntry {
  return {
    id: String(row.id),
    actorId: row.actor_id ? String(row.actor_id) : null,
    actorName: String(row.actor_name),
    actorRole: String(row.actor_role),
    action: String(row.action),
    entityType: String(row.entity_type),
    entityId: String(row.entity_id),
    details: String(row.details || ''),
    createdAt: String(row.created_at),
  };
}

export function recordAuditLog(entry: {
  actorId: string | null;
  actorName: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
}): void {
  const db = getDb();
  db.prepare(
    `INSERT INTO audit_logs (id, actor_id, actor_name, actor_role, action, entity_type, entity_id, details, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    `aud-${crypto.randomUUID()}`,
    entry.actorId,
    entry.actorName,
    entry.actorRole,
    entry.action,
    entry.entityType,
    entry.entityId,
    entry.details,
    new Date().toISOString()
  );
}

export function createContentRevision(
  item: ContentItem,
  summary: string,
  actor: { id: string; name: string }
): number {
  const db = getDb();
  const maxRow = db
    .prepare(`SELECT COALESCE(MAX(version_number), 0) AS maxv FROM content_revisions WHERE content_id = ?`)
    .get(item.id) as { maxv: number };
  const versionNumber = (maxRow?.maxv || 0) + 1;
  db.prepare(
    `INSERT INTO content_revisions (
      id, content_id, version_number, title, slug, excerpt, body_html,
      hero_image_url, hero_image_alt, sections_json, seo_title, seo_description,
      status_at_save, change_summary, created_by, created_by_name, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    `crev-${crypto.randomUUID()}`,
    item.id,
    versionNumber,
    item.title,
    item.slug,
    item.excerpt,
    item.bodyHtml,
    item.heroImageUrl,
    item.heroImageAlt,
    JSON.stringify(item.sections || []),
    item.seoTitle,
    item.seoDescription,
    item.status,
    summary,
    actor.id,
    actor.name,
    new Date().toISOString()
  );
  return versionNumber;
}

export function createListingRevision(
  item: BusinessListing,
  summary: string,
  actor: { id: string; name: string }
): number {
  const db = getDb();
  const maxRow = db
    .prepare(`SELECT COALESCE(MAX(version_number), 0) AS maxv FROM listing_revisions WHERE listing_id = ?`)
    .get(item.id) as { maxv: number };
  const versionNumber = (maxRow?.maxv || 0) + 1;
  db.prepare(
    `INSERT INTO listing_revisions (
      id, listing_id, version_number, name, slug, snapshot_json,
      status_at_save, change_summary, created_by, created_by_name, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    `lrev-${crypto.randomUUID()}`,
    item.id,
    versionNumber,
    item.name,
    item.slug,
    JSON.stringify(item),
    item.status,
    summary,
    actor.id,
    actor.name,
    new Date().toISOString()
  );
  return versionNumber;
}

export function createEventRevision(
  item: EventListing,
  summary: string,
  actor: { id: string; name: string }
): number {
  const db = getDb();
  const maxRow = db
    .prepare(`SELECT COALESCE(MAX(version_number), 0) AS maxv FROM event_revisions WHERE event_id = ?`)
    .get(item.id) as { maxv: number };
  const versionNumber = (maxRow?.maxv || 0) + 1;
  db.prepare(
    `INSERT INTO event_revisions (
      id, event_id, version_number, title, slug, snapshot_json,
      status_at_save, change_summary, created_by, created_by_name, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    `erev-${crypto.randomUUID()}`,
    item.id,
    versionNumber,
    item.title,
    item.slug,
    JSON.stringify(item),
    item.status,
    summary,
    actor.id,
    actor.name,
    new Date().toISOString()
  );
  return versionNumber;
}

export function createOfferRevision(
  item: TravelOffer,
  summary: string,
  actor: { id: string; name: string }
): number {
  const db = getDb();
  const maxRow = db
    .prepare(`SELECT COALESCE(MAX(version_number), 0) AS maxv FROM offer_revisions WHERE offer_id = ?`)
    .get(item.id) as { maxv: number };
  const versionNumber = (maxRow?.maxv || 0) + 1;
  db.prepare(
    `INSERT INTO offer_revisions (
      id, offer_id, version_number, title, slug, snapshot_json,
      status_at_save, change_summary, created_by, created_by_name, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    `orev-${crypto.randomUUID()}`,
    item.id,
    versionNumber,
    item.title,
    item.slug,
    JSON.stringify(item),
    item.status,
    summary,
    actor.id,
    actor.name,
    new Date().toISOString()
  );
  return versionNumber;
}

export function getSiteConfig(): SiteConfigPayload {
  const db = getDb();
  const row = db.prepare(`SELECT value_json FROM site_config WHERE key = 'public_site'`).get() as
    | { value_json: string }
    | undefined;
  if (!row) return DEFAULT_SITE_CONFIG;
  return { ...DEFAULT_SITE_CONFIG, ...safeParseJson(row.value_json, DEFAULT_SITE_CONFIG) };
}

function seedInitialRecords(): void {
  const db = getDb();
  const now = new Date().toISOString();

  // Site Config
  const cfgCount = db.prepare(`SELECT COUNT(*) AS c FROM site_config`).get() as { c: number };
  if (cfgCount.c === 0) {
    db.prepare(
      `INSERT INTO site_config (key, value_json, updated_by, updated_by_name, updated_at)
       VALUES ('public_site', ?, 'system-seed', 'Editorial Team', ?)`
    ).run(JSON.stringify(DEFAULT_SITE_CONFIG), now);
  }

  // Content Items (only seed if table is empty — never overwrite CMS edits!)
  const contentCount = db.prepare(`SELECT COUNT(*) AS c FROM content_items`).get() as { c: number };
  if (contentCount.c === 0) {
    const insertContent = db.prepare(
      `INSERT INTO content_items (
        id, slug, title, content_type, region, category, excerpt, body_html,
        hero_image_url, hero_image_alt, sections_json, seo_title, seo_description,
        status, published_at, author_id, author_name, updated_by, updated_by_name, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'system-seed', 'Tourism Saskatchewan Editorial', 'system-seed', 'Tourism Saskatchewan Editorial', ?, ?)`
    );
    for (const item of SEED_CONTENT_ITEMS) {
      insertContent.run(
        item.id,
        item.slug,
        item.title,
        item.contentType || 'article',
        item.region || '',
        item.category || '',
        item.excerpt || '',
        item.bodyHtml || '',
        item.heroImageUrl || '',
        item.heroImageAlt || '',
        JSON.stringify(item.sections || []),
        item.seoTitle || item.title || '',
        item.seoDescription || item.excerpt || '',
        item.status || 'published',
        item.publishedAt || null,
        now,
        now
      );
      const inserted = db.prepare(`SELECT * FROM content_items WHERE id = ?`).get(item.id) as Record<string, unknown>;
      if (inserted) {
        createContentRevision(mapContentRow(inserted), 'Initial editorial seed', {
          id: 'system-seed',
          name: 'Tourism Saskatchewan Editorial',
        });
      }
    }
  }

  // Business Listings
  const listingCount = db.prepare(`SELECT COUNT(*) AS c FROM business_listings`).get() as { c: number };
  if (listingCount.c === 0) {
    const insertListing = db.prepare(
      `INSERT INTO business_listings (
        id, slug, name, listing_type, subcategories_json, travel_zone, community,
        short_description, full_description_html, primary_image_url, primary_image_alt,
        gallery_json, address, postal_code, latitude, longitude, phone, email, website_url,
        social_links_json, seasonal_availability, opening_hours, amenities_json, activities_json,
        accessibility_info, seo_title, seo_description, status, published_at,
        author_id, author_name, updated_by, updated_by_name, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'system-seed', 'Directory Team', 'system-seed', 'Directory Team', ?, ?)`
    );
    for (const l of SEED_LISTINGS) {
      insertListing.run(
        l.id,
        l.slug,
        l.name,
        l.listingType,
        JSON.stringify(l.subcategories || []),
        l.travelZone,
        l.community || '',
        l.shortDescription || '',
        l.fullDescriptionHtml || '',
        l.primaryImageUrl || '',
        l.primaryImageAlt || '',
        JSON.stringify(l.gallery || []),
        l.address || '',
        l.postalCode || '',
        l.latitude ?? null,
        l.longitude ?? null,
        l.phone || '',
        l.email || '',
        l.websiteUrl || '',
        JSON.stringify(l.socialLinks || {}),
        l.seasonalAvailability || '',
        l.openingHours || '',
        JSON.stringify(l.amenities || []),
        JSON.stringify(l.activities || []),
        l.accessibilityInfo || '',
        l.seoTitle || l.name || '',
        l.seoDescription || l.shortDescription || '',
        l.status || 'published',
        l.publishedAt || null,
        now,
        now
      );
      const row = db.prepare(`SELECT * FROM business_listings WHERE id = ?`).get(l.id) as Record<string, unknown>;
      if (row) {
        createListingRevision(mapListingRow(row), 'Initial operator seed', {
          id: 'system-seed',
          name: 'Directory Team',
        });
      }
    }
  }

  // Events
  const eventCount = db.prepare(`SELECT COUNT(*) AS c FROM event_listings`).get() as { c: number };
  if (eventCount.c === 0) {
    const insertEvent = db.prepare(
      `INSERT INTO event_listings (
        id, slug, title, category, travel_zone, community, venue_name, address,
        start_date, end_date, start_time, end_time, recurrence_info,
        short_description, full_description_html, primary_image_url, primary_image_alt,
        external_event_url, ticket_url, organizer_name, related_listing_id,
        seo_title, seo_description, status, published_at,
        author_id, author_name, updated_by, updated_by_name, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'system-seed', 'Events Team', 'system-seed', 'Events Team', ?, ?)`
    );
    for (const ev of SEED_EVENTS) {
      insertEvent.run(
        ev.id,
        ev.slug,
        ev.title,
        ev.category || 'Festival & Culture',
        ev.travelZone,
        ev.community || '',
        ev.venueName || '',
        ev.address || '',
        ev.startDate,
        ev.endDate,
        ev.startTime || '',
        ev.endTime || '',
        ev.recurrenceInfo || '',
        ev.shortDescription || '',
        ev.fullDescriptionHtml || '',
        ev.primaryImageUrl || '',
        ev.primaryImageAlt || '',
        ev.externalEventUrl || '',
        ev.ticketUrl || '',
        ev.organizerName || '',
        ev.relatedListingId || null,
        ev.seoTitle || ev.title || '',
        ev.seoDescription || ev.shortDescription || '',
        ev.status || 'published',
        ev.publishedAt || null,
        now,
        now
      );
      const row = db.prepare(`SELECT * FROM event_listings WHERE id = ?`).get(ev.id) as Record<string, unknown>;
      if (row) {
        createEventRevision(mapEventRow(row), 'Initial event seed', {
          id: 'system-seed',
          name: 'Events Team',
        });
      }
    }
  }

  // Travel Offers
  const offerCount = db.prepare(`SELECT COUNT(*) AS c FROM travel_offers`).get() as { c: number };
  if (offerCount.c === 0) {
    const insertOffer = db.prepare(
      `INSERT INTO travel_offers (
        id, slug, title, offer_category, travel_zone, short_description, full_description_html,
        eligibility, price_or_savings, valid_from, valid_until, promo_image_url, promo_image_alt,
        booking_url, operator_listing_id, operator_name, seo_title, seo_description,
        status, published_at, author_id, author_name, updated_by, updated_by_name, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'system-seed', 'Partnerships Team', 'system-seed', 'Partnerships Team', ?, ?)`
    );
    for (const off of SEED_OFFERS) {
      insertOffer.run(
        off.id,
        off.slug,
        off.title,
        off.offerCategory || 'Stay & Explore',
        off.travelZone,
        off.shortDescription || '',
        off.fullDescriptionHtml || '',
        off.eligibility || '',
        off.priceOrSavings || '',
        off.validFrom,
        off.validUntil,
        off.promoImageUrl || '',
        off.promoImageAlt || '',
        off.bookingUrl || '',
        off.operatorListingId || null,
        off.operatorName || '',
        off.seoTitle || off.title || '',
        off.seoDescription || off.shortDescription || '',
        off.status || 'published',
        off.publishedAt || null,
        now,
        now
      );
      const row = db.prepare(`SELECT * FROM travel_offers WHERE id = ?`).get(off.id) as Record<string, unknown>;
      if (row) {
        createOfferRevision(mapOfferRow(row), 'Initial travel offer seed', {
          id: 'system-seed',
          name: 'Partnerships Team',
        });
      }
    }
  }

  // Operator Submissions
  const subCount = db.prepare(`SELECT COUNT(*) AS c FROM operator_submissions`).get() as { c: number };
  if (subCount.c === 0) {
    const insertSub = db.prepare(
      `INSERT INTO operator_submissions (
        id, reference_code, submission_type, operating_status, source_channel,
        target_listing_id, target_listing_name, business_name, contact_name, contact_email,
        contact_phone, website_url, travel_zone, community, address, listing_type,
        offer_title, offer_category, price_or_savings, valid_from, valid_until,
        short_description, full_details, eligibility, uploaded_images_json, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const s of SEED_SUBMISSIONS) {
      insertSub.run(
        s.id,
        s.referenceCode,
        s.submissionType,
        s.operatingStatus || 'active',
        s.sourceChannel || 'external_portal',
        s.targetListingId || null,
        s.targetListingName || '',
        s.businessName,
        s.contactName,
        s.contactEmail,
        s.contactPhone || '',
        s.websiteUrl || '',
        s.travelZone || 'prairie-life-and-city-lights',
        s.community || '',
        s.address || '',
        s.listingType || 'accommodations',
        s.offerTitle || '',
        s.offerCategory || 'Stay & Explore',
        s.priceOrSavings || '',
        s.validFrom || '',
        s.validUntil || '',
        s.shortDescription || '',
        s.fullDetails || '',
        s.eligibility || '',
        JSON.stringify(s.uploadedImages || []),
        s.status || 'pending_review',
        now,
        now
      );
    }
  }

  // Media Assets
  const mediaCount = db.prepare(`SELECT COUNT(*) AS c FROM media_assets`).get() as { c: number };
  if (mediaCount.c === 0) {
    const insertMedia = db.prepare(
      `INSERT INTO media_assets (
        id, filename, original_name, url, mime_type, size_bytes, alt_text, caption, category,
        uploaded_by, uploaded_by_name, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'system-seed', 'Media Library Team', ?)`
    );
    for (const m of SEED_MEDIA_ASSETS) {
      insertMedia.run(
        m.id,
        m.filename,
        m.originalName,
        m.url,
        m.mimeType,
        m.sizeBytes,
        m.altText || '',
        m.caption || '',
        m.category || 'General',
        now
      );
    }
  }
}
