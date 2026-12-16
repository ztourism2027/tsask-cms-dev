import { ClipboardCheck } from 'lucide-react';
import { SeoHead } from '../../components/public/SeoHead';
import { OperatorIntakeForm } from '../../components/forms/OperatorIntakeForm';

export function OperatorSubmissionPage() {
  return (
    <div className="bg-white dark:bg-[#081018]">
      <SeoHead
        title="Operator Listing & Travel Offer Submission Portal"
        description="Submit a new Saskatchewan tourism listing, update existing business information, notify deactivation, or propose a seasonal travel offer."
        canonicalPath="/operator-submission"
      />

      <section className="bg-[#003457] py-14 text-white">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#A5DCF4]">
            <ClipboardCheck className="h-4 w-4" />
            Tourism Operator Portal
          </span>
          <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">
            Submit Listing or Travel Offer
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-sky-100">
            All operator submissions enter Tourism Saskatchewan’s editorial review queue prior to publication.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <OperatorIntakeForm mode="public" />
      </div>
    </div>
  );
}
