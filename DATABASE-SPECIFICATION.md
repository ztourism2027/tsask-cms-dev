# Database Specification — Tourism Saskatchewan CMS

> **Basis of Evidence:** Complete DDL extracted from `/server/db.ts` (lines 79–1803), verified live against `/data/cms.db`, and cross-referenced against `/supabase/migrations/001_initial_schema.sql`.

---

## 1. Current Database Engine & Runtime Configuration

- **Engine:** SQLite 3 via `better-sqlite3` (`^13.2.0`), synchronous Node.js bindings.
- **File Location:** `./data/cms.db` (`data/cms.db-shm`, `data/cms.db-wal`).
- **PRAGMAs (`server/db.ts:87-88`):**
  - `PRAGMA journal_mode = WAL;`
  - `PRAGMA foreign_keys = ON;`
- **Migrations Strategy:** None (no migration tool like Prisma/Drizzle/Knex/EF Core). Schema is initialized idempotently on every server boot via `CREATE TABLE IF NOT EXISTS` in `initDatabase()` (`server/db.ts:90-432`), followed by `seedInitialRecords()` (`server/db.ts:434-1143`).

---

## 2. Entity-Relationship Diagram (All 14 SQLite Tables)

```mermaid
erDiagram
    users ||--o{ sessions : "has active"
    content_items ||--o{ content_revisions : "versioned by"
    business_listings ||--o{ listing_revisions : "versioned by"
    business_listings ||--o{ event_listings : "hosts (SET NULL)"
    business_listings ||--o{ travel_offers : "offers (SET NULL)"
    event_listings ||--o{ event_revisions : "versioned by"
    travel_offers ||--o{ offer_revisions : "versioned by"

    users {
        TEXT id PK
        TEXT email UK
        TEXT name
        TEXT role
        TEXT password_hash
        TEXT password_salt
        TEXT created_at
    }
    sessions {
        TEXT token_hash PK
        TEXT user_id FK
        TEXT expires_at
        TEXT created_at
    }
    content_items {
        TEXT id PK
        TEXT slug UK
        TEXT title
        TEXT content_type
        TEXT status
        TEXT scheduled_publish_at
        TEXT published_at
        TEXT author_id
        TEXT updated_by
    }
    content_revisions {
        TEXT id PK
        TEXT content_id FK
        INTEGER version_number
        TEXT status_at_save
        TEXT created_by
    }
    business_listings {
        TEXT id PK
        TEXT slug UK
        TEXT name
        TEXT listing_type
        TEXT travel_zone
        TEXT status
        TEXT author_id
    }
    listing_revisions {
        TEXT id PK
        TEXT listing_id FK
        INTEGER version_number
        TEXT snapshot_json
    }
    event_listings {
        TEXT id PK
        TEXT slug UK
        TEXT title
        TEXT start_date
        TEXT end_date
        TEXT related_listing_id FK
        TEXT status
    }
    event_revisions {
        TEXT id PK
        TEXT event_id FK
        INTEGER version_number
        TEXT snapshot_json
    }
    travel_offers {
        TEXT id PK
        TEXT slug UK
        TEXT title
        TEXT valid_from
        TEXT valid_until
        TEXT operator_listing_id FK
        TEXT status
    }
    offer_revisions {
        TEXT id PK
        TEXT offer_id FK
        INTEGER version_number
        TEXT snapshot_json
    }
    operator_submissions {
        TEXT id PK
        TEXT reference_code UK
        TEXT submission_type
        TEXT operating_status
        TEXT target_listing_id
        TEXT status
        TEXT result_entity_type
        TEXT result_entity_id
    }
    media_assets {
        TEXT id PK
        TEXT filename
        TEXT url
        TEXT mime_type
        INTEGER size_bytes
        TEXT alt_text
    }
    audit_logs {
        TEXT id PK
        TEXT actor_id
        TEXT actor_role
        TEXT action
        TEXT entity_type
        TEXT entity_id
        TEXT created_at
    }
    contact_inquiries {
        TEXT id PK
        TEXT name
        TEXT email
        TEXT topic
        TEXT message
    }
    newsletter_subscriptions {
        TEXT id PK
        TEXT email UK
        TEXT first_name
    }
    site_config {
        TEXT key PK
        TEXT value_json
        TEXT updated_by
    }
```

*(Note: `author_id`, `updated_by`, `uploaded_by`, `actor_id`, `reviewed_by`, and `target_listing_id` are stored as `TEXT` without SQLite `FOREIGN KEY` constraints so `'system-seed'` and `'system-scheduler'` pseudo-actors work cleanly. On Azure SQL / PostgreSQL, introduce proper nullable FKs or a dedicated system service principal row.)*

