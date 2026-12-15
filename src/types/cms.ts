export type UserRole = 'administrator' | 'editor' | 'reviewer' | 'author';

export type ContentType =
  | 'destination'
  | 'article'
  | 'experience'
  | 'campaign'
  | 'page';

export type ContentStatus =
  | 'draft'
  | 'in_review'
  | 'approved'
  | 'scheduled'
  | 'published'
  | 'archived';

export type TravelZoneSlug =
  | 'living-skies-and-badlands'
  | 'northern-lights-and-waterways'
  | 'prairie-life-and-city-lights'
  | 'unlimited-lakes-and-parkland';

export type ListingCategory =
  | 'accommodations'
  | 'attractions'
  | 'outdoor-adventure'
  | 'camping'
  | 'food-and-entertainment'
  | 'golf'
  | 'shopping'
  | 'spas-and-wellness'
  | 'tours-and-sightseeing';

export type SectionType =
  | 'hero'
  | 'text_image'
  | 'destination_cards'
  | 'feature_grid'
  | 'gallery'
  | 'cta'
  | 'editorial_highlight'
  | 'related_articles';

export interface SectionCardItem {
  id: string;
  title: string;
  subtitle?: string;
  description: string;
  imageUrl?: string;
  imageAlt?: string;
  linkUrl?: string;
  linkLabel?: string;
}

export interface GalleryImageItem {
  id: string;
  imageUrl: string;
  altText: string;
  caption?: string;
}

export interface PageSection {
  id: string;
  type: SectionType;
  heading?: string;
  subheading?: string;
  bodyHtml?: string;
  imageUrl?: string;
  imageAlt?: string;
  imageCaption?: string;
  alignment?: 'left' | 'right';
  ctaLabel?: string;
  ctaUrl?: string;
  quoteAttribution?: string;
  items?: SectionCardItem[];
  gallery?: GalleryImageItem[];
}

export interface ContentItem {
  id: string;
  slug: string;
  title: string;
  contentType: ContentType;
  region?: string;
  category?: string;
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
  authorName?: string;
  updatedBy?: string;
  updatedByName?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PublicContentItem {
  id: string;
  slug: string;
  title: string;
  contentType: ContentType;
  region?: string;
  category?: string;
  excerpt: string;
  bodyHtml: string;
  heroImageUrl: string;
  heroImageAlt: string;
  sections: PageSection[];
  seoTitle: string;
  seoDescription: string;
  publishedAt: string;
  updatedAt: string;
}

export interface SocialLinks {
  facebook?: string;
  instagram?: string;
  youtube?: string;
  tiktok?: string;
}

export interface BusinessListing {
  id: string;
  slug: string;
  name: string;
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
}

export interface PublicBusinessListing {
  id: string;
  slug: string;
  name: string;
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
  publishedAt: string;
  updatedAt: string;
}

export interface ListingRevision {
  id: string;
  listingId: string;
  versionNumber: number;
  name: string;
  slug: string;
  snapshotJson: string;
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
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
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

export interface PublicEventListing {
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
  publishedAt: string;
  updatedAt: string;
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
  validFrom: string; // YYYY-MM-DD
  validUntil: string; // YYYY-MM-DD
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

export interface PublicTravelOffer {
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
  publishedAt: string;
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

export interface OfferRevision {
  id: string;
  offerId: string;
  versionNumber: number;
  title: string;
  slug: string;
  snapshotJson: string;
  snapshot: TravelOffer;
  statusAtSave: ContentStatus;
  changeSummary: string;
  createdBy: string;
  createdByName: string;
  createdAt: string;
}

export interface EventRevision {
  id: string;
  eventId: string;
  versionNumber: number;
  title: string;
  slug: string;
  snapshotJson: string;
  snapshot: EventListing;
  statusAtSave: ContentStatus;
  changeSummary: string;
  createdBy: string;
  createdByName: string;
  createdAt: string;
}

export type OperatorSubmissionType =
  | 'new_listing'
  | 'update_listing'
  | 'deactivate_listing'
  | 'travel_offer';

export type OperatingStatus = 'active' | 'inactive';

export type SubmissionStatus =
  | 'pending_review'
  | 'approved_published'
  | 'approved_draft'
  | 'rejected';

export interface SubmissionUploadedImage {
  url: string;
  altText: string;
  originalName: string;
}

export interface OperatorSubmission {
  id: string;
  referenceCode: string;
  submissionType: OperatorSubmissionType;
  operatingStatus: OperatingStatus;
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
  listingType: ListingCategory;
  offerTitle: string;
  offerCategory: string;
  priceOrSavings: string;
  validFrom: string;
  validUntil: string;
  shortDescription: string;
  fullDetails: string;
  eligibility: string;
  uploadedImages: SubmissionUploadedImage[];
  status: SubmissionStatus;
  reviewNote: string | null;
  reviewedBy: string | null;
  reviewedByName: string | null;
  reviewedAt: string | null;
  resultEntityType: 'listing' | 'offer' | null;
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

export interface CmsUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  createdAt: string;
}

export interface DashboardMetrics {
  totalItems: number;
  draftCount: number;
  inReviewCount: number;
  approvedCount: number;
  scheduledCount: number;
  publishedCount: number;
  archivedCount: number;
  mediaCount: number;
  listingsTotal: number;
  listingsPublished: number;
  listingsIncomplete: number;
  eventsTotal: number;
  eventsPublished: number;
  offersTotal: number;
  offersPublished: number;
  recentChanges: Array<{
    id: string;
    entityType: 'content' | 'listing' | 'event' | 'offer';
    title: string;
    slug: string;
    subType: string;
    status: ContentStatus;
    updatedAt: string;
    updatedByName: string;
  }>;
  recentAudit: AuditLogEntry[];
}

export interface NavLinkItem {
  label: string;
  href: string;
  external?: boolean;
  requiresDiscretion?: boolean;
}

export interface SiteConfigPayload {
  heroHeading: string;
  heroSubheading: string;
  heroLocationLabel: string;
  heroImageUrl: string;
  heroImageAlt: string;
  splitBannerHeading: string;
  splitBannerBody: string;
  splitBannerCtaLabel: string;
  splitBannerCtaUrl: string;
  splitBannerImageUrl: string;
  splitBannerImageAlt: string;
  travelZonesHeading: string;
  travelZonesSubheading: string;
  ctaBannerHeading: string;
  communityGalleryTitle: string;
  newsletterHeading: string;
  newsletterBody: string;
  newsletterButtonLabel: string;
  treatyLandAcknowledgement: string;
  footerHelpfulLinks: NavLinkItem[];
  updatedAt?: string;
  updatedByName?: string;
}

