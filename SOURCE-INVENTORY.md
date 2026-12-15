# Complete Source Inventory & Azure Migration Disposition

> **Inspection Method:** Full filesystem walk of `/app/applet` excluding `node_modules/`, `dist/`, `.vite/`, and AI Studio workspace metadata (`.aistudio/`).
> **Verified Totals:** **28 project directories**, **97 source/config/script/doc files**, **1,127 bundled image/media assets** (`1,111` in `public/official-media/`, `16` in `src/assets/images/`), and **3 SQLite runtime files** (`data/cms.db`, `cms.db-shm`, `cms.db-wal`) = **1,227 project files total**.

---

## 1. Repository Directory Tree

```text
/
├── .env.example                          # Environment variable template (no secrets)
├── .gitignore                            # Git ignore rules
├── .github/
│   └── workflows/
│       └── deploy-pages.yml              # GitHub Actions static Pages CI/CD pipeline
├── GITHUB_DEPLOYMENT_READINESS.md        # Prior GitHub Pages deployment readiness report
├── README.md                             # Project summary README
├── bun.lock                              # Bun lockfile (341 resolved packages)
├── index.html                            # SPA HTML shell, fonts, FOUC theme script, JSON-LD
├── metadata.json                         # App metadata descriptor
├── package.json                          # Dependencies & npm/bun scripts
├── tsconfig.json                         # TypeScript compiler configuration
├── vite.config.ts                        # Vite 8 + React + Tailwind v4 build config
├── data/                                 # Runtime SQLite WAL database (local only, gitignored)
│   ├── cms.db
│   ├── cms.db-shm
│   └── cms.db-wal
├── docs/                                 # Existing prototype documentation (partially outdated)
│   ├── ARCHITECTURE.md
│   ├── BOARD_DEMO_CHECKLIST.md
│   ├── REFERENCE_AUDIT_AND_COMPARISON.md
│   └── SECURITY_AND_COMPLIANCE.md
├── public/
│   ├── favicon.svg                       # Western Red Lily SVG favicon
│   └── official-media/                   # 1,111 official/curated tourism images (.jpg/.png/.webp)
├── scripts/
│   ├── export-static-data.ts             # Exports published SQLite records -> dist/static-data/snapshot.json
│   ├── generate-seo.mjs                  # Generates dist/sitemap.xml, robots.txt, 404.html, .nojekyll
│   └── verify-build.mjs                  # Post-build integrity, link, asset & secret-leak verifier
├── server.ts                             # Express 4 monolith (3,850 lines): all 53 API routes, middleware, scheduler
├── server/
│   ├── auth.ts                           # scrypt hashing, SHA-256 sessions, RBAC middleware, ROLE_CAPABILITIES
│   ├── db.ts                             # SQLite schema DDL (14 tables), seeding, row mappers, revisions, audit
│   ├── realListingsSeed.ts               # 108 real operator listings, 24 events, 58 stories seed data
│   ├── realOffersSeed.ts                 # 38 real travel offers seed data
│   ├── sanitize.ts                       # Server-side sanitize-html allowlist, URL/image/slug/section sanitizers
│   └── seedData.ts                       # Baseline pages, travel zones, draft/review workflow samples, 22 media seeds
├── src/
│   ├── App.tsx                           # Complete React Router v7 route map (public + /admin + /preview)
│   ├── index.css                         # Tailwind v4 @theme design tokens, typography, prose, print CSS
│   ├── main.tsx                          # React 19 root mount
│   ├── assets/images/                    # 16 high-res generated fallback photography JPEGs
│   ├── components/
│   │   ├── cms/                          # 7 CMS editor/layout/preview/media/WYSIWYG components
│   │   ├── common/                       # 1 reusable TsaskDataTable component
│   │   ├── forms/                        # 1 unified OperatorIntakeForm (external + CMS)
│   │   ├── layout/                       # 5 shell components (Header, Footer, Logos, Layout, Discretion Modal)
│   │   └── public/                       # 6 public rendering/SEO/pagination/gallery components
│   ├── config/site.ts                    # SITE_CONFIG, Travel Zones, 9 Provider Categories, URL/date utils
│   ├── context/                          # AuthContext, SiteConfigContext, ThemeContext
│   ├── data/                             # 4 static official navigation & full/guide page datasets
│   ├── lib/                              # api.ts, reportExport.ts, sanitizeClientHtml.ts, staticDataFallback.ts
│   ├── pages/
│   │   ├── cms/                          # 15 CMS admin & private preview page components
│   │   └── public/                       # 20 public website page components
│   └── types/cms.ts                      # Shared TypeScript interfaces & union types
├── supabase/
│   └── migrations/001_initial_schema.sql # Reference PostgreSQL + RLS DDL (unused at runtime)
└── uploads/                              # Local runtime disk folder for uploaded operator/CMS images (empty)
```

