# API Reference — Tourism Saskatchewan Express Backend

> **Basis of Evidence:** Exhaustive extraction of all **53 HTTP endpoints** (plus 2 static asset handlers and 1 API 404 fallback) from `/server.ts` (lines 409–3827). All sample payloads below are **100% fictional**.

---

## 1. API Conventions & Middleware Pipeline

- **Base URL:** Same-origin `/api/*` (Express 4 on port `3000`; `express.json({ limit: '2mb' })`).
- **Authentication:** `Authorization: Bearer <64-hex-token>` (validated by `requireAuth` in `server/auth.ts:77-114` against `sessions` SHA-256 hashes; 8-hour TTL).
- **Error Envelope:** Consistent `{ "error": "<human-readable message>" }` on `400`, `401`, `403`, `404`, `409`, `429`, `500`.
- **Rate Limiting:** In-memory sliding window `createRateLimiter(maxRequests, windowMs)` keyed by `${req.path}:${req.ip}` (`trust proxy = 1`). Returns `429`.
- **Response Headers:** `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`. Preview endpoints add `Cache-Control: no-store`.
- **Startup & Shutdown:** `initDatabase()` + `syncEnvBootstrapAdmin()` + `setInterval(runScheduledPublisher, 15_000)` execute at module load before `app.listen(3000, '0.0.0.0')`. **No `SIGTERM`/`SIGINT` graceful shutdown handler is currently implemented.**

---

## 2. Static, Media & SEO Endpoints (Non-`/api`)

| Method | Path | Auth | Behavior |
| --- | --- | --- | --- |
| `GET` | `/uploads/:filename` | Public | Path-confined delivery (`path.basename` + `/^[a-zA-Z0-9._-]+$/`), `Cache-Control: public, max-age=86400`. `400` invalid name, `404` missing |
| `GET` | `/official-media/*` | Public | `express.static('public/official-media', { maxAge: '1d', fallthrough: false })` |
| `GET` | `/robots.txt` | Public | Dynamic plain text disallowing `/admin`, `/preview`, `/api/admin` + `Sitemap: <origin>/sitemap.xml` |
| `GET` | `/sitemap.xml` | Public | Dynamic XML sitemap combining 68 static public routes + published `content_items` + published `business_listings` + upcoming published `event_listings` + active non-expired `travel_offers` |

---

## 3. Public Website API (`/api/public/*`) — 15 Endpoints

All read endpoints return **strictly published** records (and non-expired records for offers/upcoming events) using public mappers that omit internal CMS `reviewNote`, `authorId`, and `scheduledPublishAt`.

