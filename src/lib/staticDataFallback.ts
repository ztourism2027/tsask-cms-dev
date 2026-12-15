import { DEFAULT_SITE_CONFIG, getPublicPathForContent, SITE_CONFIG, todayYmdLocal } from '../config/site';
import type {
  ContentType,
  ListingCategory,
  OperatorSubmission,
  PublicBusinessListing,
  PublicContentItem,
  PublicEventListing,
  PublicTravelOffer,
  SiteConfigPayload,
  TravelZoneSlug,
} from '../types/cms';
import type {
  DirectoryListingIndexItem,
  OperatorSubmissionPayload,
  PaginatedResult,
  UnifiedSearchHit,
} from './api';

export interface StaticPublicSnapshot {
  generatedAt: string;
  siteConfig: SiteConfigPayload;
  pages: PublicContentItem[];
  listings: PublicBusinessListing[];
  events: PublicEventListing[];
  offers: PublicTravelOffer[];
}

let cachedSnapshotPromise: Promise<StaticPublicSnapshot> | null = null;

function paginate<T>(items: T[], page = 1, pageSize = 12): PaginatedResult<T> {
  const safePageSize = Math.max(1, Math.min(250, pageSize));
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / safePageSize));
  const safePage = Math.max(1, Math.min(totalPages, page));
  const start = (safePage - 1) * safePageSize;
  return {
    items: items.slice(start, start + safePageSize),
    total,
    page: safePage,
    pageSize: safePageSize,
    totalPages,
  };
}

export function loadStaticSnapshot(): Promise<StaticPublicSnapshot> {
  if (!cachedSnapshotPromise) {
    const url = `${SITE_CONFIG.basePath}/static-data/snapshot.json`;
    cachedSnapshotPromise = fetch(url)
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(`Static data snapshot unavailable (${res.status})`);
        }
        return (await res.json()) as StaticPublicSnapshot;
      })
      .catch(() => ({
        generatedAt: new Date().toISOString(),
        siteConfig: DEFAULT_SITE_CONFIG,
        pages: [],
        listings: [],
        events: [],
        offers: [],
      }));
  }
  return cachedSnapshotPromise;
}

export async function staticFetchPublicPages(params?: {
  type?: ContentType;
  region?: string;
}): Promise<PublicContentItem[]> {
  const snap = await loadStaticSnapshot();
  return snap.pages.filter((p) => {
    if (params?.type && p.contentType !== params.type) return false;
    if (params?.region && (p.region || '').toLowerCase() !== params.region.toLowerCase()) return false;
    return true;
  });
}

export async function staticFetchPublicPageBySlug(slug: string): Promise<PublicContentItem> {
  const snap = await loadStaticSnapshot();
  const item = snap.pages.find((p) => p.slug === slug);
  if (!item) throw new Error('Published page not found.');
  return item;
}

