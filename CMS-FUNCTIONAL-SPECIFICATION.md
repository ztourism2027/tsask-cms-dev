# CMS Functional Specification — Tourism Saskatchewan Enterprise CMS

> **Priority Reference:** This specification captures the complete editorial workflows, module behavior, RBAC enforcement (UI vs. server), and business rules directly verified in `/server.ts`, `/server/auth.ts`, `/server/db.ts`, `/src/pages/cms/*`, and `/src/components/cms/*`.

---

## 1. CMS Modules Inventory (10 Administration Modules + 2 Private Previews)

All CMS routes are wrapped by `<CmsAuthGate />` (`src/pages/cms/CmsAuthGate.tsx`) and rendered inside `<CmsLayout />` (`src/components/cms/CmsLayout.tsx`).

| # | Sidebar Label | Route(s) | Page Component | Key Capabilities |
| --- | --- | --- | --- | --- |
| 1 | **Dashboard** | `/admin` | `CmsDashboard.tsx` | Aggregate KPI counters across Pages, Listings, Events & Offers (Draft, In Review, Approved, Scheduled, Published, Archived, Media count); Incomplete Listings data-quality warning counter; 10 most recent changes across all 4 entities; 10 most recent audit log events |
| 2 | **Operator Intake** | `/admin/submissions` | `CmsSubmissionsManager.tsx` | Unified intake & review queue for external (`/operator-submission`) and staff-entered (`source_channel='cms_intake'`) operator submissions. Filters by status (`pending_review`, `approved_published`, `approved_draft`, `rejected`), submission type (`new_listing`, `update_listing`, `deactivate_listing`, `travel_offer`), operating status (`active`, `inactive`), and search. Embedded `OperatorIntakeForm` for staff entry. Uses `TsaskDataTable` + CSV/PDF/Print export |
| 3 | **Operator Listings** | `/admin/listings`, `/admin/listings/new`, `/admin/listings/:id` | `CmsListingsList.tsx`, `CmsListingEditor.tsx` | Full CRUD for the 9 Experience Provider categories across 4 Travel Zones. Data-quality filter (`incomplete=true`). Editor includes `RichTextEditor`, `MediaPickerModal` (primary photo + up to 12 gallery photos), GPS coordinates, contact/social/hours/amenities/activities/accessibility, SEO metadata, live Desktop/Mobile `ListingLivePreviewFrame`, workflow controls, and immutable `listing_revisions` rollback |
| 4 | **Events** | `/admin/events` | `CmsEventsManager.tsx` | Combined `TsaskDataTable` (with CSV/PDF/Print) + create/edit workspace for events, start/end dates & times, venue, recurrence, organizer, linked `relatedListingId`, workflow actions, `event_revisions` rollback, and permanent delete |
| 5 | **Travel Offers** | `/admin/offers` | `CmsOffersManager.tsx` | Combined `TsaskDataTable` (with CSV/PDF/Print) + full WYSIWYG (`RichTextEditor`) + real-time Desktop/Mobile `OfferLivePreviewFrame` + linked operator selector (`operatorListingId`), `validFrom`/`validUntil` date enforcement, workflow controls, `offer_revisions` rollback, and permanent delete |
| 6 | **Pages & Stories** | `/admin/content`, `/admin/content/new`, `/admin/content/:id` | `CmsContentList.tsx`, `CmsContentEditor.tsx` | Manages 5 `content_type` values (`destination`, `article`, `experience`, `campaign`, `page`). Supports duplicate (`POST /duplicate`), `RichTextEditor`, 8-type modular `SectionBuilder`, `MediaPickerModal`, split Desktop/Mobile `LivePreviewFrame`, workflow transitions, and `content_revisions` rollback |
| 7 | **Site & Navigation** | `/admin/navigation` | `CmsNavigationSettings.tsx` | Live editor for `site_config` (`key='public_site'`): Homepage Hero Banner (heading, subheading, location tag, image/alt), Seasonal Split Banner, Travel Zones headings, CTA Banner heading, `#ExploreSask` title, Newsletter copy, Treaty Land Acknowledgement, and dynamic Footer Helpful Links (up to 12 links with `external` & `requiresDiscretion` flags). Updates live site immediately (no draft/review staging) |
| 8 | **Media Library** | `/admin/media` | `CmsMediaLibrary.tsx` | Search/category filter, JPEG/PNG/WebP upload (5 MB max, mandatory alt text `>= 4` chars), metadata edit (alt text, caption, category), and deletion (also unlinks disk file if `/uploads/*`) |
| 9 | **Audit Trail** | `/admin/audit` | `CmsAuditLog.tsx` | Read-only append-only event log (latest 120 rows) filterable by action prefix (`all`, `content.`, `workflow.`, `revision.`, `media.`, `auth.`, `user.`) |
| 10 | **Users & Roles** | `/admin/users` | `CmsUsersRoles.tsx` | Displays server-supplied `ROLE_CAPABILITIES` matrix to all authenticated users; Administrator-only user table, Create User form (password `>= 10` chars), and "Provision Sandbox Role Accounts" helper (`author@`, `editor@`, `reviewer@demo.tourismsask.local`) |
| P1 | **Private Page Preview** | `/preview/:id` | `CmsPrivatePreview.tsx` | Authenticated full-page preview of draft/in-review/scheduled/archived `content_items` (`Cache-Control: no-store`, `noindex`) |
| P2 | **Private Listing Preview** | `/preview/listing/:id` | `CmsListingPreview.tsx` | Authenticated full-page preview of draft/in-review/scheduled/archived `business_listings` (`Cache-Control: no-store`, `noindex`) |

