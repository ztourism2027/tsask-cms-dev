# Frontend Specification — Tourism Saskatchewan Public Website & UI System

> **Basis of Evidence:** Direct inspection of `/index.html`, `/src/index.css`, `/src/App.tsx`, `/src/config/site.ts`, `/src/components/**`, `/src/pages/public/**`, `/src/data/**`, and `/src/context/**`.

---

## 1. Complete Route Inventory (`src/App.tsx`)

### 1.1 Public Website Routes (Wrapped in `<PublicLayout />`)

| Route Pattern | Page Component | Data Source | Key Features |
| --- | --- | --- | --- |
| `/` | `HomePage` | `SiteConfigContext`, `/api/public/pages`, `/api/public/events`, `/api/public/offers` | HeroBanner, Sask Winter 101 SplitBanner, Passion Pursuits, 4 Travel Zones, Parks, Live Events & Offers preview, Featured Stories, `#ExploreSask` CrowdRiff gallery, Newsletter bar |
| `/get-inspired` | `CategoryGuidePage` (`pageKey="get-inspired"`) | `officialFullPagesData` + `GUIDE_PAGES` | Editorial inspiration hub |
| `/blog` | `StoriesPage` | `/api/public/stories` | Search, Travel Zone filter, Tag facets, Sort (newest/oldest/title), numbered pagination (12/page) |
| `/blog/:slug` | `DynamicContentPage` (`expectedType="article"`) | `/api/public/pages/:slug` | Full Sask Story article with sanitized HTML, modular sections, `Article` JSON-LD |
| `/stories` | `<Navigate to="/blog" replace />` | Redirect | Legacy alias |
| `/stories/:slug` | `DynamicContentPage` (`expectedType="article"`) | `/api/public/pages/:slug` | Legacy article URL alias |
| `/photo-contest` | `CategoryGuidePage` (`pageKey="photo-contest"`) | `officialFullPagesData` + local official gallery | Photo contest overview, rules, official gallery photos |
| `/videos` | `VideosPage` | Local curated YouTube catalog (`i.ytimg.com` thumbnails + YouTube embeds) | Video showcase grid & player modal |
| `/newsletter-signup` | `NewsletterSignupPage` (`CategoryGuidePage.tsx`) | `POST /api/public/newsletter` | Email + first name signup with validation |
| `/get-inspired/passion-pursuits/:slug` | `CategoryGuidePage` | `GUIDE_PAGES` / `officialFullPagesData` | Birding, Dark Skies, Indigenous Experiences, Snowmobiling |
| `/things-to-do` | `ThingsToDoPage` | Static hub + links to activities/providers | Category showcase hub |
| `/things-to-do/outdoor-activities` | `CategoryGuidePage` | `officialFullPagesData` + `GUIDE_PAGES` | Outdoor Activities overview |
| `/things-to-do/outdoor-activities/:slug` | `CategoryGuidePage` | `officialFullPagesData` + `GUIDE_PAGES` | 16 sub-guides (biking with video/photos, birdwatching, camping, canoe-and-paddling, dog-sledding, extreme-adventures, golf, hiking, horseback-riding, ice-skating, skiing-and-snowboarding, snowmobiling, snowshoeing, stargazing, water-activities, wildlife-viewing) |
| `/things-to-do/attractions-and-sightseeing` & `/:slug` | `CategoryGuidePage` | `officialFullPagesData` + `GUIDE_PAGES` | Attractions overview + 4 sub-guides (`games-and-recreation`, `natural-attractions`, `shopping`, `tours`) |
| `/things-to-do/arts-and-heritage` & `/:slug` | `CategoryGuidePage` | `officialFullPagesData` + `GUIDE_PAGES` | Arts overview + 3 sub-guides (`art-galleries`, `museums-and-heritage-sites`, `theatre-and-performing-arts`) |
| `/things-to-do/food-and-drink` & `/:slug` | `CategoryGuidePage` | `officialFullPagesData` + `GUIDE_PAGES` | Food & Drink overview + `breweries-and-distilleries`, `restaurants` |
| `/things-to-do/sports`, `/spas-and-wellness`, `/indigenous-experiences`, `/festivals-and-events`, `/winter-activities` | `CategoryGuidePage` | `officialFullPagesData` + `GUIDE_PAGES` | Activity guide pages |
| `/things-to-do/:slug` | `DynamicContentPage` (`expectedType="experience"`) | `/api/public/pages/:slug` | CMS-authored experience pages |
| `/places-to-go` | `PlacesPage` | `/api/public/pages?type=destination` + Travel Zones | Travel Zones & Parks hub |
| `/places-to-go/travel-zones/learn-about-travel-zones` | `CategoryGuidePage` | `officialFullPagesData` | Overview of all 4 Travel Zones |
| `/places-to-go/travel-zones/:slug` | `DynamicContentPage` (`expectedType="destination"`) | `/api/public/pages/:slug` | Individual Travel Zone page (`living-skies-and-badlands`, `northern-lights-and-waterways`, `prairie-life-and-city-lights`, `unlimited-lakes-and-parkland`) |
| `/places-to-go/parks/:slug` | `CategoryGuidePage` | `officialFullPagesData` | `national-parks`, `provincial-parks`, `regional-parks` |
| `/places-to-go/:slug` | `DynamicContentPage` (`expectedType="destination"`) | `/api/public/pages/:slug` | Legacy Travel Zone alias |
| `/explore-living-skies` | `CategoryGuidePage` | `officialFullPagesData` | Explore Living Skies feature page |
| `/trip-planning` | `PlanTripPage` | Static hub + live counts/links | Trip Planning hub |
| `/trip-planning/experience-providers/events` | `EventsDirectoryPage` | `/api/public/events` | Upcoming events by default, optional "Include Past Events" toggle, Card Grid & `TsaskDataTable` view with CSV/PDF/Print export |
| `/trip-planning/experience-providers/:category` | `ExperienceProvidersPage` | `/api/public/listings` | All 9 provider categories (`accommodations`, `attractions`, `outdoor-adventure`, `camping`, `food-and-entertainment`, `golf`, `shopping`, `spas-and-wellness`, `tours-and-sightseeing`), zone/tag/community/search filters, Card Grid & `TsaskDataTable` + CSV/PDF/Print export |
| `/trip-planning/travel-offers` | `OffersDirectoryPage` | `/api/public/offers` | Active non-expired offers ONLY, zone/category/search/sort filters, Card Grid & `TsaskDataTable` + CSV/PDF/Print export |
| `/trip-planning/visitor-info/:slug` | `CategoryGuidePage` | `officialFullPagesData` | 8 visitor info pages (`know-before-you-go`, `about-saskatchewan`, `accessibility`, `faqs`, `getting-here-and-around`, `maps-and-guides`, `visitor-centres`, `weather-and-climate`) |
| `/listings/:slug` | `ListingDetailPage` | `/api/public/listings/:slug` | Operator profile, photo gallery, address/GPS, hours, amenities, accessibility, linked active events & offers, `LocalBusiness` JSON-LD |
| `/events/:slug` | `EventDetailPage` | `/api/public/events/:slug` | Event dates/times/venue, past-event notice if expired, linked operator card, `Event` JSON-LD |
| `/travel-offers/:slug` | `OfferDetailPage` | `/api/public/offers/:slug` | Promo banner, savings badge, validity window, eligibility, booking CTA, linked operator card, `Offer` JSON-LD (404 if expired) |
| `/search` | `SearchPage` | `/api/public/search` | Unified search across Pages, Listings, Events, Offers with kind tabs, Travel Zone filter, sort, pagination |
| `/campaigns/:slug` | `DynamicContentPage` (`expectedType="campaign"`) | `/api/public/pages/:slug` | Seasonal campaigns (e.g., `/campaigns/explore-sask-winter-101`) |
| `/page/:slug` | `DynamicContentPage` | `/api/public/pages/:slug` | Generic CMS-authored custom pages |
| `/contact-us` | `ContactPage` | `POST /api/public/contact` | Contact inquiry form + Tourism Saskatchewan offices & toll-free info |
| `/operator-submission`, `/industry/operator-portal` | `OperatorSubmissionPage` | `OperatorIntakeForm` -> `/api/public/operator-submissions` | External operator self-service intake (new listing, update, deactivate/inactive, travel offer + up to 6 photo uploads) |
| `/sitemap` | `HtmlSitemapPage` (`CategoryGuidePage.tsx`) | Navigation & route directory | Complete human-readable HTML sitemap |
| `/about-us`, `/terms-and-conditions`, `/privacy-policy`, `/accessibility`, `/travel-media`, `/travel-trade` | `InformationalPage` / `CategoryGuidePage` | Bundled official copy (`officialFullPagesData` / `InformationalPage`) | Institutional & legal pages |
| `/plan-your-trip`, `/plan-your-trip/deals-and-packages`, `/plan-your-trip/events`, `/plan-your-trip/travel-guides` | `<Navigate ... replace />` | Redirects | Legacy URL redirects to `/trip-planning/*` |
| `*` | `NotFoundPage` | Static | 404 recovery page (`noindex`) |

