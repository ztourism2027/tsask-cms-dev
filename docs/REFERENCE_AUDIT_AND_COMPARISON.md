# Reference Website Audit, Route Inventory, Asset Provenance & Comparison Report

**Sole Official Reference Website:** `https://www.tourismsaskatchewan.com/`  
**Scope Boundary:** Strictly scoped to the public Tourism Saskatchewan website (`https://www.tourismsaskatchewan.com/`) and an integrated Enterprise CMS that manages its content. No external industry portal or third-party business hub is replicated, incorporated, or linked.  
**Environment:** Local / isolated development workspace (NOT deployed publicly; NO external GitHub repository, DNS record, or CNAME modified)

---

## 1. Reference Inspection Scope & Honest Limitations

- **Verified Directly on `https://www.tourismsaskatchewan.com/`:** `robots.txt`, `sitemap.xml` (367 URLs), live homepage HTML & Sitecore/Next.js `__NEXT_DATA__` navigation tree (`headerNavList`), component flow (`headless-main`), exact copy for HeroBanner (`Explore the Unexpected`), SplitBanner (`Explore the Sask Winter 101`), 6-card Get Inspired showcase, 4 Travel Zones order (`Northern Lights & Waterways`, `Unlimited Lakes & Parkland`, `Prairie Life & City Lights`, `Living Skies & Badlands`), 3-card Parks order (`Provincial Parks`, `National Parks`, `Regional Parks`), CTABanner 3 primary actions (`Explore our Living Skies`, `Find Upcoming Events`, `View Accommodations`), Featured Stories (`View More Stories`), `#ExploreSask` community mosaic, official brand CSS palette (`#00558C`, `#004878`, `#F8F9FA`, `#212529`, `#00703C`, `#D25B2A`, `#FFE363`), official Adobe Typekit `myriad-pro` typography, exact footer newsletter copy (`Subscribe Now!`), official social links (Facebook, Instagram, YouTube), exact Treaty Land Acknowledgement, Fish & Hunt Viewer Discretion modal, all 17 Outdoor Activities, Attractions/Arts/Food subcategories, Experience Provider category routes, Events, and Travel Offers.
- **Unverified Deep Records:** Individual live third-party operator records hosted in Tourism Saskatchewan's proprietary Sitecore/CRM backend and external municipal DMO partner portals (`discoversaskatoon.com`, `tourismregina.com`, `tourismmoosejaw.com`, `destinationprincealbert.com`, `tourismswiftcurrent.ca`, `manitoubeach.ca`, `destinationbattlefords.com`, `waskesiulake.ca`, `maps.tourismsaskatchewan.com`). Clearly labeled demonstration operator listings, events, and offers are managed inside our local SQLite database.
- **Authorized Official Brand Assets & Photography:** Per client authorization from Tourism Saskatchewan, the exact official Tourism Saskatchewan vector logos (`OfficialHeaderLogo`, `OfficialFooterLogo`, `OfficialLilyIcon`) and 123 official photographs from `tourismsaskatchewan.com` have been stored locally in `/public/official-media/` and integrated across every public page, the 2-column photo Mega-Menu, the SQLite seed baseline, and the CMS Media Library.

---

## 2. Verified Route Inventory (`tourismsaskatchewan.com`)