---

## 2. File-by-File Responsibility & Azure Migration Matrix

**Azure Disposition Legend:**
- **Reuse** — Port directly into Azure frontend/API with minimal or zero changes.
- **Refactor** — Retain logic/UI contract, update storage/auth/env/runtime integration for Azure.
- **Replace** — Swap implementation with managed Azure service (e.g., SQLite → Azure SQL/Postgres, local auth → Entra ID, disk → Blob Storage).
- **Retire** — Drop in Azure full-stack deployment (e.g., GitHub Pages static fallback or unused prototype docs).

### 2.1 Root Configuration, CI/CD & Build Scripts

| File Path | Size | Role / Key Exports | Criticality | Azure Disposition | Notes |
| --- | --- | --- | --- | --- | --- |
| `package.json` | 1.3 KB | Scripts (`dev`, `start`, `build`, `lint`, `verify`), dependencies | Critical | **Refactor** | Remove unused `@google/genai` & `motion`; add Azure SDKs (`@azure/storage-blob`, DB driver, `helmet`, `cors`) |
| `tsconfig.json` | 561 B | TS compiler options (`ES2022`, `react-jsx`) | Critical | **Refactor** | Enable `"strict": true` and separate client/server `tsconfig` if splitting repos |
| `vite.config.ts` | 1.4 KB | Vite 8 + React + Tailwind v4; `VITE_BASE_PATH` logic | Critical | **Refactor** | Default production `base` to `'/'` for Azure domains |
| `index.html` | 3.6 KB | HTML shell, Adobe Typekit + Google Fonts, dark-mode script, Organization JSON-LD | Critical | **Reuse** | Update `canonical` / JSON-LD URLs to target Azure domain |
| `.env.example` | 636 B | Env var template | High | **Refactor** | Replace with Azure Key Vault / App Service env contract |
| `.gitignore` | 99 B | Ignores `node_modules/`, `dist/`, `.env*`, `data/`, `uploads/` | Medium | **Reuse** | Add `.azure/` / build temp files |
| `metadata.json` | 374 B | AI Studio app metadata | Low | **Retire** | Platform-specific to AI Studio |
| `bun.lock` | 78.5 KB | Bun dependency lockfile | High | **Refactor** | Standardize on `package-lock.json` (`npm`) or `bun.lock` per Azure DevOps/GitHub Actions runner |
| `.github/workflows/deploy-pages.yml` | 2.4 KB | GitHub Pages static build & deploy workflow | Medium | **Replace** | Replace with Azure App Service / Container Apps / Static Web Apps CI/CD workflow |
| `scripts/export-static-data.ts` | 1.8 KB | Exports published SQLite tables to `dist/static-data/snapshot.json` | Low | **Retire** | Only needed for static GitHub Pages mode |
| `scripts/generate-seo.mjs` | 8.3 KB | Pre-generates static `sitemap.xml`, `robots.txt`, `404.html`, `.nojekyll` | Medium | **Retire** | Server generates dynamic `/sitemap.xml` & `/robots.txt` on Azure |
| `scripts/verify-build.mjs` | 6.2 KB | Validates `dist/` assets, sitemap, secret leaks, no draft leaks | High | **Refactor** | Adapt into Azure CI smoke/artifact validation gate |
| `docs/*` (4 files) & `GITHUB_DEPLOYMENT_READINESS.md` & `README.md` | 40.9 KB | Prior prototype docs | Low | **Retire** | Superseded by the 11 new root technical specs |

