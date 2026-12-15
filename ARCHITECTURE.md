# System Architecture — Tourism Saskatchewan Public Website & Enterprise CMS

> **Basis of Evidence:** Derived directly from `/server.ts`, `/server/db.ts`, `/server/auth.ts`, `/server/sanitize.ts`, `/src/App.tsx`, `/src/lib/api.ts`, `/src/lib/staticDataFallback.ts`, `/src/context/*`, and `/scripts/*`.

---

## 1. High-Level System Architecture

The application is implemented as a **monolithic TypeScript full-stack application** with an optional **static-export fallback path** for read-only CDN/GitHub Pages hosting.

```mermaid
flowchart TB
    subgraph Browser["Client Browser (React 19 SPA + Tailwind v4)"]
        Router["React Router v7 (BrowserRouter)"]
        PublicUI["Public Website (20 page modules)<br/>Listings, Events, Offers, Stories, Guides, Search"]
        CmsUI["CMS Admin Portal (/admin/*, 15 page modules)<br/>WYSIWYG, Live Previews, Workflows, RBAC, Intake"]
        DataTable["TsaskDataTable + jsPDF/CSV Exporter"]
        ApiClient["src/lib/api.ts<br/>Auto-detects Full-Stack vs Static Mode"]
        AuthCtx["AuthContext (In-Memory Bearer Token)"]
        ThemeCtx["ThemeContext (localStorage: ts_theme_preference)"]
        CfgCtx["SiteConfigContext"]
    end

    subgraph FullStack["Full-Stack Runtime (server.ts — Express 4 on :3000)"]
        SecHeaders["Security Headers + express.json(2mb) + trust proxy"]
        RateLim["In-Memory Sliding-Window Rate Limiter"]
        AuthMW["requireAuth + requireRoles (server/auth.ts)"]
        Sanitizer["HTML & URL Sanitizer (server/sanitize.ts)"]
        Multer["Multer Disk Upload + Magic-Byte Check"]
        PubAPI["Public REST API (/api/public/*)"]
        AuthAPI["Auth REST API (/api/auth/*)"]
        AdminAPI["Protected CMS API (/api/admin/*)"]
        SeoGen["Dynamic /robots.txt & /sitemap.xml"]
        Scheduler["setInterval(15s) runScheduledPublisher()"]
        StaticServe["Vite Dev Middleware OR dist/ + /uploads + /official-media"]
    end

    subgraph Storage["Local Persistence (Single-Host)"]
        SQLite[("SQLite WAL<br/>data/cms.db<br/>14 tables")]
        DiskUploads["Local Disk<br/>/uploads/*"]
        OfficialMedia["Bundled Assets<br/>/public/official-media (1,111 files)<br/>/src/assets/images (16 files)"]
    end

    subgraph StaticMode["Static Export Pipeline (CI / GitHub Pages)"]
        ExportScript["scripts/export-static-data.ts"]
        SeoScript["scripts/generate-seo.mjs"]
        Snapshot["dist/static-data/snapshot.json"]
        Spa404["dist/404.html (SPA Redirect)"]
    end

    Router --> PublicUI & CmsUI
    PublicUI --> DataTable
    CmsUI --> DataTable
    PublicUI & CmsUI --> ApiClient
    AuthCtx --> AuthAPI
    CfgCtx --> ApiClient

    ApiClient -- "Full-Stack Mode (HTTP JSON / Bearer)" --> SecHeaders
    ApiClient -- "Static Mode (.github.io / subpath)" --> Snapshot

    SecHeaders --> RateLim --> PubAPI & AuthAPI & AdminAPI & SeoGen & StaticServe
    AdminAPI --> AuthMW --> Sanitizer
    PubAPI & AdminAPI --> Multer --> DiskUploads
    PubAPI & AuthAPI & AdminAPI & Scheduler & SeoGen --> SQLite
    StaticServe --> OfficialMedia & DiskUploads

    SQLite -. "Build time" .-> ExportScript --> Snapshot
    SQLite -. "Build time" .-> SeoScript --> Spa404
```

---

## 2. Core Architectural Layers

### 2.1 Frontend SPA (`src/`)
- **Entry Point**: `src/main.tsx` mounts `<App />` inside `React.StrictMode`.
- **Provider Hierarchy (`src/App.tsx:108-158`)**:
  1. `ThemeProvider` (`src/context/ThemeContext.tsx`) — OS-aware light/dark preference persisted in `localStorage` (`ts_theme_preference`); toggles `.dark` class on `<html>` (synchronized with an inline anti-FOUC script in `index.html:18-30`).
  2. `AuthProvider` (`src/context/AuthContext.tsx`) — Holds Bearer token **exclusively in React memory** (`useState`), never `localStorage`/`sessionStorage`; performs explicit legacy-key cleanup on mount (`ts_cms_token`, `cms_token`, `auth_token`).
  3. `SiteConfigProvider` (`src/context/SiteConfigContext.tsx`) — Fetches `/api/public/site-config` (or static snapshot) on mount, hydrating homepage hero/banner/newsletter/treaty/footer links with `DEFAULT_SITE_CONFIG` fallback.
  4. `BrowserRouter` (`basename` derived dynamically from `import.meta.env.BASE_URL` for GitHub Pages subpath compatibility).
