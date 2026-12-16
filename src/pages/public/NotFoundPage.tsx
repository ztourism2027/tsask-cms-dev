import { Link } from 'react-router-dom';
import { SeoHead } from '../../components/public/SeoHead';

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-24 text-center">
      <SeoHead title="Page Not Found" noindex />
      <p className="text-xs font-bold uppercase tracking-widest text-[#046A38] dark:text-[#41B6E6]">404</p>
      <h1 className="mt-2 text-4xl font-extrabold text-[#003457] dark:text-white">Page Not Found</h1>
      <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
        The page you’re looking for may have moved or isn’t currently published.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          to="/"
          className="rounded-lg bg-[#00558C] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#003457]"
        >
          Return Home
        </Link>
        <Link
          to="/search"
          className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50 dark:border-[#273E54] dark:text-slate-200 dark:hover:bg-[#132232]"
        >
          Search Site
        </Link>
      </div>
    </div>
  );
}
