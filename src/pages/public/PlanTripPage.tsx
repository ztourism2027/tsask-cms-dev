import { Link } from 'react-router-dom';
import { Calendar, ClipboardCheck, Compass, Tag } from 'lucide-react';
import { EXPERIENCE_PROVIDER_CATEGORIES } from '../../config/site';
import { SeoHead } from '../../components/public/SeoHead';
import { MediaImage } from '../../components/public/MediaImage';

export function PlanTripPage() {
  return (
    <div className="bg-white dark:bg-[#081018]">
      <SeoHead
        title="Plan Your Trip to Saskatchewan"
        description="Browse 9 Experience Provider directories, upcoming events, active travel offers, and visitor resources."
        canonicalPath="/trip-planning"
      />

      <section className="bg-[#003457] py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#A5DCF4]">
            <Compass className="h-4 w-4" />
            Trip Planning Hub
          </span>
          <h1 className="mt-2 text-3xl font-extrabold sm:text-5xl">Plan Your Saskatchewan Trip</h1>
          <p className="mt-2 max-w-2xl text-sm text-sky-100">
            Find trusted accommodations, guided tours, campgrounds, events, and seasonal travel packages.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/trip-planning/experience-providers/events"
              className="inline-flex items-center gap-2 rounded-lg bg-[#046A38] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#03552d]"
            >
              <Calendar className="h-4 w-4" />
              Events Calendar
            </Link>
            <Link
              to="/trip-planning/travel-offers"
              className="inline-flex items-center gap-2 rounded-lg border border-white/40 bg-white/10 px-4 py-2.5 text-sm font-bold text-white hover:bg-white/20"
            >
              <Tag className="h-4 w-4" />
              Active Travel Offers
            </Link>
            <Link
              to="/operator-submission"
              className="inline-flex items-center gap-2 rounded-lg border border-white/40 bg-white/10 px-4 py-2.5 text-sm font-bold text-white hover:bg-white/20"
            >
              <ClipboardCheck className="h-4 w-4" />
              Operator Intake Portal
            </Link>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <h2 className="text-2xl font-extrabold text-[#003457] dark:text-white">
          Experience Provider Directories
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Select a category to browse card directories or exportable DataTable listings filtered by Travel Zone.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {EXPERIENCE_PROVIDER_CATEGORIES.map((cat) => (
            <Link
              key={cat.slug}
              to={`/trip-planning/experience-providers/${cat.slug}`}
              className="group overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs transition hover:border-[#00558C] hover:shadow-md dark:border-[#273E54] dark:bg-[#132232]"
            >
              <div className="aspect-[16/10] overflow-hidden bg-slate-200 dark:bg-[#1A2D40]">
                <MediaImage
                  src={cat.imageUrl}
                  alt={cat.label}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <div className="p-5">
                <h3 className="text-lg font-bold text-[#003457] group-hover:text-[#00558C] dark:text-white dark:group-hover:text-[#41B6E6]">
                  {cat.label}
                </h3>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">{cat.description}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