- **Content Rendering Strategy**:
  - **CMS-Driven Records**: Pages/stories (`content_items`), operator listings (`business_listings`), events (`event_listings`), and travel offers (`travel_offers`) are fetched dynamically from the API (or static snapshot) and sanitized client-side via `sanitizeClientHtml()` before `dangerouslySetInnerHTML`.
  - **Static Editorial & Guide Pages**: Rich guide pages (`/things-to-do/outdoor-activities/*`, `/places-to-go/parks/*`, `/trip-planning/visitor-info/*`, `/photo-contest`, etc.) render via `OfficialFullPageRenderer` (`src/components/public/OfficialFullPageRenderer.tsx`) backed by bundled TypeScript data modules (`src/data/officialFullPagesData.ts`, `src/data/officialGuidePagesData.ts`, `src/data/officialPagesData.ts`).
  - **Dual View Modes on Directories**: Public Listings, Events, and Travel Offers directories offer both card grids and an interactive **DataTable view** (`TsaskDataTable.tsx`) with instant search, sorting, pagination (`5/10/15/20/50/All`), RFC-4180 CSV export (with formula-injection neutralization), and Tourism Saskatchewan-themed landscape PDF reports (`jspdf` + `jspdf-autotable`) with workflow approval evidence blocks.

### 2.2 Backend Monolith (`server.ts` + `server/*`)
- **Single-Process Express Server (`server.ts`, 3,850 lines)**:
  - Runs on `0.0.0.0:3000` (hardcoded `const PORT = 3000` at line 70).
  - Initializes SQLite database and runs idempotent seed synchronization (`initDatabase()` + `syncEnvBootstrapAdmin()`) synchronously before accepting HTTP traffic (`server.ts:76-77`).
  - Starts an in-process background scheduler `setInterval(runScheduledPublisher, 15_000)` (`server.ts:251`), AND defensively invokes `runScheduledPublisher()` at the start of every public/admin read route and `/sitemap.xml` so scheduled content publishes immediately even between 15-second ticks.
  - In development (`NODE_ENV !== 'production'`), embeds Vite as Express middleware (`createViteServer({ server: { middlewareMode: true }, appType: 'spa' })`); in production, serves static `dist/` with SPA wildcard fallback `app.get('*', ...)`.
- **Middleware Pipeline Order (`server.ts:396-3839`)**:
  1. `app.set('trust proxy', 1)`
  2. Security response headers (`X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`)
  3. `express.json({ limit: '2mb' })`
  4. `GET /uploads/:filename` (path-confined static upload delivery, `Cache-Control: public, max-age=86400`)
  5. `app.use('/official-media', express.static('public/official-media', { maxAge: '1d', fallthrough: false }))`
  6. Dynamic SEO routes (`GET /robots.txt`, `GET /sitemap.xml`)
  7. Public API routes (`/api/public/*`) — write routes protected by per-route in-memory `createRateLimiter(...)`
  8. Authentication API routes (`/api/auth/*`)
  9. Admin CMS API routes (`/api/admin/*`) — protected by `requireAuth` and per-route `requireRoles(...)`
  10. API 404 catch-all (`app.use('/api', ...)`)
  11. Vite middleware (dev) OR `express.static('dist')` + SPA catch-all `*` (prod)

### 2.3 Persistence Layer (`server/db.ts`)
- **SQLite (`better-sqlite3`)** at `./data/cms.db` with `PRAGMA journal_mode = WAL` and `PRAGMA foreign_keys = ON`.
- **14 relational tables** storing users, hashed sessions, editorial content + revisions, operator listings + revisions, events + revisions, travel offers + revisions, operator intake submissions, media asset metadata, append-only audit logs, contact inquiries, newsletter subscriptions, and site configuration JSON.
- **Synchronous SQLite API**: `better-sqlite3` executes synchronously on the Node.js event loop (fast for single-instance local SQLite, but requires async conversion when migrating to Azure SQL / PostgreSQL).

---

## 3. Critical Request & Data Flows

### 3.1 Authentication & Protected CMS Request Flow

