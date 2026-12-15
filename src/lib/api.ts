import type {
  AuditLogEntry,
  BusinessListing,
  CmsUser,
  ContentItem,
  ContentRevision,
  ContentType,
  DashboardMetrics,
  EventListing,
  EventRevision,
  GalleryImageItem,
  ListingCategory,
  ListingRevision,
  MediaAsset,
  OfferRevision,
  OperatingStatus,
  OperatorSubmission,
  OperatorSubmissionType,
  PageSection,
  PublicBusinessListing,
  PublicContentItem,
  PublicEventListing,
  PublicTravelOffer,
  SiteConfigPayload,
  SocialLinks,
  SubmissionUploadedImage,
  TravelOffer,
  TravelZoneSlug,
  UserRole,
} from '../types/cms';

import {
  staticFetchPublicEventBySlug,
  staticFetchPublicEvents,
  staticFetchPublicListingBySlug,
  staticFetchPublicListings,
  staticFetchPublicListingsIndex,
  staticFetchPublicOfferBySlug,
  staticFetchPublicOffers,
  staticFetchPublicPageBySlug,
  staticFetchPublicPages,
  staticFetchPublicSiteConfig,
  staticFetchPublicStories,
  staticSearchPublicSite,
  staticSubmitContactInquiry,
  staticSubmitNewsletterSignup,
  staticSubmitPublicOperatorForm,
  staticUploadOperatorImage,
} from './staticDataFallback';

import { SITE_CONFIG } from '../config/site';

function isKnownStaticDeployment(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.location.hostname.endsWith('.github.io')) return true;
  if (SITE_CONFIG.basePath && SITE_CONFIG.basePath !== '') return true;
  return false;
}

let apiMode: 'unknown' | 'live' | 'static' = isKnownStaticDeployment() ? 'static' : 'unknown';

export function isStaticHostingMode(): boolean {
  return apiMode === 'static' || isKnownStaticDeployment();
}

async function parseJson<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}

async function fetchPublicWithStaticFallback<T>(
  requestFn: () => Promise<Response>,
  staticFn: () => Promise<T>
): Promise<T> {
  if (apiMode === 'static') {
    return staticFn();
  }
  try {
    const res = await requestFn();
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      apiMode = 'live';
      return (await res.json()) as T;
    }
    // Static hosts (GitHub Pages / vite preview) return 404/405 or HTML for /api/* routes
    if (res.status === 404 || res.status === 405 || !contentType.includes('application/json')) {
      if (apiMode === 'unknown') {
        apiMode = 'static';
        return staticFn();
      }
    }
    const errData = await res.json().catch(() => ({}));
    throw new Error((errData as { error?: string }).error || `Request failed (${res.status})`);
  } catch (err) {
    if (apiMode === 'unknown') {
      apiMode = 'static';
      return staticFn();
    }
    throw err;
  }
}

function authHeaders(token: string, json = true): HeadersInit {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
  };
  if (json) headers['Content-Type'] = 'application/json';
  return headers;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface UnifiedSearchHit {
  id: string;
  kind: 'page' | 'listing' | 'event' | 'offer';
  subType: string;
  title: string;
  excerpt: string;
  region: string;
  imageUrl: string;
  imageAlt: string;
  url: string;
  dateLabel: string;
}

export type WorkflowActionName =
  | 'submit_review'
  | 'approve'
  | 'reject'
  | 'publish'
  | 'schedule'
  | 'unpublish'
  | 'archive';

// ---------------------------------------------------------------------------
// Public API (Live Express + SQLite, with automatic GitHub Pages static fallback)
// ---------------------------------------------------------------------------
export async function fetchPublicPages(params?: { type?: ContentType; region?: string }): Promise<PublicContentItem[]> {
  const qs = new URLSearchParams();
  if (params?.type) qs.set('type', params.type);
  if (params?.region) qs.set('region', params.region);
  const url = `/api/public/pages${qs.toString() ? `?${qs.toString()}` : ''}`;
  const data = await fetchPublicWithStaticFallback<{ items: PublicContentItem[] }>(
    () => fetch(url),
    async () => ({ items: await staticFetchPublicPages(params) })
  );
  return data.items;
}

