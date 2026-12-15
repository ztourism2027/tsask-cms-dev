# Board Demonstration & Verification Checklist

## 1. Board Demonstration Walkthrough (5–10 Minutes)

1. **Public Destination Experience**: Open `/` to showcase the Saskatchewan *Land of Living Skies* hero, four official travel zones, Indigenous heritage spotlight, and live CMS-backed Sask Stories.
2. **Navigation & Discovery**: Test `Places to Go` and `Things to Do` dropdowns, mobile menu responsiveness, site-wide `/search`, and the validated `/contact` visitor inquiry form.
3. **Automatic & Manual Light/Dark Themes**: Toggle the compact icon-only theme button in the top navigation bar; verify crisp legibility across public pages, dropdowns, forms, and CMS views without page-load flash.
4. **Server-Enforced CMS Sign-In & RBAC**: Click the distinct **CMS Admin** link beside the theme toggle -> complete First-Run Administrator setup (no hardcoded password) -> navigate to **Users & Roles** to review the server-enforced RBAC matrix and optionally provision sandbox Author, Editor, and Reviewer accounts.
5. **Visual Page Builder & Private Draft Preview**: Open **Pages & Articles**, edit or create a draft using the Rich-Text Editor and Visual Section Builder, and toggle **Desktop / Mobile Live Preview**. Confirm that drafts return `404` on public URLs and do not appear in `/search` or `/sitemap.xml`.
6. **Editorial Workflow & Publishing**: Submit a draft for review (`Draft → In Review`), approve (`In Review → Approved`), and publish (`Approved → Published`). Refresh the public site and `/sitemap.xml` to see the newly published item appear immediately.
7. **Media Library, Revisions & Audit Trail**: Upload a test image with alt text, inspect version snapshots, restore an earlier revision, and verify the append-only **Audit Trail** logs every action.

## 2. Requirements Verification Matrix

| Requirement Area | Status | Notes |
| :--- | :--- | :--- |
| Independent Clean Architecture (React + TS + Vite + Express + SQLite) | **PASS** | Built from scratch; zero external prototype reuse. |
| Public Website Pages, Navigation & Zero Dead Links | **PASS** | All header dropdowns, mobile menus, cards, breadcrumbs, search, contact, and footer links wired. |
| Automatic OS Theme + Manual Toggle + Persistence | **PASS** | Pre-paint `<head>` script prevents FOUC; live `prefers-color-scheme` listener + persisted manual override. |
| CMS Dashboard with Real Backend Counts | **PASS** | Queries SQLite directly for Total, Draft, In Review, Approved, Scheduled, Published, and recent audit activity. |
| Rich-Text Editor + Backend HTML Sanitization | **PASS** | Supports H2/H3, bold, italic, lists, blockquotes, links, tables, images; sanitized via `sanitize-html` on server. |
| Visual Section Page Builder (8 Section Types) | **PASS** | Add, edit, reorder, duplicate, and remove sections rendered identically on public site and live preview. |
| Actual Page Preview (Desktop & Mobile) | **PASS** | Renders live draft state in exact public components; `/preview/:id` protected by Bearer auth. |
| Media Library with Validated Uploads | **PASS** | Real disk storage under `/uploads/`, 5 MB cap, MIME + magic-byte validation, mandatory alt text. |
| Workflow (`Draft → In Review → Approved → Published`) + Scheduled Publisher | **PASS** | Server-enforced transitions + background Express scheduler interval (independent of browser tabs). |
| Version History & Append-Only Audit Trail | **PASS** | Full snapshot history and authorized restore without erasing audit history. |
| SEO Metadata, Canonical URLs, `/sitemap.xml`, `/robots.txt` | **PASS** | Dynamic Express endpoints + build-time static generator (`scripts/generate-seo.mjs`); drafts & `/admin` excluded. |
| Supabase Cloud Provisioning & Live RLS Test | **BLOCKED** | Schema & RLS policies written in `supabase/migrations/001_initial_schema.sql`; requires isolated Supabase credentials. |
| WSS 2.0 Specification Verification | **BLOCKED** | Requires confirmation of the exact specification document intended by "WSS 2.0". |
| Public GitHub Pages / Production Deployment | **BLOCKED** | Intentionally held per project boundary until testing review and organizational authorization. |