### 1.2 Protected CMS & Preview Routes (Wrapped in `<CmsAuthGate />`)

| Route | Component | Purpose |
| --- | --- | --- |
| `/admin` | `CmsDashboard` | Aggregate metrics across all 4 entities, incomplete listings alert, recent edits & audit trail |
| `/admin/submissions` | `CmsSubmissionsManager` | External + internal operator intake queue, approval/rejection actions, DataTable + CSV/PDF |
| `/admin/listings` | `CmsListingsList` | Operator directory table (`TsaskDataTable`), incomplete filter, CSV/PDF/Print |
| `/admin/listings/new` & `/admin/listings/:id` | `CmsListingEditor` | Full operator form, WYSIWYG, gallery/media picker, live preview, workflow, revision history |
| `/admin/events` | `CmsEventsManager` | Events DataTable + inline/drawer editor, workflow, revisions, CSV/PDF/Print |
| `/admin/offers` | `CmsOffersManager` | Travel Offers DataTable + full WYSIWYG editor + live preview frame + workflow + revisions + CSV/PDF/Print |
| `/admin/content` | `CmsContentList` | Pages, Travel Zones, Campaigns, Sask Stories table, duplicate action |
| `/admin/content/new` & `/admin/content/:id` | `CmsContentEditor` | WYSIWYG + modular 8-type `SectionBuilder` + live desktop/mobile preview + workflow + revisions |
| `/admin/navigation` | `CmsNavigationSettings` | Live homepage hero/split-banner/newsletter/treaty copy & footer helpful links editor |
| `/admin/media` | `CmsMediaLibrary` | Media grid, category/search filter, JPEG/PNG/WebP upload (5 MB), alt-text/caption edit, delete |
| `/admin/audit` | `CmsAuditLog` | Filterable append-only audit event table |
| `/admin/users` | `CmsUsersRoles` | Role capability matrix + Admin-only user creation & sandbox demo role provisioning |
| `/preview/:id` | `CmsPrivatePreview` | Authenticated private draft preview for content items (`Cache-Control: no-store`, `noindex`) |
| `/preview/listing/:id` | `CmsListingPreview` | Authenticated private draft preview for business listings (`Cache-Control: no-store`, `noindex`) |

