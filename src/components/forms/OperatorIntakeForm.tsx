import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  ImagePlus,
  Loader2,
  PlusCircle,
  RefreshCw,
  Tag,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import {
  EXPERIENCE_PROVIDER_CATEGORIES,
  TRAVEL_ZONES,
  resolveAssetUrl,
  todayYmdLocal,
} from '../../config/site';
import {
  createAdminSubmission,
  fetchPublicListingsIndex,
  submitPublicOperatorForm,
  uploadOperatorSubmissionImage,
  type DirectoryListingIndexItem,
} from '../../lib/api';
import type {
  ListingCategory,
  OperatingStatus,
  OperatorSubmission,
  OperatorSubmissionType,
  SubmissionUploadedImage,
  TravelZoneSlug,
} from '../../types/cms';

interface OperatorIntakeFormProps {
  mode: 'public' | 'cms';
  authToken?: string | null;
  defaultContactName?: string;
  defaultContactEmail?: string;
  onSubmitted?: (submission: OperatorSubmission) => void;
}

const SUBMISSION_TYPE_CARDS: Array<{
  value: OperatorSubmissionType;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    value: 'new_listing',
    label: 'New Operator Listing',
    description: 'Submit a new Saskatchewan tourism business, stay, or experience.',
    icon: PlusCircle,
  },
  {
    value: 'update_listing',
    label: 'Update Existing Listing',
    description: 'Confirm active status and update contact details, description, or photos.',
    icon: RefreshCw,
  },
  {
    value: 'deactivate_listing',
    label: 'Mark Inactive / Remove Ad',
    description: 'Notify Tourism Saskatchewan that a business is closed or inactive.',
    icon: XCircle,
  },
  {
    value: 'travel_offer',
    label: 'Submit Travel Offer',
    description: 'Submit a seasonal package, discount, or promotional offer for review.',
    icon: Tag,
  },
];

const OFFER_CATEGORIES = [
  'Stay & Explore',
  'Resort & Spa',
  'Outdoor Adventure',
  'Family Getaway',
  'Golf & Leisure',
  'Dining & Culture',
  'Seasonal Package',
];

