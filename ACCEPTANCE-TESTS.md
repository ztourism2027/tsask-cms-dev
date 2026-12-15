# Acceptance Tests & Feature-Parity Verification Suite

> **Purpose:** Comprehensive verification checklist and end-to-end test suite ensuring 100% feature parity, RBAC security, data integrity, and operational readiness when rebuilding Tourism Saskatchewan on Microsoft Azure.

---

## 1. Feature-Parity Master Checklist

### Public Website Parity
- [ ] Homepage renders all 9 bands from live `site_config` + published data (Hero, Sask Winter 101 SplitBanner, Passion Pursuits, 4 Travel Zones, Parks, Live Events & Offers, Featured Stories, `#ExploreSask` gallery, Newsletter bar).
- [ ] Header renders 4 Mega-Menus (`Get Inspired`, `Things to Do`, `Places to Go`, `Trip Planning`), Map link, inline Search overlay, Light/Dark toggle (persisted via `ts_theme_preference`), and CMS Admin button.
- [ ] Mobile viewport (`375×812`) renders accessible accordion drawer with zero horizontal overflow.
- [ ] Clicking any `Fish & Hunt Saskatchewan` link triggers `ViewerDiscretionModal` and blocks external navigation until user confirms.
- [ ] Footer displays official brand styling, live CMS-managed Helpful Links, official social brand icon colors, `Sitemap` + `CMS Admin` side-by-side, and Treaty 2/4/5/6/8/10 Land Acknowledgement band (`#343A40`).
- [ ] All 9 Experience Provider categories render all `108` published operators with Travel Zone, tag, community, search, sort, pagination, Card/DataTable toggle, and `/listings/:slug` detail pages with linked active events & offers.
- [ ] `/trip-planning/experience-providers/events` hides past events by default, reveals them when `includePast=true` is toggled, and marks expired events clearly on `/events/:slug`.
- [ ] `/trip-planning/travel-offers` and `/travel-offers/:slug` strictly serve **active non-expired** (`valid_until >= today`) published offers only; expired offers return `404`.
- [ ] `/blog` renders `65` Sask Stories with zone/tag facets, search, sort, pagination, and `/blog/:slug` article pages.
- [ ] `/photo-contest`, `/things-to-do/outdoor-activities/biking` (video + photos), `/videos`, all 16 Outdoor Activities guides, Parks guides, 8 Visitor Info guides, and `/sitemap` render with zero broken images (`naturalWidth > 0`) and zero console errors.
- [ ] `/search` returns unified paginated results across Pages, Listings, Events, and active Offers with category tabs and Travel Zone filter.
- [ ] `TsaskDataTable` on Listings, Events, Offers, and CMS modules supports global search, column sorting, page size (`5/10/15/20/50/All`), RFC-4180 formula-safe CSV export, Print modal, and Tourism Saskatchewan `#046A38` green landscape PDF report with `TOTALS` row and `AUTHENTICATED WORKFLOW APPROVAL EVIDENCE` table.
- [ ] `/contact-us`, `/newsletter-signup`, and `/operator-submission` validate inputs, persist records, and enforce rate limits.

### Enterprise CMS Parity
- [ ] Unauthenticated requests to every `/api/admin/*` route return `401 Unauthorized`; visiting `/admin/*` redirects/gates to sign-in (Entra ID SSO on Azure).
- [ ] All 10 CMS modules (`Dashboard`, `Operator Intake`, `Operator Listings`, `Events`, `Travel Offers`, `Pages & Stories`, `Site & Navigation`, `Media Library`, `Audit Trail`, `Users & Roles`) + 2 private preview routes (`/preview/:id`, `/preview/listing/:id`) function end-to-end.
- [ ] WYSIWYG editor + modular 8-type `SectionBuilder` + live Desktop/Mobile preview frames work for Pages, Listings, and Travel Offers.
- [ ] Multi-stage workflow (`draft → in_review → approved → scheduled → published → archived`) enforces role permissions server-side.
- [ ] Revision history creates version snapshots and restores complete record state cleanly without erasing history (fixing the current SQLite listing/event restore bugs).
- [ ] Scheduled items publish automatically via background job without duplicates, skipping expired events/offers.

---

## 2. End-to-End Automated Test Scenarios

