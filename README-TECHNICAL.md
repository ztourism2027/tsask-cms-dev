# Tourism Saskatchewan — Technical Overview & Developer Guide

> **Audit Scope & Provenance:** This document was produced from a direct, read-only source inspection of the Tourism Saskatchewan Public Website & Enterprise CMS codebase (`28` project directories, `97` source/config/script/doc files, `1,127` bundled media assets, and `3` SQLite runtime files, excluding `node_modules` and `dist`). No production Tourism Saskatchewan infrastructure or secrets are included.

---

## 1. Executive Summary

This application is a **full-stack TypeScript web platform** combining:
1. **Tourism Saskatchewan Public Website**: A multi-section destination marketing portal modeled on `tourismsaskatchewan.com` featuring four Travel Zones, nine Experience Provider directories (`108` published operators), an Events directory (`25` published events), a Travel Offers directory (`39` published active offers), Sask Stories blog (`65` articles), static/editorial guide pages, unified site search, interactive DataTables with Tourism Saskatchewan-branded CSV/PDF/Print reporting, and an external Operator Intake Portal.
2. **Enterprise Content & Listing Management System (`/admin`)**: A role-based editorial portal (`Administrator`, `Editor`, `Reviewer`, `Author`) supporting WYSIWYG content authoring, live split-screen previews, modular page sections, immutable revision history with one-click rollback, multi-stage editorial workflows (`draft → in_review → approved → scheduled → published → archived`), scheduled background publishing, operator submission review queues, media library management, site/navigation configuration, and an append-only audit log.

### Dual Operating Modes
The application operates in two distinct modes verified in source (`server.ts`, `src/lib/api.ts`, `src/context/AuthContext.tsx`):

| Capability | Full-Stack Runtime (`server.ts` + SQLite) | Static Hosting Mode (GitHub Pages / CDN) |
| --- | --- | --- |
| Public Pages, Guides, Stories, Videos | Live from SQLite via `/api/public/*` | Static bundle + `dist/static-data/snapshot.json` |
| Operator Listings, Events, Travel Offers | Live SQLite queries with expiry filtering | Client-side filtering/sorting over `snapshot.json` |
| Unified Search & DataTables + CSV/PDF/Print | Live API + client-side `TsaskDataTable` | Client-side over `snapshot.json` + `TsaskDataTable` |
| Contact / Newsletter / Operator Submissions | Persisted to SQLite + disk `/uploads` | Simulated in-browser (`localStorage` fallback for demo) |
| CMS Administration (`/admin/*`) | Full CRUD, RBAC, Workflow, Revisions, Uploads | **Unavailable** — displays `"Static Hosting Mode Detected"` (`CmsAuthGate.tsx:96`) |
| Dynamic `sitemap.xml` & `robots.txt` | Generated on demand by Express (`server.ts:436-582`) | Pre-generated at build time by `scripts/generate-seo.mjs` |

---

## 2. Technology Stack & Exact Dependency Versions

Verified from `/package.json`, `/tsconfig.json`, and runtime environment inspection:

| Layer | Technology | Version (Observed) | Role & Notes |
| --- | --- | --- | --- |
| **Runtime** | Node.js / Bun | Node `v22.24.0`, Bun `1.4.5` | Lockfile is `bun.lock` (`npm` `10.9.9` also available) |
| **Language** | TypeScript | `^7.0.2` (in `package.json`) | `strict` NOT enabled (`tsconfig.json` uses `isolatedModules`, `noEmit`) |
| **Frontend UI** | React + React DOM | `19.0.1` | SPA rendered from `src/main.tsx` -> `src/App.tsx` |
| **Routing** | `react-router-dom` | `^7.18.7` | `BrowserRouter` with dynamic `basename` |
| **Build Tool** | Vite + `@vitejs/plugin-react` | `8.3.0` / `6.0.1` | Also mounted as middleware in dev inside `server.ts` |
| **Styling** | Tailwind CSS + `@tailwindcss/vite` | `4.3.3` | Design tokens via `@theme` in `src/index.css` |
| **Icons** | `lucide-react` | `^0.546.0` | All UI icons |
| **Reporting / Export** | `jspdf` + `jspdf-autotable` | `^4.2.1` / `^5.0.9` | Client-side landscape PDF & RFC-4180 CSV generation |
| **Backend Server** | Express + `tsx` | `^4.21.2` / `^4.21.0` | Monolithic `server.ts` (`3,850` lines) serving API + SPA |
| **Database** | `better-sqlite3` | `^13.2.0` | Local SQLite file `data/cms.db` in WAL mode |
| **File Uploads** | `multer` | `^2.5.0` | Disk storage to `/uploads`, 5 MB max, MIME + magic-byte check |
| **HTML Sanitization** | `sanitize-html` (server) + custom DOMParser (client) | `^2.18.2` | Server: `server/sanitize.ts`; Client: `src/lib/sanitizeClientHtml.ts` |
| **Env Loading** | `dotenv` | `^17.2.3` | Loaded via `import 'dotenv/config'` at `server.ts:1` |
| **Unused Packages** | `@google/genai` (`^2.4.0`), `motion` (`^12.23.24`) | Listed in `package.json` | **0 imports found** in `src/` or `server/`; safe to drop on migration |

---

## 3. Environment Variables & Configuration

Verified from `/.env.example`, `server.ts`, `server/auth.ts`, `vite.config.ts`, `src/config/site.ts`, `scripts/generate-seo.mjs`, and `scripts/verify-build.mjs`. **Never commit real secrets.**