| Source URL (`tourismsaskatchewan.com`) | Page Title / Label | Page Type | Nav Location | Implemented Route | Template | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `/` | Tourism Saskatchewan — Explore the Unexpected | Homepage | Brand Logo | `/` | `HomePage` | Implemented |
| `/explore-living-skies` | Explore our Living Skies | Signature Guide | Home CTABanner / Sitemap | `/explore-living-skies` | `CategoryGuidePage` | Implemented |
| `/campaigns/explore-sask-winter-101` | Explore the Sask Winter 101 | Campaign | Home SplitBanner / Things to Do | `/campaigns/explore-sask-winter-101` | `DynamicContentPage` | Implemented |
| `/get-inspired/passion-pursuits/birding` | Birding | Passion Pursuit | Get Inspired / Home | `/get-inspired/passion-pursuits/birding` | `CategoryGuidePage` | Implemented |
| `/get-inspired/passion-pursuits/dark-skies` | Dark Skies | Passion Pursuit | Get Inspired / Home | `/get-inspired/passion-pursuits/dark-skies` | `CategoryGuidePage` | Implemented |
| `/get-inspired/passion-pursuits/indigenous-experiences` | Indigenous Experiences | Passion Pursuit | Get Inspired / Home | `/get-inspired/passion-pursuits/indigenous-experiences` | `CategoryGuidePage` | Implemented |
| `/get-inspired/passion-pursuits/snowmobiling` | Snowmobiling | Passion Pursuit | Get Inspired / Home | `/get-inspired/passion-pursuits/snowmobiling` | `CategoryGuidePage` | Implemented |
| `/blog` | Sask Stories | Article Index | Get Inspired / Home | `/blog` | `StoriesPage` | Implemented |
| `/blog/:slug` | Sask Story Article (incl. `unique-places-to-stay-in-saskatchewan`) | Article Detail | Get Inspired / Home | `/blog/:slug` | `DynamicContentPage` | Implemented |
| `/photo-contest` | ExploreSask Photo Contest | Showcase | Get Inspired / Home `#ExploreSask` | `/photo-contest` | `CategoryGuidePage` | Implemented |
| `/videos` | Videos | Media Guide | Get Inspired | `/videos` | `CategoryGuidePage` | Implemented |
| `/things-to-do` | Things to Do | Category Hub | Things to Do | `/things-to-do` | `ThingsToDoPage` | Implemented |
| `/things-to-do/outdoor-activities` + 16 internal sub-routes (`biking`, `birdwatching`, `camping`, `canoe-and-paddling`, `dog-sledding`, `extreme-adventures`, `golf`, `hiking`, `horseback-riding`, `ice-skating`, `skiing-and-snowboarding`, `snowmobiling`, `snowshoeing`, `stargazing`, `water-activities`, `wildlife-viewing`) | Outdoor Activities (17 verified items incl. Fish & Hunt modal) | Activity Guides | Things to Do | Exact paths | `CategoryGuidePage` (`SUBCATEGORY_OVERRIDES`) | Implemented |
| `https://fishhunt.tourismsaskatchewan.com` (Modal trigger) | Fishing & Hunting | Viewer Discretion Modal | Things to Do / Footer | Modal -> External | `ViewerDiscretionModal` | Implemented |
| `/things-to-do/attractions-and-sightseeing` + 4 sub-routes (`games-and-recreation`, `natural-attractions`, `shopping`, `tours`) | Attractions & Sightseeing | Activity Guides | Things to Do | Exact paths | `CategoryGuidePage` | Implemented |
| `/things-to-do/sports` | Sports | Activity Guide | Things to Do | `/things-to-do/sports` | `CategoryGuidePage` | Implemented |
| `/things-to-do/arts-and-heritage` + 3 sub-routes (`art-galleries`, `museums-and-heritage-sites`, `theatre-and-performing-arts`) | Arts & Heritage | Activity Guides | Things to Do | Exact paths | `CategoryGuidePage` | Implemented |
| `/things-to-do/food-and-drink` + 2 sub-routes (`breweries-and-distilleries`, `restaurants`) | Food & Drink | Activity Guides | Things to Do / Home | Exact paths | `CategoryGuidePage` | Implemented |
| `/things-to-do/spas-and-wellness` | Spas & Wellness | Activity Guide | Things to Do | `/things-to-do/spas-and-wellness` | `CategoryGuidePage` | Implemented |
| `/places-to-go` | Places to Go | Regional Hub | Places to Go | `/places-to-go` | `PlacesPage` | Implemented |
| `/places-to-go/travel-zones/learn-about-travel-zones` | Learn about Travel Zones | Regional Guide | Places to Go / Home | `/places-to-go/travel-zones/learn-about-travel-zones` | `CategoryGuidePage` | Implemented |
| `/places-to-go/travel-zones/:slug` (4 zones) | Travel Zone Detail | Destination | Places to Go / Home | `/places-to-go/travel-zones/:slug` | `DynamicContentPage` | Implemented |
| `/places-to-go/parks/provincial-parks` | Provincial Parks | Parks Guide | Places to Go / Home | `/places-to-go/parks/provincial-parks` | `CategoryGuidePage` | Implemented |
| `/places-to-go/parks/national-parks` | National Parks | Parks Guide | Places to Go / Home | `/places-to-go/parks/national-parks` | `CategoryGuidePage` | Implemented |
| `/places-to-go/parks/regional-parks` | Regional Parks | Parks Guide | Places to Go / Home | `/places-to-go/parks/regional-parks` | `CategoryGuidePage` | Implemented |
| `/trip-planning` | Trip Planning | Planning Hub | Trip Planning | `/trip-planning` | `PlanTripPage` | Implemented |
| `/trip-planning/experience-providers/:category` (9 categories) | Experience Provider Directories | Listing Directory (Search, Zone Filter, Sort, Pagination) | Trip Planning | `/trip-planning/experience-providers/:category` | `ExperienceProvidersPage` | Implemented |
| `/listings/:slug` | Business / Operator Detail | Listing Detail | Directory Cards | `/listings/:slug` | `ListingDetailPage` | Implemented |
| `/trip-planning/experience-providers/events` | Events | Events Directory (Search, Zone Filter, Past Toggle, Sort, Pagination) | Trip Planning / Home | `/trip-planning/experience-providers/events` | `EventsDirectoryPage` | Implemented |
| `/events/:slug` | Event Detail | Event Detail | Events Directory | `/events/:slug` | `EventDetailPage` | Implemented |
| `/trip-planning/travel-offers` | Travel Offers | Travel Offers Directory (Search, Zone Filter, Sort, Pagination) | Trip Planning / Home | `/trip-planning/travel-offers` | `OffersDirectoryPage` | Implemented |
| `/travel-offers/:slug` | Travel Offer Detail | Offer Detail | Offers Directory | `/travel-offers/:slug` | `OfferDetailPage` | Implemented |
| `/trip-planning/visitor-info/*` (8 routes) | Visitor Info Guides | Informational | Trip Planning | `/trip-planning/visitor-info/*` | `CategoryGuidePage` | Implemented |
| `/search` | Site Search | Unified Search (Kind Tabs, Zone Filter, Sort, Pagination) | Header Utility / Home | `/search` | `SearchPage` | Implemented |
| `/newsletter-signup` | Newsletter Signup | Form Page | Footer CTA | `/newsletter-signup` | `NewsletterSignupPage` | Implemented |
| `/contact-us` | Contact Us | Form Page | Footer | `/contact-us` | `ContactPage` | Implemented |
| `/about-us`, `/terms-and-conditions`, `/privacy-policy`, `/accessibility`, `/sitemap` | Legal & Sitemap | Informational / Sitemap | Footer | Exact paths | `InformationalPage` / `HtmlSitemapPage` | Implemented |
| `/travel-media`, `/travel-trade` | Media & Trade | Editorial / Partner Info | Footer | `/travel-media`, `/travel-trade` | `CategoryGuidePage` | Implemented |
| `/admin/*` (incl. `/admin/navigation`), `/preview/*` | Integrated Enterprise CMS | Protected Admin App | Header & Footer `CMS Admin` | `/admin/*`, `/preview/*` | `CmsLayout` + CMS Managers | Implemented |

