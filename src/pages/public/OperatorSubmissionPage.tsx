import { Link } from 'react-router-dom';
import { CheckCircle2, ClipboardCheck, ShieldCheck } from 'lucide-react';
import { SeoHead } from '../../components/public/SeoHead';
import { MediaImage } from '../../components/public/MediaImage';
import { OfficialLilyIcon } from '../../components/layout/OfficialLogos';
import OperatorIntakeForm from '../../components/forms/OperatorIntakeForm';

export function OperatorSubmissionPage() {
  return (
    <>
      <SeoHead
        title="Operator Listing & Travel Offer Submission"
        description="Submit a new Saskatchewan tourism listing, update existing operator information, upload photos, share a travel offer, or notify Tourism Saskatchewan if a business is inactive."
        pathname="/operator-submission"
      />

      {/* Official Full-Bleed Hero Banner */}
      <section className="relative flex min-h-[300px] items-center justify-center overflow-hidden border-b border-gray-200 bg-[#003457] text-white sm:min-h-[350px] dark:border-[#1E3246]">
        <div className="absolute inset-0">
          <MediaImage
            src="/official-media/ts_regina_july2024_0269_hr-large.jpg"
            alt="Saskatchewan tourism operators and visitor hospitality"
            loading="eager"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/50 to-black/75" />
        </div>
        <div className="relative mx-auto flex max-w-4xl flex-col items-center px-4 py-14 text-center sm:px-6 lg:px-8">
          <OfficialLilyIcon className="mb-3 h-10 w-10 text-white drop-shadow" />
          <h1 className="tsask-heading-1 text-white drop-shadow">
            Operator Listing &amp; Travel Offer Submission
          </h1>
          <p className="mt-3 max-w-2xl text-sm sm:text-base text-white/90">
            Keep your Saskatchewan tourism listing up to date, upload new photography, submit a seasonal Travel Offer,
            or notify Tourism Saskatchewan if your business is no longer operating.
          </p>
          <nav aria-label="Breadcrumb" className="mt-4 text-xs font-semibold text-white/85">
            <Link to="/" className="hover:text-white hover:underline">
              Home
            </Link>
            <span className="mx-2">/</span>
            <Link to="/contact-us" className="hover:text-white hover:underline">
              Contact Us
            </Link>
            <span className="mx-2">/</span>
            <span className="text-white">Operator Submission Form</span>
          </nav>
        </div>
      </section>

      <section className="bg-[#F8F9FA] py-12 sm:py-16 dark:bg-[#081018]">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
          {/* 3-Step Workflow Overview */}
          <div className="mb-8 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center gap-2.5 text-[#046A38] font-bold text-sm">
                <ClipboardCheck className="w-5 h-5" />
                <span>1. Submit Business or Offer Details</span>
              </div>
              <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                Confirm whether your business is active or inactive, update your contact information, or submit a new
                Travel Offer with high-resolution photos.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center gap-2.5 text-[#00558C] font-bold text-sm">
                <ShieldCheck className="w-5 h-5" />
                <span>2. Tourism Saskatchewan Staff Review</span>
              </div>
              <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                Every submission enters our CMS review queue where a Tourism Saskatchewan team member verifies details,
                photos, and operating status.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center gap-2.5 text-[#046A38] font-bold text-sm">
                <CheckCircle2 className="w-5 h-5" />
                <span>3. Live Website Publication or Removal</span>
              </div>
              <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                Once approved, active listings and travel offers go live on the public website, while inactive
                businesses are safely removed from public view.
              </p>
            </div>
          </div>

          {/* Main Unified Intake Form Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
            <div className="border-b border-slate-200 pb-5 mb-6">
              <h2 className="font-display text-2xl font-bold text-[#003457]">
                Saskatchewan Tourism Operator Intake Form
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Complete the form below to submit or update your Operator Listing or Travel Offer.
              </p>
            </div>
            <OperatorIntakeForm mode="public" />
          </div>
        </div>
      </section>
    </>
  );
}