---

## 2. Editorial Workflow & Content Lifecycle State Machine

Implemented centrally in `computeWorkflowTransition()` (`server.ts:289-393`) and shared across Pages, Operator Listings, Events, and Travel Offers.

```mermaid
stateDiagram-v2
    [*] --> draft : Create (POST) / Duplicate

    draft --> in_review : submit_review<br/>(Author [own], Editor, Admin)
    archived --> in_review : submit_review<br/>(Editor, Admin)

    in_review --> approved : approve<br/>(Reviewer, Admin)
    in_review --> draft : reject [note required]<br/>(Reviewer, Admin)
    approved --> draft : reject [note required]<br/>(Reviewer, Admin)

    approved --> scheduled : schedule [future ISO timestamp]<br/>(Admin only; blocked if expired)
    scheduled --> published : Server Scheduler (every 15s + read hook)<br/>OR manual publish (Admin)
    approved --> published : publish<br/>(Admin only; blocked if expired)

    draft --> published : Direct publish (Admin ONLY on Events & Offers)<br/>allowAdminDirectPublish = true
    in_review --> published : Direct publish (Admin ONLY on Events & Offers)
    archived --> published : Direct publish (Admin ONLY on Events & Offers)

    published --> draft : unpublish<br/>(Editor, Admin)
    scheduled --> draft : unpublish<br/>(Editor, Admin)
    published --> archived : archive<br/>(Editor, Admin)
    draft --> archived : archive<br/>(Editor, Admin)
    in_review --> archived : archive<br/>(Editor, Admin)
    approved --> archived : archive<br/>(Editor, Admin)
    scheduled --> archived : archive<br/>(Editor, Admin)
```

### Critical Workflow Nuances Verified in Source
1. **Strict 4-Eyes Approval vs. Direct Admin Publish**:
   - **Pages & Operator Listings** (`server.ts:1812, 2163`): `allowAdminDirectPublish` is `false`/omitted — even an **Administrator** MUST transition `draft → in_review → approved → published`.
   - **Events & Travel Offers** (`server.ts:2509, 2876`): `allowAdminDirectPublish: true` — an **Administrator** can publish directly from `draft`, `in_review`, `approved`, `scheduled`, or `archived` (subject to expiry guards).
