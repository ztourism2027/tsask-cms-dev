import { Link, useLocation } from 'react-router-dom';
import { SeoHead } from '../../components/public/SeoHead';

export function NotFoundPage() {
  const location = useLocation();
  return (
    <>
      <SeoHead
        title="Page Not Found"
        description="The requested page could not be located."
        pathname={location.pathname}
        noIndex
      />
      <div className="mx-auto max-w-2xl px-4 py-24 text-center sm:px-6 lg:px-8">
        <p className="font-mono text-sm text-stone-500 dark:text-stone-400 tabular-nums">404</p>
        <h1 className="mt-2 font-display text-4xl font-semibold text-stone-900 dark:text-stone-50">
          We couldn’t find that page
        </h1>
        <p className="mt-4 text-base text-stone-600 dark:text-stone-300">
          The page you requested may have been moved, archived, or is not publicly available.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            to="/"
            className="rounded-lg bg-[#14532D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0F3F23] dark:bg-emerald-500 dark:text-[#052E16]"
          >
            Back to Homepage
          </Link>
          <Link
            to="/places-to-go"
            className="rounded-lg border border-stone-300 px-5 py-2.5 text-sm font-semibold text-stone-800 dark:border-[#2B3C4B] dark:text-stone-100"
          >
            Explore Places to Go
          </Link>
        </div>
      </div>
    </>
  );
}
