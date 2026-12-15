# Security, Operations, Media, Jobs, SEO & Performance Audit

> **Basis of Evidence:** Source-code security and operational audit across `/server.ts`, `/server/auth.ts`, `/server/db.ts`, `/server/sanitize.ts`, `/src/context/AuthContext.tsx`, `/src/lib/sanitizeClientHtml.ts`, `/src/lib/reportExport.ts`, `/src/components/public/SeoHead.tsx`, `/index.html`, and live dependency scan (`bun audit`).

---

## 1. Source-Based Security Review (Severity, Evidence, Impact & Remediation)

### 1.1 Existing Security Controls Verified in Code
- **Password Hashing (`server/auth.ts:13-24`)**: Per-user 16-byte random salt + `crypto.scryptSync(password, salt, 64)` compared with `crypto.timingSafeEqual`. Minimum password length `10` characters enforced server-side.
- **Session Storage (`server/auth.ts:58-75`, `src/context/AuthContext.tsx`)**: 32-byte CSPRNG tokens stored hashed (`SHA-256`) in SQLite `sessions` with 8-hour TTL; client holds Bearer token in React memory only (never `localStorage`/`sessionStorage`).
- **No Hardcoded Admin Passwords**: Zero default credentials in source; first-run bootstrap (`POST /api/auth/bootstrap`) uses a SQLite transaction to block race initialization.
- **Parameterized SQL**: All user-supplied filters and writes use `?` bound parameters in `better-sqlite3`.
- **HTML & URL Sanitization (`server/sanitize.ts`, `src/lib/sanitizeClientHtml.ts`)**: Dual server + client allowlist sanitization stripping `<script>`, event handlers, `javascript:`/`data:` URLs, and forcing `rel="noopener noreferrer"` on `_blank` links.
- **Upload Magic-Byte Verification (`server.ts:96-149`)**: Restricts uploads to JPEG/PNG/WebP `<= 5 MB`, verifies file header signatures (`FFD8FF`, PNG 8-byte signature, `RIFF...WEBP`), renames files to `<uuid>.<ext>`, and confines downloads with `path.basename` + regex check.
- **CSV Formula-Injection Defense (`src/lib/reportExport.ts:43-50`)**: Prefixes cells starting with `=`, `+`, `-`, `@`, `\t`, `\r` with a single quote `'`.
- **Dependency Vulnerabilities**: `bun audit` (executed during this audit) reported **0 vulnerabilities** across 309 audited packages.

### 1.2 Verified Security & Operational Findings to Remediate on Azure