2. **Unpublish/Archive Guard Detail (`server.ts:381-387`)**: `unpublish` transitions any status to `draft` and clears `scheduled_publish_at` (retains existing `published_at`); `archive` transitions any status to `archived` and clears `scheduled_publish_at`.
3. **Revision Snapshots on Workflow Transitions**:
   - **Events** (`server.ts:2533`) and **Travel Offers** (`server.ts:2891`) automatically record a new revision snapshot whenever status transitions via `/workflow`.
   - **Pages** (`server.ts:1805-1846`) and **Listings** (`server.ts:2156-2198`) do **NOT** create a revision snapshot on `/workflow` transitions (only on `POST`, `PUT`, and `restore`).
4. **Hard Delete vs. Archive Only**:
   - **Pages & Listings**: No `DELETE` endpoint exists (archive-only retention).
   - **Events, Offers, Submissions, Media**: Hard `DELETE` endpoints exist and are authorized for both `administrator` AND `editor`.

---

## 3. Roles & Permissions Matrix (UI vs. Server Enforcement)

Four roles exist (`server/auth.ts:141-214`): `administrator`, `editor`, `reviewer`, `author`.

| Action / Resource | Admin | Editor | Reviewer | Author | Enforcement Verification (UI vs. Server) |
| --- | :---: | :---: | :---: | :---: | --- |
| View CMS Dashboard, Lists, Previews | Yes | Yes | Yes | Yes | **Server:** `requireAuth` on all `GET /api/admin/*` (except `/users`). **UI:** `CmsLayout` shows all 10 nav items to all roles. |
| Create Page / Listing / Event / Offer | Yes | Yes | No | Yes (draft) | **Server:** `requireRoles('administrator','editor','author')`. **UI:** Create buttons guarded by `canCreate`. |
| Edit Own Draft | Yes | Yes | No | Yes | **Server:** `author` allowed ONLY if `existing.author_id === user.id && existing.status === 'draft'`. |
| Edit Others' or Non-Draft Items | Yes | Yes | No | No | **Server:** Enforced on `PUT` for pages (`:1702`), listings (`:2059`), events (`:2405`), offers (`:2774`). |
| Duplicate Page | Yes | Yes | No | No | **Server:** `requireRoles('administrator','editor')` (`:1772`). **UI:** `canDuplicate` guard. |
| Submit for Review (`submit_review`) | Yes | Yes | No | Own drafts | **Server:** `computeWorkflowTransition` (`:313-324`). |
| Approve / Return to Draft (`reject`) | Yes | No | Yes | No | **Server:** `computeWorkflowTransition` (`:325-346`). Note required on `reject`. |
| Publish Live / Schedule | Yes | No | No | No | **Server:** `computeWorkflowTransition` (`:347-380`). |
| Unpublish / Archive | Yes | Yes | No | No | **Server:** `computeWorkflowTransition` (`:381-387`). |
| Restore Revision Snapshot | Yes | Yes | No | No | **Server:** `requireRoles('administrator','editor')` on all 4 restore routes. |
| Delete Event / Offer / Submission / Media | Yes | Yes | No | No | **Server:** `requireRoles('administrator','editor')`. |
| Upload Media Asset | Yes | Yes | No | Yes | **Server:** `requireRoles('administrator','editor','author')` (`:3555`). |
| Edit Media Metadata / Delete Media | Yes | Yes | No | No | **Server:** `requireRoles('administrator','editor')` (`:3604, :3632`). |
| Create Staff Operator Submission | Yes | Yes | No | Yes | **Server:** `requireRoles('administrator','editor','author')` (`:3060`). |
| **Review & Publish Operator Submission** | **Yes** | **Yes (!)** | **No (!)** | **No** | **INCONSISTENCY FOUND (`server.ts:3152`):** `POST /api/admin/submissions/:id/review` allows `editor` to choose `decision: 'approve_publish'`, bypassing Administrator-only publishing! Also excludes `reviewer` role. **Fix on Azure.** |
| Edit Global Site & Navigation Config | Yes | Yes | No | No | **Server:** `requireRoles('administrator','editor')` (`:3766`). Immediately modifies live site. |
| **View Audit Trail (`GET /api/admin/audit`)** | **Yes** | **Yes** | **Yes** | **Yes (!)** | **INCONSISTENCY FOUND (`server.ts:3657`):** Only `requireAuth` is applied; `author` can view full security/auth audit logs (unlike `supabase/migrations/001_initial_schema.sql:326` which excludes `author`). **Restrict to Admin/Reviewer/Editor on Azure.** |
| List / Create Users & Seed Sandbox | Yes | No | No | No | **Server:** `requireRoles('administrator')` (`:3670, :3675, :3719`). **UI:** Non-admins see capability matrix + restricted message. |

