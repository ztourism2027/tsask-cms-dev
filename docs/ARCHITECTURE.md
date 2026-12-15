# Architecture & System Design — Tourism Saskatchewan Web & Enterprise CMS

## 1. Architectural Overview

This platform is built as a clean, independently developed **React + TypeScript + Vite** frontend paired with a **Node.js + Express + SQLite** isolated test backend (`server.ts`), alongside a production-target **Supabase PostgreSQL + Row-Level Security (RLS)** migration schema (`supabase/migrations/001_initial_schema.sql`).

### Key Architectural Trade-Offs

- **Separated Public vs. Admin Surfaces**: The public Tourism Saskatchewan site (`/`, `/places-to-go/*`, `/things-to-do/*`, `/plan-your-trip`, `/stories/*`, `/campaigns/*`) fetches strictly from public endpoints (`/api/public/*`) that filter `status = 'published'`. The CMS administration interface (`/admin/*` and `/preview/:id`) communicates exclusively with authenticated `/api/admin/*` endpoints.
- **Why Express + SQLite for Local/Demo Testing (vs. Static GitHub Pages Alone)**: A static GitHub Pages host cannot securely enforce authentication, role-based access control, server-side HTML sanitization, private draft previews, file upload validation, or scheduled publishing. Running Express + SQLite locally provides real relational persistence and backend security enforcement immediately without requiring external cloud credentials.
- **Migration Path to Supabase**: When an isolated Supabase project is approved after Canadian residency and governance review, `supabase/migrations/001_initial_schema.sql` provides the equivalent relational schema and RLS policies.
- **SEO & Crawlability Evaluation**: Client-side SPAs update `<title>`, meta descriptions, canonical links, OpenGraph tags, and JSON-LD dynamically via `SeoHead`. Dynamic `/sitemap.xml` and `/robots.txt` are served by Express and also generated at build time (`scripts/generate-seo.mjs`). For high-volume public search indexing in production, static pre-rendering or SSR (e.g., Vite SSR or Next.js) is recommended as a Phase 2 production enhancement.

## 2. Directory Structure

- `server.ts` — Express API server, security headers, rate limiting, file upload validation, scheduled publisher worker, dynamic `/sitemap.xml` & `/robots.txt`, Vite dev middleware.
- `server/db.ts` — SQLite (`better-sqlite3`) schema, foreign keys, indexes, parameterized prepared queries, revision snapshots, and append-only audit logging.
- `server/auth.ts` — `scrypt` password hashing, opaque SHA-256 hashed Bearer session tokens, one-time first-run administrator bootstrap, and RBAC policy enforcement.
- `server/sanitize.ts` — Server-side HTML sanitization (`sanitize-html`), URL protocol allowlisting, slug normalization, and structured section sanitization.
- `server/seedData.ts` — Synthetic demonstration content modeled on Tourism Saskatchewan’s public information architecture + newly generated demonstration photography.
- `src/components/layout/` — Reusable public `SiteHeader` (dropdowns, mobile drawer, Search, Theme Toggle, distinct `CMS Admin` link), `SiteFooter`, and `PublicLayout`.
- `src/components/public/` — `PageSectionRenderer`, `MediaImage` (subpath-safe with fallback), and `SeoHead`.
- `src/components/cms/` — `CmsLayout`, accessible `RichTextEditor`, visual `SectionBuilder` (8 section types), `LivePreviewFrame` (Desktop/Mobile), and `MediaPickerModal`.
- `src/pages/public/` — Homepage, Places to Go, Things to Do, Plan Your Trip, Sask Stories, Dynamic Content Page, Search, Contact, About/Accessibility/Privacy, 404.
- `src/pages/cms/` — Auth Gate (First-Run Bootstrap + Sign-In), Dashboard, Content List, Full Content Editor, Media Library, Audit Trail, Users & Roles (RBAC), and Protected Private Preview.
- `supabase/migrations/001_initial_schema.sql` — PostgreSQL + RLS migration ready for cloud evaluation.

## 3. Public & Administrative Route Inventory

### Public Routes (Indexable)
| Route | Page Type | Data Source |
| :--- | :--- | :--- |
| `/` | Homepage | Published destinations & Sask Stories |
| `/places-to-go` | Regional Hub | Published destinations & experiences |
| `/places-to-go/:slug` | Destination Detail | Published destination by slug |
| `/things-to-do` | Experiences Hub | Curated experience themes + published items |
| `/things-to-do/:slug` | Experience Detail | Published experience by slug |
| `/plan-your-trip` | Travel Planning | Four-season planning & accessibility info |
| `/stories` | Editorial Listing | Published articles with category filters |
| `/stories/:slug` | Editorial Article | Published article by slug |
| `/campaigns/:slug` | Campaign Landing | Published campaign by slug |
| `/page/:slug` | Standard CMS Page | Published standard page by slug |
| `/search` | Site Search | Server-side search over published records |
| `/about`, `/contact`, `/accessibility`, `/privacy` | Informational & Contact | Static governance copy + `/api/public/contact` |

### Administrative & Private Routes (`noindex, nofollow`, Auth Required)
- `/admin` — Editorial Dashboard (real database counts & recent activity)
- `/admin/content`, `/admin/content/new`, `/admin/content/:id` — Content list, editor, page builder, workflow, revisions
- `/admin/media` — Media Library (upload, search, edit metadata, delete)
- `/admin/audit` — Append-only audit log
- `/admin/users` — RBAC permissions matrix & Administrator user provisioning
- `/preview/:id` — Protected full-screen private draft preview

## 4. Reference Website Inspection Disclosure

Public information architecture was inspected via web search against `https://www.tourismsaskatchewan.com/` for primary navigation zones (*Places to Go*, *Things to Do*, *Plan Your Trip*, *Sask Stories*, and footer governance links including *Contact Us*, *Privacy Policy / FOIP*, *Accessibility*, and *About Us*). Not every individual listing page, booking partner integration, or interactive PDF download on `tourismsaskatchewan.com` was inspected or replicated; all content in this repository is clearly labeled demonstration copy.
