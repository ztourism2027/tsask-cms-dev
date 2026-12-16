export type UserRole = 'administrator' | 'editor' | 'reviewer' | 'author';

export type ContentStatus =
  | 'draft'
  | 'in_review'
  | 'approved'
  | 'scheduled'
  | 'published'
  | 'archived';

export type ContentType = 'destination' | 'article' | 'experience' | 'campaign' | 'page';

export type TravelZoneSlug =
  | 'northern-lights-and-waterways'
  | 'unlimited-lakes-and-parkland'
  | 'prairie-life-and-city-lights'
  | 'living-skies-and-badlands';

export type ListingType =
  | 'accommodations'
  | 'attractions'
  | 'outdoor-adventure'
  | 'camping'
  | 'food-and-entertainment'
  | 'golf'
  | 'shopping'
  | 'spas-and-wellness'
  | 'tours-and-sightseeing';

export type PageSectionType =
  | 'hero'
  | 'text_image'
  | 'destination_cards'
  | 'feature_grid'
  | 'gallery'
  | 'cta'
  | 'editorial_highlight'
  | 'related_articles';

export interface PageSectionItem {
  title: string;
  subtitle?: string;
  description?: string;
  imageUrl?: string;
  imageAlt?: string;
  href?: string;
  tag?: string;
}

export interface PageSection {
  id: string;
  type: PageSectionType;
  heading: string;
  subheading?: string;
  body?: string;
  imageUrl?: string;
  imageAlt?: string;
  ctaLabel?: string;
  ctaHref?: string;
  secondaryCtaLabel?: string;
  secondaryCtaHref?: string;
  layout?: 'left' | 'right' | 'center';
  theme?: 'light' | 'dark' | 'brand';
  items?: PageSectionItem[];
}

export interface ContentItem {
  id: string;
  slug: string;
  title: string;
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
  status: ContentStatus;
  reviewNote?: string | null;
  scheduledPublishAt?: string | null;
  publishedAt?: string | null;
  authorId: string;
  authorName: string;
  updatedBy: string;
  updatedByName: string;
  createdAt: string;
  updatedAt: string;
}

export interface ContentRevision {
  id: string;
  contentId: string;
  versionNumber: number;
  title: string;
  slug: string;
  excerpt: string;
  bodyHtml: string;
  heroImageUrl: string;
  heroImageAlt: string;
  sections: PageSection[];
  seoTitle: string;
  seoDescription: string;
  statusAtSave: ContentStatus;
  changeSummary: string;
  createdBy: string;
  createdByName: string;
  createdAt: string;
}

export interface GalleryPhoto {
  url: string;
  alt: string;
  caption?: string;
}

export interface SocialLinks {
  facebook?: string;
  instagram?: string;
  youtube?: string;
  x?: string;
}

export interface BusinessListing {
  id: string;
  slug: string;
  name: string;
  listingType: ListingType;
  subcategories: string[];
  travelZone: TravelZoneSlug;
  community: string;
  shortDescription: string;
  fullDescriptionHtml: string;
  primaryImageUrl: string;
  primaryImageAlt: string;
  gallery: GalleryPhoto[];
  address: string;
  postalCode: string;
  latitude: number | null;
  longitude: number | null;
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
  status: ContentStatus;
  reviewNote?: string | null;
  scheduledPublishAt?: string | null;
  publishedAt?: string | null;
  authorId: string;
  authorName: string;
  updatedBy: string;
  updatedByName: string;
  createdAt: string;
  updatedAt: string;
  isIncomplete?: boolean;
}

export interface ListingRevision {
  id: string;
  listingId: string;
  versionNumber: number;
  name: string;
  slug: string;
  snapshot: Partial<BusinessListing>;
  statusAtSave: ContentStatus;
  changeSummary: string;
  createdBy: string;
  createdByName: string;
  createdAt: string;
}

export interface EventListing {
  id: string;
  slug: string;
  title: string;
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
  status: ContentStatus;
  reviewNote?: string | null;
  scheduledPublishAt?: string | null;
  publishedAt?: string | null;
  authorId: string;
  authorName: string;
  updatedBy: string;
  updatedByName: string;
  createdAt: string;
  updatedAt: string;
}

