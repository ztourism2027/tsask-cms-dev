import Database from 'better-sqlite3';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import {
  INITIAL_CONTENT_SEED,
  INITIAL_EVENTS_SEED,
  INITIAL_LISTINGS_SEED,
  INITIAL_MEDIA_SEED,
  INITIAL_OFFERS_SEED,
} from './seedData.ts';
import {
  REAL_EVENTS_SEED,
  REAL_LISTINGS_SEED,
  REAL_STORIES_SEED,
} from './realListingsSeed.ts';
import { REAL_OFFERS_SEED } from './realOffersSeed.ts';
import type {
  AuditLogEntry,
  BusinessListing,
  CmsUser,
  ContentItem,
  ContentRevision,
  EventListing,
  EventRevision,
  GalleryImageItem,
  ListingRevision,
  MediaAsset,
  OfferRevision,
  OperatorSubmission,
  PageSection,
  PublicBusinessListing,
  PublicContentItem,
  PublicEventListing,
  PublicTravelOffer,
  SiteConfigPayload,
  SocialLinks,
  SubmissionUploadedImage,
  TravelOffer,
  UserRole,
} from '../src/types/cms.ts';

export const DEFAULT_SERVER_SITE_CONFIG: SiteConfigPayload = {
  heroHeading: 'Explore the Unexpected',
  heroSubheading: 'From vast prairies to boreal forests, Saskatchewan’s beauty will surprise you.',
  heroLocationLabel: 'Elk Ridge Resort · Waskesiu Lake · Lakes Parkland',
  heroImageUrl: '/official-media/homepage-banner-winter2.jpg',
  heroImageAlt: 'Winter twilight overlooking Elk Ridge Resort near Waskesiu Lake in Saskatchewan Lakes Parkland',
  splitBannerHeading: 'Explore the Sask Winter 101',
  splitBannerBody:
    "We've rounded up 101 iconic winter experiences from across the province that showcase the many ways to embrace the season. Explore the full list or plan your winter getaway across Saskatchewan.",
  splitBannerCtaLabel: 'Start Planning Your Trip',
  splitBannerCtaUrl: '/campaigns/explore-sask-winter-101',
  splitBannerImageUrl: '/official-media/pemiska-winter-2027.png',
  splitBannerImageAlt: 'Saskatchewan winter outdoor adventure showcasing the Sask Winter 101 seasonal campaign',
  travelZonesHeading: 'Explore Saskatchewan Travel Zones',
  travelZonesSubheading: 'Here, every step is a story. Each zone is unique. What will you find?',
  ctaBannerHeading: 'Plan Your Saskatchewan Adventure',
  communityGalleryTitle: '#ExploreSask',
  newsletterHeading: 'Subscribe Now!',
  newsletterBody: "Get the latest on what's happening in Saskatchewan straight to your email.",
  newsletterButtonLabel: 'Subscribe',
  treatyLandAcknowledgement:
    'We respectfully acknowledge that we are on Treaty 2, 4, 5, 6, 8, and 10 territory, the traditional lands of the Cree, Saulteaux, Dakota, Lakota, Nakota, and home of the Métis. We honour the Treaties made on these lands and are committed to moving forward in the spirit of reconciliation and collaboration.',
  footerHelpfulLinks: [
    { label: 'Contact Us', href: '/contact-us' },
    { label: 'Provincial Parks', href: '/places-to-go/parks/provincial-parks' },
    {
      label: 'Fish & Hunt Saskatchewan',
      href: 'https://fishhunt.tourismsaskatchewan.com',
      external: true,
      requiresDiscretion: true,
    },
    { label: 'Travel Media', href: '/travel-media' },
    { label: 'Travel Trade', href: '/travel-trade' },
  ],
};