---

## 4. Core CMS Business Rules & Edge Cases

1. **Strict Travel Offer Expiry Enforcement**:
   - `valid_until >= valid_from` validated on `POST`/`PUT` (`YYYY-MM-DD`).
   - `computeWorkflowTransition` blocks `publish` and `schedule` if `valid_until < todayYmd()` (`server.ts:2860, 2873`).
   - Background `runScheduledPublisher()` ignores scheduled offers whose `valid_until < today` (`server.ts:222`).
   - Public API (`GET /api/public/offers`, `GET /api/public/offers/:slug`, `/api/public/search`, `/sitemap.xml`) strictly appends `AND valid_until >= today` so expired deals **never** appear publicly.
2. **Event Date Enforcement**:
   - `end_date >= start_date` validated on `POST`/`PUT`.
   - Publishing or scheduling a past event (`end_date < todayYmd()`) is blocked server-side (`server.ts:2495, 2508`).
   - Public `/api/public/events` excludes past events by default unless `includePast=true`; `/api/public/events/:slug` still returns published past events with `isExpired: true` flag so detail page shows a "Past Event" banner.
3. **Operator Deactivation Cascade (`server.ts:3208-3274`)**:
   - When a reviewer approves a `deactivate_listing` submission (or any submission with `operatingStatus === 'inactive'`), the server matches the listing by `targetListingId` (or case-insensitive `businessName`), sets the listing to `status = 'archived'`, creates a `listing_revisions` snapshot, AND automatically archives every `published` `travel_offers` row linked via `operator_listing_id` (creating `offer_revisions` for each).
4. **Incomplete Listing Data-Quality Detection (`server.ts:1523, 1924`)**:
   - A listing is flagged incomplete if ANY of `address`, `phone`, `primary_image_alt`, or `short_description` is empty (`''`).
5. **Slug Uniqueness & Sanitization**:
   - Slugs are normalized via `sanitizeSlug()` (lowercase alphanumeric + hyphens, max 120 chars) and enforced `UNIQUE` per table (`409 Conflict` on collision; submission approval appends random 3-digit suffix on collision).
6. **Known Revision Rollback Gaps (Must Fix During Azure Rebuild)**:
   - **Listing Restore (`server.ts:2219-2246`)**: Restores only 14 fields; omits `listing_type`, `travel_zone`, `community`, `subcategories_json`, `gallery_json`, `postal_code`, `latitude`, `longitude`, `social_links_json`, `amenities_json`, and `activities_json`.
   - **Event Restore (`server.ts:2576`)**: Fallback value `'all'` for invalid `travelZone` violates the SQLite `CHECK` constraint (`travel_zone IN (...)`) and would throw a 500 error.
   - **Page Restore (`server.ts:1862-1866`)**: Does not restore `slug`, `content_type`, `region`, or `category`.
7. **WYSIWYG Editor Implementation (`src/components/cms/RichTextEditor.tsx`)**:
   - Uses browser `contentEditable` + `document.execCommand()` (`undo`, `redo`, `formatBlock`, `bold`, `italic`, `underline`, `removeFormat`, `justifyLeft/Center/Right`, lists, blockquote, `insertHTML` for links/images/tables/callouts) plus a raw HTML source toggle and live word/character counter.
   - Note: `<u>` and inline `text-align` styles produced by `execCommand` are stripped on save by server `sanitizeRichHtml` (`server/sanitize.ts:4-35`) because `u` and `style` are NOT in `ALLOWED_TAGS`/`ALLOWED_ATTRIBUTES`! Align the WYSIWYG toolbar and sanitizer allowlist during Azure migration (recommended: migrate to TipTap or Lexical).