### 2.1 Authentication & RBAC Enforcement Tests (`T-AUTH-*`)
| Test ID | Role / Actor | Action | Expected Result |
| --- | --- | --- | --- |
| `T-AUTH-01` | Anonymous | `GET /api/admin/dashboard`, `POST /api/admin/pages` | `401 Unauthorized` |
| `T-AUTH-02` | Author A | Create draft listing (`POST /api/admin/listings`), edit own draft (`PUT`), submit (`submit_review`) | `201`, `200`, status becomes `in_review` |
| `T-AUTH-03` | Author A | Attempt `PUT` on own listing while `in_review`, OR edit Author B's draft | `403 Forbidden` |
| `T-AUTH-04` | Author A | Attempt `approve`, `publish`, `restore`, `DELETE /api/admin/offers/:id`, `GET /api/admin/users`, `GET /api/admin/audit` (Azure-fixed) | `403 Forbidden` + `auth.forbidden` logged |
| `T-AUTH-05` | Editor | Edit any draft/published item, restore revision, duplicate page, update `site_config`, attempt `publish` on `/workflow`, attempt `approve_publish` on `/submissions/:id/review` (Azure-fixed) | Edits/restore/config `200`; `publish` & `approve_publish` return `403 Forbidden` |
| `T-AUTH-06` | Reviewer | View private draft preview, `reject` without note (`400`), `reject` with note (`200` → `draft`), `approve` an `in_review` item (`200` → `approved`), attempt `PUT` edit or `publish` | Edit/publish return `403 Forbidden` |
| `T-AUTH-07` | Administrator | `publish` an `approved` page/listing; `schedule` an `approved` item with future ISO timestamp; attempt `schedule` with past timestamp (`400`) | Publish/schedule `200`; past timestamp `400` |

### 2.2 Editorial Workflow, Expiry Guards & Scheduler Tests (`T-WF-*`)
| Test ID | Scenario | Expected Result |
| --- | --- | --- |
| `T-WF-01` | Attempt to `publish` a `draft` page or listing directly as Administrator (4-eyes check) | `400 Bad Request` (`Items must be Approved before publishing live`) |
| `T-WF-02` | Create Travel Offer with `validUntil = yesterday`; attempt `publish` or `schedule` as Administrator | `400 Bad Request` blocking publication of expired offer |
| `T-WF-03` | Publish active Travel Offer, then advance clock (or update DB `valid_until` to yesterday); call `GET /api/public/offers`, `GET /api/public/offers/:slug`, `GET /api/public/search`, `GET /sitemap.xml` | Offer is absent from public list, search, and sitemap; detail returns `404` |
| `T-WF-04` | Create Event with `endDate = yesterday`; attempt `publish` as Administrator | `400 Bad Request` blocking publication of past event |
| `T-WF-05` | Schedule an `approved` page with `scheduledPublishAt = now + 5s`; run Timer Function / wait for tick | Status transitions `scheduled → published`, `scheduled_publish_at = NULL`, `published_at` set, single `content.scheduled_published` audit entry written |
| `T-WF-06` | Edit a listing (changing name, gallery, GPS, amenities), save v2, restore v1 | All fields (including gallery, GPS, amenities) revert to v1; new immutable v3 snapshot recorded; audit entry created |

### 2.3 Operator Intake & Deactivation Cascade Tests (`T-OP-*`)
| Test ID | Scenario | Expected Result |
| --- | --- | --- |
| `T-OP-01` | Public operator uploads valid JPEG (`<= 5 MB`) via `/api/public/operator-submissions/upload`, then submits `new_listing` | `201` with unique `TS-SUB-*` reference code; appears at top of `/admin/submissions` as `pending_review` |
| `T-OP-02` | Upload polyglot/renamed `.exe` or `.svg` disguised as `image/jpeg` or file `> 5 MB` | Rejected with `400`; file NOT persisted in public storage |
| `T-OP-03` | Public operator submits `deactivate_listing` (`operatingStatus: 'inactive'`) targeting a published listing that has 2 published linked travel offers; Admin approves | Listing transitions to `archived` (+ revision), BOTH linked travel offers transition to `archived` (+ revisions), listing & offers disappear from public site and `/sitemap.xml` atomically |
| `T-OP-04` | Admin approves `travel_offer` submission as `approve_draft` | Creates draft `travel_offers` row + v1 `offer_revisions`; NOT visible on `/trip-planning/travel-offers` until published |

### 2.4 Security, Sanitization, Export & SEO Tests (`T-SEC-*`)
| Test ID | Scenario | Expected Result |
| --- | --- | --- |
| `T-SEC-01` | Submit `<script>alert(1)</script><img src=x onerror=alert(2)><a href="javascript:alert(3)">x</a>` in WYSIWYG `bodyHtml` | Stripped server-side (`server/sanitize.ts`) and client-side (`sanitizeClientHtml.ts`); zero script execution |
| `T-SEC-02` | Export CSV containing operator name `=HYPERLINK("http://evil.test","Click")` | Cell exported as `'=HYPERLINK(...)` (neutralized) with UTF-8 BOM |
| `T-SEC-03` | Export PDF from `ExperienceProvidersPage` & `CmsOffersManager` | Valid landscape PDF downloads with `#046A38` header, metadata, totals row, and approval evidence table |
| `T-SEC-04` | Exceed rate limit on `/api/public/contact` (> 10/min) | Returns `429 Too Many Requests` |
| `T-SEC-05` | Request `/robots.txt` and `/sitemap.xml` | Disallows `/admin`, `/preview`, `/api/admin`; sitemap contains zero draft/in_review/archived items and zero expired offers |
| `T-SEC-06` | Run axe-core WCAG 2.1 AA scan across `/`, `/blog`, `/trip-planning/experience-providers/accommodations`, `/trip-planning/travel-offers`, `/operator-submission`, `/admin` | 0 critical or serious accessibility violations |