### 2.2 Backend & Database Files (`server.ts`, `server/*`, `supabase/*`)

| File Path | Size / Lines | Role / Key Exports | Criticality | Azure Disposition | Notes |
| --- | --- | --- | --- | --- | --- |
| `server.ts` | 163.8 KB / 3,850 L | Express monolith: all 53 routes, rate limiter, multer upload, workflow engine, scheduler, SEO, SPA serve | Critical | **Refactor** | Split into modular routers/controllers/services (Node/Express or ASP.NET Core); fix hardcoded `PORT = 3000`, add graceful shutdown, fix RBAC & restore bugs |
| `server/auth.ts` | 6.9 KB / 215 L | `hashPassword`, `verifyPassword`, `createSession`, `requireAuth`, `requireRoles`, `ROLE_CAPABILITIES` | Critical | **Replace** | Replace custom password/session table with Microsoft Entra ID (OIDC/MSAL + App Roles) or hardened ASP.NET Identity |
| `server/db.ts` | 69.4 KB / 1,803 L | SQLite connection, 14-table DDL, idempotent seeding, row mappers, revision snapshots, `recordAuditLog` | Critical | **Replace** | Replace `better-sqlite3` with Azure SQL Database (EF Core / Prisma / Drizzle) or Azure Database for PostgreSQL Flexible Server |
| `server/sanitize.ts` | 5.7 KB / 204 L | `sanitizeRichHtml`, `sanitizeSafeUrl`, `sanitizeSafeImageUrl`, `sanitizePlainText`, `sanitizeSlug`, `sanitizeSections` | Critical | **Reuse** | Port exact allowlists and URL validation rules to Azure backend |
| `server/seedData.ts` | 66.6 KB | Baseline pages, 4 Travel Zones, workflow drafts/in-review samples, 22 media seeds | High | **Refactor** | Convert into idempotent database seed script (run once via migration CLI, not on every boot) |
| `server/realListingsSeed.ts` | 473.6 KB | `REAL_LISTINGS_SEED` (108 operators), `REAL_EVENTS_SEED` (24 events), `REAL_STORIES_SEED` (58 stories) | High | **Refactor** | Import via one-time Azure DB seeding pipeline |
| `server/realOffersSeed.ts` | 108.1 KB | `REAL_OFFERS_SEED` (38 real travel offers) | High | **Refactor** | Import via one-time Azure DB seeding pipeline |
| `supabase/migrations/001_initial_schema.sql` | 14.5 KB / 341 L | Unused PostgreSQL + RLS reference DDL (9 of 14 tables) | Low | **Refactor** | Good starting reference if choosing Azure Database for PostgreSQL; missing 5 tables (`offer_revisions`, `event_revisions`, `operator_submissions`, `contact_inquiries`, `newsletter_subscriptions`, `site_config`) |

### 2.3 Frontend Core, Context, Config, Lib & Data (`src/`)

