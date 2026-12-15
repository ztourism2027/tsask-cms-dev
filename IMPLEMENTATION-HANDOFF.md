# Implementation Handoff Playbook — Next AI Agent (Microsoft / Azure Environment)

> **Audience:** This guide is written directly for the next AI software engineering agent rebuilding and deploying the Tourism Saskatchewan Public Website & Enterprise CMS in a **Microsoft / Azure** engineering environment.

---

## 1. Mission & Non-Negotiable Preservation Rules

Your objective is to deliver a **production-grade Microsoft Azure deployment** of the Tourism Saskatchewan Public Website & Enterprise CMS with **100% functional and visual parity** while remediating the prototype's single-host SQLite, disk-upload, custom-auth, and RBAC gaps.

### What You MUST Preserve Verbatim
1. **Brand Identity & Design System (`FRONTEND-SPECIFICATION.md`, `src/index.css`)**:
   - Exact colour tokens (`#00558C` Primary Blue, `#003457` Deep Navy, `#41B6E6` Living Skies, `#046A38` Saskatchewan Green, `#C5A900` Gold, `#343A40` Treaty Band, `#212529` Footer Legal, and Dark Mode surfaces `#081018`–`#273E54`).
   - Exact navigation hierarchy: 4 top-level Mega-Menus (`Get Inspired`, `Things to Do`, `Places to Go`, `Trip Planning`), `Map`, `Search`, OS-aware Light/Dark toggle, `CMS Admin` in header AND next to `Sitemap` in footer, and the **Fish & Hunt Viewer Discretion Modal**.
   - Exact public URL structure (all 68+ static routes + `/listings/:slug`, `/events/:slug`, `/travel-offers/:slug`, `/blog/:slug`, `/places-to-go/travel-zones/:slug`, `/campaigns/:slug`, `/page/:slug`, `/operator-submission`).
2. **Tourism Saskatchewan DataTables & Reporting (`TsaskDataTable.tsx`, `reportExport.ts`)**:
   - Search, sort, page size (`5/10/15/20/50/All`), formula-safe CSV, Print view modal, and the `#046A38` green landscape PDF report with `TOTALS` row and `AUTHENTICATED WORKFLOW APPROVAL EVIDENCE` table.
3. **Business Rules (`CMS-FUNCTIONAL-SPECIFICATION.md`)**:
   - Never expose unpublished drafts or expired Travel Offers (`valid_until < today`) on any public route, search endpoint, or `/sitemap.xml`.
   - Block publishing/scheduling expired Travel Offers and past Events server-side.
   - Maintain atomic deactivation cascade (archiving an operator listing via intake approval automatically archives linked published travel offers with revision snapshots).
4. **Protected Live Domain Rule**:
   - **Never** modify DNS, CNAME, or repository targets for `https://googleai.tourismsask.com/`.

---

## 2. Reading Order Before Writing Any Code

Read these root specifications in order before scaffolding the Azure repository:
1. `README-TECHNICAL.md` — Stack, env vars, commands.
2. `ARCHITECTURE.md` — System topology & request/intake sequences.
3. `AZURE-MIGRATION-PLAN.md` — Target Azure architecture & 18-step execution sequence.
4. `DATABASE-SPECIFICATION.md` — Exact 14-table relational schema & integrity fixes.
5. `API-REFERENCE.md` — Complete 53-endpoint REST contract.
6. `CMS-FUNCTIONAL-SPECIFICATION.md` — All 10 CMS modules, workflow state machine, and RBAC rules.
7. `FRONTEND-SPECIFICATION.md` — Complete routes, design tokens, and component contracts.
8. `SECURITY-AND-OPERATIONS.md` — 13 security/ops findings (`SEC-01` through `SEC-13`) that MUST be fixed during the rebuild.
9. `ACCEPTANCE-TESTS.md` — Required automated verification suite.
10. `SOURCE-INVENTORY.md` — Exact reuse/refactor/replace/retire disposition of every existing file.

---

## 3. Recommended Target Stack Decisions (Confirm With Human First)

