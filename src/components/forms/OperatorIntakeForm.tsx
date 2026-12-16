import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, ImagePlus, Loader2, Trash2 } from 'lucide-react';
import { EXPERIENCE_PROVIDER_CATEGORIES, TRAVEL_ZONES } from '../../config/site';
import { apiFetch } from '../../lib/api';
import type {
  ListingType,
  OperatorSubmission,
  SubmissionType,
  TravelZoneSlug,
  UploadedSubmissionImage,
} from '../../types/cms';

interface DirectoryIndexItem {
  id: string;
  slug: string;
  name: string;
  listingType: ListingType;
  travelZone: TravelZoneSlug;
  community: string;
  status: string;
}

interface OperatorIntakeFormProps {
  mode: 'public' | 'cms';
  authToken?: string | null;
  onSuccess?: (submission: OperatorSubmission) => void;
}

export function OperatorIntakeForm({ mode, authToken, onSuccess }: OperatorIntakeFormProps) {
  const [directoryIndex, setDirectoryIndex] = useState<DirectoryIndexItem[]>([]);
  const [submissionType, setSubmissionType] = useState<SubmissionType>('new_listing');
  const [operatingStatus, setOperatingStatus] = useState<'active' | 'inactive'>('active');
  const [targetListingId, setTargetListingId] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [travelZone, setTravelZone] = useState<TravelZoneSlug>('prairie-life-and-city-lights');
  const [community, setCommunity] = useState('');
  const [address, setAddress] = useState('');
  const [listingType, setListingType] = useState<ListingType>('accommodations');
  const [offerTitle, setOfferTitle] = useState('');
  const [offerCategory, setOfferCategory] = useState('Stay & Explore');
  const [priceOrSavings, setPriceOrSavings] = useState('');
  const [validFrom, setValidFrom] = useState('');
  const [validUntil, setValidUntil] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [fullDetails, setFullDetails] = useState('');
  const [eligibility, setEligibility] = useState('');
  const [uploadedImages, setUploadedImages] = useState<UploadedSubmissionImage[]>([]);

  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<OperatorSubmission | null>(null);

  useEffect(() => {
    apiFetch<{ items: DirectoryIndexItem[] }>('/api/public/listings-directory-index')
      .then((res) => setDirectoryIndex(res.items || []))
      .catch(() => {});
  }, []);

  const handleSelectExisting = (id: string) => {
    setTargetListingId(id);
    const found = directoryIndex.find((d) => d.id === id);
    if (found) {
      setBusinessName(found.name);
      setTravelZone(found.travelZone);
      setListingType(found.listingType);
      setCommunity(found.community);
    }
  };

  const handleFileUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    if (uploadedImages.length >= 6) {
      setError('Maximum of 6 images allowed per submission.');
      return;
    }
    setError(null);
    setUploading(true);
    try {
      const file = files[0];
      const fd = new FormData();
      fd.append('file', file);
      const res = await apiFetch<{ url: string; originalName: string }>(
        '/api/public/operator-submissions/upload',
        { method: 'POST', body: fd }
      );
      setUploadedImages((prev) => [
        ...prev,
        { url: res.url, originalName: res.originalName, altText: businessName || res.originalName },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Photo upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const target = directoryIndex.find((d) => d.id === targetListingId);
      const endpoint = mode === 'cms' ? '/api/admin/submissions' : '/api/public/operator-submissions';
      const payload = {
        submissionType,
        operatingStatus: submissionType === 'deactivate_listing' ? 'inactive' : operatingStatus,
        targetListingId: targetListingId || null,
        targetListingName: target?.name || '',
        businessName,
        contactName,
        contactEmail,
        contactPhone,
        websiteUrl,
        travelZone,
        community,
        address,
        listingType,
        offerTitle,
        offerCategory,
        priceOrSavings,
        validFrom,
        validUntil,
        shortDescription,
        fullDetails,
        eligibility,
        uploadedImages,
      };
      const res = await apiFetch<{ item: OperatorSubmission }>(endpoint, {
        method: 'POST',
        token: mode === 'cms' ? authToken : undefined,
        body: JSON.stringify(payload),
      });
      setSubmitted(res.item);
      onSuccess?.(res.item);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-6 dark:border-emerald-800 dark:bg-emerald-950/30">
        <div className="flex items-center gap-3 text-[#046A38] dark:text-emerald-300">
          <CheckCircle2 className="h-6 w-6" />
          <h3 className="text-lg font-bold">Submission Received</h3>
        </div>
        <p className="mt-2 text-sm text-slate-700 dark:text-slate-200">
          Reference Code:{' '}
          <strong className="font-mono font-bold text-[#003457] dark:text-white">
            {submitted.referenceCode}
          </strong>
        </p>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Our editorial team will review your request for <strong>{submitted.businessName}</strong>.
        </p>
        <button
          type="button"
          onClick={() => {
            setSubmitted(null);
            setBusinessName('');
            setShortDescription('');
            setFullDetails('');
            setUploadedImages([]);
          }}
          className="mt-4 rounded-lg bg-[#00558C] px-4 py-2 text-xs font-bold text-white"
        >
          Submit Another Request
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div role="alert" className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            Submission Type
          </label>
          <select
            value={submissionType}
            onChange={(e) => setSubmissionType(e.target.value as SubmissionType)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
          >
            <option value="new_listing">New Business / Operator Listing</option>
            <option value="update_listing">Update Existing Listing</option>
            <option value="deactivate_listing">Deactivate / Mark Inactive</option>
            <option value="travel_offer">Submit Seasonal Travel Offer</option>
          </select>
        </div>

        {submissionType !== 'new_listing' && (
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Existing Operator Listing
            </label>
            <select
              value={targetListingId}
              onChange={(e) => handleSelectExisting(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
            >
              <option value="">-- Select operator (optional) --</option>
              {directoryIndex.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.community || d.listingType})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            Business / Operator Name *
          </label>
          <input
            type="text"
            required
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
          />
        </div>
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            Category
          </label>
          <select
            value={listingType}
            onChange={(e) => setListingType(e.target.value as ListingType)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
          >
            {EXPERIENCE_PROVIDER_CATEGORIES.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            Travel Zone
          </label>
          <select
            value={travelZone}
            onChange={(e) => setTravelZone(e.target.value as TravelZoneSlug)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
          >
            {TRAVEL_ZONES.map((z) => (
              <option key={z.slug} value={z.slug}>
                {z.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            Community / Town
          </label>
          <input
            type="text"
            value={community}
            onChange={(e) => setCommunity(e.target.value)}
            placeholder="e.g., Waskesiu Lake"
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
          />
        </div>
      </div>

      {submissionType === 'travel_offer' && (
        <div className="grid grid-cols-1 gap-4 rounded-xl border border-sky-200 bg-[#ECF8FD] p-4 sm:grid-cols-2 dark:border-[#273E54] dark:bg-[#1A2D40]/40">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              Offer Title *
            </label>
            <input
              type="text"
              required
              value={offerTitle}
              onChange={(e) => setOfferTitle(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              Price / Savings Highlight
            </label>
            <input
              type="text"
              value={priceOrSavings}
              onChange={(e) => setPriceOrSavings(e.target.value)}
              placeholder="e.g., Save 20% on 2+ nights"
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              Valid From
            </label>
            <input
              type="date"
              value={validFrom}
              onChange={(e) => setValidFrom(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              Valid Until
            </label>
            <input
              type="date"
              value={validUntil}
              onChange={(e) => setValidUntil(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
            />
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            Contact Name *
          </label>
          <input
            type="text"
            required
            value={contactName}
            onChange={(e) => setContactName(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
          />
        </div>
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            Contact Email *
          </label>
          <input
            type="email"
            required
            value={contactEmail}
            onChange={(e) => setContactEmail(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
          />
        </div>
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            Phone
          </label>
          <input
            type="tel"
            value={contactPhone}
            onChange={(e) => setContactPhone(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            Street Address
          </label>
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
          />
        </div>
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            Website URL
          </label>
          <input
            type="url"
            value={websiteUrl}
            onChange={(e) => setWebsiteUrl(e.target.value)}
            placeholder="https://"
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
          Short Summary
        </label>
        <textarea
          rows={2}
          value={shortDescription}
          onChange={(e) => setShortDescription(e.target.value)}
          className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
        />
      </div>

      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
          Full Details / Notes for Reviewers
        </label>
        <textarea
          rows={3}
          value={fullDetails}
          onChange={(e) => setFullDetails(e.target.value)}
          className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
        />
      </div>

      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
          Photos (JPEG, PNG, WebP — max 5 MB, up to 6 images)
        </label>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-[#00558C] px-4 py-2 text-xs font-bold text-[#00558C] hover:bg-[#ECF8FD] dark:border-[#41B6E6] dark:text-[#41B6E6] dark:hover:bg-[#1A2D40]">
            {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
            <span>{uploading ? 'Uploading...' : 'Attach Photo'}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => void handleFileUpload(e.target.files)}
              className="hidden"
            />
          </label>
          {uploadedImages.map((img, i) => (
            <div
              key={img.url}
              className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-[#273E54] dark:bg-[#132232]"
            >
              <img src={img.url} alt={img.altText || 'Uploaded'} className="h-7 w-7 rounded object-cover" />
              <span className="max-w-[120px] truncate">{img.originalName || 'photo'}</span>
              <button
                type="button"
                onClick={() => setUploadedImages((prev) => prev.filter((_, idx) => idx !== i))}
                className="text-red-500 hover:text-red-700"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {submissionType !== 'deactivate_listing' && (
        <div className="flex items-center gap-4 text-xs">
          <span className="font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            Operating Status:
          </span>
          <label className="inline-flex items-center gap-1.5">
            <input
              type="radio"
              checked={operatingStatus === 'active'}
              onChange={() => setOperatingStatus('active')}
            />
            Active
          </label>
          <label className="inline-flex items-center gap-1.5">
            <input
              type="radio"
              checked={operatingStatus === 'inactive'}
              onChange={() => setOperatingStatus('inactive')}
            />
            Temporarily / Permanently Inactive
          </label>
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="rounded-lg bg-[#046A38] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#03552d] disabled:opacity-50"
      >
        {submitting ? 'Submitting...' : 'Submit for Editorial Review'}
      </button>
    </form>
  );
}