export async function fetchPublicPageBySlug(slug: string): Promise<PublicContentItem> {
  const data = await fetchPublicWithStaticFallback<{ item: PublicContentItem }>(
    () => fetch(`/api/public/pages/${encodeURIComponent(slug)}`),
    async () => ({ item: await staticFetchPublicPageBySlug(slug) })
  );
  return data.item;
}

export async function fetchPublicStories(params?: {
  q?: string;
  zone?: string;
  tag?: string;
  sort?: 'newest' | 'oldest' | 'title_asc';
  page?: number;
  pageSize?: number;
}): Promise<PaginatedResult<PublicContentItem> & { facets: { zones: string[]; tags: string[] } }> {
  const qs = new URLSearchParams();
  if (params?.q) qs.set('q', params.q);
  if (params?.zone) qs.set('zone', params.zone);
  if (params?.tag) qs.set('tag', params.tag);
  if (params?.sort) qs.set('sort', params.sort);
  if (params?.page) qs.set('page', String(params.page));
  if (params?.pageSize) qs.set('pageSize', String(params.pageSize));
  return fetchPublicWithStaticFallback<PaginatedResult<PublicContentItem> & { facets: { zones: string[]; tags: string[] } }>(
    () => fetch(`/api/public/stories${qs.toString() ? `?${qs.toString()}` : ''}`),
    () => staticFetchPublicStories(params)
  );
}

export async function fetchPublicSiteConfig(): Promise<SiteConfigPayload> {
  const data = await fetchPublicWithStaticFallback<{ config: SiteConfigPayload }>(
    () => fetch('/api/public/site-config'),
    async () => ({ config: await staticFetchPublicSiteConfig() })
  );
  return data.config;
}