| Variable Name | Scope | Default | Purpose |
| --- | --- | --- | --- |
| `APP_URL` | Server & Build scripts | Request host / GitHub Pages URL | Canonical origin for `robots.txt`, `sitemap.xml`, and SEO build |
| `NODE_ENV` | Server | `development` | `production` serves `dist/`; otherwise attaches Vite dev middleware |
| `CMS_ADMIN_EMAIL` | Server (`server/auth.ts:31`) | Unset | Optional non-interactive bootstrap admin email on startup |
| `CMS_ADMIN_PASSWORD` | Server (`server/auth.ts:32`) | Unset | Optional bootstrap admin password (must be `>= 10` chars; **resets password on every restart if kept set!**) |
| `VITE_BASE_PATH` | Vite build & SEO scripts | `/` (dev), `/tourism-saskatchewan-public-site/` (prod) | Subpath deployment prefix; **must be `/` for root Azure domains** |
| `VITE_SITE_URL` | Client (`src/config/site.ts:13`) | `window.location.origin` | Canonical URL fallback in `SeoHead` |
| `VITE_SUPABASE_URL` | `.env.example` only | Unset | **NOT IMPLEMENTED** in runtime code (0 references in `src/` or `server/`) |
| `VITE_SUPABASE_ANON_KEY` | `.env.example` only | Unset | **NOT IMPLEMENTED** in runtime code |
| `PORT` | **MISSING IN CODE** | Hardcoded `3000` (`server.ts:70`) | **Action required for Azure:** refactor `const PORT = 3000` to `Number(process.env.PORT) || 3000` |

---

## 4. Setup, Development, Build & Verification Commands

Verified from `/package.json` and live command execution:

```bash
# 1. Install dependencies (uses bun.lock; npm install also works)
bun install --frozen-lockfile

# 2. TypeScript type-check (observed: exit 0, 0 errors)
bun run lint        # runs: tsc --noEmit

# 3. Start full-stack development server (Express + Vite middleware on http://localhost:3000)
bun run dev         # runs: tsx server.ts

# 4. Production build (Vite bundle + static SQLite snapshot + sitemap/robots/404/.nojekyll)
VITE_BASE_PATH="/" APP_URL="https://your-azure-domain.com" bun run build
# runs: vite build && tsx scripts/export-static-data.ts && node scripts/generate-seo.mjs

# 5. Automated post-build audit (checks asset resolution, sitemap, secrets, no draft leaks)
bun run verify      # runs: node scripts/verify-build.mjs

# 6. Start full-stack production server (serves dist/ + /api/* + SQLite on port 3000)
NODE_ENV=production bun run start   # runs: tsx server.ts

# 7. Dependency security audit (observed: 0 vulnerabilities across 309 packages via bun audit)
bun audit
```

---

## 5. Companion Technical Documentation Suite

This technical handoff consists of 11 modular root documents:

| Document | Contents |
| --- | --- |
| `README-TECHNICAL.md` | This file — system overview, stack, environment variables, commands |
| `ARCHITECTURE.md` | System diagrams, dual-mode architecture, request lifecycles, data flows |
| `FRONTEND-SPECIFICATION.md` | Complete route inventory, design system tokens, component catalog, interactive states |
| `CMS-FUNCTIONAL-SPECIFICATION.md` | All 10 CMS modules, workflow state machine, RBAC matrix (UI vs Server), business rules |
| `DATABASE-SPECIFICATION.md` | Exact SQLite DDL (14 tables), Mermaid ER diagram, seed counts, integrity gaps, Supabase diff |
| `API-REFERENCE.md` | Full catalog of all 53 Express routes with auth, validation, fictional payloads, errors |
| `SECURITY-AND-OPERATIONS.md` | Security audit findings, background jobs, file/media handling, SEO/a11y/perf, build ops |
| `AZURE-MIGRATION-PLAN.md` | Target Azure architecture options, service mapping, 18-step ordered migration plan |
| `ACCEPTANCE-TESTS.md` | Feature-parity checklist and end-to-end verification test suite |
| `SOURCE-INVENTORY.md` | Complete repository tree and file-by-file responsibility & migration disposition matrix |
| `IMPLEMENTATION-HANDOFF.md` | Step-by-step execution playbook for the next AI agent in a Microsoft/Azure environment |

---

## 6. Known Limitations & Gaps Observed in Current Codebase

- **No Automated Unit/Integration Tests**: There is no Jest/Vitest/Playwright test suite in `package.json`. Only TypeScript checking (`tsc --noEmit`) and post-build static verification (`scripts/verify-build.mjs`) exist.
- **No Git History Accessible in Container**: `.git` is absent from this workspace container; commit history is `UNKNOWN`.
- **Single-Instance Local State**: SQLite (`data/cms.db`), local disk uploads (`/uploads`), in-memory rate-limit buckets (`rateBuckets` Map in `server.ts:80`), and in-process `setInterval` publishing (`server.ts:251`) cannot scale horizontally across multiple Azure instances without migration to Azure SQL / PostgreSQL, Azure Blob Storage, Azure Cache for Redis / Front Door WAF, and Azure Functions / Container Apps Jobs.
- **Outdated Existing Docs**: `/docs/ARCHITECTURE.md` predates `business_listings`, `event_listings`, `travel_offers`, `operator_submissions`, `site_config`, `TsaskDataTable`, and static snapshot fallback. Treat the 11 new root specifications as the authoritative source of truth.