| File Path | Lines | Role / Key Exports | Criticality | Azure Disposition | Notes |
| --- | --- | --- | --- | --- | --- |
| `src/main.tsx` | 10 | Mounts `<App />` | Critical | **Reuse** | Unchanged |
| `src/App.tsx` | 158 | Complete `<Routes>` tree & provider wrapper | Critical | **Reuse** | Update `basename` default if hosting at `/` |
| `src/index.css` | 260 | Tailwind v4 `@theme` design tokens, typography, prose, dark mode, print CSS | Critical | **Reuse** | Preserves exact brand identity |
| `src/types/cms.ts` | 538 | Shared TypeScript interfaces for all entities, revisions, submissions, config | Critical | **Reuse** | Single source of truth for DTO contracts |
| `src/config/site.ts` | 336 | `SITE_CONFIG`, `TRAVEL_ZONES`, `EXPERIENCE_PROVIDER_CATEGORIES`, `resolveAssetUrl`, formatters | Critical | **Refactor** | Point `resolveAssetUrl` to Azure Front Door / Blob Storage CDN base URL |
| `src/context/AuthContext.tsx` | 148 | Memory-only Bearer token auth state, login/bootstrap/logout | Critical | **Replace** | Replace with `@azure/msal-react` (Entra ID) or HttpOnly cookie session client |
| `src/context/SiteConfigContext.tsx` | 47 | Hydrates `siteConfig` from `/api/public/site-config` | High | **Reuse** | Unchanged |
| `src/context/ThemeContext.tsx` | 94 | OS-aware light/dark mode (`localStorage: ts_theme_preference`) | Medium | **Reuse** | Unchanged |
| `src/lib/api.ts` | 1,111 | Typed fetch wrappers for every public & admin API endpoint | Critical | **Refactor** | Remove GitHub Pages static fallback branching; wire MSAL token/cookie auth & configurable `VITE_API_BASE_URL` |
| `src/lib/staticDataFallback.ts` | 586 | Client-side query engine over `snapshot.json` + `localStorage` demo submissions | Low | **Retire** | Only for static GitHub Pages mode |
| `src/lib/reportExport.ts` | 292 | `exportToCsv` (formula-safe) + `exportTourismSaskPdfReport` (`jsPDF` green template) | High | **Reuse** | Port verbatim; optionally move large exports server-side |
| `src/lib/sanitizeClientHtml.ts` | 173 | Client-side DOMParser HTML sanitizer | Critical | **Reuse** | Consider augmenting with `DOMPurify` for defense-in-depth |
| `src/data/officialNavData.ts` | ~600 | 4 Mega-Menu hierarchies + mobile nav structure | High | **Refactor** | Optionally move into CMS `navigation_menus` table on Azure |
| `src/data/officialFullPagesData.ts`, `officialGuidePagesData.ts`, `officialPagesData.ts` | ~2,500 | Bundled official guide/activity/visitor-info/photo-contest content | High | **Refactor** | Optionally migrate into CMS `content_items` for full editorial control |

### 2.4 Frontend Components (`src/components/`)

| File Path | Lines | Role | Criticality | Azure Disposition |
| --- | --- | --- | --- | --- |
| `components/layout/SiteHeader.tsx` | 692 | Global header, 4 Mega-Menus, Map/Search/Theme/CMS links, mobile drawer | Critical | **Reuse** |
| `components/layout/SiteFooter.tsx` | 247 | Official brand footer, dynamic helpful links, social links, Sitemap + CMS Admin, Treaty band | Critical | **Reuse** |
| `components/layout/OfficialLogos.tsx` | 152 | Inline SVG `OfficialHeaderLogo`, `OfficialFooterLogo`, `OfficialLilyIcon` | High | **Reuse** |
| `components/layout/PublicLayout.tsx` | 22 | Public page chrome (`SiteHeader` + `<main id="main-content">` + `SiteFooter`) | Critical | **Reuse** |
| `components/layout/ViewerDiscretionModal.tsx` | 90 | Fish & Hunt external viewer discretion warning modal | High | **Reuse** |
| `components/common/TsaskDataTable.tsx` | 720 | Reusable searchable/sortable/paginated DataTable + CSV/PDF/Print modal | Critical | **Reuse** |
| `components/forms/OperatorIntakeForm.tsx` | 832 | Shared operator submission form (external `/operator-submission` & CMS intake) with photo uploads | Critical | **Refactor** (wire Azure Blob upload SAS / API) |
| `components/public/OfficialFullPageRenderer.tsx` | 1,016 | Renders structured official guide pages, galleries, videos, FAQs, cards | High | **Reuse** |
| `components/public/PageSectionRenderer.tsx` | 390 | Renders 8 CMS modular page section types | Critical | **Reuse** |
| `components/public/CrowdRiffGallery.tsx` | 296 | `#ExploreSask` community gallery with CrowdRiff embed + local fallback | Medium | **Reuse** |
| `components/public/SeoHead.tsx` | 77 | Dynamic `<title>`, meta, OpenGraph, Twitter, canonical, JSON-LD injection | High | **Reuse** (or upgrade to SSR/prerender) |
| `components/public/PaginationBar.tsx` | 86 | Accessible numbered pagination controls | High | **Reuse** |
| `components/public/MediaImage.tsx` | 49 | Asset-resolved `<img>` with fallback handling | High | **Reuse** |
| `components/cms/CmsLayout.tsx` | 221 | CMS sidebar navigation, responsive drawer, user badge, theme toggle, sign out | Critical | **Refactor** (hide unauthorized nav items by role + enforce server-side) |
| `components/cms/RichTextEditor.tsx` | 449 | WYSIWYG editor (`contentEditable` + `document.execCommand`) + HTML source toggle + word count | Critical | **Refactor** (replace deprecated `execCommand` with TipTap/Lexical in Phase 2) |
| `components/cms/SectionBuilder.tsx` | 680 | Drag/reorder modular 8-type page section editor | Critical | **Reuse** |
| `components/cms/MediaPickerModal.tsx` | 201 | Modal media library selector + inline upload | High | **Reuse** |
| `components/cms/LivePreviewFrame.tsx` | 209 | Desktop/Mobile split preview for Pages & Stories | High | **Reuse** |
| `components/cms/ListingLivePreviewFrame.tsx` | 330 | Desktop/Mobile live preview for Operator Listings | High | **Reuse** |
| `components/cms/OfferLivePreviewFrame.tsx` | 364 | Desktop/Mobile live preview for Travel Offers | High | **Reuse** |