---

## 3. Authorized Official Media & Brand Assets (`/public/official-media/`)

Per client authorization from Tourism Saskatchewan, the official brand marks and 123 official photographs have been saved locally and served directly via `/official-media/*`:

- **Official Vector Logos (`src/components/layout/OfficialLogos.tsx`):** Exact 31-path Header Logo (`124×59`), 31-path Footer Logo (`155×74`), and Hero Eyebrow Western Red Lily (`43×42`), preserving official green (`#00703C`), orange (`#D25B2A`), and yellow (`#FFE363`) brand accents with dark-mode-aware wordmark fills.
- **Official Photography (`/public/official-media/` — 123 local files):** Covers Homepage Hero (`homepage-banner-winter2.jpg`), Sask Winter 101 Split Banner (`pemiska-winter-2027.png`), 6 Get Inspired box cards, Travel Zones dark-sky backdrop + 4 vertical portrait SpotlightCards + 4 landscape zone banners, Parks 3 cards + heroes, Plan Your Adventure CTA banner (`ss00281-large.jpg`), Featured Stories, all 60+ 2-column Mega-Menu photo cards, Passion Pursuits, Things to Do + 25 subcategories, Experience Providers, Visitor Info, Photo Contest winner, and CMS Media Library seed assets.

---

## 4. Comparison Report (`tourismsaskatchewan.com` vs. Implementation)