| ID | Severity | Area | Evidence (File & Line) | Risk / Impact | Required Remediation on Azure |
| --- | :---: | --- | --- | --- | --- |
| **SEC-01** | **High** | RBAC Bypass on Submission Review | `server.ts:3152, 3189` (`POST /api/admin/submissions/:id/review`) | `editor` role is permitted to pass `decision: "approve_publish"`, publishing operator listings and travel offers directly to the live public site—bypassing the Administrator-only publishing control enforced on `/workflow`. | Restrict `approve_publish` strictly to `administrator` (allow `editor` and `reviewer` only `approve_draft` / `reject`). |
| **SEC-02** | **High** | Unauthenticated Disk Upload Abuse & Orphan Files | `server.ts:1226-1246` (`POST /api/public/operator-submissions/upload`) | Anonymous users can upload up to 20 × 5 MB = 100 MB/min/IP directly to disk `/uploads/` without submitting a form, with no CAPTCHA, no virus/malware scan, no EXIF stripping, and no orphan cleanup job. | Route public uploads to a quarantine Azure Blob Storage container via short-lived SAS URL, scan with **Microsoft Defender for Storage**, strip EXIF/re-encode via Azure Function, enforce CAPTCHA/Azure Front Door WAF, and expire unlinked blobs via lifecycle policy (24–72h). |
| **SEC-03** | **High** | Missing Security Headers (CSP, HSTS, Clickjacking) | `server.ts:399-404` | Server omits `Content-Security-Policy`, `Strict-Transport-Security`, and `X-Frame-Options` / `frame-ancestors`. | Add `helmet` + strict CSP (allowing Typekit/Google Fonts/YouTube/CrowdRiff as needed), HSTS (`max-age=31536000; includeSubDomains`), and `frame-ancestors 'none'` (or configure at Azure Front Door). |
| **SEC-04** | **Medium** | Audit Log Accessible to `author` Role | `server.ts:3657` (`GET /api/admin/audit`) | Any authenticated user (including `author`) can query `auth.login_failed`, `auth.forbidden`, and user management events. | Restrict `GET /api/admin/audit` to `administrator` (and optionally `reviewer`/`editor` for editorial events only). |
| **SEC-05** | **Medium** | In-Memory Rate Limiter & Unbounded Memory Growth | `server.ts:80-94` (`rateBuckets` Map) | Fails to coordinate across multiple Azure instances, resets on container restart, and never prunes stale IP keys from RAM (slow memory leak under DDoS). | Replace with **Azure Front Door WAF rate-limiting rules** + Redis-backed rate limiting (`rate-limit-redis` / ASP.NET Core Redis rate limiter). |
| **SEC-06** | **Medium** | Destructive Startup Re-Seeding Overwrites Edited Seed Listings | `server/db.ts:816, 881` | On restart, `DELETE FROM business_listings WHERE author_id = 'system-seed' AND status = 'published'` deletes seeded listings even if a CMS staff member edited them (since `author_id` remains `'system-seed'`). | Remove startup seeding completely in Azure; run seeding only as an explicit, one-time migration CLI job. |
| **SEC-07** | **Medium** | Env Bootstrap Overwrites Admin Password Every Boot | `server/auth.ts:30-51` (`syncEnvBootstrapAdmin`) | If `CMS_ADMIN_EMAIL`/`CMS_ADMIN_PASSWORD` remain set in environment variables, every server restart silently resets that administrator's password. | Replace custom password auth with **Microsoft Entra ID (OIDC/MSAL)**; if local auth is retained temporarily, only create admin when user table is empty. |
| **SEC-08** | **Medium** | Custom Auth Lacks MFA, Account Lockout, Password Reset & User Deactivation | `server/auth.ts`, `server.ts:3670-3757` | No MFA, no per-account lockout, no email password reset, no way to edit roles or disable/delete a compromised CMS user account. | Adopt **Microsoft Entra ID** (native MFA, Conditional Access, App Roles, centralized deprovisioning). |
| **SEC-09** | **Medium** | Non-Transactional Multi-Entity Writes & Revision Version Race | `server.ts:3208-3501`, `server/db.ts:1570-1763` | Operator submission approval updates listings + offers + revisions + submissions + audit without an ACID transaction; `MAX(version_number)+1` lacks `UNIQUE(entity_id, version_number)`. | Wrap all multi-table operations in DB transactions and add `UNIQUE(entity_id, version_number)` constraints with retry/optimistic concurrency. |
| **SEC-10** | **Low** | Hardcoded Port `3000` & Missing Graceful Shutdown | `server.ts:70, 3841` | `const PORT = 3000` ignores `process.env.PORT` (breaks Azure App Service dynamic port binding); no `SIGTERM`/`SIGINT` listener to drain requests and close DB pool. | Use `Number(process.env.PORT) || 3000`, add `/healthz` & `/readyz` probes, and implement clean `SIGTERM` shutdown. |
| **SEC-11** | **Low** | Non-CSPRNG Reference Code Collision Risk | `server.ts:1292, 3096` | `TS-SUB-YYYY-NNNN` uses `Math.random()` over only 9,000 values with a `UNIQUE` DB constraint and no retry loop. | Use `crypto.randomBytes(4).toString('hex').toUpperCase()` or a DB sequence (`TS-SUB-2027-000001`). |
| **SEC-12** | **Low** | Revision Restore Partial Field Coverage & `'all'` Bug | `server.ts:2219-2246, 2576` | Listing restore drops 11 fields (gallery, GPS, amenities, etc.); event restore falls back to `'all'` which violates `CHECK (travel_zone IN (...))`. | Restore complete entity snapshot fields and validate fallback against `existing.travel_zone`. |
| **SEC-13** | **Low** | Unauthenticated `GET /api/auth/status` Exposes `envConfigured` | `server.ts:1367-1373` | Leaks whether environment bootstrap credentials are present. | Omit `envConfigured` in production responses (or remove endpoint entirely when using Entra ID). |