export async function fetchPublicListings(params?: {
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
  const qs = new URLSearchParams();
  if (params?.category) qs.set('category', params.category);
  if (params?.zone) qs.set('zone', params.zone);
  if (params?.community) qs.set('community', params.community);
  if (params?.tag) qs.set('tag', params.tag);
  if (params?.q) qs.set('q', params.q);
  if (params?.sort) qs.set('sort', params.sort);
  if (params?.page) qs.set('page', String(params.page));
  if (params?.pageSize) qs.set('pageSize', String(params.pageSize));
  return fetchPublicWithStaticFallback<
    PaginatedResult<PublicBusinessListing> & {
      facets?: { tags: string[]; amenities: string[]; communities: string[] };
    }
  >(
    () => fetch(`/api/public/listings${qs.toString() ? `?${qs.toString()}` : ''}`),
    () => staticFetchPublicListings(params)
  );
}

export async function fetchPublicListingBySlug(slug: string): Promise<{
  item: PublicBusinessListing;
  relatedEvents: PublicEventListing[];
  relatedOffers: PublicTravelOffer[];
}> {
  return fetchPublicWithStaticFallback<{
    item: PublicBusinessListing;
    relatedEvents: PublicEventListing[];
    relatedOffers: PublicTravelOffer[];
  }>(
    () => fetch(`/api/public/listings/${encodeURIComponent(slug)}`),
    () => staticFetchPublicListingBySlug(slug)
  );
}

export async function fetchPublicEvents(params?: {
  zone?: TravelZoneSlug | '';
  category?: string;
  q?: string;
  includePast?: boolean;
  sort?: 'date_asc' | 'date_desc' | 'title_asc';
  page?: number;
  pageSize?: number;
}): Promise<PaginatedResult<PublicEventListing> & { facets?: { categories: string[] } }> {
  const qs = new URLSearchParams();
  if (params?.zone) qs.set('zone', params.zone);
  if (params?.category) qs.set('category', params.category);
  if (params?.q) qs.set('q', params.q);
  if (params?.includePast) qs.set('includePast', 'true');
  if (params?.sort) qs.set('sort', params.sort);
  if (params?.page) qs.set('page', String(params.page));
  if (params?.pageSize) qs.set('pageSize', String(params.pageSize));
  return fetchPublicWithStaticFallback<PaginatedResult<PublicEventListing> & { facets?: { categories: string[] } }>(
    () => fetch(`/api/public/events${qs.toString() ? `?${qs.toString()}` : ''}`),
    () => staticFetchPublicEvents(params)
  );
}

export async function fetchPublicEventBySlug(slug: string): Promise<{
  item: PublicEventListing;
  isExpired: boolean;
  relatedListing: PublicBusinessListing | null;
}> {
  return fetchPublicWithStaticFallback<{
    item: PublicEventListing;
    isExpired: boolean;
    relatedListing: PublicBusinessListing | null;
  }>(
    () => fetch(`/api/public/events/${encodeURIComponent(slug)}`),
    () => staticFetchPublicEventBySlug(slug)
  );
}

export async function fetchPublicOffers(params?: {
  zone?: TravelZoneSlug | '';
  category?: string;
  q?: string;
  sort?: 'expiring_soon' | 'title_asc' | 'newest';
  page?: number;
  pageSize?: number;
}): Promise<PaginatedResult<PublicTravelOffer> & { facets?: { categories: string[] } }> {
  const qs = new URLSearchParams();
  if (params?.zone) qs.set('zone', params.zone);
  if (params?.category) qs.set('category', params.category);
  if (params?.q) qs.set('q', params.q);
  if (params?.sort) qs.set('sort', params.sort);
  if (params?.page) qs.set('page', String(params.page));
  if (params?.pageSize) qs.set('pageSize', String(params.pageSize));
  return fetchPublicWithStaticFallback<PaginatedResult<PublicTravelOffer> & { facets?: { categories: string[] } }>(
    () => fetch(`/api/public/offers${qs.toString() ? `?${qs.toString()}` : ''}`),
    () => staticFetchPublicOffers(params)
  );
}

export async function fetchPublicOfferBySlug(slug: string): Promise<{
  item: PublicTravelOffer;
  operatorListing: PublicBusinessListing | null;
}> {
  return fetchPublicWithStaticFallback<{
    item: PublicTravelOffer;
    operatorListing: PublicBusinessListing | null;
  }>(
    () => fetch(`/api/public/offers/${encodeURIComponent(slug)}`),
    () => staticFetchPublicOfferBySlug(slug)
  );
}

export async function searchPublicSite(params: {
  q?: string;
  kind?: string;
  zone?: string;
  sort?: 'relevance' | 'title_asc' | 'title_desc';
  page?: number;
  pageSize?: number;
}): Promise<PaginatedResult<UnifiedSearchHit> & { query: string }> {
  const qs = new URLSearchParams();
  if (params.q?.trim()) qs.set('q', params.q.trim());
  if (params.kind && params.kind !== 'all') qs.set('kind', params.kind);
  if (params.zone && params.zone !== 'all') qs.set('zone', params.zone);
  if (params.sort && params.sort !== 'relevance') qs.set('sort', params.sort);
  if (params.page) qs.set('page', String(params.page));
  if (params.pageSize) qs.set('pageSize', String(params.pageSize));
  return fetchPublicWithStaticFallback<PaginatedResult<UnifiedSearchHit> & { query: string }>(
    () => fetch(`/api/public/search?${qs.toString()}`),
    () => staticSearchPublicSite(params)
  );
}

export async function submitContactInquiry(payload: {
  name: string;
  email: string;
  topic: string;
  message: string;
}): Promise<{ id: string; message: string }> {
  return fetchPublicWithStaticFallback<{ id: string; message: string }>(
    () =>
      fetch('/api/public/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }),
    () => staticSubmitContactInquiry(payload)
  );
}

export async function submitNewsletterSignup(payload: {
  email: string;
  firstName?: string;
}): Promise<{ message: string }> {
  return fetchPublicWithStaticFallback<{ message: string }>(
    () =>
      fetch('/api/public/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }),
    () => staticSubmitNewsletterSignup(payload)
  );
}

export interface DirectoryListingIndexItem {
  id: string;
  slug: string;
  name: string;
  listingType: ListingCategory;
  travelZone: TravelZoneSlug;
  community: string;
  address: string;
  phone: string;
  email: string;
  websiteUrl: string;
  shortDescription: string;
}

export interface OperatorSubmissionPayload {
  submissionType: OperatorSubmissionType;
  operatingStatus: OperatingStatus;
  targetListingId?: string | null;
  targetListingName?: string;
  businessName: string;
  contactName: string;
  contactEmail: string;
  contactPhone?: string;
  websiteUrl?: string;
  travelZone: TravelZoneSlug;
  community?: string;
  address?: string;
  listingType: ListingCategory;
  offerTitle?: string;
  offerCategory?: string;
  priceOrSavings?: string;
  validFrom?: string;
  validUntil?: string;
  shortDescription?: string;
  fullDetails?: string;
  eligibility?: string;
  uploadedImages?: SubmissionUploadedImage[];
}

export async function fetchPublicListingsIndex(): Promise<DirectoryListingIndexItem[]> {
  const data = await fetchPublicWithStaticFallback<{ items: DirectoryListingIndexItem[] }>(
    () => fetch('/api/public/listings-directory-index'),
    async () => ({ items: await staticFetchPublicListingsIndex() })
  );
  return data.items;
}

export async function uploadOperatorSubmissionImage(file: File): Promise<{
  url: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
}> {
  const fd = new FormData();
  fd.append('file', file);
  return fetchPublicWithStaticFallback<{ url: string; originalName: string; mimeType: string; sizeBytes: number }>(
    () =>
      fetch('/api/public/operator-submissions/upload', {
        method: 'POST',
        body: fd,
      }),
    () => staticUploadOperatorImage(file)
  );
}

export async function submitPublicOperatorForm(payload: OperatorSubmissionPayload): Promise<OperatorSubmission> {
  const data = await fetchPublicWithStaticFallback<{ item: OperatorSubmission }>(
    () =>
      fetch('/api/public/operator-submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }),
    async () => ({ item: await staticSubmitPublicOperatorForm(payload) })
  );
  return data.item;
}

// ---------------------------------------------------------------------------
// Authenticated CMS API: Dashboard & Pages
// ---------------------------------------------------------------------------
export async function fetchAdminDashboard(token: string): Promise<DashboardMetrics> {
  return parseJson<DashboardMetrics>(await fetch('/api/admin/dashboard', { headers: authHeaders(token, false) }));
}

export async function fetchAdminPages(
  token: string,
  filters?: { status?: string; type?: string; q?: string }
): Promise<ContentItem[]> {
  const qs = new URLSearchParams();
  if (filters?.status && filters.status !== 'all') qs.set('status', filters.status);
  if (filters?.type && filters.type !== 'all') qs.set('type', filters.type);
  if (filters?.q) qs.set('q', filters.q);
  const data = await parseJson<{ items: ContentItem[] }>(
    await fetch(`/api/admin/pages${qs.toString() ? `?${qs.toString()}` : ''}`, {
      headers: authHeaders(token, false),
    })
  );
  return data.items;
}

export async function fetchAdminPageById(token: string, id: string): Promise<ContentItem> {
  const data = await parseJson<{ item: ContentItem }>(
    await fetch(`/api/admin/pages/${encodeURIComponent(id)}`, {
      headers: authHeaders(token, false),
    })
  );
  return data.item;
}

export async function fetchPrivatePreview(token: string, id: string): Promise<ContentItem> {
  const data = await parseJson<{ item: ContentItem }>(
    await fetch(`/api/admin/pages/${encodeURIComponent(id)}/preview`, {
      headers: authHeaders(token, false),
    })
  );
  return data.item;
}

export interface SaveContentPayload {
  title: string;
  slug: string;
  contentType: ContentType;
  region: string;
  category: string;
  excerpt: string;
  bodyHtml: string;
  heroImageUrl: string;
  heroImageAlt: string;
  sections: PageSection[];
  seoTitle: string;
  seoDescription: string;
  changeSummary?: string;
}

export async function createAdminPage(token: string, payload: SaveContentPayload): Promise<ContentItem> {
  const data = await parseJson<{ item: ContentItem }>(
    await fetch('/api/admin/pages', {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    })
  );
  return data.item;
}

export async function updateAdminPage(
  token: string,
  id: string,
  payload: SaveContentPayload
): Promise<{ item: ContentItem; versionNumber: number }> {
  return parseJson<{ item: ContentItem; versionNumber: number }>(
    await fetch(`/api/admin/pages/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    })
  );
}

export async function duplicateAdminPage(token: string, id: string): Promise<ContentItem> {
  const data = await parseJson<{ item: ContentItem }>(
    await fetch(`/api/admin/pages/${encodeURIComponent(id)}/duplicate`, {
      method: 'POST',
      headers: authHeaders(token),
    })
  );
  return data.item;
}

export async function runWorkflowAction(
  token: string,
  id: string,
  payload: { action: WorkflowActionName; note?: string; scheduledPublishAt?: string }
): Promise<ContentItem> {
  const data = await parseJson<{ item: ContentItem }>(
    await fetch(`/api/admin/pages/${encodeURIComponent(id)}/workflow`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    })
  );
  return data.item;
}

export async function fetchContentRevisions(token: string, id: string): Promise<ContentRevision[]> {
  const data = await parseJson<{ revisions: ContentRevision[] }>(
    await fetch(`/api/admin/pages/${encodeURIComponent(id)}/revisions`, {
      headers: authHeaders(token, false),
    })
  );
  return data.revisions;
}

export async function restoreContentRevision(
  token: string,
  contentId: string,
  revId: string
): Promise<{ item: ContentItem; restoredVersion: number; newVersion: number }> {
  return parseJson<{ item: ContentItem; restoredVersion: number; newVersion: number }>(
    await fetch(`/api/admin/pages/${encodeURIComponent(contentId)}/restore/${encodeURIComponent(revId)}`, {
      method: 'POST',
      headers: authHeaders(token),
    })
  );
}

// ---------------------------------------------------------------------------
// Authenticated CMS API: Business & Operator Listings
// ---------------------------------------------------------------------------
export interface SaveListingPayload {
  name: string;
  slug: string;
  listingType: ListingCategory;
  subcategories: string[];
  travelZone: TravelZoneSlug;
  community: string;
  shortDescription: string;
  fullDescriptionHtml: string;
  primaryImageUrl: string;
  primaryImageAlt: string;
  gallery: GalleryImageItem[];
  address: string;
  postalCode: string;
  latitude: number | string | null;
  longitude: number | string | null;
  phone: string;
  email: string;
  websiteUrl: string;
  socialLinks: SocialLinks;
  seasonalAvailability: string;
  openingHours: string;
  amenities: string[];
  activities: string[];
  accessibilityInfo: string;
  seoTitle: string;
  seoDescription: string;
  changeSummary?: string;
}

export async function fetchAdminListings(
  token: string,
  filters?: { status?: string; type?: string; zone?: string; incomplete?: boolean; q?: string }
): Promise<BusinessListing[]> {
  const qs = new URLSearchParams();
  if (filters?.status && filters.status !== 'all') qs.set('status', filters.status);
  if (filters?.type && filters.type !== 'all') qs.set('type', filters.type);
  if (filters?.zone && filters.zone !== 'all') qs.set('zone', filters.zone);
  if (filters?.incomplete) qs.set('incomplete', 'true');
  if (filters?.q) qs.set('q', filters.q);
  const data = await parseJson<{ items: BusinessListing[] }>(
    await fetch(`/api/admin/listings${qs.toString() ? `?${qs.toString()}` : ''}`, {
      headers: authHeaders(token, false),
    })
  );
  return data.items;
}

export async function fetchAdminListingById(token: string, id: string): Promise<BusinessListing> {
  const data = await parseJson<{ item: BusinessListing }>(
    await fetch(`/api/admin/listings/${encodeURIComponent(id)}`, {
      headers: authHeaders(token, false),
    })
  );
  return data.item;
}

export async function fetchPrivateListingPreview(token: string, id: string): Promise<BusinessListing> {
  const data = await parseJson<{ item: BusinessListing }>(
    await fetch(`/api/admin/listings/${encodeURIComponent(id)}/preview`, {
      headers: authHeaders(token, false),
    })
  );
  return data.item;
}

export async function createAdminListing(token: string, payload: SaveListingPayload): Promise<BusinessListing> {
  const data = await parseJson<{ item: BusinessListing }>(
    await fetch('/api/admin/listings', {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    })
  );
  return data.item;
}

export async function updateAdminListing(
  token: string,
  id: string,
  payload: SaveListingPayload
): Promise<{ item: BusinessListing; versionNumber: number }> {
  return parseJson<{ item: BusinessListing; versionNumber: number }>(
    await fetch(`/api/admin/listings/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    })
  );
}

export async function runListingWorkflowAction(
  token: string,
  id: string,
  payload: { action: WorkflowActionName; note?: string; scheduledPublishAt?: string }
): Promise<BusinessListing> {
  const data = await parseJson<{ item: BusinessListing }>(
    await fetch(`/api/admin/listings/${encodeURIComponent(id)}/workflow`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    })
  );
  return data.item;
}

export async function fetchListingRevisions(token: string, id: string): Promise<ListingRevision[]> {
  const data = await parseJson<{ revisions: ListingRevision[] }>(
    await fetch(`/api/admin/listings/${encodeURIComponent(id)}/revisions`, {
      headers: authHeaders(token, false),
    })
  );
  return data.revisions;
}

export async function restoreListingRevision(
  token: string,
  listingId: string,
  revId: string
): Promise<{ item: BusinessListing; restoredVersion: number; newVersion: number }> {
  return parseJson<{ item: BusinessListing; restoredVersion: number; newVersion: number }>(
    await fetch(`/api/admin/listings/${encodeURIComponent(listingId)}/restore/${encodeURIComponent(revId)}`, {
      method: 'POST',
      headers: authHeaders(token),
    })
  );
}

// ---------------------------------------------------------------------------
// Authenticated CMS API: Events
// ---------------------------------------------------------------------------
export interface SaveEventPayload {
  title: string;
  slug: string;
  category: string;
  travelZone: TravelZoneSlug;
  community: string;
  venueName: string;
  address: string;
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  recurrenceInfo: string;
  shortDescription: string;
  fullDescriptionHtml: string;
  primaryImageUrl: string;
  primaryImageAlt: string;
  externalEventUrl: string;
  ticketUrl: string;
  organizerName: string;
  relatedListingId: string | null;
  seoTitle: string;
  seoDescription: string;
}

export async function fetchAdminEvents(
  token: string,
  filters?: { status?: string; zone?: string; q?: string }
): Promise<EventListing[]> {
  const qs = new URLSearchParams();
  if (filters?.status && filters.status !== 'all') qs.set('status', filters.status);
  if (filters?.zone && filters.zone !== 'all') qs.set('zone', filters.zone);
  if (filters?.q) qs.set('q', filters.q);
  const data = await parseJson<{ items: EventListing[] }>(
    await fetch(`/api/admin/events${qs.toString() ? `?${qs.toString()}` : ''}`, {
      headers: authHeaders(token, false),
    })
  );
  return data.items;
}

export async function createAdminEvent(token: string, payload: SaveEventPayload): Promise<EventListing> {
  const data = await parseJson<{ item: EventListing }>(
    await fetch('/api/admin/events', {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    })
  );
  return data.item;
}

export async function updateAdminEvent(token: string, id: string, payload: SaveEventPayload): Promise<EventListing> {
  const data = await parseJson<{ item: EventListing }>(
    await fetch(`/api/admin/events/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    })
  );
  return data.item;
}

export async function runEventWorkflowAction(
  token: string,
  id: string,
  payload: { action: WorkflowActionName; note?: string; scheduledPublishAt?: string }
): Promise<EventListing> {
  const data = await parseJson<{ item: EventListing }>(
    await fetch(`/api/admin/events/${encodeURIComponent(id)}/workflow`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    })
  );
  return data.item;
}

export async function fetchEventRevisions(token: string, id: string): Promise<EventRevision[]> {
  const data = await parseJson<{ revisions: EventRevision[] }>(
    await fetch(`/api/admin/events/${encodeURIComponent(id)}/revisions`, {
      headers: authHeaders(token, false),
    })
  );
  return data.revisions;
}

export async function restoreEventRevision(
  token: string,
  eventId: string,
  revId: string
): Promise<{ item: EventListing; restoredVersion: number; newVersion: number }> {
  return parseJson<{ item: EventListing; restoredVersion: number; newVersion: number }>(
    await fetch(`/api/admin/events/${encodeURIComponent(eventId)}/revisions/${encodeURIComponent(revId)}/restore`, {
      method: 'POST',
      headers: authHeaders(token),
    })
  );
}

export async function deleteAdminEvent(token: string, id: string): Promise<void> {
  await parseJson<{ ok: boolean; id: string }>(
    await fetch(`/api/admin/events/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: authHeaders(token, false),
    })
  );
}

// ---------------------------------------------------------------------------
// Authenticated CMS API: Travel Offers
// ---------------------------------------------------------------------------
export interface SaveOfferPayload {
  title: string;
  slug: string;
  offerCategory: string;
  travelZone: TravelZoneSlug;
  shortDescription: string;
  fullDescriptionHtml: string;
  eligibility: string;
  priceOrSavings: string;
  validFrom: string;
  validUntil: string;
  promoImageUrl: string;
  promoImageAlt: string;
  bookingUrl: string;
  operatorListingId: string | null;
  operatorName: string;
  seoTitle: string;
  seoDescription: string;
}

export async function fetchAdminOffers(
  token: string,
  filters?: { status?: string; zone?: string; q?: string }
): Promise<TravelOffer[]> {
  const qs = new URLSearchParams();
  if (filters?.status && filters.status !== 'all') qs.set('status', filters.status);
  if (filters?.zone && filters.zone !== 'all') qs.set('zone', filters.zone);
  if (filters?.q) qs.set('q', filters.q);
  const data = await parseJson<{ items: TravelOffer[] }>(
    await fetch(`/api/admin/offers${qs.toString() ? `?${qs.toString()}` : ''}`, {
      headers: authHeaders(token, false),
    })
  );
  return data.items;
}

export async function createAdminOffer(token: string, payload: SaveOfferPayload): Promise<TravelOffer> {
  const data = await parseJson<{ item: TravelOffer }>(
    await fetch('/api/admin/offers', {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    })
  );
  return data.item;
}

export async function updateAdminOffer(token: string, id: string, payload: SaveOfferPayload): Promise<TravelOffer> {
  const data = await parseJson<{ item: TravelOffer }>(
    await fetch(`/api/admin/offers/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    })
  );
  return data.item;
}

export async function runOfferWorkflowAction(
  token: string,
  id: string,
  payload: { action: WorkflowActionName; note?: string; scheduledPublishAt?: string }
): Promise<TravelOffer> {
  const data = await parseJson<{ item: TravelOffer }>(
    await fetch(`/api/admin/offers/${encodeURIComponent(id)}/workflow`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    })
  );
  return data.item;
}

export async function fetchOfferRevisions(token: string, id: string): Promise<OfferRevision[]> {
  const data = await parseJson<{ revisions: OfferRevision[] }>(
    await fetch(`/api/admin/offers/${encodeURIComponent(id)}/revisions`, {
      headers: authHeaders(token, false),
    })
  );
  return data.revisions;
}

export async function restoreOfferRevision(
  token: string,
  offerId: string,
  revId: string
): Promise<{ item: TravelOffer; restoredVersion: number; newVersion: number }> {
  return parseJson<{ item: TravelOffer; restoredVersion: number; newVersion: number }>(
    await fetch(`/api/admin/offers/${encodeURIComponent(offerId)}/revisions/${encodeURIComponent(revId)}/restore`, {
      method: 'POST',
      headers: authHeaders(token),
    })
  );
}

export async function deleteAdminOffer(token: string, id: string): Promise<void> {
  await parseJson<{ ok: boolean; id: string }>(
    await fetch(`/api/admin/offers/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: authHeaders(token, false),
    })
  );
}