Before scaffolding backend code, verify these 4 choices with the project owner (documented in `AZURE-MIGRATION-PLAN.md`):
1. **Backend Language:**
   - *Fastest Path:* **Node.js 22 + TypeScript (Express/Fastify + Prisma/Drizzle)** — reuses `src/types/cms.ts`, `server/sanitize.ts`, and seed data directly.
   - *Microsoft-Native Path:* **ASP.NET Core 9 (C#) + Entity Framework Core 9** — aligns with Microsoft enterprise shops while keeping the React 19 SPA untouched against the exact JSON contract in `API-REFERENCE.md`.
2. **Managed Database:** **Azure SQL Database** (if C#/EF Core) OR **Azure Database for PostgreSQL Flexible Server** (if Node/TS; `/supabase/migrations/001_initial_schema.sql` already has 9 of the 14 tables in Postgres syntax).
3. **Identity Provider:** **Microsoft Entra ID** (4 App Roles: `CMS.Administrator`, `CMS.Editor`, `CMS.Reviewer`, `CMS.Author`) via `@azure/msal-react` + backend JWT validation.
4. **Azure Region:** **Canada Central** (`canadacentral`) for Canadian public-sector data residency.

---

## 4. Mandatory Fixes to Apply During Rebuild (Do Not Copy Prototype Bugs!)

Ensure every single one of these verified defects from the prototype is resolved in your new implementation:
1. **Fix `SEC-01` (RBAC Bypass):** In `POST /api/admin/submissions/:id/review`, restrict `decision: "approve_publish"` strictly to `CMS.Administrator`. Allow `CMS.Editor` and `CMS.Reviewer` only `approve_draft` and `reject`.
2. **Fix `SEC-02` (Public Upload Security):** Route `/api/public/operator-submissions/upload` to an Azure Blob `quarantine-uploads` container with Defender for Storage malware scanning, EXIF stripping/re-encoding, CAPTCHA validation, and a 72-hour lifecycle deletion policy for unreferenced uploads.
3. **Fix `SEC-03` (Security Headers):** Configure `Content-Security-Policy`, `Strict-Transport-Security`, and `X-Frame-Options: DENY` / `frame-ancestors 'none'`.
4. **Fix `SEC-04` (Audit Log RBAC):** Restrict `GET /api/admin/audit` to `CMS.Administrator` (and optionally `CMS.Reviewer`/`CMS.Editor`, never `CMS.Author`).
5. **Fix `SEC-05` (Distributed Rate Limiting):** Remove in-memory `rateBuckets` Map; enforce rate limits in Azure Front Door WAF (+ Redis if granular per-user API throttling is needed).
6. **Fix `SEC-06` (Destructive Startup Seeding):** Never run `DELETE FROM ... WHERE author_id = 'system-seed'` on app startup. Provide a standalone `npm run db:seed` / `dotnet ef` CLI command.
7. **Fix `SEC-09` (ACID Transactions & Revision Uniqueness):** Wrap submission approval cascades and revision creation in database transactions; add `UNIQUE(entity_id, version_number)` constraints on all 4 revision tables.
8. **Fix `SEC-10` (Dynamic Port & Graceful Shutdown):** Bind `process.env.PORT` (or ASP.NET `ASPNETCORE_URLS`), expose `/healthz` and `/readyz`, and handle `SIGTERM` cleanly.
9. **Fix `SEC-12` (Complete Revision Rollback):** Ensure `listing` restore restores ALL 27 fields (including `gallery`, `latitude`, `longitude`, `amenities`, `activities`, `socialLinks`, `travelZone`, `listingType`) and `event` restore never falls back to invalid `'all'` travel zone.
10. **Align WYSIWYG & Sanitizer (`CMS-FUNCTIONAL-SPECIFICATION.md §4.7`):** Either upgrade `RichTextEditor.tsx` from deprecated `document.execCommand` to **TipTap** or align its toolbar with the server `sanitizeRichHtml` tag/attribute allowlist so formatting is never silently stripped on save.
11. **Remove Unused Prototype Artifacts:** Drop unused `@google/genai` and `motion` packages, remove `src/lib/staticDataFallback.ts`, `scripts/export-static-data.ts`, and GitHub Pages subpath defaults (`VITE_BASE_PATH` must default to `'/'`).

---

## 5. Step-by-Step Execution Order for the Next AI Agent

Execute in strict dependency order (maps directly to `AZURE-MIGRATION-PLAN.md §3`):

1. **Provision & IaC (`infra/`):** Write Bicep templates for Canada Central (`main.bicep` + `dev`/`staging`/`prod` parameter files) with Managed Identities, Key Vault, DB, Blob Storage + Defender, App Service (staging + prod slots), Function App, Front Door + WAF, and Application Insights.
2. **Schema & One-Time Seeder:** Implement all 14 tables with migrations, proper FKs, `CHECK` constraints, `UNIQUE` revision constraints, and full-text indexes. Build a one-time seed script importing `INITIAL_*` + `REAL_*` data and upload all `1,127` images to Blob `public-media`.
3. **Backend API & Auth:** Implement modular API routes matching `API-REFERENCE.md`, Entra ID JWT/App Role authorization, server-side HTML sanitization (`server/sanitize.ts` allowlist), transactional workflows, and Azure Blob upload integration.
4. **Azure Functions:** Build the 1-minute `ScheduledPublisher` Timer Function (with row-level DB locking), `QuarantineImageProcessor` Blob Function, and nightly `ExpiredOfferArchiver` Timer Function.
5. **Frontend Integration:** Port `src/` directly; swap `AuthContext.tsx` to MSAL React; point `api.ts` and `resolveAssetUrl()` at the Azure API and Front Door CDN; lazy-load `/admin/*` and `jspdf`; add server-side OG meta injection for deep links.
6. **Verification Gate:** Implement and pass 100% of `ACCEPTANCE-TESTS.md` (unit, integration, RBAC matrix, Playwright E2E, axe-core WCAG 2.1 AA, and OWASP security checks) before swapping `staging` → `prod`.