---

## 2. Background Jobs, Schedulers & Async Operations

| Job | Implementation | Trigger | Behavior & Azure Migration Target |
| --- | --- | --- | --- |
| **Scheduled Content Publisher** | `runScheduledPublisher()` (`server.ts:214-252`) | `setInterval(..., 15_000)` + called synchronously on startup and before every public/admin read & `/sitemap.xml` | Promotes `status='scheduled'` rows where `scheduled_publish_at <= now` to `published` across `content_items`, `business_listings`, `event_listings` (only if `end_date >= today`), and `travel_offers` (only if `valid_until >= today`), writing `system-scheduler` audit logs. **Azure Target:** Extract to a **Timer-Triggered Azure Function** (every 1 minute) or **Azure Container Apps Job** using transactional locking (`UPDATE ... OUTPUT` / `FOR UPDATE SKIP LOCKED`) so multiple API instances never double-publish or double-audit. |
| **Session Expiry Cleanup** | Inline inside `createSession()` (`server/auth.ts:63`) | Only executes when a new user logs in | Deletes expired rows from `sessions`. **Azure Target:** Eliminated when moving to Entra ID / stateless JWT or Redis TTL sessions. |
| **Expired Offer / Event Visibility** | Query-time SQL predicates (`valid_until >= today`, `end_date >= today`) | Every public API & sitemap request | No batch archival job currently changes expired offers from `published` to `archived` in DB—they are filtered at query time. **Recommendation:** Add a nightly Azure Function job to auto-transition expired offers to `archived` (or flag them clearly) and optionally notify operators. |
| **Orphan Upload Cleanup** | **NOT IMPLEMENTED** | None | **Azure Target:** Azure Blob Storage Lifecycle Management policy deleting unlinked quarantine blobs after 72 hours. |
| **Email Notifications** | **NOT IMPLEMENTED** | None | Contact inquiries, newsletter signups, and operator submission confirmations are DB-only (no SMTP / SendGrid / Azure Communication Services). **Azure Target:** Integrate **Azure Communication Services (Email)** for confirmation & reviewer notification emails if required by Tourism Saskatchewan. |

---

## 3. Media, Files & External Integrations

### 3.1 Media & Upload Architecture
- **Bundled Official Media:** `1,111` files in `/public/official-media/` served at `/official-media/*` + `16` fallback JPEGs in `/src/assets/images/`.
- **Runtime Uploads:** Saved to `./uploads/<uuid>.<ext>` via `multer` (5 MB limit, JPEG/PNG/WebP only, magic-byte validated).
  - **CMS Uploads (`POST /api/admin/media/upload`)**: Creates a row in `media_assets` with required `alt_text` (`>= 4` chars); deleting the media record unlinks the disk file (`server.ts:3640-3643`).
  - **Public Operator Uploads (`POST /api/public/operator-submissions/upload`)**: Saves to `/uploads/` and returns URL, but creates **no** `media_assets` record—the URL is embedded into `operator_submissions.uploaded_images_json` and copied into `business_listings` or `travel_offers` upon approval.
- **No Image Processing:** Currently no thumbnail generation, WebP conversion, responsive `srcset`, or EXIF metadata stripping.

### 3.2 External Third-Party Services Referenced in Code
| External Host | Referenced In | Type | Status / Dependency |
| --- | --- | --- | --- |
| `use.typekit.net/qky2yvd.css` | `index.html:12` | External CSS Font | Adobe Fonts (`myriad-pro`). **Requires confirmation** of Tourism Saskatchewan license & domain allowlist for Azure. |
| `fonts.googleapis.com` / `fonts.gstatic.com` | `index.html:14-16` | External CSS Font | Google Fonts (`Plus Jakarta Sans`, `JetBrains Mono`). |
| `starling.crowdriff.com` | `src/components/public/CrowdRiffGallery.tsx` | Optional Embed | Only loads external script if a valid hex CrowdRiff ID is configured; safely falls back to local gallery otherwise. |
| `www.youtube.com` / `i.ytimg.com` | `VideosPage.tsx`, `CategoryGuidePage.tsx` | Video Embed / Thumbs | Public YouTube videos & thumbnails. |
| `maps.tourismsaskatchewan.com` | `SiteHeader.tsx`, `ContactPage.tsx`, `CategoryGuidePage.tsx` | Outbound Link | External interactive map portal. |
| `fishhunt.tourismsaskatchewan.com` | `src/config/site.ts`, `SiteFooter.tsx` | Outbound Link | Gated by `ViewerDiscretionModal`. |
| `parks.saskatchewan.ca`, `saskregionalparks.ca` | `CategoryGuidePage.tsx` | Outbound Links | Official provincial & regional parks portals. |
| `facebook.com`, `instagram.com`, `youtube.com` | `SiteFooter.tsx` | Outbound Social Links | Tourism Saskatchewan official social profiles. |