// ---------------------------------------------------------------------------
// Authenticated CMS API: Operator Submissions & Review Queue
// ---------------------------------------------------------------------------
export async function fetchAdminSubmissions(
  token: string,
  filters?: { status?: string; submissionType?: string; operatingStatus?: string; q?: string }
): Promise<OperatorSubmission[]> {
  const qs = new URLSearchParams();
  if (filters?.status && filters.status !== 'all') qs.set('status', filters.status);
  if (filters?.submissionType && filters.submissionType !== 'all') qs.set('submissionType', filters.submissionType);
  if (filters?.operatingStatus && filters.operatingStatus !== 'all') qs.set('operatingStatus', filters.operatingStatus);
  if (filters?.q) qs.set('q', filters.q);
  const data = await parseJson<{ items: OperatorSubmission[] }>(
    await fetch(`/api/admin/submissions${qs.toString() ? `?${qs.toString()}` : ''}`, {
      headers: authHeaders(token, false),
    })
  );
  return data.items;
}

export async function createAdminSubmission(
  token: string,
  payload: OperatorSubmissionPayload
): Promise<OperatorSubmission> {
  const data = await parseJson<{ item: OperatorSubmission }>(
    await fetch('/api/admin/submissions', {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    })
  );
  return data.item;
}

export async function reviewAdminSubmission(
  token: string,
  id: string,
  payload: { decision: 'approve_publish' | 'approve_draft' | 'reject'; reviewNote?: string }
): Promise<{
  item: OperatorSubmission;
  appliedEntityType?: 'listing' | 'offer' | null;
  appliedEntityId?: string | null;
  outcome: string;
}> {
  return parseJson<{
    item: OperatorSubmission;
    appliedEntityType?: 'listing' | 'offer' | null;
    appliedEntityId?: string | null;
    outcome: string;
  }>(
    await fetch(`/api/admin/submissions/${encodeURIComponent(id)}/review`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    })
  );
}