export default function OperatorIntakeForm({
  mode,
  authToken,
  defaultContactName = '',
  defaultContactEmail = '',
  onSubmitted,
}: OperatorIntakeFormProps) {
  const [directoryIndex, setDirectoryIndex] = useState<DirectoryListingIndexItem[]>([]);
  const [loadingIndex, setLoadingIndex] = useState(true);

  const [submissionType, setSubmissionType] = useState<OperatorSubmissionType>('update_listing');
  const [operatingStatus, setOperatingStatus] = useState<OperatingStatus>('active');
  const [targetListingId, setTargetListingId] = useState<string>('');
  const [businessName, setBusinessName] = useState('');
  const [contactName, setContactName] = useState(defaultContactName);
  const [contactEmail, setContactEmail] = useState(defaultContactEmail);
  const [contactPhone, setContactPhone] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [travelZone, setTravelZone] = useState<TravelZoneSlug>('prairie-life-and-city-lights');
  const [community, setCommunity] = useState('');
  const [address, setAddress] = useState('');
  const [listingType, setListingType] = useState<ListingCategory>('accommodations');

  // Travel Offer fields
  const [offerTitle, setOfferTitle] = useState('');
  const [offerCategory, setOfferCategory] = useState('Stay & Explore');
  const [priceOrSavings, setPriceOrSavings] = useState('');
  const [validFrom, setValidFrom] = useState(todayYmdLocal());
  const [validUntil, setValidUntil] = useState('');
  const [eligibility, setEligibility] = useState('');

  // Descriptions & Images
  const [shortDescription, setShortDescription] = useState('');
  const [fullDetails, setFullDetails] = useState('');
  const [uploadedImages, setUploadedImages] = useState<SubmissionUploadedImage[]>([]);
  const [uploadingImage, setUploadingImage] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedRecord, setSubmittedRecord] = useState<OperatorSubmission | null>(null);

  useEffect(() => {
    let active = true;
    fetchPublicListingsIndex()
      .then((items) => {
        if (active) setDirectoryIndex(items);
      })
      .catch(() => {
        // Non-fatal
      })
      .finally(() => {
        if (active) setLoadingIndex(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSelectSubmissionType = (nextType: OperatorSubmissionType) => {
    setSubmissionType(nextType);
    if (nextType === 'deactivate_listing') {
      setOperatingStatus('inactive');
    } else if (operatingStatus === 'inactive') {
      setOperatingStatus('active');
    }
  };

  const handleSelectOperatingStatus = (nextStatus: OperatingStatus) => {
    setOperatingStatus(nextStatus);
    if (nextStatus === 'inactive') {
      setSubmissionType('deactivate_listing');
    } else if (submissionType === 'deactivate_listing') {
      setSubmissionType('update_listing');
    }
  };

  const handleSelectExistingListing = (listingId: string) => {
    setTargetListingId(listingId);
    const found = directoryIndex.find((item) => item.id === listingId);
    if (!found) return;
    setBusinessName(found.name);
    setTravelZone(found.travelZone);
    setCommunity(found.community);
    setListingType(found.listingType);
    setAddress(found.address);
    setContactPhone(found.phone);
    if (found.email && !contactEmail) setContactEmail(found.email);
    setWebsiteUrl(found.websiteUrl);
    if (submissionType !== 'travel_offer') {
      setShortDescription(found.shortDescription);
    }
  };

  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setError('');
    setUploadingImage(true);
    try {
      const remaining = Math.max(0, 6 - uploadedImages.length);
      const batch = files.slice(0, remaining);
      const newlyUploaded: SubmissionUploadedImage[] = [];
      for (const file of batch) {
        const res = await uploadOperatorSubmissionImage(file);
        newlyUploaded.push({
          url: res.url,
          originalName: res.originalName,
          altText: businessName ? `${businessName} photo` : res.originalName.replace(/\.[^.]+$/, ''),
        });
      }
      setUploadedImages((prev) => [...prev, ...newlyUploaded]);
    } catch (err) {
      setError((err as Error).message || 'Image upload failed.');
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleUpdateAltText = (idx: number, altText: string) => {
    setUploadedImages((prev) => prev.map((img, i) => (i === idx ? { ...img, altText } : img)));
  };

  const handleRemoveImage = (idx: number) => {
    setUploadedImages((prev) => prev.filter((_, i) => i !== idx));
  };

  const resetForm = () => {
    setSubmittedRecord(null);
    setTargetListingId('');
    setBusinessName('');
    setContactPhone('');
    setWebsiteUrl('');
    setCommunity('');
    setAddress('');
    setOfferTitle('');
    setPriceOrSavings('');
    setValidUntil('');
    setEligibility('');
    setShortDescription('');
    setFullDetails('');
    setUploadedImages([]);
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!businessName.trim()) {
      setError('Please enter the business or operator name.');
      return;
    }
    if (!contactName.trim() || !contactEmail.trim()) {
      setError('Please enter a contact person name and email address.');
      return;
    }
    if (submissionType === 'travel_offer' && !offerTitle.trim()) {
      setError('Please enter a Travel Offer title.');
      return;
    }
    if (
      submissionType === 'travel_offer' &&
      validFrom &&
      validUntil &&
      validUntil < validFrom
    ) {
      setError('Offer Valid Until date must be on or after the Valid From date.');
      return;
    }

    setSubmitting(true);
    try {
      const selectedListing = directoryIndex.find((d) => d.id === targetListingId);
      const payload = {
        submissionType,
        operatingStatus,
        targetListingId: targetListingId || null,
        targetListingName: selectedListing?.name || '',
        businessName: businessName.trim(),
        contactName: contactName.trim(),
        contactEmail: contactEmail.trim(),
        contactPhone: contactPhone.trim(),
        websiteUrl: websiteUrl.trim(),
        travelZone,
        community: community.trim(),
        address: address.trim(),
        listingType,
        offerTitle: offerTitle.trim(),
        offerCategory,
        priceOrSavings: priceOrSavings.trim(),
        validFrom,
        validUntil,
        shortDescription: shortDescription.trim(),
        fullDetails: fullDetails.trim(),
        eligibility: eligibility.trim(),
        uploadedImages,
      };

      const created =
        mode === 'cms' && authToken
          ? await createAdminSubmission(authToken, payload)
          : await submitPublicOperatorForm(payload);

      setSubmittedRecord(created);
      if (onSubmitted) onSubmitted(created);
    } catch (err) {
      setError((err as Error).message || 'Could not submit operator information.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedRecord) {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-6 sm:p-8 text-emerald-950">
        <div className="flex items-start gap-3.5">
          <CheckCircle2 className="w-7 h-7 text-[#046A38] shrink-0 mt-0.5" />
          <div className="flex-1">
            <h3 className="text-xl font-bold text-[#046A38]">
              Submission Received for Tourism Saskatchewan Review
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-emerald-900">
              Reference Code:{' '}
              <span className="font-mono font-bold px-2 py-0.5 bg-white border border-emerald-200 rounded">
                {submittedRecord.referenceCode}
              </span>
            </p>
            <p className="mt-2 text-sm text-emerald-900">
              {submittedRecord.operatingStatus === 'inactive'
                ? `Your request to mark "${submittedRecord.businessName}" as Inactive / Remove Ad has been placed in the Tourism Saskatchewan CMS review queue. Once approved by a Tourism Saskatchewan reviewer, the listing and any linked offers will be removed from the public website.`
                : `Your submission for "${submittedRecord.businessName}" is now in the Tourism Saskatchewan CMS review queue. Once reviewed and approved by Tourism Saskatchewan staff, it will be published live on the website.`}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2 rounded-lg bg-[#046A38] text-white text-sm font-semibold hover:bg-[#03542C]"
              >
                Submit Another Request
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const showExistingPicker =
    submissionType === 'update_listing' ||
    submissionType === 'deactivate_listing' ||
    submissionType === 'travel_offer';

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 flex items-center gap-2"
        >
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Step 1: Submission Type */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2.5">
          1. Request Type
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {SUBMISSION_TYPE_CARDS.map((card) => {
            const Icon = card.icon;
            const active = submissionType === card.value;
            return (
              <button
                key={card.value}
                type="button"
                onClick={() => handleSelectSubmissionType(card.value)}
                className={`text-left p-3.5 rounded-xl border transition-all ${
                  active
                    ? card.value === 'deactivate_listing'
                      ? 'border-red-500 bg-red-50/70 ring-2 ring-red-500/20'
                      : 'border-[#046A38] bg-[#046A38]/5 ring-2 ring-[#046A38]/15'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Icon
                    className={`w-4 h-4 ${
                      active
                        ? card.value === 'deactivate_listing'
                          ? 'text-red-600'
                          : 'text-[#046A38]'
                        : 'text-slate-500'
                    }`}
                  />
                  <span className="text-sm font-bold text-slate-900">{card.label}</span>
                </div>
                <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{card.description}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Step 2: Business Operating Status */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
          2. Current Business Operating Status
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => handleSelectOperatingStatus('active')}
            className={`flex items-start gap-3 p-3.5 rounded-lg border text-left transition-all ${
              operatingStatus === 'active'
                ? 'border-[#046A38] bg-white ring-2 ring-[#046A38]/15'
                : 'border-slate-200 bg-white/60 hover:bg-white'
            }`}
          >
            <CheckCircle2
              className={`w-5 h-5 shrink-0 mt-0.5 ${
                operatingStatus === 'active' ? 'text-[#046A38]' : 'text-slate-400'
              }`}
            />
            <div>
              <p className="text-sm font-bold text-slate-900">Active — Currently Operating</p>
              <p className="text-xs text-slate-600 mt-0.5">
                Keep listing active on Tourism Saskatchewan and apply submitted updates or travel offers after staff
                review.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleSelectOperatingStatus('inactive')}
            className={`flex items-start gap-3 p-3.5 rounded-lg border text-left transition-all ${
              operatingStatus === 'inactive'
                ? 'border-red-500 bg-red-50 ring-2 ring-red-500/20'
                : 'border-slate-200 bg-white/60 hover:bg-white'
            }`}
          >
            <AlertTriangle
              className={`w-5 h-5 shrink-0 mt-0.5 ${
                operatingStatus === 'inactive' ? 'text-red-600' : 'text-slate-400'
              }`}
            />
            <div>
              <p className="text-sm font-bold text-slate-900">Inactive — Business Closed / Remove Ad</p>
              <p className="text-xs text-slate-600 mt-0.5">
                Request removal of this operator listing and any associated ads/offers from the public website upon
                review.
              </p>
            </div>
          </button>
        </div>
      </div>

      {/* Existing Listing Selector (for Update / Deactivate / Travel Offer link) */}
      {showExistingPicker && (
        <div className="rounded-xl border border-[#00558C]/20 bg-[#ECF8FD]/60 p-4">
          <label
            htmlFor="operator-existing-listing"
            className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#003457] mb-1.5"
          >
            <Building2 className="w-4 h-4 text-[#00558C]" />
            {submissionType === 'travel_offer'
              ? 'Link to Existing Operator Listing (Optional)'
              : 'Select Existing Listing on Tourism Saskatchewan'}
          </label>
          <select
            id="operator-existing-listing"
            value={targetListingId}
            onChange={(e) => handleSelectExistingListing(e.target.value)}
            disabled={loadingIndex}
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#046A38]"
          >
            <option value="">
              {loadingIndex
                ? 'Loading published Saskatchewan listings...'
                : '— Select an existing listing to auto-fill business details —'}
            </option>
            {directoryIndex.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} ({item.community || 'Saskatchewan'} — {item.listingType})
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Step 3: Business & Contact Details */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wide text-slate-700 mb-1">
            Business / Operator Name <span className="text-red-600">*</span>
          </label>
          <input
            type="text"
            required
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value)}
            placeholder="e.g. Elk Ridge Resort"
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#046A38]"
          />
        </div>
        <div>
          <label className="block text-xs font-bold uppercase tracking-wide text-slate-700 mb-1">
            Experience Provider Category
          </label>
          <select
            value={listingType}
            onChange={(e) => setListingType(e.target.value as ListingCategory)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#046A38]"
          >
            {EXPERIENCE_PROVIDER_CATEGORIES.map((cat) => (
              <option key={cat.slug} value={cat.slug}>
                {cat.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wide text-slate-700 mb-1">
            Contact Person Name <span className="text-red-600">*</span>
          </label>
          <input
            type="text"
            required
            value={contactName}
            onChange={(e) => setContactName(e.target.value)}
            placeholder="Full name of authorized operator representative"
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#046A38]"
          />
        </div>
        <div>
          <label className="block text-xs font-bold uppercase tracking-wide text-slate-700 mb-1">
            Contact Email <span className="text-red-600">*</span>
          </label>
          <input
            type="email"
            required
            value={contactEmail}
            onChange={(e) => setContactEmail(e.target.value)}
            placeholder="owner@operator.ca"
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#046A38]"
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wide text-slate-700 mb-1">
            Business Phone
          </label>
          <input
            type="text"
            value={contactPhone}
            onChange={(e) => setContactPhone(e.target.value)}
            placeholder="e.g. 306-555-0194"
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#046A38]"
          />
        </div>
        <div>
          <label className="block text-xs font-bold uppercase tracking-wide text-slate-700 mb-1">
            Website or Booking URL
          </label>
          <input
            type="url"
            value={websiteUrl}
            onChange={(e) => setWebsiteUrl(e.target.value)}
            placeholder="https://example.ca"
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#046A38]"
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wide text-slate-700 mb-1">
            Saskatchewan Travel Zone
          </label>
          <select
            value={travelZone}
            onChange={(e) => setTravelZone(e.target.value as TravelZoneSlug)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#046A38]"
          >
            {TRAVEL_ZONES.map((z) => (
              <option key={z.slug} value={z.slug}>
                {z.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold uppercase tracking-wide text-slate-700 mb-1">
            Community / City / Park
          </label>
          <input
            type="text"
            value={community}
            onChange={(e) => setCommunity(e.target.value)}
            placeholder="e.g. Waskesiu Lake, Saskatoon, Cypress Hills"
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#046A38]"
          />
        </div>

        <div className="md:col-span-2">
          <label className="block text-xs font-bold uppercase tracking-wide text-slate-700 mb-1">
            Street Address / Highway Location
          </label>
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="e.g. Highway 264, Waskesiu Lake, SK"
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#046A38]"
          />
        </div>
      </div>

      {/* Conditional Travel Offer Section */}
      {submissionType === 'travel_offer' && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-amber-950">
            <Tag className="w-4 h-4 text-amber-700" />
            Travel Offer Details
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-bold uppercase tracking-wide text-slate-700 mb-1">
                Travel Offer Title <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                required
                value={offerTitle}
                onChange={(e) => setOfferTitle(e.target.value)}
                placeholder="e.g. Stay 2 Nights, Save 20% Boreal Getaway"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#046A38]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-slate-700 mb-1">
                Offer Category
              </label>
              <select
                value={offerCategory}
                onChange={(e) => setOfferCategory(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#046A38]"
              >
                {OFFER_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-slate-700 mb-1">
                Price or Savings Highlight
              </label>
              <input
                type="text"
                value={priceOrSavings}
                onChange={(e) => setPriceOrSavings(e.target.value)}
                placeholder="e.g. Save 20% / From $189 per night"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#046A38]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-slate-700 mb-1">
                Valid From
              </label>
              <input
                type="date"
                value={validFrom}
                onChange={(e) => setValidFrom(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#046A38]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-slate-700 mb-1">
                Valid Until
              </label>
              <input
                type="date"
                value={validUntil}
                onChange={(e) => setValidUntil(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#046A38]"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-bold uppercase tracking-wide text-slate-700 mb-1">
                Eligibility &amp; Booking Conditions
              </label>
              <input
                type="text"
                value={eligibility}
                onChange={(e) => setEligibility(e.target.value)}
                placeholder="e.g. Valid on new direct bookings only; subject to availability."
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#046A38]"
              />
            </div>
          </div>
        </div>
      )}

      {/* Step 4: Summary & Full Description / Notes */}
      <div className="space-y-4">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wide text-slate-700 mb-1">
            {operatingStatus === 'inactive'
              ? 'Reason for Deactivation / Closure Notice'
              : 'Short Summary (Shown on Directory Cards)'}
          </label>
          <input
            type="text"
            value={shortDescription}
            onChange={(e) => setShortDescription(e.target.value)}
            placeholder={
              operatingStatus === 'inactive'
                ? 'e.g. Business permanently closed effective May 2026 — please remove public listing.'
                : 'Brief 1–2 sentence overview of your tourism experience or offer'
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#046A38]"
          />
        </div>
        <div>
          <label className="block text-xs font-bold uppercase tracking-wide text-slate-700 mb-1">
            {operatingStatus === 'inactive'
              ? 'Additional Notes for Tourism Saskatchewan Reviewers'
              : 'Full Description, Hours, Amenities & Reviewer Notes'}
          </label>
          <textarea
            rows={4}
            value={fullDetails}
            onChange={(e) => setFullDetails(e.target.value)}
            placeholder="Include full visitor description, seasonal dates, highlights, or any instructions for our Tourism Saskatchewan editorial team."
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#046A38]"
          />
        </div>
      </div>

      {/* Step 5: Photo Uploads (hidden only if deactivating without media need, still optional) */}
      {operatingStatus !== 'inactive' && (
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <ImagePlus className="w-4 h-4 text-[#046A38]" />
                Upload Business or Travel Offer Photos (Up to 6 images)
              </h4>
              <p className="text-xs text-slate-500 mt-0.5">
                Accepted formats: JPEG, PNG, WebP (max 8 MB each). First uploaded image is used as the primary hero
                photo upon approval.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-[#046A38] text-[#046A38] text-xs font-bold cursor-pointer hover:bg-[#046A38]/5">
              {uploadingImage ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
              <span>{uploadingImage ? 'Uploading...' : 'Choose Photos'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                disabled={uploadingImage || uploadedImages.length >= 6}
                onChange={handleImageFileChange}
                className="sr-only"
              />
            </label>
          </div>

          {uploadedImages.length > 0 && (
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {uploadedImages.map((img, idx) => (
                <div
                  key={`${img.url}-${idx}`}
                  className="rounded-lg border border-slate-200 bg-white overflow-hidden flex flex-col"
                >
                  <div className="relative h-32 bg-slate-100">
                    <img
                      src={resolveAssetUrl(img.url)}
                      alt={img.altText || img.originalName}
                      className="w-full h-full object-cover"
                    />
                    {idx === 0 && (
                      <span className="absolute top-2 left-2 bg-[#046A38] text-white text-[10px] font-bold px-2 py-0.5 rounded">
                        Primary Photo
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => handleRemoveImage(idx)}
                      aria-label="Remove uploaded image"
                      className="absolute top-2 right-2 p-1.5 rounded-full bg-white/90 text-red-600 hover:bg-red-50 shadow-xs"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="p-2.5">
                    <p className="text-[11px] text-slate-500 truncate mb-1">{img.originalName}</p>
                    <input
                      type="text"
                      value={img.altText}
                      onChange={(e) => handleUpdateAltText(idx, e.target.value)}
                      placeholder="Image alt description..."
                      className="w-full px-2 py-1 text-xs border border-slate-200 rounded focus:outline-none focus:border-[#046A38]"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Submit Bar */}
      <div className="pt-2 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200">
        <p className="text-xs text-slate-500 max-w-xl">
          All submissions are reviewed by Tourism Saskatchewan staff before publishing or removing listings from the
          public website.
        </p>
        <button
          type="submit"
          disabled={submitting || uploadingImage}
          className={`inline-flex items-center gap-2 px-6 py-3 rounded-lg text-sm font-bold text-white transition-colors disabled:opacity-60 ${
            operatingStatus === 'inactive'
              ? 'bg-red-700 hover:bg-red-800'
              : 'bg-[#046A38] hover:bg-[#03542C]'
          }`}
        >
          {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>
            {submitting
              ? 'Submitting...'
              : operatingStatus === 'inactive'
                ? 'Submit Deactivation Request for Review'
                : mode === 'cms'
                  ? 'Save Submission to Review Queue'
                  : 'Submit to Tourism Saskatchewan for Review'}
          </span>
        </button>
      </div>
    </form>
  );
}