### 2.5 Public & CMS Pages (`src/pages/`)

- **20 Public Pages (`src/pages/public/*.tsx`)**: `HomePage.tsx` (649L), `CategoryGuidePage.tsx` (2,392L), `ExperienceProvidersPage.tsx` (676L), `OffersDirectoryPage.tsx` (564L), `EventsDirectoryPage.tsx` (531L), `ListingDetailPage.tsx` (505L), `DynamicContentPage.tsx` (474L), `StoriesPage.tsx` (456L), `ContactPage.tsx` (413L), `SearchPage.tsx` (247L), `VideosPage.tsx` (244L), `EventDetailPage.tsx` (227L), `OfferDetailPage.tsx` (182L), `ThingsToDoPage.tsx` (152L), `PlacesPage.tsx` (144L), `PlanTripPage.tsx` (139L), `InformationalPage.tsx` (129L), `OperatorSubmissionPage.tsx` (104L), `NotFoundPage.tsx` (40L). **Disposition:** All **Reuse**.
- **15 CMS Pages (`src/pages/cms/*.tsx`)**: `CmsOffersManager.tsx` (1,414L), `CmsListingEditor.tsx` (973L), `CmsContentEditor.tsx` (818L), `CmsEventsManager.tsx` (797L), `CmsSubmissionsManager.tsx` (710L), `CmsNavigationSettings.tsx` (444L), `CmsMediaLibrary.tsx` (377L), `CmsUsersRoles.tsx` (337L), `CmsListingsList.tsx` (319L), `CmsDashboard.tsx` (278L), `CmsAuthGate.tsx` (268L), `CmsContentList.tsx` (264L), `CmsPrivatePreview.tsx` (152L), `CmsAuditLog.tsx` (126L), `CmsListingPreview.tsx` (118L). **Disposition:** **Reuse** UI, **Refactor** `CmsAuthGate` & `CmsUsersRoles` for Entra ID SSO and fix minor RBAC/UX alignments.

### 2.6 Media & Runtime Data

| Path | Count | Purpose | Azure Disposition |
| --- | --- | --- | --- |
| `public/official-media/*` | 1,111 files | Official/curated Saskatchewan destination, operator, event, and offer photography | **Replace hosting** → Upload to Azure Blob Storage + Azure Front Door CDN |
| `src/assets/images/*` | 16 files | Fallback hero/region/category photography | **Replace hosting** → Upload to Azure Blob Storage / CDN |
| `public/favicon.svg` | 1 file | Site icon | **Reuse** |
| `data/cms.db*` | 3 files | Local SQLite WAL runtime DB | **Replace** → Migrate schema & seed data to Azure SQL / PostgreSQL |
| `uploads/` | 0 files | Local disk directory for runtime uploads | **Replace** → Azure Blob Storage private/public container + virus scan |