---

## 3. Complete Table-by-Table Schema & Verified Live Row Counts

Verified directly against `/data/cms.db` and `server/db.ts`:

### 3.1 `users` (Live rows: `0` until bootstrap or env seed)
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `TEXT` | `PRIMARY KEY` | `usr-<uuid>` |
| `email` | `TEXT` | `NOT NULL UNIQUE` | Lowercased email |
| `name` | `TEXT` | `NOT NULL` | Display name |
| `role` | `TEXT` | `NOT NULL CHECK (role IN ('administrator','editor','reviewer','author'))` | RBAC role |
| `password_hash` | `TEXT` | `NOT NULL` | 64-byte `scrypt` hex digest |
| `password_salt` | `TEXT` | `NOT NULL` | 16-byte random hex salt |
| `created_at` | `TEXT` | `NOT NULL DEFAULT (datetime('now'))` | ISO-8601 UTC |

### 3.2 `sessions` (Live rows: `0`)
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `token_hash` | `TEXT` | `PRIMARY KEY` | SHA-256 hex digest of 32-byte Bearer token |
| `user_id` | `TEXT` | `NOT NULL REFERENCES users(id) ON DELETE CASCADE` | Owning user |
| `expires_at` | `TEXT` | `NOT NULL` | `created_at + 8 hours` (`SESSION_TTL_HOURS = 8`) |
| `created_at` | `TEXT` | `NOT NULL DEFAULT (datetime('now'))` | ISO-8601 UTC |

### 3.3 `content_items` (Live rows: `70` — `68 published`, `1 draft`, `1 in_review`; types: `65 article`, `4 destination`, `1 campaign`)
| Column | Type | Constraints / Defaults |
| --- | --- | --- |
| `id` | `TEXT` | `PRIMARY KEY` (`cnt-<uuid>` or seed ID) |
| `slug` | `TEXT` | `NOT NULL UNIQUE` |
| `title` | `TEXT` | `NOT NULL` |
| `content_type` | `TEXT` | `NOT NULL CHECK (content_type IN ('destination','article','experience','campaign','page'))` |
| `region`, `category`, `excerpt`, `body_html`, `hero_image_url`, `hero_image_alt`, `seo_title`, `seo_description` | `TEXT` | `NOT NULL DEFAULT ''` |
| `sections_json` | `TEXT` | `NOT NULL DEFAULT '[]'` (JSON array of `PageSection`) |
| `status` | `TEXT` | `NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','in_review','approved','scheduled','published','archived'))` |
| `review_note`, `scheduled_publish_at`, `published_at` | `TEXT` | Nullable |
| `author_id`, `updated_by` | `TEXT` | `NOT NULL` |
| `author_name`, `updated_by_name` | `TEXT` | `NOT NULL DEFAULT 'Editorial Team'` |
| `created_at`, `updated_at` | `TEXT` | `NOT NULL DEFAULT (datetime('now'))` |
- **Indexes:** `idx_content_status(status)`, `idx_content_type(content_type)`, `idx_content_slug(slug)`.

### 3.4 `content_revisions` (Live rows: `11`)
- Columns: `id PK`, `content_id NOT NULL REFERENCES content_items(id) ON DELETE CASCADE`, `version_number INTEGER NOT NULL`, `title`, `slug`, `excerpt`, `body_html`, `hero_image_url`, `hero_image_alt`, `sections_json`, `seo_title`, `seo_description`, `status_at_save`, `change_summary`, `created_by`, `created_by_name`, `created_at`.
- **Index:** `idx_revisions_content(content_id, version_number DESC)`.
- **Integrity Note:** Missing `UNIQUE(content_id, version_number)` constraint in SQLite (present in Supabase schema).

### 3.5 `business_listings` (Live rows: `110` — `108 published`, `1 draft`, `1 in_review`)
- Category distribution: `accommodations` (13), `outdoor-adventure` (13), and 12 each for `attractions`, `camping`, `food-and-entertainment`, `golf`, `shopping`, `spas-and-wellness`, `tours-and-sightseeing`.
- Columns: `id PK`, `slug NOT NULL UNIQUE`, `name NOT NULL`, `listing_type CHECK (9 categories)`, `subcategories_json DEFAULT '[]'`, `travel_zone CHECK (4 zones)`, `community`, `short_description`, `full_description_html`, `primary_image_url`, `primary_image_alt`, `gallery_json DEFAULT '[]'`, `address`, `postal_code`, `latitude REAL`, `longitude REAL`, `phone`, `email`, `website_url`, `social_links_json DEFAULT '{}'`, `seasonal_availability`, `opening_hours`, `amenities_json DEFAULT '[]'`, `activities_json DEFAULT '[]'`, `accessibility_info`, `seo_title`, `seo_description`, `status CHECK (6 statuses)`, `review_note`, `scheduled_publish_at`, `published_at`, `author_id`, `author_name`, `updated_by`, `updated_by_name`, `created_at`, `updated_at`.
- **Indexes:** `idx_listings_status_type(status, listing_type)`, `idx_listings_zone(travel_zone)`, `idx_listings_slug(slug)`.