| Source URL or feature | Expected | Implemented | Test result | Evidence | Remaining difference |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Scope Isolation (`tourismsaskatchewan.com` only) | Replicate only public consumer site + integrated CMS; zero industry business portal links | Removed all industry business portal links across public UI, API defaults, and documentation | PASS | Verified `grep` returned 0 matches across `src/`, `server/`, `docs/`, `scripts/` | None |
| Official Logo, Brand Palette & Light/Dark Theme | Official Tourism Saskatchewan SVG logos, Midnight Sky (`#00558C`), `#F8F9FA` surfaces, `#212529` ink, `myriad-pro` Typekit typography, OS auto-detect + manual dark/light toggle | Implemented in `OfficialLogos.tsx`, `index.html`, `src/index.css`, & `ThemeContext.tsx` | PASS | Verified exact 31-path logos, Typekit CSS link, and theme toggle controls | — |
| Official Header & 2-Column Photo Mega-Menu | 4 top-level menus (`Get Inspired`, `Things to Do`, `Places to Go`, `Trip Planning`) with `LeftColumnNav` + active rotated diamond caret + `RightColumnNav` hero links & 3-column photo cards, slide-down `SearchModal`, Map icon, Theme toggle, `CMS Admin` | Implemented in `SiteHeader.tsx` & `src/data/officialNavData.ts` | PASS | Verified all mega-menu links and 60+ local `/official-media/` card images | Municipal DMO partner sites open externally (matching live source) |
| Homepage Section Flow (`headless-main`) | Centered Hero (`homepage-banner-winter2.jpg`) -> Sask Winter 101 SplitBanner -> 6-card Get Inspired -> Dark-Sky Travel Zones 4 portrait SpotlightCards -> 3 Parks -> Plan Adventure CTABanner (3 primary CTAs + Events/Offers) -> Featured Stories -> `#ExploreSask` Mosaic | Implemented in exact verified order in `HomePage.tsx` hydrated from CMS `/api/public/site-config` & live DB | PASS | Verified `/api/public/site-config` + live events/offers/stories hydration | — |
| Footer (`FooterMain` + `FooterLegal`) | 3-column `#F8F9FA` band with `OfficialFooterLogo` + socials, centered `#00558C` envelope tab + `Subscribe Now!`, `Top ^` button + CMS-editable `Helpful links`, `#00558C` legal band with Treaty 2/4/5/6/8/10 Land Acknowledgement | Implemented in `SiteFooter.tsx` powered by `SiteConfigContext` + `/newsletter-signup` persistence | PASS | Verified live `/api/public/site-config` & `POST /api/public/newsletter` | Newsletter stores signups locally in SQLite without external email dispatch |
| Directory Search, Filters, Sorting & Pagination | Experience Providers (9 categories), Events, Travel Offers, Unified Search with query, zone filter, sorting, and pagination | Server-side sorting & pagination in `server.ts` + UI sort dropdowns across all 4 directories | PASS | Automated API tests confirmed filtering, sorting, and pagination | Demonstration operator dataset managed in local SQLite CMS |
| Integrated Enterprise CMS (`/admin/*`, `/admin/navigation`) | Manage Pages/Stories, Travel Zones, Business Listings, Events, Travel Offers, Media Library (22 official seed assets + uploads), Users/Roles, Audit Log, and live Site Content & Footer Navigation | Full RBAC CMS with `CmsNavigationSettings`, revision history/restore, private preview, XSS sanitization, expired offer publish guard | PASS | Verified RBAC, official media sanitization (`/official-media/`), and live DB updates | Runs on local SQLite DB (`data/cms.db`); cloud deployment awaits authorization |
| Dynamic SEO (`/sitemap.xml`, `/robots.txt`, JSON-LD) | Valid XML sitemap of published public routes only; exclude `/admin`, `/preview`, drafts, expired offers | Express dynamic `/sitemap.xml` & `/robots.txt` + `SeoHead` canonical & JSON-LD | PASS | Verified live `/sitemap.xml` and `/robots.txt` HTTP responses | — |
| Public Hosting & Cloud Deployment | Keep local/private until explicitly approved | Local development only; no external repository, DNS, or CNAME touched | PASS | Verified zero deployment actions taken | Awaits formal project approval for hosted staging/production |