---

## 2. Design System & Brand Tokens (`src/index.css` & `index.html`)

### 2.1 Typography
- **Display & UI Sans (`--font-display`, `--font-sans`)**: `"myriad-pro"`, `"Plus Jakarta Sans"`, system sans-serif fallback.
- **Condensed Display (`--font-condensed`)**: `"myriad-pro-condensed"`, `"myriad-pro"`, `"Plus Jakarta Sans"`.
- **Monospace (`--font-mono`)**: `"JetBrains Mono"`, monospace.
- **External Font Loads (`index.html:12-16`)**:
  - Adobe Typekit: `https://use.typekit.net/qky2yvd.css` (`myriad-pro`, `myriad-pro-condensed`)
  - Google Fonts: `Plus Jakarta Sans` (400–800) & `JetBrains Mono` (400–500)
  - *Migration note:* Verify Adobe Fonts license/domain allowlist before deploying to an Azure custom domain.

### 2.2 Colour Palette (Verified in `src/index.css`)

| Token / Usage | Hex | Context |
| --- | --- | --- |
| Primary Brand Blue (`--color-sky-brand-700`) | `#00558C` | Header links, primary buttons, active CMS sidebar, prose links |
| Deep Navy (`--color-sky-brand-900`) | `#003457` | Dark brand headers, hover contrast |
| Hover Blue (`--color-sky-brand-800`) | `#004878` | Primary button hover |
| Bright Living Sky (`--color-sky-brand-400`) | `#41B6E6` | Dark mode accents, highlights, top utility borders |
| Light Sky (`--color-sky-brand-200`) | `#A5DCF4` | Dark mode inline links, secondary borders |
| Sky Tint (`--color-sky-brand-50`) | `#ECF8FD` | Subtle blue-tinted callout surfaces |
| Saskatchewan Green (`--color-sask-green`) | `#046A38` / `#00703C` | Primary CTA buttons, PDF report banner, CMS auth accents |
| Saskatchewan Gold (`--color-sask-gold`) | `#C5A900` / `#996017` | Badges, status highlights, seasonal callouts |
| Light Page Surface (`--color-surface-light`) | `#F8F9FA` | Public page background |
| Primary Light Ink (`--color-ink-light`) | `#212529` | Body copy |
| Footer Band / Treaty Band | `#212529` / `#343A40` | Official footer legal bar and Treaty 2/4/5/6/8/10 band |
| Dark Surfaces | `#081018` (page), `#0D1824` (surface), `#132232` (card), `#1A2D40` (elevated), `#273E54` (border) | Class-based dark mode (`@custom-variant dark (&:where(.dark, .dark *));`) |