export async function deleteAdminSubmission(token: string, id: string): Promise<void> {
  await parseJson<{ ok: boolean; id: string }>(
    await fetch(`/api/admin/submissions/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: authHeaders(token, false),
    })
  );
}

// ---------------------------------------------------------------------------
// Authenticated CMS API: Media, Audit & Users
// ---------------------------------------------------------------------------
export async function fetchAdminMedia(
  token: string,
  filters?: { q?: string; category?: string }
): Promise<MediaAsset[]> {
  const qs = new URLSearchParams();
  if (filters?.q) qs.set('q', filters.q);
  if (filters?.category && filters.category !== 'all') qs.set('category', filters.category);
  const data = await parseJson<{ assets: MediaAsset[] }>(
    await fetch(`/api/admin/media${qs.toString() ? `?${qs.toString()}` : ''}`, {
      headers: authHeaders(token, false),
    })
  );
  return data.assets;
}

export async function uploadMediaAsset(token: string, formData: FormData): Promise<MediaAsset> {
  const data = await parseJson<{ asset: MediaAsset }>(
    await fetch('/api/admin/media/upload', {
      method: 'POST',
      headers: authHeaders(token, false),
      body: formData,
    })
  );
  return data.asset;
}

export async function updateMediaMetadata(
  token: string,
  id: string,
  payload: { altText: string; caption: string; category: string }
): Promise<MediaAsset> {
  const data = await parseJson<{ asset: MediaAsset }>(
    await fetch(`/api/admin/media/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    })
  );
  return data.asset;
}