### 3.6 `listing_revisions` (Live rows: `2`)
- Columns: `id PK`, `listing_id NOT NULL REFERENCES business_listings(id) ON DELETE CASCADE`, `version_number INTEGER NOT NULL`, `name`, `slug`, `snapshot_json NOT NULL`, `status_at_save`, `change_summary`, `created_by`, `created_by_name`, `created_at`.
- **Index:** `idx_listing_revisions(listing_id, version_number DESC)`.

### 3.7 `event_listings` (Live rows: `26` — `25 published`, `1 draft`)
- Columns: `id PK`, `slug NOT NULL UNIQUE`, `title NOT NULL`, `category DEFAULT 'Festival & Culture'`, `travel_zone CHECK (4 zones)`, `community`, `venue_name`, `address`, `start_date TEXT NOT NULL`, `end_date TEXT NOT NULL`, `start_time`, `end_time`, `recurrence_info`, `short_description`, `full_description_html`, `primary_image_url`, `primary_image_alt`, `external_event_url`, `ticket_url`, `organizer_name`, `related_listing_id TEXT REFERENCES business_listings(id) ON DELETE SET NULL`, `seo_title`, `seo_description`, `status CHECK (6 statuses)`, `review_note`, `scheduled_publish_at`, `published_at`, `author_id`, `author_name`, `updated_by`, `updated_by_name`, `created_at`, `updated_at`.
- **Indexes:** `idx_events_status_dates(status, start_date, end_date)`, `idx_events_slug(slug)`.

### 3.8 `event_revisions` (Live rows: `26`)
- Same pattern as `listing_revisions` referencing `event_listings(id) ON DELETE CASCADE` (`title`, `slug`, `snapshot_json`).
- **Index:** `idx_event_revisions(event_id, version_number DESC)`.

### 3.9 `travel_offers` (Live rows: `40` — `39 published`, `1 in_review`)
- Columns: `id PK`, `slug NOT NULL UNIQUE`, `title NOT NULL`, `offer_category DEFAULT 'Stay & Explore'`, `travel_zone CHECK (4 zones)`, `short_description`, `full_description_html`, `eligibility`, `price_or_savings`, `valid_from TEXT NOT NULL`, `valid_until TEXT NOT NULL`, `promo_image_url`, `promo_image_alt`, `booking_url`, `operator_listing_id TEXT REFERENCES business_listings(id) ON DELETE SET NULL`, `operator_name`, `seo_title`, `seo_description`, `status CHECK (6 statuses)`, `review_note`, `scheduled_publish_at`, `published_at`, `author_id`, `author_name`, `updated_by`, `updated_by_name`, `created_at`, `updated_at`.
- **Indexes:** `idx_offers_status_valid(status, valid_until)`, `idx_offers_slug(slug)`.

### 3.10 `offer_revisions` (Live rows: `40`)
- Same pattern as `listing_revisions` referencing `travel_offers(id) ON DELETE CASCADE`.
- **Index:** `idx_offer_revisions(offer_id, version_number DESC)`.

### 3.11 `operator_submissions` (Live rows: `3`, all `pending_review`)
- Columns: `id PK`, `reference_code TEXT NOT NULL UNIQUE`, `submission_type NOT NULL` (`new_listing | update_listing | deactivate_listing | travel_offer`), `operating_status DEFAULT 'active'`, `source_channel DEFAULT 'external_portal'`, `target_listing_id`, `target_listing_name`, `business_name NOT NULL`, `contact_name NOT NULL`, `contact_email NOT NULL`, `contact_phone`, `website_url`, `travel_zone`, `community`, `address`, `listing_type`, `offer_title`, `offer_category`, `price_or_savings`, `valid_from`, `valid_until`, `short_description`, `full_details`, `eligibility`, `uploaded_images_json DEFAULT '[]'`, `status DEFAULT 'pending_review'`, `review_note`, `reviewed_by`, `reviewed_by_name`, `reviewed_at`, `result_entity_type`, `result_entity_id`, `created_at`, `updated_at`.
- **Index:** `idx_submissions_status(status, created_at DESC)`.
- **Integrity Note:** Missing `CHECK` constraints on `submission_type`, `operating_status`, `source_channel`, and `status` in SQLite (validated only in Express route handlers).