export async function staticFetchPublicStories(params?: {
  q?: string;
  zone?: string;
  tag?: string;
  sort?: 'newest' | 'oldest' | 'title_asc';
  page?: number;
  pageSize?: number;
}): Promise<PaginatedResult<PublicContentItem> & { facets: { zones: string[]; tags: string[] } }> {
  const snap = await loadStaticSnapshot();
  const articles = snap.pages.filter((p) => p.contentType === 'article');

  const zones = Array.from(
    new Set(articles.map((a) => a.region).filter((v): v is string => Boolean(v)))
  ).sort();
  const tags = Array.from(
    new Set(articles.map((a) => a.category).filter((v): v is string => Boolean(v)))
  ).sort();

  const q = (params?.q || '').trim().toLowerCase();
  let filtered = articles.filter((a) => {
    if (params?.zone && params.zone !== 'all' && a.region !== params.zone) return false;
    if (params?.tag && params.tag !== 'all' && a.category !== params.tag) return false;
    if (q) {
      const hay = `${a.title} ${a.excerpt} ${a.category} ${a.region} ${a.bodyHtml}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (params?.sort === 'oldest') {
    filtered = [...filtered].sort((a, b) => (a.publishedAt || '').localeCompare(b.publishedAt || ''));
  } else if (params?.sort === 'title_asc') {
    filtered = [...filtered].sort((a, b) => a.title.localeCompare(b.title));
  } else {
    filtered = [...filtered].sort((a, b) => (b.publishedAt || '').localeCompare(a.publishedAt || ''));
  }

  return {
    ...paginate(filtered, params?.page || 1, params?.pageSize || 12),
    facets: { zones, tags },
  };
}

export async function staticFetchPublicSiteConfig(): Promise<SiteConfigPayload> {
  const snap = await loadStaticSnapshot();
  return snap.siteConfig || DEFAULT_SITE_CONFIG;
}

export async function staticFetchPublicListings(params?: {
  category?: ListingCategory | '';
  zone?: TravelZoneSlug | '';
  community?: string;
  tag?: string;
  q?: string;
  sort?: 'name_asc' | 'name_desc' | 'updated_desc';
  page?: number;
  pageSize?: number;
}): Promise<
  PaginatedResult<PublicBusinessListing> & {
    facets?: { tags: string[]; amenities: string[]; communities: string[] };
  }
> {
  const snap = await loadStaticSnapshot();
  const categoryPool = params?.category
    ? snap.listings.filter((l) => l.listingType === params.category)
    : snap.listings;

  const tagSet = new Set<string>();
  const amenitySet = new Set<string>();
  const communitySet = new Set<string>();
  for (const l of categoryPool) {
    for (const s of l.subcategories || []) tagSet.add(s);
    for (const a of l.activities || []) tagSet.add(a);
    for (const am of l.amenities || []) amenitySet.add(am);
    if (l.community) communitySet.add(l.community);
  }

  const q = (params?.q || '').trim().toLowerCase();
  const tagLower = (params?.tag || '').trim().toLowerCase();
  const communityLower = (params?.community || '').trim().toLowerCase();

  let filtered = categoryPool.filter((l) => {
    if (params?.zone && l.travelZone !== params.zone) return false;
    if (communityLower && l.community.toLowerCase() !== communityLower) return false;
    if (tagLower) {
      const combined = [...(l.subcategories || []), ...(l.activities || []), ...(l.amenities || [])].map((x) =>
        x.toLowerCase()
      );
      if (!combined.some((x) => x.includes(tagLower))) return false;
    }
    if (q) {
      const hay = [
        l.name,
        l.community,
        l.shortDescription,
        l.address,
        l.listingType,
        ...(l.subcategories || []),
        ...(l.amenities || []),
        ...(l.activities || []),
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (params?.sort === 'name_desc') {
    filtered = [...filtered].sort((a, b) => b.name.localeCompare(a.name));
  } else if (params?.sort === 'updated_desc') {
    filtered = [...filtered].sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  } else {
    filtered = [...filtered].sort((a, b) => a.name.localeCompare(b.name));
  }

  return {
    ...paginate(filtered, params?.page || 1, params?.pageSize || 12),
    facets: {
      tags: Array.from(tagSet).sort().slice(0, 40),
      amenities: Array.from(amenitySet).sort().slice(0, 40),
      communities: Array.from(communitySet).sort(),
    },
  };
}

export async function staticFetchPublicListingBySlug(slug: string): Promise<{
  item: PublicBusinessListing;
  relatedEvents: PublicEventListing[];
  relatedOffers: PublicTravelOffer[];
}> {
  const snap = await loadStaticSnapshot();
  const item = snap.listings.find((l) => l.slug === slug);
  if (!item) throw new Error('Listing not found.');
  const today = todayYmdLocal();
  const relatedEvents = snap.events.filter((e) => e.relatedListingId === item.id);
  const relatedOffers = snap.offers.filter(
    (o) => o.operatorListingId === item.id && (!o.validUntil || o.validUntil >= today)
  );
  return { item, relatedEvents, relatedOffers };
}

export async function staticFetchPublicListingsIndex(): Promise<DirectoryListingIndexItem[]> {
  const snap = await loadStaticSnapshot();
  return snap.listings.map((l) => ({
    id: l.id,
    slug: l.slug,
    name: l.name,
    listingType: l.listingType,
    travelZone: l.travelZone,
    community: l.community,
    address: l.address,
    phone: l.phone,
    email: l.email,
    websiteUrl: l.websiteUrl,
    shortDescription: l.shortDescription,
  }));
}

export async function staticFetchPublicEvents(params?: {
  zone?: TravelZoneSlug | '';
  category?: string;
  q?: string;
  includePast?: boolean;
  sort?: 'date_asc' | 'date_desc' | 'title_asc';
  page?: number;
  pageSize?: number;
}): Promise<PaginatedResult<PublicEventListing> & { facets?: { categories: string[] } }> {
  const snap = await loadStaticSnapshot();
  const today = todayYmdLocal();
  const categories = Array.from(new Set(snap.events.map((e) => e.category).filter(Boolean))).sort();
  const q = (params?.q || '').trim().toLowerCase();

  let filtered = snap.events.filter((e) => {
    if (!params?.includePast && e.endDate && e.endDate < today) return false;
    if (params?.zone && e.travelZone !== params.zone) return false;
    if (params?.category && e.category !== params.category) return false;
    if (q) {
      const hay = `${e.title} ${e.category} ${e.community} ${e.venueName} ${e.shortDescription} ${e.organizerName}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (params?.sort === 'date_desc') {
    filtered = [...filtered].sort((a, b) => (b.startDate || '').localeCompare(a.startDate || ''));
  } else if (params?.sort === 'title_asc') {
    filtered = [...filtered].sort((a, b) => a.title.localeCompare(b.title));
  } else {
    filtered = [...filtered].sort((a, b) => (a.startDate || '').localeCompare(b.startDate || ''));
  }

  return {
    ...paginate(filtered, params?.page || 1, params?.pageSize || 12),
    facets: { categories },
  };
}

export async function staticFetchPublicEventBySlug(slug: string): Promise<{
  item: PublicEventListing;
  isExpired: boolean;
  relatedListing: PublicBusinessListing | null;
}> {
  const snap = await loadStaticSnapshot();
  const item = snap.events.find((e) => e.slug === slug);
  if (!item) throw new Error('Event not found.');
  const today = todayYmdLocal();
  const isExpired = Boolean(item.endDate && item.endDate < today);
  const relatedListing = item.relatedListingId
    ? snap.listings.find((l) => l.id === item.relatedListingId) || null
    : null;
  return { item, isExpired, relatedListing };
}

export async function staticFetchPublicOffers(params?: {
  zone?: TravelZoneSlug | '';
  category?: string;
  q?: string;
  sort?: 'expiring_soon' | 'title_asc' | 'newest';
  page?: number;
  pageSize?: number;
}): Promise<PaginatedResult<PublicTravelOffer> & { facets?: { categories: string[] } }> {
  const snap = await loadStaticSnapshot();
  const today = todayYmdLocal();
  const activePool = snap.offers.filter((o) => !o.validUntil || o.validUntil >= today);
  const categories = Array.from(new Set(activePool.map((o) => o.offerCategory).filter(Boolean))).sort();
  const q = (params?.q || '').trim().toLowerCase();

  let filtered = activePool.filter((o) => {
    if (params?.zone && o.travelZone !== params.zone) return false;
    if (params?.category && o.offerCategory !== params.category) return false;
    if (q) {
      const hay = `${o.title} ${o.offerCategory} ${o.operatorName} ${o.shortDescription} ${o.priceOrSavings}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (params?.sort === 'title_asc') {
    filtered = [...filtered].sort((a, b) => a.title.localeCompare(b.title));
  } else if (params?.sort === 'newest') {
    filtered = [...filtered].sort((a, b) => (b.publishedAt || '').localeCompare(a.publishedAt || ''));
  } else {
    filtered = [...filtered].sort((a, b) => (a.validUntil || '').localeCompare(b.validUntil || ''));
  }

  return {
    ...paginate(filtered, params?.page || 1, params?.pageSize || 12),
    facets: { categories },
  };
}

export async function staticFetchPublicOfferBySlug(slug: string): Promise<{
  item: PublicTravelOffer;
  operatorListing: PublicBusinessListing | null;
}> {
  const snap = await loadStaticSnapshot();
  const today = todayYmdLocal();
  const item = snap.offers.find((o) => o.slug === slug && (!o.validUntil || o.validUntil >= today));
  if (!item) throw new Error('Active travel offer not found.');
  const operatorListing = item.operatorListingId
    ? snap.listings.find((l) => l.id === item.operatorListingId) || null
    : null;
  return { item, operatorListing };
}

export async function staticSearchPublicSite(params: {
  q?: string;
  kind?: string;
  zone?: string;
  sort?: 'relevance' | 'title_asc' | 'title_desc';
  page?: number;
  pageSize?: number;
}): Promise<PaginatedResult<UnifiedSearchHit> & { query: string }> {
  const snap = await loadStaticSnapshot();
  const q = (params.q || '').trim();
  const ql = q.toLowerCase();
  const kind = params.kind && params.kind !== 'all' ? params.kind : '';
  const zone = params.zone && params.zone !== 'all' ? params.zone : '';
  const today = todayYmdLocal();
  const hits: UnifiedSearchHit[] = [];

  if (!kind || kind === 'page') {
    for (const p of snap.pages) {
      if (zone && p.region !== zone) continue;
      if (!ql || `${p.title} ${p.excerpt} ${p.category} ${p.region}`.toLowerCase().includes(ql)) {
        hits.push({
          id: p.id,
          kind: 'page',
          subType: p.category || p.contentType,
          title: p.title,
          excerpt: p.excerpt,
          region: p.region || '',
          imageUrl: p.heroImageUrl,
          imageAlt: p.heroImageAlt,
          url: getPublicPathForContent(p.contentType, p.slug),
          dateLabel: p.publishedAt ? p.publishedAt.slice(0, 10) : '',
        });
      }
    }
  }

  if (!kind || kind === 'listing') {
    for (const l of snap.listings) {
      if (zone && l.travelZone !== zone) continue;
      if (
        !ql ||
        `${l.name} ${l.community} ${l.shortDescription} ${l.listingType} ${(l.subcategories || []).join(' ')}`
          .toLowerCase()
          .includes(ql)
      ) {
        hits.push({
          id: l.id,
          kind: 'listing',
          subType: l.listingType,
          title: l.name,
          excerpt: l.shortDescription,
          region: l.travelZone,
          imageUrl: l.primaryImageUrl,
          imageAlt: l.primaryImageAlt,
          url: `/listings/${l.slug}`,
          dateLabel: l.community,
        });
      }
    }
  }

  if (!kind || kind === 'event') {
    for (const e of snap.events) {
      if (zone && e.travelZone !== zone) continue;
      if (!ql || `${e.title} ${e.community} ${e.venueName} ${e.shortDescription}`.toLowerCase().includes(ql)) {
        hits.push({
          id: e.id,
          kind: 'event',
          subType: e.category || 'Event',
          title: e.title,
          excerpt: e.shortDescription,
          region: e.travelZone,
          imageUrl: e.primaryImageUrl,
          imageAlt: e.primaryImageAlt,
          url: `/events/${e.slug}`,
          dateLabel: e.startDate,
        });
      }
    }
  }

  if (!kind || kind === 'offer') {
    for (const o of snap.offers) {
      if (o.validUntil && o.validUntil < today) continue;
      if (zone && o.travelZone !== zone) continue;
      if (
        !ql ||
        `${o.title} ${o.operatorName} ${o.offerCategory} ${o.shortDescription} ${o.priceOrSavings}`
          .toLowerCase()
          .includes(ql)
      ) {
        hits.push({
          id: o.id,
          kind: 'offer',
          subType: o.offerCategory || 'Travel Offer',
          title: o.title,
          excerpt: o.shortDescription,
          region: o.travelZone,
          imageUrl: o.promoImageUrl,
          imageAlt: o.promoImageAlt,
          url: `/travel-offers/${o.slug}`,
          dateLabel: o.priceOrSavings || o.validUntil,
        });
      }
    }
  }

  if (params.sort === 'title_asc') {
    hits.sort((a, b) => a.title.localeCompare(b.title));
  } else if (params.sort === 'title_desc') {
    hits.sort((a, b) => b.title.localeCompare(a.title));
  }

  return {
    ...paginate(hits, params.page || 1, params.pageSize || 12),
    query: q,
  };
}

export async function staticSubmitContactInquiry(payload: {
  name: string;
  email: string;
  topic: string;
  message: string;
}): Promise<{ id: string; message: string }> {
  const id = `static-inq-${Date.now()}`;
  try {
    const existing = JSON.parse(localStorage.getItem('ts_static_inquiries') || '[]');
    existing.unshift({ id, ...payload, createdAt: new Date().toISOString() });
    localStorage.setItem('ts_static_inquiries', JSON.stringify(existing.slice(0, 20)));
  } catch {
    // Ignore storage quota errors in static preview
  }
  return {
    id,
    message:
      'Thank you! Your inquiry was recorded in Static Preview Mode. Connect the Node.js backend server to persist inquiries centrally.',
  };
}

export async function staticSubmitNewsletterSignup(payload: {
  email: string;
  firstName?: string;
}): Promise<{ message: string }> {
  try {
    const existing = JSON.parse(localStorage.getItem('ts_static_newsletter') || '[]');
    existing.unshift({ ...payload, createdAt: new Date().toISOString() });
    localStorage.setItem('ts_static_newsletter', JSON.stringify(existing.slice(0, 20)));
  } catch {
    // Ignore storage quota errors in static preview
  }
  return {
    message:
      'Thank you for subscribing! Recorded locally in Static Preview Mode (connect the Node.js backend to store subscriptions in SQLite).',
  };
}

export async function staticUploadOperatorImage(file: File): Promise<{
  url: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
}> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new Error('Only JPEG, PNG, and WebP images are supported.');
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Image must be smaller than 5 MB.');
  }
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read selected image file.'));
    reader.readAsDataURL(file);
  });
  return {
    url: dataUrl,
    originalName: file.name,
    mimeType: file.type,
    sizeBytes: file.size,
  };
}

export async function staticSubmitPublicOperatorForm(
  payload: OperatorSubmissionPayload
): Promise<OperatorSubmission> {
  const now = new Date().toISOString();
  const refCode = `TS-SUB-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
  const item: OperatorSubmission = {
    id: `static-sub-${Date.now()}`,
    referenceCode: refCode,
    submissionType: payload.submissionType,
    operatingStatus: payload.operatingStatus,
    sourceChannel: 'external_portal',
    targetListingId: payload.targetListingId || null,
    targetListingName: payload.targetListingName || '',
    businessName: payload.businessName,
    contactName: payload.contactName,
    contactEmail: payload.contactEmail,
    contactPhone: payload.contactPhone || '',
    websiteUrl: payload.websiteUrl || '',
    travelZone: payload.travelZone,
    community: payload.community || '',
    address: payload.address || '',
    listingType: payload.listingType,
    offerTitle: payload.offerTitle || '',
    offerCategory: payload.offerCategory || '',
    priceOrSavings: payload.priceOrSavings || '',
    validFrom: payload.validFrom || '',
    validUntil: payload.validUntil || '',
    shortDescription: payload.shortDescription || '',
    fullDetails: payload.fullDetails || '',
    eligibility: payload.eligibility || '',
    uploadedImages: payload.uploadedImages || [],
    status: 'pending_review',
    reviewNote: 'Captured in Static Preview Mode (deploy the Node.js server to route submissions to the CMS review queue).',
    reviewedBy: null,
    reviewedByName: null,
    reviewedAt: null,
    resultEntityType: null,
    resultEntityId: null,
    createdAt: now,
    updatedAt: now,
  };
  try {
    const existing = JSON.parse(localStorage.getItem('ts_static_operator_submissions') || '[]');
    existing.unshift(item);
    localStorage.setItem('ts_static_operator_submissions', JSON.stringify(existing.slice(0, 10)));
  } catch {
    // Ignore storage quota errors
  }
  return item;
}