const DATA_DIR = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'cms.db');
export const db = new Database(DB_PATH);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function initDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('administrator', 'editor', 'reviewer', 'author')),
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
      content_type TEXT NOT NULL CHECK (content_type IN ('destination', 'article', 'experience', 'campaign', 'page')),
      region TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT '',
      excerpt TEXT NOT NULL DEFAULT '',
      body_html TEXT NOT NULL DEFAULT '',
      hero_image_url TEXT NOT NULL DEFAULT '',
      hero_image_alt TEXT NOT NULL DEFAULT '',
      sections_json TEXT NOT NULL DEFAULT '[]',
      seo_title TEXT NOT NULL DEFAULT '',
      seo_description TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'in_review', 'approved', 'scheduled', 'published', 'archived')),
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
      created_by_name TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_revisions_content ON content_revisions(content_id, version_number DESC);

    -- Dedicated Tourism Business & Operator Listings Table
    CREATE TABLE IF NOT EXISTS business_listings (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      listing_type TEXT NOT NULL CHECK (listing_type IN (
        'accommodations', 'attractions', 'outdoor-adventure', 'camping',
        'food-and-entertainment', 'golf', 'shopping', 'spas-and-wellness', 'tours-and-sightseeing'
      )),
      subcategories_json TEXT NOT NULL DEFAULT '[]',
      travel_zone TEXT NOT NULL CHECK (travel_zone IN (
        'living-skies-and-badlands', 'northern-lights-and-waterways',
        'prairie-life-and-city-lights', 'unlimited-lakes-and-parkland'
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
      status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'in_review', 'approved', 'scheduled', 'published', 'archived')),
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
      created_by_name TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_listing_revisions ON listing_revisions(listing_id, version_number DESC);

    -- Dedicated Event Listings Table
    CREATE TABLE IF NOT EXISTS event_listings (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Festival & Culture',
      travel_zone TEXT NOT NULL CHECK (travel_zone IN (
        'living-skies-and-badlands', 'northern-lights-and-waterways',
        'prairie-life-and-city-lights', 'unlimited-lakes-and-parkland'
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
      status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'in_review', 'approved', 'scheduled', 'published', 'archived')),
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

    -- Dedicated Travel Offers Table
    CREATE TABLE IF NOT EXISTS travel_offers (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      offer_category TEXT NOT NULL DEFAULT 'Stay & Explore',
      travel_zone TEXT NOT NULL CHECK (travel_zone IN (
        'living-skies-and-badlands', 'northern-lights-and-waterways',
        'prairie-life-and-city-lights', 'unlimited-lakes-and-parkland'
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
      status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'in_review', 'approved', 'scheduled', 'published', 'archived')),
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
      created_by_name TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_offer_revisions ON offer_revisions(offer_id, version_number DESC);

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
      created_by_name TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_event_revisions ON event_revisions(event_id, version_number DESC);

    CREATE TABLE IF NOT EXISTS operator_submissions (
      id TEXT PRIMARY KEY,
      reference_code TEXT NOT NULL UNIQUE,
      submission_type TEXT NOT NULL,
      operating_status TEXT NOT NULL DEFAULT 'active',
      source_channel TEXT NOT NULL DEFAULT 'external_portal',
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
      offer_category TEXT NOT NULL DEFAULT '',
      price_or_savings TEXT NOT NULL DEFAULT '',
      valid_from TEXT NOT NULL DEFAULT '',
      valid_until TEXT NOT NULL DEFAULT '',
      short_description TEXT NOT NULL DEFAULT '',
      full_details TEXT NOT NULL DEFAULT '',
      eligibility TEXT NOT NULL DEFAULT '',
      uploaded_images_json TEXT NOT NULL DEFAULT '[]',
      status TEXT NOT NULL DEFAULT 'pending_review',
      review_note TEXT,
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
      uploaded_by_name TEXT NOT NULL,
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
      topic TEXT NOT NULL,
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
      updated_by_name TEXT NOT NULL DEFAULT 'System Default',
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  seedInitialRecords();
}

function seedInitialRecords(): void {
  const now = new Date().toISOString();

  // 0. Ensure default public_site config row exists & upgrade legacy placeholder image URLs to official media
  const existingCfg = db
    .prepare(`SELECT key, value_json, updated_by, updated_by_name FROM site_config WHERE key = 'public_site'`)
    .get() as { key: string; value_json: string; updated_by: string; updated_by_name: string } | undefined;
  if (!existingCfg) {
    db.prepare(`
      INSERT INTO site_config (key, value_json, updated_by, updated_by_name, updated_at)
      VALUES ('public_site', ?, 'system-seed', 'Verified Reference Baseline', ?)
    `).run(JSON.stringify(DEFAULT_SERVER_SITE_CONFIG), now);
  } else if (existingCfg.updated_by === 'system-seed' || existingCfg.updated_by_name === 'Verified Reference Baseline') {
    db.prepare(`
      UPDATE site_config SET value_json = ?, updated_at = ? WHERE key = 'public_site'
    `).run(JSON.stringify(DEFAULT_SERVER_SITE_CONFIG), now);
  } else if (existingCfg.value_json.includes('/src/assets/images/')) {
    const parsedCfg = safeJsonParse<Partial<SiteConfigPayload>>(existingCfg.value_json, {});
    if (typeof parsedCfg.heroImageUrl === 'string' && parsedCfg.heroImageUrl.startsWith('/src/assets/images/')) {
      parsedCfg.heroImageUrl = DEFAULT_SERVER_SITE_CONFIG.heroImageUrl;
      parsedCfg.heroImageAlt = DEFAULT_SERVER_SITE_CONFIG.heroImageAlt;
    }
    if (typeof parsedCfg.splitBannerImageUrl === 'string' && parsedCfg.splitBannerImageUrl.startsWith('/src/assets/images/')) {
      parsedCfg.splitBannerImageUrl = DEFAULT_SERVER_SITE_CONFIG.splitBannerImageUrl;
      parsedCfg.splitBannerImageAlt = DEFAULT_SERVER_SITE_CONFIG.splitBannerImageAlt;
    }
    db.prepare(`
      UPDATE site_config SET value_json = ?, updated_at = ? WHERE key = 'public_site'
    `).run(JSON.stringify({ ...DEFAULT_SERVER_SITE_CONFIG, ...parsedCfg }), now);
  }

  // 1. Sync Official Seed Media Assets (upsert system-seed rows cleanly while preserving user uploads)
  const upsertMedia = db.prepare(`
    INSERT INTO media_assets (
      id, filename, original_name, url, mime_type, size_bytes,
      alt_text, caption, category, uploaded_by, uploaded_by_name
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      filename = excluded.filename,
      original_name = excluded.original_name,
      url = excluded.url,
      mime_type = excluded.mime_type,
      size_bytes = excluded.size_bytes,
      alt_text = excluded.alt_text,
      caption = excluded.caption,
      category = excluded.category,
      uploaded_by_name = excluded.uploaded_by_name
    WHERE media_assets.uploaded_by = 'system-seed'
  `);
  db.transaction(() => {
    for (const m of INITIAL_MEDIA_SEED) {
      upsertMedia.run(
        m.id,
        m.filename,
        m.originalName,
        m.url,
        m.mimeType,
        m.sizeBytes,
        m.altText,
        m.caption,
        m.category,
        'system-seed',
        'Tourism Saskatchewan Media Archive'
      );
    }
  })();

  // 2. Ensure verified tourismsaskatchewan.com Travel Zone & Blog seed items exist
  const hasNewZone = db
    .prepare('SELECT id FROM content_items WHERE slug = ?')
    .get('living-skies-and-badlands');
  if (!hasNewZone) {
    // Clear legacy non-faithful seed items if DB was created in an earlier prototype pass (preserve user-created items!)
    db.prepare(`DELETE FROM content_items WHERE author_id = 'system-seed'`).run();

    const insertContent = db.prepare(`
      INSERT OR IGNORE INTO content_items (
        id, slug, title, content_type, region, category, excerpt, body_html,
        hero_image_url, hero_image_alt, sections_json, seo_title, seo_description,
        status, review_note, published_at, author_id, author_name, updated_by, updated_by_name,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertRevision = db.prepare(`
      INSERT INTO content_revisions (
        id, content_id, version_number, title, slug, excerpt, body_html,
        hero_image_url, hero_image_alt, sections_json, seo_title, seo_description,
        status_at_save, change_summary, created_by, created_by_name, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const tx = db.transaction(() => {
      for (const item of INITIAL_CONTENT_SEED) {
        const publishedAt = item.status === 'published' ? now : null;
        const sectionsJson = JSON.stringify(item.sections);
        insertContent.run(
          item.id,
          item.slug,
          item.title,
          item.contentType,
          item.region,
          item.category,
          item.excerpt,
          item.bodyHtml,
          item.heroImageUrl,
          item.heroImageAlt,
          sectionsJson,
          item.seoTitle,
          item.seoDescription,
          item.status,
          item.reviewNote ?? null,
          publishedAt,
          'system-seed',
          'Editorial Demo Seed',
          'system-seed',
          'Editorial Demo Seed',
          now,
          now
        );
        insertRevision.run(
          `rev-${crypto.randomUUID()}`,
          item.id,
          1,
          item.title,
          item.slug,
          item.excerpt,
          item.bodyHtml,
          item.heroImageUrl,
          item.heroImageAlt,
          sectionsJson,
          item.seoTitle,
          item.seoDescription,
          item.status,
          'Initial verified reference route baseline',
          'system-seed',
          'Editorial Demo Seed',
          now
        );
      }
    });
    tx();
  }

  // 3. Seed Business Listings
  const listingCount = (db.prepare('SELECT COUNT(*) as c FROM business_listings').get() as { c: number }).c;
  if (listingCount === 0) {
    const insertListing = db.prepare(`
      INSERT INTO business_listings (
        id, slug, name, listing_type, subcategories_json, travel_zone, community,
        short_description, full_description_html, primary_image_url, primary_image_alt,
        gallery_json, address, postal_code, latitude, longitude, phone, email,
        website_url, social_links_json, seasonal_availability, opening_hours,
        amenities_json, activities_json, accessibility_info, seo_title, seo_description,
        status, review_note, published_at, author_id, author_name, updated_by, updated_by_name,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertListingRev = db.prepare(`
      INSERT INTO listing_revisions (
        id, listing_id, version_number, name, slug, snapshot_json,
        status_at_save, change_summary, created_by, created_by_name, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const tx = db.transaction(() => {
      for (const l of INITIAL_LISTINGS_SEED) {
        const publishedAt = l.status === 'published' ? now : null;
        insertListing.run(
          l.id,
          l.slug,
          l.name,
          l.listingType,
          JSON.stringify(l.subcategories),
          l.travelZone,
          l.community,
          l.shortDescription,
          l.fullDescriptionHtml,
          l.primaryImageUrl,
          l.primaryImageAlt,
          JSON.stringify(l.gallery),
          l.address,
          l.postalCode,
          l.latitude,
          l.longitude,
          l.phone,
          l.email,
          l.websiteUrl,
          JSON.stringify(l.socialLinks),
          l.seasonalAvailability,
          l.openingHours,
          JSON.stringify(l.amenities),
          JSON.stringify(l.activities),
          l.accessibilityInfo,
          l.seoTitle,
          l.seoDescription,
          l.status,
          l.reviewNote ?? null,
          publishedAt,
          'system-seed',
          'Operator Directory Seed',
          'system-seed',
          'Operator Directory Seed',
          now,
          now
        );

        insertListingRev.run(
          `lrev-${crypto.randomUUID()}`,
          l.id,
          1,
          l.name,
          l.slug,
          JSON.stringify(l),
          l.status,
          'Initial demonstration operator listing baseline',
          'system-seed',
          'Operator Directory Seed',
          now
        );
      }
    });
    tx();
  }

  // 4. Seed Events
  const eventCount = (db.prepare('SELECT COUNT(*) as c FROM event_listings').get() as { c: number }).c;
  if (eventCount === 0) {
    const insertEvent = db.prepare(`
      INSERT INTO event_listings (
        id, slug, title, category, travel_zone, community, venue_name, address,
        start_date, end_date, start_time, end_time, recurrence_info,
        short_description, full_description_html, primary_image_url, primary_image_alt,
        external_event_url, ticket_url, organizer_name, related_listing_id,
        seo_title, seo_description, status, review_note, published_at,
        author_id, author_name, updated_by, updated_by_name, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const tx = db.transaction(() => {
      for (const e of INITIAL_EVENTS_SEED) {
        const publishedAt = e.status === 'published' ? now : null;
        insertEvent.run(
          e.id,
          e.slug,
          e.title,
          e.category,
          e.travelZone,
          e.community,
          e.venueName,
          e.address,
          e.startDate,
          e.endDate,
          e.startTime,
          e.endTime,
          e.recurrenceInfo,
          e.shortDescription,
          e.fullDescriptionHtml,
          e.primaryImageUrl,
          e.primaryImageAlt,
          e.externalEventUrl,
          e.ticketUrl,
          e.organizerName,
          e.relatedListingId,
          e.seoTitle,
          e.seoDescription,
          e.status,
          e.reviewNote ?? null,
          publishedAt,
          'system-seed',
          'Events Directory Seed',
          'system-seed',
          'Events Directory Seed',
          now,
          now
        );
      }
    });
    tx();
  }

  // 5. Seed Travel Offers
  const offerCount = (db.prepare('SELECT COUNT(*) as c FROM travel_offers').get() as { c: number }).c;
  if (offerCount === 0) {
    const insertOffer = db.prepare(`
      INSERT INTO travel_offers (
        id, slug, title, offer_category, travel_zone, short_description,
        full_description_html, eligibility, price_or_savings, valid_from, valid_until,
        promo_image_url, promo_image_alt, booking_url, operator_listing_id, operator_name,
        seo_title, seo_description, status, review_note, published_at,
        author_id, author_name, updated_by, updated_by_name, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const tx = db.transaction(() => {
      for (const o of INITIAL_OFFERS_SEED) {
        const publishedAt = o.status === 'published' ? now : null;
        insertOffer.run(
          o.id,
          o.slug,
          o.title,
          o.offerCategory,
          o.travelZone,
          o.shortDescription,
          o.fullDescriptionHtml,
          o.eligibility,
          o.priceOrSavings,
          o.validFrom,
          o.validUntil,
          o.promoImageUrl,
          o.promoImageAlt,
          o.bookingUrl,
          o.operatorListingId,
          o.operatorName,
          o.seoTitle,
          o.seoDescription,
          o.status,
          o.reviewNote ?? null,
          publishedAt,
          'system-seed',
          'Offers Directory Seed',
          'system-seed',
          'Offers Directory Seed',
          now,
          now
        );
      }
    });
    tx();
  }

  // 6. Sync real Tourism Saskatchewan stories, operator listings, events & travel offers onto system-seed records
  //    (Preserves all user-created CMS records and draft/in_review workflow items)
  db.transaction(() => {
    const allContentSeed = [...INITIAL_CONTENT_SEED, ...REAL_STORIES_SEED];
    const upsertContent = db.prepare(`
      INSERT INTO content_items (
        id, slug, title, content_type, region, category, excerpt, body_html,
        hero_image_url, hero_image_alt, sections_json, seo_title, seo_description,
        status, review_note, published_at, author_id, author_name, updated_by, updated_by_name,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'system-seed', 'Tourism Saskatchewan Editorial', 'system-seed', 'Tourism Saskatchewan Editorial', ?, ?)
      ON CONFLICT(slug) DO UPDATE SET
        title = excluded.title,
        region = excluded.region,
        category = excluded.category,
        excerpt = excluded.excerpt,
        body_html = excluded.body_html,
        hero_image_url = excluded.hero_image_url,
        hero_image_alt = excluded.hero_image_alt,
        published_at = COALESCE(excluded.published_at, content_items.published_at)
      WHERE content_items.author_id = 'system-seed'
    `);
    for (const item of allContentSeed) {
      const explicitPublishedAt =
        item.status === 'published'
          ? (item as { publishedAt?: string }).publishedAt || now
          : null;
      upsertContent.run(
        item.id,
        item.slug,
        item.title,
        item.contentType,
        item.region,
        item.category,
        item.excerpt,
        item.bodyHtml,
        item.heroImageUrl,
        item.heroImageAlt,
        JSON.stringify(item.sections),
        item.seoTitle,
        item.seoDescription,
        item.status,
        item.reviewNote ?? null,
        explicitPublishedAt,
        now,
        now
      );
    }

    // Replace old published seed listings cleanly with latest 108 real official Tourism Saskatchewan listings
    db.prepare(`DELETE FROM business_listings WHERE author_id = 'system-seed' AND status = 'published'`).run();
    const upsertListing = db.prepare(`
      INSERT INTO business_listings (
        id, slug, name, listing_type, subcategories_json, travel_zone, community,
        short_description, full_description_html, primary_image_url, primary_image_alt,
        gallery_json, address, postal_code, latitude, longitude, phone, email,
        website_url, social_links_json, seasonal_availability, opening_hours,
        amenities_json, activities_json, accessibility_info, seo_title, seo_description,
        status, review_note, published_at, author_id, author_name, updated_by, updated_by_name,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'system-seed', 'Tourism Saskatchewan Directory', 'system-seed', 'Tourism Saskatchewan Directory', ?, ?)
      ON CONFLICT(slug) DO UPDATE SET
        name = excluded.name,
        listing_type = excluded.listing_type,
        subcategories_json = excluded.subcategories_json,
        travel_zone = excluded.travel_zone,
        community = excluded.community,
        short_description = excluded.short_description,
        full_description_html = excluded.full_description_html,
        primary_image_url = excluded.primary_image_url,
        primary_image_alt = excluded.primary_image_alt,
        amenities_json = excluded.amenities_json,
        activities_json = excluded.activities_json,
        accessibility_info = excluded.accessibility_info,
        website_url = excluded.website_url
      WHERE business_listings.author_id = 'system-seed'
    `);
    for (const l of [...REAL_LISTINGS_SEED, ...INITIAL_LISTINGS_SEED.filter((x) => x.status !== 'published')]) {
      upsertListing.run(
        l.id,
        l.slug,
        l.name,
        l.listingType,
        JSON.stringify(l.subcategories),
        l.travelZone,
        l.community,
        l.shortDescription,
        l.fullDescriptionHtml,
        l.primaryImageUrl,
        l.primaryImageAlt,
        JSON.stringify(l.gallery),
        l.address,
        l.postalCode,
        l.latitude,
        l.longitude,
        l.phone,
        l.email,
        l.websiteUrl,
        JSON.stringify(l.socialLinks),
        l.seasonalAvailability,
        l.openingHours,
        JSON.stringify(l.amenities),
        JSON.stringify(l.activities),
        l.accessibilityInfo,
        l.seoTitle,
        l.seoDescription,
        l.status,
        l.reviewNote ?? null,
        l.status === 'published' ? now : null,
        now,
        now
      );
    }

    // Replace old published seed events with 24 real Tourism Saskatchewan upcoming events (keep expired/draft workflow test events)
    db.prepare(`DELETE FROM event_listings WHERE author_id = 'system-seed' AND status = 'published' AND end_date >= '2026-01-01'`).run();
    const upsertEvent = db.prepare(`
      INSERT INTO event_listings (
        id, slug, title, category, travel_zone, community, venue_name, address,
        start_date, end_date, start_time, end_time, recurrence_info,
        short_description, full_description_html, primary_image_url, primary_image_alt,
        external_event_url, ticket_url, organizer_name, related_listing_id,
        seo_title, seo_description, status, review_note, published_at,
        author_id, author_name, updated_by, updated_by_name, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'system-seed', 'Tourism Saskatchewan Events', 'system-seed', 'Tourism Saskatchewan Events', ?, ?)
      ON CONFLICT(slug) DO UPDATE SET
        title = excluded.title,
        category = excluded.category,
        short_description = excluded.short_description,
        full_description_html = excluded.full_description_html,
        primary_image_url = excluded.primary_image_url,
        primary_image_alt = excluded.primary_image_alt,
        start_date = excluded.start_date,
        end_date = excluded.end_date
      WHERE event_listings.author_id = 'system-seed'
    `);
    for (const e of [...REAL_EVENTS_SEED, ...INITIAL_EVENTS_SEED.filter((x) => x.status !== 'published' || x.endDate < '2026-01-01')]) {
      upsertEvent.run(
        e.id,
        e.slug,
        e.title,
        e.category,
        e.travelZone,
        e.community,
        e.venueName,
        e.address,
        e.startDate,
        e.endDate,
        e.startTime,
        e.endTime,
        e.recurrenceInfo,
        e.shortDescription,
        e.fullDescriptionHtml,
        e.primaryImageUrl,
        e.primaryImageAlt,
        e.externalEventUrl,
        e.ticketUrl,
        e.organizerName,
        null,
        e.seoTitle,
        e.seoDescription,
        e.status,
        e.reviewNote ?? null,
        e.status === 'published' ? now : null,
        now,
        now
      );
    }

    // Sync all 38 official Tourism Saskatchewan active travel offers (preserve user-edited records and workflow test offers)
    db.prepare(`DELETE FROM travel_offers WHERE author_id = 'system-seed' AND updated_by = 'system-seed' AND status = 'published' AND valid_until >= '2026-01-01'`).run();
    const upsertOffer = db.prepare(`
      INSERT INTO travel_offers (
        id, slug, title, offer_category, travel_zone, short_description,
        full_description_html, eligibility, price_or_savings, valid_from, valid_until,
        promo_image_url, promo_image_alt, booking_url, operator_listing_id, operator_name,
        seo_title, seo_description, status, review_note, published_at,
        author_id, author_name, updated_by, updated_by_name, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'system-seed', 'Tourism Saskatchewan Offers', 'system-seed', 'Tourism Saskatchewan Offers', ?, ?)
      ON CONFLICT(slug) DO UPDATE SET
        title = excluded.title,
        offer_category = excluded.offer_category,
        travel_zone = excluded.travel_zone,
        short_description = excluded.short_description,
        full_description_html = excluded.full_description_html,
        eligibility = excluded.eligibility,
        price_or_savings = excluded.price_or_savings,
        promo_image_url = excluded.promo_image_url,
        promo_image_alt = excluded.promo_image_alt,
        booking_url = excluded.booking_url,
        operator_name = excluded.operator_name,
        seo_title = excluded.seo_title,
        seo_description = excluded.seo_description,
        valid_from = excluded.valid_from,
        valid_until = excluded.valid_until
      WHERE travel_offers.author_id = 'system-seed' AND travel_offers.updated_by = 'system-seed'
    `);
    for (const o of [...REAL_OFFERS_SEED, ...INITIAL_OFFERS_SEED.filter((x) => x.status !== 'published' || x.validUntil < '2026-01-01')]) {
      upsertOffer.run(
        o.id,
        o.slug,
        o.title,
        o.offerCategory,
        o.travelZone,
        o.shortDescription,
        o.fullDescriptionHtml,
        o.eligibility,
        o.priceOrSavings,
        o.validFrom,
        o.validUntil,
        o.promoImageUrl,
        o.promoImageAlt,
        o.bookingUrl,
        null,
        o.operatorName,
        o.seoTitle,
        o.seoDescription,
        o.status,
        o.reviewNote ?? null,
        o.status === 'published' ? now : null,
        now,
        now
      );
    }

    // Seed baseline v1 revision snapshots for travel offers & events that have none yet
    const offersWithoutRev = db
      .prepare(`SELECT * FROM travel_offers WHERE id NOT IN (SELECT DISTINCT offer_id FROM offer_revisions)`)
      .all() as Array<Record<string, unknown>>;
    const insOfferRev = db.prepare(`
      INSERT INTO offer_revisions (
        id, offer_id, version_number, title, slug, snapshot_json,
        status_at_save, change_summary, created_by, created_by_name, created_at
      ) VALUES (?, ?, 1, ?, ?, ?, ?, 'Initial version baseline', 'system-seed', 'Tourism Saskatchewan Offers', ?)
    `);
    for (const row of offersWithoutRev) {
      const mapped = mapOfferRow(row);
      insOfferRev.run(`orev-${crypto.randomUUID()}`, mapped.id, mapped.title, mapped.slug, JSON.stringify(mapped), mapped.status, now);
    }

    const eventsWithoutRev = db
      .prepare(`SELECT * FROM event_listings WHERE id NOT IN (SELECT DISTINCT event_id FROM event_revisions)`)
      .all() as Array<Record<string, unknown>>;
    const insEventRev = db.prepare(`
      INSERT INTO event_revisions (
        id, event_id, version_number, title, slug, snapshot_json,
        status_at_save, change_summary, created_by, created_by_name, created_at
      ) VALUES (?, ?, 1, ?, ?, ?, ?, 'Initial version baseline', 'system-seed', 'Tourism Saskatchewan Events', ?)
    `);
    for (const row of eventsWithoutRev) {
      const mapped = mapEventRow(row);
      insEventRev.run(`erev-${crypto.randomUUID()}`, mapped.id, mapped.title, mapped.slug, JSON.stringify(mapped), mapped.status, now);
    }

    // Seed 3 realistic pending Operator Intake submissions for staff review demonstration if empty
    const subCount = (db.prepare('SELECT COUNT(*) as c FROM operator_submissions').get() as { c: number }).c;
    if (subCount === 0) {
      const firstAccomm = db
        .prepare(`SELECT id, name FROM business_listings WHERE status = 'published' ORDER BY name ASC LIMIT 1`)
        .get() as { id: string; name: string } | undefined;
      const secondAccomm = db
        .prepare(`SELECT id, name FROM business_listings WHERE status = 'published' ORDER BY name ASC LIMIT 1 OFFSET 1`)
        .get() as { id: string; name: string } | undefined;

      const insSub = db.prepare(`
        INSERT INTO operator_submissions (
          id, reference_code, submission_type, operating_status, source_channel,
          target_listing_id, target_listing_name, business_name, contact_name, contact_email,
          contact_phone, website_url, travel_zone, community, address, listing_type,
          offer_title, offer_category, price_or_savings, valid_from, valid_until,
          short_description, full_details, eligibility, uploaded_images_json, status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending_review', ?, ?)
      `);

      insSub.run(
        'sub-demo-update-01',
        'TS-SUB-2026-1001',
        'update_listing',
        'active',
        'external_portal',
        firstAccomm?.id || null,
        firstAccomm?.name || 'Prairie Partner Resort',
        firstAccomm?.name || 'Prairie Partner Resort',
        'Claire Henderson',
        'claire@prairiepartner.sk.ca',
        '306-555-0148',
        'https://www.tourismsaskatchewan.com/trip-planning/experience-providers/accommodations',
        'unlimited-lakes-and-parkland',
        'Waskesiu Lake',
        '104 Lakeview Drive, Waskesiu Lake, SK',
        'accommodations',
        '',
        '',
        '',
        '',
        '',
        'Active operator requesting 2027 seasonal hours, renovated lakeside cabins, and updated pet-friendly amenities.',
        'We are confirmed active for the 2027 season with newly renovated lakefront suites, EV Level 2 chargers, and extended winter cross-country ski packages.',
        '',
        JSON.stringify([
          {
            url: '/official-media/20190601_elkridge_summer_campaign_0259-large.jpg',
            altText: 'Renovated Saskatchewan lakeside cabin exterior',
            originalName: 'lakeside-cabins-2027.jpg',
          },
        ]),
        now,
        now
      );

      insSub.run(
        'sub-demo-inactive-02',
        'TS-SUB-2026-1002',
        'deactivate_listing',
        'inactive',
        'external_portal',
        secondAccomm?.id || null,
        secondAccomm?.name || 'Seasonal Outfitters Listing',
        secondAccomm?.name || 'Seasonal Outfitters Listing',
        'Mark Kowalski',
        'owner@retiredoperator.sk.ca',
        '306-555-0192',
        '',
        'living-skies-and-badlands',
        'Swift Current',
        '',
        'accommodations',
        '',
        '',
        '',
        '',
        '',
        'Business permanently closed at the end of the season. Requesting removal of our operator listing and any active ads from Tourism Saskatchewan.',
        'Please mark our business as inactive and remove our listing from the public website following our retirement.',
        '',
        '[]',
        now,
        now
      );

      insSub.run(
        'sub-demo-offer-03',
        'TS-SUB-2026-1003',
        'travel_offer',
        'active',
        'external_portal',
        firstAccomm?.id || null,
        firstAccomm?.name || 'Boreal Adventure Lodge',
        firstAccomm?.name || 'Boreal Adventure Lodge',
        'Tanya Desjarlais',
        'bookings@boreallodge.sk.ca',
        '306-555-0164',
        'https://www.tourismsaskatchewan.com/trip-planning/travel-offers',
        'northern-lights-and-waterways',
        'Candle Lake',
        'Highway 120, Candle Lake, SK',
        'accommodations',
        'Northern Aurora & Snowshoe 3-Night Escape',
        'Stay & Explore',
        'From $449 CAD / couple',
        '2027-01-10',
        '2027-04-15',
        'Three nights in a cedar forest cabin with guided aurora viewing, snowshoe rentals, and daily hot breakfast.',
        'Includes 3 nights lakeside cabin accommodation, guided dark-sky aurora walk, complimentary snowshoes, and hot prairie breakfast each morning.',
        'Valid Thursday–Sunday stays. Subject to cabin availability and applicable taxes.',
        JSON.stringify([
          {
            url: '/official-media/homepage-banner-winter2.jpg',
            altText: 'Winter cabins illuminated under Saskatchewan twilight sky',
            originalName: 'aurora-winter-package.jpg',
          },
        ]),
        now,
        now
      );
    }
  })();
}

export function getSiteConfig(): SiteConfigPayload {
  const row = db
    .prepare(`SELECT value_json, updated_at, updated_by_name FROM site_config WHERE key = 'public_site'`)
    .get() as { value_json: string; updated_at: string; updated_by_name: string } | undefined;
  if (!row) return { ...DEFAULT_SERVER_SITE_CONFIG };
  const parsed = safeJsonParse<Partial<SiteConfigPayload>>(row.value_json, {});
  return {
    ...DEFAULT_SERVER_SITE_CONFIG,
    ...parsed,
    footerHelpfulLinks:
      Array.isArray(parsed.footerHelpfulLinks) && parsed.footerHelpfulLinks.length > 0
        ? parsed.footerHelpfulLinks
        : DEFAULT_SERVER_SITE_CONFIG.footerHelpfulLinks,
    updatedAt: row.updated_at,
    updatedByName: row.updated_by_name,
  };
}

export function saveSiteConfig(
  payload: SiteConfigPayload,
  actorId: string,
  actorName: string
): SiteConfigPayload {
  const now = new Date().toISOString();
  const cleanToStore: SiteConfigPayload = {
    heroHeading: payload.heroHeading,
    heroSubheading: payload.heroSubheading,
    heroLocationLabel: payload.heroLocationLabel,
    heroImageUrl: payload.heroImageUrl,
    heroImageAlt: payload.heroImageAlt,
    splitBannerHeading: payload.splitBannerHeading,
    splitBannerBody: payload.splitBannerBody,
    splitBannerCtaLabel: payload.splitBannerCtaLabel,
    splitBannerCtaUrl: payload.splitBannerCtaUrl,
    splitBannerImageUrl: payload.splitBannerImageUrl,
    splitBannerImageAlt: payload.splitBannerImageAlt,
    travelZonesHeading: payload.travelZonesHeading,
    travelZonesSubheading: payload.travelZonesSubheading,
    ctaBannerHeading: payload.ctaBannerHeading,
    communityGalleryTitle: payload.communityGalleryTitle,
    newsletterHeading: payload.newsletterHeading,
    newsletterBody: payload.newsletterBody,
    newsletterButtonLabel: payload.newsletterButtonLabel,
    treatyLandAcknowledgement: payload.treatyLandAcknowledgement,
    footerHelpfulLinks: payload.footerHelpfulLinks,
  };
  db.prepare(`
    INSERT INTO site_config (key, value_json, updated_by, updated_by_name, updated_at)
    VALUES ('public_site', ?, ?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET
      value_json = excluded.value_json,
      updated_by = excluded.updated_by,
      updated_by_name = excluded.updated_by_name,
      updated_at = excluded.updated_at
  `).run(JSON.stringify(cleanToStore), actorId, actorName, now);

  return getSiteConfig();
}

function safeJsonParse<T>(raw: unknown, fallback: T): T {
  try {
    return JSON.parse(String(raw || '')) as T;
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
    sections: safeJsonParse<PageSection[]>(row.sections_json, []),
    seoTitle: String(row.seo_title || ''),
    seoDescription: String(row.seo_description || ''),
    status: row.status as ContentItem['status'],
    reviewNote: row.review_note ? String(row.review_note) : null,
    scheduledPublishAt: row.scheduled_publish_at ? String(row.scheduled_publish_at) : null,
    publishedAt: row.published_at ? String(row.published_at) : null,
    authorId: String(row.author_id),
    authorName: String(row.author_name || ''),
    updatedBy: String(row.updated_by),
    updatedByName: String(row.updated_by_name || ''),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function mapPublicContentRow(row: Record<string, unknown>): PublicContentItem {
  const full = mapContentRow(row);
  return {
    id: full.id,
    slug: full.slug,
    title: full.title,
    contentType: full.contentType,
    region: full.region,
    category: full.category,
    excerpt: full.excerpt,
    bodyHtml: full.bodyHtml,
    heroImageUrl: full.heroImageUrl,
    heroImageAlt: full.heroImageAlt,
    sections: full.sections,
    seoTitle: full.seoTitle,
    seoDescription: full.seoDescription,
    publishedAt: full.publishedAt || full.updatedAt,
    updatedAt: full.updatedAt,
  };
}

export function mapListingRow(row: Record<string, unknown>): BusinessListing {
  return {
    id: String(row.id),
    slug: String(row.slug),
    name: String(row.name),
    listingType: row.listing_type as BusinessListing['listingType'],
    subcategories: safeJsonParse<string[]>(row.subcategories_json, []),
    travelZone: row.travel_zone as BusinessListing['travelZone'],
    community: String(row.community || ''),
    shortDescription: String(row.short_description || ''),
    fullDescriptionHtml: String(row.full_description_html || ''),
    primaryImageUrl: String(row.primary_image_url || ''),
    primaryImageAlt: String(row.primary_image_alt || ''),
    gallery: safeJsonParse<GalleryImageItem[]>(row.gallery_json, []),
    address: String(row.address || ''),
    postalCode: String(row.postal_code || ''),
    latitude: row.latitude !== null && row.latitude !== undefined ? Number(row.latitude) : null,
    longitude: row.longitude !== null && row.longitude !== undefined ? Number(row.longitude) : null,
    phone: String(row.phone || ''),
    email: String(row.email || ''),
    websiteUrl: String(row.website_url || ''),
    socialLinks: safeJsonParse<SocialLinks>(row.social_links_json, {}),
    seasonalAvailability: String(row.seasonal_availability || ''),
    openingHours: String(row.opening_hours || ''),
    amenities: safeJsonParse<string[]>(row.amenities_json, []),
    activities: safeJsonParse<string[]>(row.activities_json, []),
    accessibilityInfo: String(row.accessibility_info || ''),
    seoTitle: String(row.seo_title || ''),
    seoDescription: String(row.seo_description || ''),
    status: row.status as BusinessListing['status'],
    reviewNote: row.review_note ? String(row.review_note) : null,
    scheduledPublishAt: row.scheduled_publish_at ? String(row.scheduled_publish_at) : null,
    publishedAt: row.published_at ? String(row.published_at) : null,
    authorId: String(row.author_id),
    authorName: String(row.author_name || ''),
    updatedBy: String(row.updated_by),
    updatedByName: String(row.updated_by_name || ''),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function mapPublicListingRow(row: Record<string, unknown>): PublicBusinessListing {
  const full = mapListingRow(row);
  return {
    id: full.id,
    slug: full.slug,
    name: full.name,
    listingType: full.listingType,
    subcategories: full.subcategories,
    travelZone: full.travelZone,
    community: full.community,
    shortDescription: full.shortDescription,
    fullDescriptionHtml: full.fullDescriptionHtml,
    primaryImageUrl: full.primaryImageUrl,
    primaryImageAlt: full.primaryImageAlt,
    gallery: full.gallery,
    address: full.address,
    postalCode: full.postalCode,
    latitude: full.latitude,
    longitude: full.longitude,
    phone: full.phone,
    email: full.email,
    websiteUrl: full.websiteUrl,
    socialLinks: full.socialLinks,
    seasonalAvailability: full.seasonalAvailability,
    openingHours: full.openingHours,
    amenities: full.amenities,
    activities: full.activities,
    accessibilityInfo: full.accessibilityInfo,
    seoTitle: full.seoTitle,
    seoDescription: full.seoDescription,
    publishedAt: full.publishedAt || full.updatedAt,
    updatedAt: full.updatedAt,
  };
}

export function mapListingRevisionRow(row: Record<string, unknown>): ListingRevision {
  return {
    id: String(row.id),
    listingId: String(row.listing_id),
    versionNumber: Number(row.version_number),
    name: String(row.name),
    slug: String(row.slug),
    snapshotJson: String(row.snapshot_json || '{}'),
    statusAtSave: row.status_at_save as ListingRevision['statusAtSave'],
    changeSummary: String(row.change_summary || ''),
    createdBy: String(row.created_by),
    createdByName: String(row.created_by_name),
    createdAt: String(row.created_at),
  };
}

export function mapEventRow(row: Record<string, unknown>): EventListing {
  return {
    id: String(row.id),
    slug: String(row.slug),
    title: String(row.title),
    category: String(row.category || ''),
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
    status: row.status as EventListing['status'],
    reviewNote: row.review_note ? String(row.review_note) : null,
    scheduledPublishAt: row.scheduled_publish_at ? String(row.scheduled_publish_at) : null,
    publishedAt: row.published_at ? String(row.published_at) : null,
    authorId: String(row.author_id),
    authorName: String(row.author_name || ''),
    updatedBy: String(row.updated_by),
    updatedByName: String(row.updated_by_name || ''),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function mapPublicEventRow(row: Record<string, unknown>): PublicEventListing {
  const full = mapEventRow(row);
  return {
    id: full.id,
    slug: full.slug,
    title: full.title,
    category: full.category,
    travelZone: full.travelZone,
    community: full.community,
    venueName: full.venueName,
    address: full.address,
    startDate: full.startDate,
    endDate: full.endDate,
    startTime: full.startTime,
    endTime: full.endTime,
    recurrenceInfo: full.recurrenceInfo,
    shortDescription: full.shortDescription,
    fullDescriptionHtml: full.fullDescriptionHtml,
    primaryImageUrl: full.primaryImageUrl,
    primaryImageAlt: full.primaryImageAlt,
    externalEventUrl: full.externalEventUrl,
    ticketUrl: full.ticketUrl,
    organizerName: full.organizerName,
    relatedListingId: full.relatedListingId,
    seoTitle: full.seoTitle,
    seoDescription: full.seoDescription,
    publishedAt: full.publishedAt || full.updatedAt,
    updatedAt: full.updatedAt,
  };
}

export function mapOfferRow(row: Record<string, unknown>): TravelOffer {
  return {
    id: String(row.id),
    slug: String(row.slug),
    title: String(row.title),
    offerCategory: String(row.offer_category || ''),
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
    status: row.status as TravelOffer['status'],
    reviewNote: row.review_note ? String(row.review_note) : null,
    scheduledPublishAt: row.scheduled_publish_at ? String(row.scheduled_publish_at) : null,
    publishedAt: row.published_at ? String(row.published_at) : null,
    authorId: String(row.author_id),
    authorName: String(row.author_name || ''),
    updatedBy: String(row.updated_by),
    updatedByName: String(row.updated_by_name || ''),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function mapPublicOfferRow(row: Record<string, unknown>): PublicTravelOffer {
  const full = mapOfferRow(row);
  return {
    id: full.id,
    slug: full.slug,
    title: full.title,
    offerCategory: full.offerCategory,
    travelZone: full.travelZone,
    shortDescription: full.shortDescription,
    fullDescriptionHtml: full.fullDescriptionHtml,
    eligibility: full.eligibility,
    priceOrSavings: full.priceOrSavings,
    validFrom: full.validFrom,
    validUntil: full.validUntil,
    promoImageUrl: full.promoImageUrl,
    promoImageAlt: full.promoImageAlt,
    bookingUrl: full.bookingUrl,
    operatorListingId: full.operatorListingId,
    operatorName: full.operatorName,
    seoTitle: full.seoTitle,
    seoDescription: full.seoDescription,
    publishedAt: full.publishedAt || full.updatedAt,
    updatedAt: full.updatedAt,
  };
}

export function mapRevisionRow(row: Record<string, unknown>): ContentRevision {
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
    sections: safeJsonParse<PageSection[]>(row.sections_json, []),
    seoTitle: String(row.seo_title || ''),
    seoDescription: String(row.seo_description || ''),
    statusAtSave: row.status_at_save as ContentItem['status'],
    changeSummary: String(row.change_summary || ''),
    createdBy: String(row.created_by),
    createdByName: String(row.created_by_name),
    createdAt: String(row.created_at),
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
    uploadedByName: String(row.uploaded_by_name),
    createdAt: String(row.created_at),
  };
}

export function mapUserRow(row: Record<string, unknown>): CmsUser {
  return {
    id: String(row.id),
    email: String(row.email),
    name: String(row.name),
    role: row.role as UserRole,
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
  db.prepare(`
    INSERT INTO audit_logs (id, actor_id, actor_name, actor_role, action, entity_type, entity_id, details, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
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

export function createRevisionSnapshot(params: {
  contentId: string;
  title: string;
  slug: string;
  excerpt: string;
  bodyHtml: string;
  heroImageUrl: string;
  heroImageAlt: string;
  sectionsJson: string;
  seoTitle: string;
  seoDescription: string;
  statusAtSave: string;
  changeSummary: string;
  createdBy: string;
  createdByName: string;
}): number {
  const row = db
    .prepare('SELECT COALESCE(MAX(version_number), 0) as max_v FROM content_revisions WHERE content_id = ?')
    .get(params.contentId) as { max_v: number };
  const nextVersion = (row?.max_v || 0) + 1;

  db.prepare(`
    INSERT INTO content_revisions (
      id, content_id, version_number, title, slug, excerpt, body_html,
      hero_image_url, hero_image_alt, sections_json, seo_title, seo_description,
      status_at_save, change_summary, created_by, created_by_name, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    `rev-${crypto.randomUUID()}`,
    params.contentId,
    nextVersion,
    params.title,
    params.slug,
    params.excerpt,
    params.bodyHtml,
    params.heroImageUrl,
    params.heroImageAlt,
    params.sectionsJson,
    params.seoTitle,
    params.seoDescription,
    params.statusAtSave,
    params.changeSummary,
    params.createdBy,
    params.createdByName,
    new Date().toISOString()
  );

  return nextVersion;
}

export function createListingRevisionSnapshot(params: {
  listingId: string;
  name: string;
  slug: string;
  snapshot: BusinessListing;
  statusAtSave: string;
  changeSummary: string;
  createdBy: string;
  createdByName: string;
}): number {
  const row = db
    .prepare('SELECT COALESCE(MAX(version_number), 0) as max_v FROM listing_revisions WHERE listing_id = ?')
    .get(params.listingId) as { max_v: number };
  const nextVersion = (row?.max_v || 0) + 1;

  db.prepare(`
    INSERT INTO listing_revisions (
      id, listing_id, version_number, name, slug, snapshot_json,
      status_at_save, change_summary, created_by, created_by_name, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    `lrev-${crypto.randomUUID()}`,
    params.listingId,
    nextVersion,
    params.name,
    params.slug,
    JSON.stringify(params.snapshot),
    params.statusAtSave,
    params.changeSummary,
    params.createdBy,
    params.createdByName,
    new Date().toISOString()
  );

  return nextVersion;
}

export function mapOfferRevisionRow(row: Record<string, unknown>): OfferRevision {
  return {
    id: String(row.id),
    offerId: String(row.offer_id),
    versionNumber: Number(row.version_number),
    title: String(row.title),
    slug: String(row.slug),
    snapshotJson: String(row.snapshot_json),
    snapshot: safeJsonParse<TravelOffer>(row.snapshot_json, {} as TravelOffer),
    statusAtSave: row.status_at_save as OfferRevision['statusAtSave'],
    changeSummary: String(row.change_summary || ''),
    createdBy: String(row.created_by),
    createdByName: String(row.created_by_name),
    createdAt: String(row.created_at),
  };
}

export function createOfferRevisionSnapshot(params: {
  offerId: string;
  title: string;
  slug: string;
  snapshot: TravelOffer;
  statusAtSave: string;
  changeSummary: string;
  createdBy: string;
  createdByName: string;
}): number {
  const row = db
    .prepare('SELECT COALESCE(MAX(version_number), 0) as max_v FROM offer_revisions WHERE offer_id = ?')
    .get(params.offerId) as { max_v: number };
  const nextVersion = (row?.max_v || 0) + 1;

  db.prepare(`
    INSERT INTO offer_revisions (
      id, offer_id, version_number, title, slug, snapshot_json,
      status_at_save, change_summary, created_by, created_by_name, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    `orev-${crypto.randomUUID()}`,
    params.offerId,
    nextVersion,
    params.title,
    params.slug,
    JSON.stringify(params.snapshot),
    params.statusAtSave,
    params.changeSummary,
    params.createdBy,
    params.createdByName,
    new Date().toISOString()
  );

  return nextVersion;
}

export function mapEventRevisionRow(row: Record<string, unknown>): EventRevision {
  return {
    id: String(row.id),
    eventId: String(row.event_id),
    versionNumber: Number(row.version_number),
    title: String(row.title),
    slug: String(row.slug),
    snapshotJson: String(row.snapshot_json),
    snapshot: safeJsonParse<EventListing>(row.snapshot_json, {} as EventListing),
    statusAtSave: row.status_at_save as EventRevision['statusAtSave'],
    changeSummary: String(row.change_summary || ''),
    createdBy: String(row.created_by),
    createdByName: String(row.created_by_name),
    createdAt: String(row.created_at),
  };
}

export function createEventRevisionSnapshot(params: {
  eventId: string;
  title: string;
  slug: string;
  snapshot: EventListing;
  statusAtSave: string;
  changeSummary: string;
  createdBy: string;
  createdByName: string;
}): number {
  const row = db
    .prepare('SELECT COALESCE(MAX(version_number), 0) as max_v FROM event_revisions WHERE event_id = ?')
    .get(params.eventId) as { max_v: number };
  const nextVersion = (row?.max_v || 0) + 1;

  db.prepare(`
    INSERT INTO event_revisions (
      id, event_id, version_number, title, slug, snapshot_json,
      status_at_save, change_summary, created_by, created_by_name, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    `erev-${crypto.randomUUID()}`,
    params.eventId,
    nextVersion,
    params.title,
    params.slug,
    JSON.stringify(params.snapshot),
    params.statusAtSave,
    params.changeSummary,
    params.createdBy,
    params.createdByName,
    new Date().toISOString()
  );

  return nextVersion;
}

export function mapOperatorSubmissionRow(row: Record<string, unknown>): OperatorSubmission {
  return {
    id: String(row.id),
    referenceCode: String(row.reference_code),
    submissionType: row.submission_type as OperatorSubmission['submissionType'],
    operatingStatus: row.operating_status as OperatorSubmission['operatingStatus'],
    sourceChannel: (row.source_channel === 'cms_intake' ? 'cms_intake' : 'external_portal'),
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
    offerCategory: String(row.offer_category || ''),
    priceOrSavings: String(row.price_or_savings || ''),
    validFrom: String(row.valid_from || ''),
    validUntil: String(row.valid_until || ''),
    shortDescription: String(row.short_description || ''),
    fullDetails: String(row.full_details || ''),
    eligibility: String(row.eligibility || ''),
    uploadedImages: safeJsonParse<SubmissionUploadedImage[]>(row.uploaded_images_json, []),
    status: row.status as OperatorSubmission['status'],
    reviewNote: row.review_note ? String(row.review_note) : null,
    reviewedBy: row.reviewed_by ? String(row.reviewed_by) : null,
    reviewedByName: row.reviewed_by_name ? String(row.reviewed_by_name) : null,
    reviewedAt: row.reviewed_at ? String(row.reviewed_at) : null,
    resultEntityType: row.result_entity_type === 'listing' || row.result_entity_type === 'offer' ? row.result_entity_type : null,
    resultEntityId: row.result_entity_id ? String(row.result_entity_id) : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}