---

## 4. SEO, Accessibility & Performance Assessment

### 4.1 SEO
- **Implemented:** Dynamic `<title>`, `description`, `robots`, OpenGraph, Twitter tags, `<link rel="canonical">`, and Schema.org JSON-LD (`Organization` in `index.html`, plus `Article`, `LocalBusiness`, `Event`, `Offer` via `SeoHead.tsx`). Dynamic `/robots.txt` and `/sitemap.xml` (317 URLs verified in static build) strictly exclude `/admin`, `/preview`, drafts, and expired offers.
- **Gap (Client-Side Rendering):** Because this is a Vite React SPA, initial HTML returned by Express contains only `<div id="root"></div>` and homepage static meta tags until JavaScript executes `SeoHead`. Social media crawlers (Facebook, LinkedIn, X, Teams) do **not** execute JS and will see generic homepage OpenGraph tags on deep links (`/blog/:slug`, `/listings/:slug`). **Azure Recommendation:** Add lightweight server-side meta/OG tag injection in the Express/ASP.NET catch-all route for public slugs, or migrate public frontend to Next.js/SSR if rich social link previews are required.

### 4.2 Accessibility (WCAG 2.1 AA Baseline)
- **Implemented:** Skip-to-content link (`#main-content`), semantic landmarks (`header`, `nav`, `main`, `footer`, `aside`), `aria-label` / `aria-expanded` / `role="alert"` / `role="status"` / `role="toolbar"`, mandatory alt text (`>= 4` chars) on CMS media uploads, high-contrast `#00558C` / `#046A38` palettes, visible `2px solid #41B6E6` focus rings.
- **Gaps to Verify on Azure:** Keyboard focus-trap & Escape handling audit across all modals (`ViewerDiscretionModal`, `MediaPickerModal`, `TsaskDataTable` Print modal), automated axe-core / Lighthouse accessibility CI check (`NOT IMPLEMENTED` currently).

### 4.3 Performance
- **Observed Bottlenecks:**
  1. Large static data modules (`CategoryGuidePage.tsx` 132 KB, `OfficialLogos.tsx` 82 KB, `officialPagesData.ts` 70 KB) and `jspdf` are bundled without route-level `React.lazy()` code splitting (verify bundle chunks in Vite build).
  2. `GET /api/public/search` loads matching rows across 4 tables via unindexed `LIKE '%...%'` scans and sorts/paginates in Node memory (`server.ts:1026-1154`).
  3. Local `/official-media` serves 1,111 uncompressed/original images from disk without CDN edge caching or responsive image resizing.
- **Azure Fixes:** Add `React.lazy()` splitting for `/admin/*` and `jspdf` dynamic `import()`, serve all media through **Azure Blob Storage + Azure Front Door CDN**, and use SQL Full-Text / Azure AI Search.

---

## 5. Build, Verification & Operations Summary

- **Verified Commands Executed During Audit:**
  - `npx tsc --noEmit` → **PASS** (0 errors).
  - `bun audit` → **PASS** (0 vulnerabilities across 309 packages).
- **Missing Operational Tooling (Add on Azure):**
  - Structured JSON logging (Winston/Pino or Serilog) exported to **Azure Monitor / Application Insights**.
  - Health probes (`/healthz` liveness + `/readyz` database connectivity check).
  - Automated unit/integration/E2E test runner (Vitest/xUnit + Playwright).
  - Automated DB point-in-time backups (native in Azure SQL / Azure Database for PostgreSQL Flexible Server).