export async function deleteMediaAsset(token: string, id: string): Promise<void> {
  await parseJson<{ ok: boolean }>(
    await fetch(`/api/admin/media/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: authHeaders(token, false),
    })
  );
}

export async function fetchAuditLogs(token: string, action?: string): Promise<AuditLogEntry[]> {
  const qs = new URLSearchParams();
  if (action && action !== 'all') qs.set('action', action);
  const data = await parseJson<{ logs: AuditLogEntry[] }>(
    await fetch(`/api/admin/audit${qs.toString() ? `?${qs.toString()}` : ''}`, {
      headers: authHeaders(token, false),
    })
  );
  return data.logs;
}

export async function fetchAdminUsers(token: string): Promise<CmsUser[]> {
  const data = await parseJson<{ users: CmsUser[] }>(
    await fetch('/api/admin/users', { headers: authHeaders(token, false) })
  );
  return data.users;
}

export async function createAdminUser(
  token: string,
  payload: { name: string; email: string; role: UserRole; password: string }
): Promise<CmsUser> {
  const data = await parseJson<{ user: CmsUser }>(
    await fetch('/api/admin/users', {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    })
  );
  return data.user;
}

export async function seedSandboxUsers(
  token: string,
  password: string
): Promise<{ createdCount: number; users: CmsUser[] }> {
  return parseJson<{ createdCount: number; users: CmsUser[] }>(
    await fetch('/api/admin/users/seed-sandbox', {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify({ password }),
    })
  );
}

export async function fetchAdminSiteConfig(token: string): Promise<SiteConfigPayload> {
  const data = await parseJson<{ config: SiteConfigPayload }>(
    await fetch('/api/admin/site-config', { headers: authHeaders(token, false) })
  );
  return data.config;
}

export async function updateAdminSiteConfig(
  token: string,
  payload: SiteConfigPayload
): Promise<SiteConfigPayload> {
  const data = await parseJson<{ config: SiteConfigPayload }>(
    await fetch('/api/admin/site-config', {
      method: 'PUT',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    })
  );
  return data.config;
}