| Method | Path | Rate Limit | Query / Body Parameters | Response Shape & Status |
| --- | --- | --- | --- | --- |
| `GET` | `/api/public/site-config` | None | — | `200 { config: SiteConfigPayload }` |
| `GET` | `/api/public/pages` | None | `?type=destination\|article\|experience\|campaign\|page&region=` | `200 { items: PublicContentItem[] }` |
| `GET` | `/api/public/pages/:slug` | None | `:slug` sanitized | `200 { item: PublicContentItem }` / `404` |
| `GET` | `/api/public/stories` | None | `?q=&zone=&tag=&sort=newest\|oldest\|title_asc&page=1&pageSize=12` (max 48) | `200 { items, total, page, pageSize, totalPages, facets: { zones, tags } }` |
| `GET` | `/api/public/listings` | None | `?category=&zone=&community=&tag=&q=&sort=name_asc\|name_desc\|updated_desc&page=1&pageSize=12` (max 250) | `200 { items, total, page, pageSize, totalPages, facets: { tags, amenities, communities } }` |
| `GET` | `/api/public/listings/:slug` | None | `:slug` sanitized | `200 { item, relatedEvents, relatedOffers }` (active only) / `404` |
| `GET` | `/api/public/events` | None | `?zone=&category=&q=&includePast=true\|false&sort=date_asc\|date_desc\|title_asc&page=1&pageSize=12` (max 250) | `200 { items, total, page, pageSize, totalPages, facets: { categories } }` |
| `GET` | `/api/public/events/:slug` | None | `:slug` sanitized | `200 { item, isExpired: boolean, relatedListing }` / `404` |
| `GET` | `/api/public/offers` | None | `?zone=&category=&q=&sort=expiring_soon\|title_asc\|newest&page=1&pageSize=12` (max 250) | `200 { items, total, page, pageSize, totalPages, facets: { categories } }` (strictly `valid_until >= today`) |
| `GET` | `/api/public/offers/:slug` | None | `:slug` sanitized | `200 { item, operatorListing }` / `404` (404 if expired!) |
| `GET` | `/api/public/search` | None | `?q=&kind=all\|page\|article\|destination\|listing\|event\|offer&zone=&sort=relevance\|title_asc\|title_desc&page=1&pageSize=12` | `200 { query, items: UnifiedHit[], total, page, pageSize, totalPages }` |
| `GET` | `/api/public/listings-directory-index` | None | — | `200 { items: DirectoryListingIndexItem[] }` (lightweight index for operator portal dropdown) |
| `POST` | `/api/public/contact` | 10 / 60s | `{ name (min 2), email (valid), topic?, message (min 10) }` | `201 { id, message }` / `400` / `429` |
| `POST` | `/api/public/newsletter` | 10 / 60s | `{ email (valid), firstName? }` | `201 { message }` (idempotent `INSERT OR IGNORE`) / `400` / `429` |
| `POST` | `/api/public/operator-submissions/upload` | 20 / 60s | `multipart/form-data` field `file` (JPEG/PNG/WebP, max 5 MB, magic-byte verified) | `201 { url, originalName, mimeType, sizeBytes }` / `400` / `429` |
| `POST` | `/api/public/operator-submissions` | 15 / 60s | `{ submissionType, operatingStatus, targetListingId?, businessName (min 2), contactName (min 2), contactEmail (valid), ..., uploadedImages[] (max 6) }` | `201 { item: OperatorSubmission }` / `400` / `429` |

#### Fictional Public Request/Response Example (`POST /api/public/operator-submissions`)
```json
// Request
{
  "submissionType": "travel_offer",
  "operatingStatus": "active",
  "targetListingId": "lst-example-001",
  "businessName": "Northern Pines Lodge (Example)",
  "contactName": "Alex Taylor",
  "contactEmail": "alex.taylor@example.ca",
  "contactPhone": "306-555-0199",
  "websiteUrl": "https://example.ca/offers/winter-escape",
  "travelZone": "northern-lights-and-waterways",
  "community": "La Ronge",
  "offerTitle": "Winter Aurora 2-Night Package",
  "offerCategory": "Stay & Explore",
  "priceOrSavings": "Save 20% on 2+ nights",
  "validFrom": "2027-01-10",
  "validUntil": "2027-03-31",
  "shortDescription": "Includes lakeside cabin stay and guided snowshoe excursion.",
  "uploadedImages": [
    { "url": "/uploads/00000000-0000-0000-0000-000000000001.jpg", "altText": "Cabin under aurora", "originalName": "aurora.jpg" }
  ]
}
// Response (201 Created)
{
  "item": {
    "id": "sub-11111111-2222-3333-4444-555555555555",
    "referenceCode": "TS-SUB-2027-4821",
    "status": "pending_review",
    "sourceChannel": "external_portal",
    "businessName": "Northern Pines Lodge (Example)"
  }
}
```

---

## 4. Authentication API (`/api/auth/*`) — 5 Endpoints

| Method | Path | Auth / Rate Limit | Request Body | Response & Codes |
| --- | --- | --- | --- | --- |
| `GET` | `/api/auth/status` | Public | — | `200 { initialized: boolean, envConfigured: boolean, roleCapabilities }` |
| `POST` | `/api/auth/bootstrap` | Public (0 users only) / 10 per 60s | `{ name (min 2), email (valid), password (min 10) }` | `201 { token, expiresAt, user }` / `400` / `403` (already initialized) |
| `POST` | `/api/auth/login` | Public / 20 per 60s | `{ email, password }` | `200 { token, expiresAt, user }` / `400` / `401` (logs `auth.login_failed`) |
| `POST` | `/api/auth/logout` | `requireAuth` | — | `200 { ok: true }` (revokes session hash & audits `auth.logout`) |
| `GET` | `/api/auth/me` | `requireAuth` | — | `200 { user, roleCapabilities }` / `401` |

---

## 5. Protected CMS Administration API (`/api/admin/*`) — 33 Endpoints