export interface EventRevision {
  id: string;
  eventId: string;
  versionNumber: number;
  title: string;
  slug: string;
  snapshot: Partial<EventListing>;
  statusAtSave: ContentStatus;
  changeSummary: string;
  createdBy: string;
  createdByName: string;
  createdAt: string;
}

export interface TravelOffer {
  id: string;
  slug: string;
  title: string;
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
  status: ContentStatus;
  reviewNote?: string | null;
  scheduledPublishAt?: string | null;
  publishedAt?: string | null;
  authorId: string;
  authorName: string;
  updatedBy: string;
  updatedByName: string;
  createdAt: string;
  updatedAt: string;
}

export interface OfferRevision {
  id: string;
  offerId: string;
  versionNumber: number;
  title: string;
  slug: string;
  snapshot: Partial<TravelOffer>;
  statusAtSave: ContentStatus;
  changeSummary: string;
  createdBy: string;
  createdByName: string;
  createdAt: string;
}

export type SubmissionType =
  | 'new_listing'
  | 'update_listing'
  | 'deactivate_listing'
  | 'travel_offer';

export type SubmissionStatus =
  | 'pending_review'
  | 'approved_published'
  | 'approved_draft'
  | 'rejected';

export interface UploadedSubmissionImage {
  url: string;
  altText?: string;
  originalName?: string;
}

export interface OperatorSubmission {
  id: string;
  referenceCode: string;
  submissionType: SubmissionType;
  operatingStatus: 'active' | 'inactive';
  sourceChannel: 'external_portal' | 'cms_intake';
  targetListingId: string | null;
  targetListingName: string;
  businessName: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  websiteUrl: string;
  travelZone: TravelZoneSlug;
  community: string;
  address: string;
  listingType: ListingType;
  offerTitle: string;
  offerCategory: string;
  priceOrSavings: string;
  validFrom: string;
  validUntil: string;
  shortDescription: string;
  fullDetails: string;
  eligibility: string;
  uploadedImages: UploadedSubmissionImage[];
  status: SubmissionStatus;
  reviewNote: string;
  reviewedBy: string | null;
  reviewedByName: string | null;
  reviewedAt: string | null;
  resultEntityType: string | null;
  resultEntityId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MediaAsset {
  id: string;
  filename: string;
  originalName: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
  altText: string;
  caption: string;
  category: string;
  uploadedBy: string;
  uploadedByName: string;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorId: string | null;
  actorName: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
  createdAt: string;
}

export interface FooterHelpfulLink {
  label: string;
  href: string;
  external?: boolean;
  requiresDiscretion?: boolean;
}

export interface SiteConfigPayload {
  heroHeading: string;
  heroSubheading: string;
  heroLocationTag: string;
  heroImageUrl: string;
  heroImageAlt: string;
  splitBannerEyebrow: string;
  splitBannerHeading: string;
  splitBannerBody: string;
  splitBannerCtaLabel: string;
  splitBannerCtaHref: string;
  splitBannerImageUrl: string;
  splitBannerImageAlt: string;
  zonesHeading: string;
  zonesSubheading: string;
  ctaBannerHeading: string;
  ctaBannerImageUrl: string;
  ctaBannerImageAlt: string;
  exploreSaskTitle: string;
  exploreSaskSubtitle: string;
  crowdRiffEmbedId: string;
  newsletterHeading: string;
  newsletterButtonLabel: string;
  treatyAcknowledgement: string;
  footerHelpfulLinks: FooterHelpfulLink[];
}

export interface CmsUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  createdAt: string;
}

export interface RoleCapabilities {
  canCreate: boolean;
  canEditAny: boolean;
  canEditOwnDraft: boolean;
  canSubmitReview: boolean;
  canApproveOrReject: boolean;
  canPublishOrSchedule: boolean;
  canUnpublishOrArchive: boolean;
  canRestoreRevision: boolean;
  canManageMedia: boolean;
  canManageUsers: boolean;
  canManageSiteConfig: boolean;
  canReviewSubmissions: boolean;
}

export interface UnifiedSearchHit {
  kind: 'page' | 'article' | 'destination' | 'listing' | 'event' | 'offer';
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  imageUrl: string;
  imageAlt: string;
  travelZone: string;
  category: string;
  href: string;
  badge: string;
  metaDate?: string;
}
