# Tourism Saskatchewan — Website Replica & Enterprise CMS

An independently developed, full-stack **Tourism Saskatchewan public website replica** and **Enterprise Content & Listing Management System (CMS)** modeled directly on the verified structure, branding (`#00558C` Midnight Sky / `#41B6E6` Living Skies / `#046A38` Saskatchewan Green / `#C5A900` Mustard Gold), navigation hierarchy, and content types of `https://www.tourismsaskatchewan.com/`.

> **Scope & Safety Notice:** This platform runs in an isolated local development environment using synthetic demonstration data and locally generated placeholder photography. No production Tourism Saskatchewan database, proprietary asset CDN, GitHub repository, DNS record, or CNAME has been modified or connected.

---

## Core Capabilities

### 1. Faithful Tourism Saskatchewan Public Website
- **Exact Verified Navigation:** 4 top-level mega-menus (`Get Inspired`, `Things to Do`, `Places to Go`, `Trip Planning`), `Map`, `Search`, OS-aware Light/Dark Theme toggle, visually distinct `CMS Admin` button, mobile accordion navigation, and the **Fish & Hunt Viewer Discretion Warning Modal**.
- **Exact Homepage Structure:** *Explore the Unexpected* HeroBanner -> *Explore the Sask Winter 101* SplitBanner -> *Get Inspired* Passion Pursuits -> *Explore Saskatchewan Travel Zones* (4 zones) -> *Parks* -> *Plan Your Saskatchewan Adventure* (live Events & Offers) -> *Featured Stories*.
- **Full Directory & Detail Coverage:**
  - All 9 **Experience Provider** directories (`/trip-planning/experience-providers/:category`) + `/listings/:slug` operator profiles with gallery, GPS, hours, amenities, accessibility notes, linked events/offers, and `LocalBusiness` JSON-LD.
  - **Events** directory (`/trip-planning/experience-providers/events`) + `/events/:slug` (upcoming by default, optional past events toggle, `Event` JSON-LD).
  - **Travel Offers** directory (`/trip-planning/travel-offers`) + `/travel-offers/:slug` (strictly non-expired offers only, `Offer` JSON-LD).
  - **Unified Site Search** (`/search`) with category tabs, Travel Zone filter, and pagination.
  - **Sask Stories** (`/blog`, `/blog/:slug`), 4 **Travel Zones** (`/places-to-go/travel-zones/:slug`), 8 **Visitor Info** pages, **Newsletter Signup** (`/newsletter-signup`), **Contact Us** (`/contact-us`), **HTML Sitemap** (`/sitemap`), and **Treaty Land Acknowledgement** footer.

### 2. Enterprise CMS Administration (`/admin`)
- **First-Class Business & Operator Listing Management** (`/admin/listings`, `/admin/listings/:id`, `/preview/listing/:id`):
  - Full operator schema, primary photo & gallery picker, sanitized rich text, incomplete-listing data-quality flags, `Draft -> In Review -> Approved -> Scheduled / Published -> Archived` workflow, immutable **Revision History & Restore**, and authenticated Desktop/Mobile private preview.
- **Event Management** (`/admin/events`): Event CRUD, venue/listing linkage, editorial workflow, and server-side guard preventing publication of past events.
- **Travel Offer Management** (`/admin/offers`): Offer CRUD, linked operator selector, validity date tracking, and strict server-side guard blocking publication or public display of expired offers.
- **Pages & Stories, Media Library, Audit Trail & Role-Based Access Control (RBAC):** Four roles (`Administrator`, `Editor`, `Reviewer`, `Author`), first-run administrator bootstrap (zero hardcoded credentials), salted `scrypt` password hashing, in-memory Bearer token sessions, server-side HTML sanitization, and validated media uploads.

---

## Documentation
- **[Reference Audit, Route Inventory, Asset Provenance & Comparison Report](docs/REFERENCE_AUDIT_AND_COMPARISON.md)**
- **[Architecture & Security Overview](docs/ARCHITECTURE.md)**
- **[Board Demonstration Checklist](docs/BOARD_DEMO_CHECKLIST.md)**
- **[Isolated Supabase PostgreSQL & RLS Schema](supabase/migrations/001_initial_schema.sql)**