Every endpoint below requires `requireAuth` (`401` if missing/expired Bearer token). Role restrictions return `403` and append an `auth.forbidden` audit entry.

### 5.1 Dashboard & Site Configuration (3 Endpoints)
| Method | Path | Allowed Roles | Description |
| --- | --- | --- | --- |
| `GET` | `/api/admin/dashboard` | Any authenticated | Returns KPI counts across all 4 entities, `listingsIncomplete`, `mediaCount`, `recentChanges` (10), `recentAudit` (10) |
| `GET` | `/api/admin/site-config` | Any authenticated | Returns current `SiteConfigPayload` |
| `PUT` | `/api/admin/site-config` | `administrator`, `editor` | Validates/sanitizes homepage banners, newsletter, treaty acknowledgement, and up to 12 `footerHelpfulLinks`; saves live & audits `site_config.updated` |

### 5.2 Pages & Stories (8 Endpoints)
| Method | Path | Allowed Roles | Key Validation / Notes |
| --- | --- | --- | --- |
| `GET` | `/api/admin/pages` | Any authenticated | `?status=&type=&q=` |
| `GET` | `/api/admin/pages/:id` | Any authenticated | `404` if missing |
| `GET` | `/api/admin/pages/:id/preview` | Any authenticated | Sets `Cache-Control: no-store` |
| `POST` | `/api/admin/pages` | `administrator`, `editor`, `author` | `title >= 3`, unique `slug` (`409`), sanitizes `bodyHtml` & `sections`; creates v1 revision |
| `PUT` | `/api/admin/pages/:id` | `administrator`, `editor`, `author` (own draft) | Creates incremented revision snapshot; returns `{ item, versionNumber }` |
| `POST` | `/api/admin/pages/:id/duplicate` | `administrator`, `editor` | Clones record as `draft` with `-copy-<hex>` slug (`201`) |
| `POST` | `/api/admin/pages/:id/workflow` | Role per action (`computeWorkflowTransition`) | Body `{ action, note?, scheduledPublishAt? }`; strict `approved -> published` |
| `GET` | `/api/admin/pages/:id/revisions` | Any authenticated | Returns descending `content_revisions` |
| `POST` | `/api/admin/pages/:id/restore/:revId` | `administrator`, `editor` | Restores title/excerpt/body/hero/sections/SEO and saves a new version |

### 5.3 Business & Operator Listings (8 Endpoints)
| Method | Path | Allowed Roles | Key Validation / Notes |
| --- | --- | --- | --- |
| `GET` | `/api/admin/listings` | Any authenticated | `?status=&type=&zone=&incomplete=true&q=` |
| `GET` | `/api/admin/listings/:id` | Any authenticated | `404` if missing |
| `GET` | `/api/admin/listings/:id/preview` | Any authenticated | Sets `Cache-Control: no-store` |
| `POST` | `/api/admin/listings` | `administrator`, `editor`, `author` | Requires `name >= 3`, unique `slug`, valid `listingType` (9) & `travelZone` (4); creates v1 revision |
| `PUT` | `/api/admin/listings/:id` | `administrator`, `editor`, `author` (own draft) | Creates new revision snapshot; returns `{ item, versionNumber }` |
| `POST` | `/api/admin/listings/:id/workflow` | Role per action | Strict `approved -> published` |
| `GET` | `/api/admin/listings/:id/revisions` | Any authenticated | Returns descending `listing_revisions` |
| `POST` | `/api/admin/listings/:id/restore/:revId` | `administrator`, `editor` | Restores partial snapshot (14 fields — see gap in `CMS-FUNCTIONAL-SPECIFICATION.md`) |

### 5.4 Events Management (8 Endpoints)
| Method | Path | Allowed Roles | Key Validation / Notes |
| --- | --- | --- | --- |
| `GET` | `/api/admin/events` | Any authenticated | `?status=&zone=&q=` |
| `GET` | `/api/admin/events/:id` | Any authenticated | `404` if missing |
| `POST` | `/api/admin/events` | `administrator`, `editor`, `author` | Requires `startDate`/`endDate` (`YYYY-MM-DD`, `endDate >= startDate`), valid `travelZone`, unique `slug`; creates v1 revision |
| `PUT` | `/api/admin/events/:id` | `administrator`, `editor`, `author` (own draft) | Creates new revision snapshot |
| `POST` | `/api/admin/events/:id/workflow` | Role per action | `allowAdminDirectPublish: true`; blocks publish/schedule if `endDate < today`; creates revision snapshot |
| `GET` | `/api/admin/events/:id/revisions` | Any authenticated | Returns descending `event_revisions` |
| `POST` | `/api/admin/events/:id/revisions/:revId/restore` | `administrator`, `editor` | Restores snapshot & writes new revision |
| `DELETE` | `/api/admin/events/:id` | `administrator`, `editor` | Permanent delete (`ON DELETE CASCADE` deletes revisions) |