```mermaid
sequenceDiagram
    actor Staff as CMS User
    participant UI as CmsAuthGate / AuthContext
    participant API as Express (/api/auth/* & /api/admin/*)
    participant DB as SQLite (users, sessions, audit_logs)

    Staff->>UI: Opens /admin
    UI->>API: GET /api/auth/status
    API->>DB: SELECT COUNT(*) FROM users
    API-->>UI: { initialized, envConfigured, roleCapabilities }

    alt First Run (initialized == false)
        Staff->>UI: Submits Bootstrap Admin Form (password >= 10 chars)
        UI->>API: POST /api/auth/bootstrap
        API->>DB: TX: verify 0 users -> scrypt hash -> INSERT users -> INSERT sessions (SHA-256 token) -> INSERT audit_logs
        API-->>UI: 201 { token, expiresAt, user }
    else Returning User
        Staff->>UI: Submits Login Form
        UI->>API: POST /api/auth/login (rate-limited 20/min)
        API->>DB: SELECT user -> timingSafeEqual(scrypt) -> INSERT sessions -> INSERT audit_logs
        API-->>UI: 200 { token, expiresAt, user }
    end

    UI->>UI: Store token in React state ONLY (memory)
    Staff->>UI: Performs CMS Action (e.g. Save / Publish)
    UI->>API: Request with Authorization: Bearer <token>
    API->>DB: SHA-256(token) lookup in sessions JOIN users (check expires_at)
    API->>API: requireRoles(...) & computeWorkflowTransition(...)
    API->>DB: Mutate entity + INSERT revision snapshot + INSERT audit_logs
    API-->>UI: 200/201 JSON Response
```

### 3.2 External Operator Intake to Public Website Flow

```mermaid
sequenceDiagram
    actor Op as Tourism Operator (Unauthenticated)
    participant Form as OperatorIntakeForm (/operator-submission)
    participant API as Express Server
    participant Disk as /uploads Directory
    participant DB as SQLite
    actor Reviewer as CMS Admin / Editor

    opt Attach Operator Photos (up to 6)
        Op->>Form: Selects JPEG/PNG/WebP (<= 5 MB)
        Form->>API: POST /api/public/operator-submissions/upload (20/min)
        API->>Disk: Multer saves <uuid>.<ext>
        API->>API: verifyImageMagicBytes() (deletes file if invalid)
        API-->>Form: 201 { url: "/uploads/<uuid>.ext", originalName, ... }
    end

    Op->>Form: Submits New Listing / Update / Deactivate / Travel Offer
    Form->>API: POST /api/public/operator-submissions (15/min)
    API->>DB: INSERT operator_submissions (status='pending_review', ref='TS-SUB-YYYY-NNNN') + audit_logs
    API-->>Form: 201 { item with referenceCode }

    Reviewer->>API: GET /api/admin/submissions
    Reviewer->>API: POST /api/admin/submissions/:id/review { decision: approve_publish | approve_draft | reject }
    alt Deactivate / Inactive
        API->>DB: Archive business_listings + revision + archive linked published travel_offers + revisions
    else Travel Offer
        API->>DB: INSERT travel_offers (published or draft) + v1 offer_revisions
    else New or Updated Listing
        API->>DB: INSERT or UPDATE business_listings + listing_revisions
    end
    API->>DB: UPDATE operator_submissions (status, result_entity_id) + audit_logs
    API-->>Reviewer: 200 { item, appliedEntityType, appliedEntityId, outcome }
```

### 3.3 Dual Full-Stack vs. Static Hosting Detection (`src/lib/api.ts` & `src/context/AuthContext.tsx`)

1. `isStaticHostingMode()` returns `true` immediately if:
   - `window.location.hostname.endsWith('.github.io')`, OR
   - `import.meta.env.BASE_URL` is a non-root subpath (e.g., `/tourism-saskatchewan-public-site/`).
2. In static mode:
   - `api.ts` skips `/api/public/*` fetches completely and loads `${BASE_URL}static-data/snapshot.json` via `loadStaticSnapshot()`, executing search/filtering/sorting/pagination in browser memory (`src/lib/staticDataFallback.ts`).
   - Public form submissions (`contact`, `newsletter`, `operator-submissions`) store synthetic demonstration confirmations in `localStorage` (`ts_static_demo_submissions_v1`) rather than failing with 404.
   - `AuthContext` skips `/api/auth/status` and sets `backendUnavailable = true`, causing `CmsAuthGate` to render an informational Static Hosting notice.
3. In root-domain mode (e.g., `localhost:3000` or Azure App Service root domain), `api.ts` calls `/api/*` directly and falls back to `static-data/snapshot.json` only if `/api/*` returns a network/HTML error.

---

## 4. Infrastructure & Deployment Topology (Current vs. Cloud Gap)

- **Current Local / Container Topology**: Single Node.js process (`tsx server.ts`) hosting frontend assets, REST API, SQLite file, disk uploads, and in-memory scheduler/rate-limiter on one filesystem.
- **Current CI/CD (`.github/workflows/deploy-pages.yml`)**: Builds static bundle only (`bun install --frozen-lockfile` → `bun run lint` → `bun run build` → `bun run verify` → GitHub Pages artifact deploy). Does **not** deploy the Express backend or SQLite CMS.
- **Azure Production Requirement**: To run the full public website AND enterprise CMS on Microsoft Azure with high availability, the monolithic local-state assumptions (SQLite file, local `/uploads`, hardcoded port `3000`, in-memory rate-limiter, `setInterval` publisher, and custom password auth) must be decoupled onto managed Azure services (detailed in `AZURE-MIGRATION-PLAN.md`).