### 3.12 `media_assets` (Live rows: `22` official seed assets)
- Columns: `id PK`, `filename NOT NULL`, `original_name NOT NULL`, `url NOT NULL`, `mime_type NOT NULL`, `size_bytes INTEGER NOT NULL`, `alt_text DEFAULT ''`, `caption DEFAULT ''`, `category DEFAULT 'General'`, `uploaded_by NOT NULL`, `uploaded_by_name NOT NULL`, `created_at`.

### 3.13 `audit_logs` (Live rows: `0` on fresh seed)
- Columns: `id PK`, `actor_id` (nullable), `actor_name NOT NULL`, `actor_role NOT NULL`, `action NOT NULL`, `entity_type NOT NULL`, `entity_id NOT NULL`, `details DEFAULT ''`, `created_at`.
- **Index:** `idx_audit_created(created_at DESC)`.

### 3.14 `contact_inquiries` (`0` rows), `newsletter_subscriptions` (`0` rows), `site_config` (`1` row: `key='public_site'`)
- `contact_inquiries`: `id PK`, `name`, `email`, `topic`, `message`, `created_at`.
- `newsletter_subscriptions`: `id PK`, `email NOT NULL UNIQUE`, `first_name`, `created_at`.
- `site_config`: `key PK`, `value_json NOT NULL`, `updated_by`, `updated_by_name`, `updated_at`.

---

## 4. Seeding, Transactions, Concurrency & Data Integrity Risks

1. **Startup Destructive Re-Seed Behavior (`server/db.ts:816, 881, 936`)**:
   - On every server boot, `seedInitialRecords()` executes `DELETE FROM business_listings WHERE author_id = 'system-seed' AND status = 'published'` (and similar for `event_listings` and `travel_offers` where `author_id = 'system-seed'`) and re-inserts from TypeScript seed files.
   - **Risk:** If a CMS user edits a seeded listing (without changing `author_id`), a server restart will **DELETE** their edited listing because `business_listings` check only filters `author_id = 'system-seed'`, NOT `updated_by = 'system-seed'` (unlike `travel_offers` at line 936 which checks both!). **Never run destructive seeding on application startup in Azure** — move to explicit one-time migration/seed CLI commands.
2. **Missing Transactions on Multi-Table Writes**:
   - `POST /api/admin/submissions/:id/review` mutates `business_listings` + `listing_revisions` + multiple `travel_offers` + `offer_revisions` + `operator_submissions` + `audit_logs` **outside a `db.transaction()` block** (`server.ts:3208-3501`). Wrap in a single ACID transaction on Azure SQL / PostgreSQL.
   - `create*RevisionSnapshot()` computes `MAX(version_number) + 1` in a separate query before `INSERT` without a `UNIQUE(entity_id, version_number)` constraint, creating a race condition under concurrent edits on multi-instance cloud deployments.
3. **Full-Table `LIKE '%...%'` Scans**:
   - Public search (`/api/public/search`), stories, listings, events, and offers use `LOWER(col) LIKE '%term%'` across text and JSON columns, bypassing B-tree indexes. On Azure, migrate search to **Azure AI Search** or SQL Server Full-Text / PostgreSQL `tsvector` + GIN indexes.
4. **Comparison with `/supabase/migrations/001_initial_schema.sql`**:
   - The reference PostgreSQL migration in `/supabase/` is **NOT wired into runtime** and is **incomplete** compared to SQLite: it defines 9 tables (`cms_profiles`, `content_items`, `content_revisions`, `business_listings`, `listing_revisions`, `event_listings`, `travel_offers`, `media_assets`, `audit_logs`) and omits `offer_revisions`, `event_revisions`, `operator_submissions`, `contact_inquiries`, `newsletter_subscriptions`, and `site_config`.
5. **Non-Database Storage Locations**:
   - Local filesystem: `./uploads/` (uploaded operator & CMS images).
   - Browser `localStorage`: `ts_theme_preference` (light/dark), `ts_static_demo_submissions_v1` (static GitHub Pages demo mode only).
   - Server RAM: `rateBuckets` Map (`server.ts:80`).
   - Browser RAM: CMS Bearer token (`AuthContext.tsx`).