### 5.5 Travel Offers Management (8 Endpoints)
| Method | Path | Allowed Roles | Key Validation / Notes |
| --- | --- | --- | --- |
| `GET` | `/api/admin/offers` | Any authenticated | `?status=&zone=&q=` |
| `GET` | `/api/admin/offers/:id` | Any authenticated | `404` if missing |
| `POST` | `/api/admin/offers` | `administrator`, `editor`, `author` | Requires `validFrom`/`validUntil` (`YYYY-MM-DD`, `until >= from`), valid `travelZone`, unique `slug`; creates v1 revision |
| `PUT` | `/api/admin/offers/:id` | `administrator`, `editor`, `author` (own draft) | Creates new revision snapshot |
| `POST` | `/api/admin/offers/:id/workflow` | Role per action | `allowAdminDirectPublish: true`; **blocks publish/schedule if `validUntil < today`**; creates revision snapshot |
| `GET` | `/api/admin/offers/:id/revisions` | Any authenticated | Returns descending `offer_revisions` |
| `POST` | `/api/admin/offers/:id/revisions/:revId/restore` | `administrator`, `editor` | Restores snapshot (preserving slug if conflict) & writes new revision |
| `DELETE` | `/api/admin/offers/:id` | `administrator`, `editor` | Permanent delete (`ON DELETE CASCADE` deletes revisions) |

### 5.6 Operator Submissions Queue (4 Endpoints)
| Method | Path | Allowed Roles | Key Validation / Notes |
| --- | --- | --- | --- |
| `GET` | `/api/admin/submissions` | Any authenticated | `?status=&submissionType=&operatingStatus=&q=`; pending_review sorted first |
| `POST` | `/api/admin/submissions` | `administrator`, `editor`, `author` | Staff-entered submission (`source_channel = 'cms_intake'`) |
| `POST` | `/api/admin/submissions/:id/review` | `administrator`, `editor` | Body `{ decision: 'approve_publish' \| 'approve_draft' \| 'reject', reviewNote? }`; creates/updates/archives listing or creates offer + cascades linked offers on deactivation |
| `DELETE` | `/api/admin/submissions/:id` | `administrator`, `editor` | Permanent delete |

### 5.7 Media Library, Audit Trail & Users (8 Endpoints)
| Method | Path | Allowed Roles | Key Validation / Notes |
| --- | --- | --- | --- |
| `GET` | `/api/admin/media` | Any authenticated | `?q=&category=` |
| `POST` | `/api/admin/media/upload` | `administrator`, `editor`, `author` | `multipart/form-data`: `file` (JPEG/PNG/WebP <= 5 MB, magic bytes checked), `altText` (`>= 4` chars required), `caption?`, `category?` |
| `PUT` | `/api/admin/media/:id` | `administrator`, `editor` | Updates `altText` (`>= 4` chars), `caption`, `category` |
| `DELETE` | `/api/admin/media/:id` | `administrator`, `editor` | Deletes DB row and unlinks local `/uploads/<file>` if uploaded |
| `GET` | `/api/admin/audit` | Any authenticated *(gap: restrict on Azure)* | `?action=<prefix>`; returns max 120 newest entries |
| `GET` | `/api/admin/users` | `administrator` | Returns user list (never exposes `password_hash`/`password_salt`) + `roleCapabilities` |
| `POST` | `/api/admin/users` | `administrator` | Requires valid email, role, password `>= 10` chars; `409` on duplicate email |
| `POST` | `/api/admin/users/seed-sandbox` | `administrator` | Body `{ password (>= 10 chars) }`; provisions 3 demo role accounts (`author@`, `editor@`, `reviewer@demo.tourismsask.local`) |