### 2.3 Print & Accessibility Styling (`src/index.css:202-260`)
- Global `focus-visible` outline: `2px solid #41B6E6` with `2px` offset.
- Skip-to-content link (`<a href="#main-content" class="sr-only focus:not-sr-only">`) in `SiteHeader.tsx`.
- `@media print` rules force white background, hide `.no-print`, and render `.ts-print-sheet` cleanly at `0.35in` landscape letter margins.

---

## 3. Navigation, Global Components & Interactive Patterns

- **Header (`src/components/layout/SiteHeader.tsx`)**:
  - 4 desktop Mega-Menus (`Get Inspired`, `Things to Do`, `Places to Go`, `Trip Planning`) sourced from `src/data/officialNavData.ts`.
  - Utility bar: `Map` (links to `https://maps.tourismsaskatchewan.com`), `Search` (inline expanding search overlay submitting to `/search?q=...`), OS-aware Light/Dark toggle, and visually distinct `CMS Admin` link (also positioned next to Sitemap in `SiteFooter.tsx`).
  - **Fish & Hunt Viewer Discretion Modal (`ViewerDiscretionModal.tsx`)**: Intercepts any link with `requiresDiscretion: true` (e.g. `fishhunt.tourismsaskatchewan.com`) and requires explicit user confirmation before opening external link.
  - Responsive mobile drawer with expandable accordions.
- **Footer (`src/components/layout/SiteFooter.tsx`)**:
  - Official white/light-brand logo (`OfficialFooterLogo`), dynamic Helpful Links (managed via CMS `site_config`), social media icons matching official brand colors (Facebook, Instagram, YouTube), Sitemap + CMS Admin links, and Treaty Land Acknowledgement band (`#343A40`).
- **Unified DataTable (`src/components/common/TsaskDataTable.tsx`)**:
  - Used on public directories (`ExperienceProvidersPage`, `EventsDirectoryPage`, `OffersDirectoryPage`) and CMS tables (`CmsListingsList`, `CmsEventsManager`, `CmsOffersManager`, `CmsSubmissionsManager`).
  - Features: global instant search across all column extractors, multi-column numeric/locale-aware sorting, page size selector (`5`, `10`, `15`, `20`, `50`, `All`), numbered pagination, and Export dropdown (**CSV export**, **PDF report**, **Print view modal**).
  - **CSV Export (`src/lib/reportExport.ts:43-70`)**: Prepends UTF-8 BOM (`\uFEFF`), applies RFC-4180 quoting, and neutralizes spreadsheet formula injection by prefixing cells matching `/^[=+\-@\t\r]/` with `'`.
  - **PDF Report (`src/lib/reportExport.ts:108-291`)**: Landscape US Letter, `#046A38` green header banner with `TOURISM SASKATCHEWAN`, report subtitle, `Ref:` code, `Status:`, 3-column metadata summary, grid data table with `TOTALS` footer row, and `AUTHENTICATED WORKFLOW APPROVAL EVIDENCE` table with local/UTC timestamps.
- **Modular Page Section Renderer (`src/components/public/PageSectionRenderer.tsx`)**:
  - Renders 8 CMS-managed section types: `hero`, `text_image`, `destination_cards`, `feature_grid`, `gallery`, `cta`, `editorial_highlight`, `related_articles`.
- **Community Gallery (`src/components/public/CrowdRiffGallery.tsx`)**:
  - Supports CrowdRiff embed codes (`starling.crowdriff.com`) when a valid hex embed ID is configured, with automatic fallback to a curated local `#ExploreSask` photography grid using `/official-media/*` assets.
- **Client-Side HTML Sanitizer (`src/lib/sanitizeClientHtml.ts`)**:
  - Defense-in-depth `DOMParser` sanitizer mirroring server-side `sanitize-html` allowlists (`h2-h4, p, br, strong, b, em, i, u, ul, ol, li, blockquote, a, table, thead, tbody, tr, th, td, figure, figcaption, img, hr`), forcing `rel="noopener noreferrer"` on `_blank` links and blocking `javascript:`/`data:` URLs.
