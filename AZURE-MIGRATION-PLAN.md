# Microsoft Azure Architecture & Migration Plan — Tourism Saskatchewan

> **Purpose:** Evaluate viable Microsoft Azure target architectures for reproducing and hardening the Tourism Saskatchewan Public Website & Enterprise CMS, map every current component to its Azure counterpart, and provide a strictly ordered 18-step migration plan.

---

## 1. Target Azure Architecture Options Comparison

Two viable Microsoft Azure architectures are evaluated below based on Tourism Saskatchewan's enterprise governance, developer maintainability, cost profile, and Canadian data residency (**Canada Central — Toronto**, DR failover **Canada East — Quebec City**).

### Option A (RECOMMENDED): Azure App Service + Azure Database for PostgreSQL Flexible Server (or Azure SQL) + Azure Blob Storage + Azure Front Door + Microsoft Entra ID

- **Stack Choice:** Retain the verified **React 19 + TypeScript + Tailwind v4** frontend (`Reuse` ~90% of UI code verbatim) backed by either:
  - **Option A1 (Fastest Parity — Node.js/TypeScript on Azure App Service Linux):** Refactor `server.ts` into modular Express/Fastify TypeScript services with Drizzle/Prisma ORM (`node:22-lts` on App Service). Zero rewrite of shared TypeScript domain types (`src/types/cms.ts`), `sanitize.ts`, or React components.
  - **Option A2 (Microsoft-Native Backend — ASP.NET Core 9 Web API on Azure App Service + React SPA):** Rebuild the 53 REST endpoints in **ASP.NET Core 9 (C#)** + **Entity Framework Core 9** + **Azure SQL Database**, preserving the exact JSON contract so the existing React SPA runs with minimal API client adjustments.
- **Key Azure Services:**
  - **Edge / CDN / WAF:** Azure Front Door (Standard/Premium) with WAF rate-limiting, TLS termination, HSTS, and CDN caching for `/official-media/*` and uploaded images.
  - **Compute (Web + API):** Azure App Service (Linux, P1v3+ with staging deployment slot for zero-downtime blue/green swaps) — OR Azure Static Web Apps for the React SPA + App Service for the API.
  - **Database:** **Azure SQL Database** (General Purpose / Serverless) OR **Azure Database for PostgreSQL Flexible Server** (Burstable B2s for dev/staging, General Purpose D2ds_v5 + Zone-Redundant HA for prod; directly aligns with existing `/supabase/migrations/001_initial_schema.sql` PostgreSQL DDL).
  - **Media & Uploads:** **Azure Blob Storage** (2 containers: `public-media` fronted by Azure Front Door CDN + `quarantine-uploads` scanned by **Microsoft Defender for Storage** before promotion).
  - **Identity & RBAC:** **Microsoft Entra ID** (App Registration with 4 App Roles: `CMS.Administrator`, `CMS.Editor`, `CMS.Reviewer`, `CMS.Author` mapped directly to existing RBAC capabilities; supports MFA & Conditional Access).
  - **Scheduled Publisher & Async Jobs:** **Azure Functions** (Flex Consumption / Consumption Plan, Timer Trigger every 1 min for `runScheduledPublisher`, Blob Trigger for EXIF-strip/WebP optimization & Defender scan promotion, nightly expired-offer archival).
  - **Secrets & Observability:** **Azure Key Vault** (via System-Assigned Managed Identity — zero secrets in config), **Azure Monitor + Application Insights**, **Azure Communication Services** (optional email alerts).

### Option B (Alternative): Azure Static Web Apps (Standard) + Azure Container Apps (Micro-API + Scheduled Jobs) + Azure SQL Database + Azure AI Search

- **Architecture:** Hosts the React SPA globally on **Azure Static Web Apps** (built-in routing, preview PR environments, Entra ID integration) and runs the containerized API + scheduled publisher job on **Azure Container Apps** (auto-scale 1–N replicas with KEDA, native Container Apps Jobs replacing Azure Functions), backed by Azure SQL Database, Azure Blob Storage, and **Azure AI Search** for full-text faceted search.
- **Trade-offs vs. Option A:**
  - *Pros:* Built-in PR preview environments, container portability, native scheduled Jobs without a separate Functions app, superior full-text search via Azure AI Search.
  - *Cons:* Higher operational complexity (Dockerfiles, Azure Container Registry, CORS/reverse-proxy configuration across SWA + ACA, higher base cost if adding Azure AI Search).

### Recommendation
- **Recommended Architecture:** **Option A** (Azure Front Door + Azure App Service + **Azure SQL Database** [if organization standardizes on SQL Server/C#] or **Azure Database for PostgreSQL Flexible Server** [if retaining TypeScript/Node.js] + Azure Blob Storage + Defender for Storage + Azure Functions + Microsoft Entra ID + Azure Key Vault + Application Insights), deployed in **Canada Central**.
- **Why:** Minimizes rewrite risk, guarantees 100% functional parity with the verified Tourism Saskatchewan UI/CMS, enforces Canadian data residency, eliminates all single-host SQLite/disk/in-memory risks, and gives Tourism Saskatchewan's IT team standard enterprise Azure governance (Managed Identities, Key Vault, Entra ID RBAC, PITR backups, deployment slots).

```mermaid
flowchart TB
    Users["Public Visitors & Tourism Operators"]
    Staff["Tourism Saskatchewan CMS Staff"]

    AFD["Azure Front Door + WAF<br/>TLS, HSTS, Rate Limiting, CDN"]
    Entra["Microsoft Entra ID<br/>SSO + MFA + 4 App Roles"]

    subgraph CanadaCentral["Azure Region: Canada Central"]
        AppSvc["Azure App Service (Staging + Prod Slots)<br/>React 19 SPA + Modular REST API<br/>(Node.js/TS or ASP.NET Core 9)"]
        Func["Azure Functions<br/>1. Scheduled Publisher (1m Timer)<br/>2. Image Sanitizer/Promoter (Blob Trigger)<br/>3. Nightly Offer Expiry Archiver"]
        DB[("Azure SQL Database OR<br/>Azure PostgreSQL Flexible Server<br/>14 Tables + PITR Backups")]
        BlobQuar["Azure Blob Storage<br/>quarantine-uploads + Defender for Storage"]
        BlobPub["Azure Blob Storage<br/>public-media (CDN Origin)"]
        KV["Azure Key Vault<br/>Managed Identity Secrets"]
        AppIns["Application Insights & Log Analytics"]
        ACS["Azure Communication Services<br/>(Optional Email Notifications)"]
    end

    Users --> AFD
    Staff --> Entra
    Staff --> AFD
    AFD --> AppSvc
    AFD -- "CDN /media/*" --> BlobPub
    AppSvc <--> Entra
    AppSvc --> DB
    AppSvc --> BlobQuar & BlobPub
    AppSvc --> KV & AppIns
    BlobQuar -- "Scan Clean -> Trigger" --> Func
    Func --> BlobPub & DB & ACS & AppIns
```

---

## 2. Current-to-Azure Component Mapping Table

| Current Prototype Component | Current Implementation | Target Microsoft Azure Component | Migration Effort |
| --- | --- | --- | --- |
| Public SPA + CMS UI | React 19 + Vite 8 + Tailwind v4 (`src/`) | **Reuse** on Azure App Service / Azure Static Web Apps | Low |
| Express Monolith (`server.ts`, 3,850 L) | Single-file Express 4 on hardcoded port `3000` | Modular Express/TypeScript OR ASP.NET Core 9 on **Azure App Service** | Medium–High |
| Local SQLite (`data/cms.db`) | `better-sqlite3` synchronous (14 tables) | **Azure SQL Database** or **Azure PostgreSQL Flexible Server** (async ORM + migrations) | High |
| Custom Password Auth (`server/auth.ts`) | `scrypt` + SQLite `sessions` + memory Bearer token | **Microsoft Entra ID** (MSAL React + JWT validation + 4 App Roles) | Medium |
| Local Uploads (`/uploads/*`) | `multer` disk storage + magic-byte check | **Azure Blob Storage** (`quarantine-uploads` → Defender scan → `public-media`) | Medium |
| Static Official Media (1,127 files) | `public/official-media` + `src/assets/images` | **Azure Blob Storage** (`public-media`) behind **Azure Front Door CDN** | Low |
| Scheduled Publisher (`setInterval` 15s) | In-process timer + read-hook fallback | **Azure Functions Timer Trigger** (1-min schedule, transactional DB lock) | Low |
| In-Memory Rate Limiter (`rateBuckets`) | JS `Map` in Node RAM | **Azure Front Door WAF Rate Limits** (+ Redis if API-tier granular limits needed) | Low |
| Unified Search (`LIKE '%...%'`) | Unindexed SQLite `LIKE` scans | SQL Full-Text / PostgreSQL `tsvector` GIN (Phase 1) → **Azure AI Search** (Phase 2) | Medium |
| Audit Logs (`audit_logs` table) | SQLite table (120 row UI cap) | DB `audit_logs` table (indexed, paginated) + streamed to **Log Analytics / Sentinel** | Low |
| PDF & CSV Reports (`reportExport.ts`) | Client-side `jsPDF` + formula-safe CSV | **Reuse** client-side (add dynamic `import('jspdf')` for bundle perf) | Low |
| Environment Secrets (`.env`) | Local `.env` file | **Azure Key Vault** referenced via Managed Identity | Low |
| Static GitHub Pages Pipeline | `.github/workflows/deploy-pages.yml` | **GitHub Actions / Azure DevOps** Bicep IaC + build/test/slot-swap pipeline | Medium |

---

## 3. Ordered 18-Step Azure Migration Plan

| Step | Phase | Task & Deliverables | Prerequisites | Parallel? | Validation / Completion Criteria |
| :---: | --- | --- | --- | :---: | --- |
| **1** | Foundation | Confirm human decisions (Node.js/TS vs ASP.NET Core 9; Azure SQL vs PostgreSQL; Entra ID tenant; Canadian region; Adobe Fonts license; email notifications). | None | No | Signed ADR (Architecture Decision Record) |
| **2** | Infrastructure | Author **Bicep** (or Terraform) IaC templates in `infra/` for `dev`, `staging`, `prod` in `canadacentral`: Resource Group, App Service Plan + Web App (with staging slot), DB Server, Storage Account (`public-media`, `quarantine-uploads` + Defender), Key Vault, Function App, Front Door + WAF, Application Insights. | Step 1 | No | `az deployment group what-if` succeeds cleanly |
| **3** | Identity | Register **Microsoft Entra ID** App Registrations (SPA + API) with 4 App Roles (`CMS.Administrator`, `CMS.Editor`, `CMS.Reviewer`, `CMS.Author`), redirect URIs, and Managed Identities for App Service & Functions. | Step 2 | Yes (with Step 4) | Test token issuance contains expected `roles` claim |
| **4** | Database | Create formal versioned migrations (EF Core / Drizzle / Prisma) covering all **14 tables**, strict `CHECK` constraints, `UNIQUE(entity_id, version_number)` constraints, proper FKs, full-text indexes, and `system-seed` / `system-scheduler` actor strategy. | Step 2 | Yes (with Step 3) | Migrations run cleanly up/down on `dev` DB |
| **5** | Data Migration | Convert `server/seedData.ts`, `realListingsSeed.ts`, and `realOffersSeed.ts` into a **standalone idempotent CLI seed tool** (never executed on app boot). Upload all 1,127 media assets to Azure Blob `public-media` and rewrite asset URLs to CDN origin. | Steps 2, 4 | No | `68` published pages, `108` listings, `25` events, `39` offers, `22` media rows, `3` sample submissions verified in `dev` DB; all 1,127 blobs return HTTP 200 via CDN |
| **6** | Backend Core | Scaffold modular backend project (Express TS or ASP.NET Core 9) with `process.env.PORT`, `/healthz`, `/readyz`, graceful `SIGTERM` shutdown, Application Insights telemetry, `helmet` CSP/HSTS headers, and Key Vault secret loading. | Steps 3, 4 | No | Health checks return 200; telemetry visible in App Insights |
| **7** | Auth & RBAC | Implement Entra ID JWT validation middleware + role-to-capability mapping (`ROLE_CAPABILITIES`), fixing **SEC-01** (restrict `approve_publish` to Admin only) and **SEC-04** (restrict `/api/admin/audit` away from Authors). | Steps 3, 6 | No | Automated RBAC matrix tests pass for all 4 roles (`401`/`403` verified) |
| **8** | Public API | Port all 15 `/api/public/*` endpoints + dynamic `/robots.txt` & `/sitemap.xml` using async parameterized queries, full-text search, and strict `status='published'` + expiry (`valid_until >= today`) enforcement. | Step 6 | Yes (with Steps 9–10) | Contract tests match `API-REFERENCE.md`; expired offers return 404 |
| **9** | CMS CRUD & Workflow | Port all `/api/admin/pages`, `/listings`, `/events`, `/offers`, `/site-config`, `/dashboard`, `/audit` endpoints; wrap multi-table mutations in ACID transactions; fix **SEC-12** (full listing restore fields & event restore zone fallback). | Steps 6, 7 | Yes (with Steps 8, 10) | Full workflow transition & revision rollback integration tests pass |
| **10** | Media & Operator Intake | Port `/api/admin/media/*`, `/api/public/operator-submissions/*`, and `/api/admin/submissions/*` to upload via Azure Blob Storage (`quarantine-uploads`), add CAPTCHA validation on public intake, and use transactional deactivation cascade. | Steps 5, 6, 7 | Yes (with Steps 8, 9) | Uploaded image scanned, promoted to `public-media`, and rendered; deactivation archives listing + linked offers atomically |
| **11** | Background Jobs | Implement **Azure Functions**: (a) 1-minute Timer Trigger for `runScheduledPublisher` with row locking, (b) Blob Trigger for Defender scan verification + EXIF stripping/promotion, (c) Nightly expired-offer archiver + Blob lifecycle rule for 72h orphan purge. | Steps 4, 10 | No | Scheduled item publishes automatically within 60s without duplicate audit logs |
| **12** | Frontend Auth & API Refactor | Update `src/context/AuthContext.tsx` to `@azure/msal-react` (or backend BFF cookie auth), remove static GitHub Pages fallback branching from `src/lib/api.ts`, update `resolveAssetUrl()` to CDN base URL, and add role-aware nav visibility in `CmsLayout.tsx`. | Steps 3, 8, 9 | No | SPA builds with `VITE_BASE_PATH="/"` and authenticates seamlessly against Entra ID |
| **13** | Frontend Performance & SEO | Add route-level `React.lazy()` code splitting for `/admin/*` and dynamic `import('jspdf')`; add lightweight server-side OG/meta tag injection for `/blog/:slug`, `/listings/:slug`, `/events/:slug`, `/travel-offers/:slug`; align `RichTextEditor` toolbar with sanitizer (or upgrade to TipTap). | Step 12 | No | Lighthouse Performance & SEO scores `>= 90`; OpenGraph debugger reads deep-link metadata |
| **14** | Edge & WAF | Configure **Azure Front Door** custom domain, managed TLS cert, WAF OWASP 3.2 ruleset, rate limiting on `/api/public/contact`, `/newsletter`, `/operator-submissions/*`, and CDN caching rules (`/media/*`, static JS/CSS). | Steps 2, 12 | No | WAF blocks synthetic SQLi/XSS & enforces 429 rate limits |
| **15** | Automated Test Suite | Implement automated unit, API integration, RBAC security, and Playwright E2E tests covering every case in `ACCEPTANCE-TESTS.md` + axe-core WCAG 2.1 AA scan. | Steps 8–14 | No | 100% pass rate in CI |
| **16** | CI/CD Pipelines | Create GitHub Actions / Azure DevOps workflows: PR gate (`lint`, `test`, `audit`, `build`) → Deploy to `staging` slot → Run Playwright smoke suite against staging → Manual approval → Zero-downtime slot swap to `prod`. | Steps 2, 15 | No | End-to-end staging deploy + slot swap verified |
| **17** | Security & Pen Testing | Execute OWASP ZAP / security verification against `staging`, verify zero secrets in repo/logs, test PITR database restore drill, verify Application Insights alerts (5xx spike, failed auth spike, function failures). | Step 16 | No | Zero High/Critical security findings; DB restore drill documented |
| **18** | Production Cutover | Final content review with Tourism Saskatchewan staff, DNS cutover to Azure Front Door, verify `/sitemap.xml` & `/robots.txt` on production domain, monitor 48h hypercare dashboards. *(Leave `googleai.tourismsask.com` untouched unless explicitly instructed by Tourism Saskatchewan.)* | Step 17 | No | Sign-off from Tourism Saskatchewan product & security owners |
