import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, Compass, Info, Tag } from 'lucide-react';
import { SeoHead } from '../../components/public/SeoHead';
import { MediaImage } from '../../components/public/MediaImage';
import { DEMO_IMAGES, EXPERIENCE_PROVIDER_CATEGORIES } from '../../config/site';

const VISITOR_INFO_LINKS = [
  { label: 'Know Before You Go', to: '/trip-planning/visitor-info/know-before-you-go', image: '/official-media/co00348-large.jpg' },
  { label: 'About Saskatchewan', to: '/trip-planning/visitor-info/about-saskatchewan', image: '/official-media/dsc4441-hdr-medium.jpg' },
  { label: 'Accessible Travel', to: '/trip-planning/visitor-info/accessibility', image: '/official-media/img_8051-medium.jpg' },
  { label: 'FAQs', to: '/trip-planning/visitor-info/faqs', image: '/official-media/fh00235-medium.jpg' },
  { label: 'Getting Here & Around', to: '/trip-planning/visitor-info/getting-here-and-around', image: '/official-media/np00281-medium.jpg' },
  { label: 'Maps & Guides', to: '/trip-planning/visitor-info/maps-and-guides', image: '/official-media/oa00329-small.jpg' },
  { label: 'Visitor Centres', to: '/trip-planning/visitor-info/visitor-centres', image: '/official-media/np00146-small.jpg' },
  { label: 'Weather & Climate', to: '/trip-planning/visitor-info/weather-and-climate', image: '/official-media/np00258-medium.jpg' },
];

export function PlanTripPage() {
  return (
    <>
      <SeoHead
        title="Trip Planning | Experience Providers, Events & Visitor Info"
        description="Plan your Saskatchewan getaway: browse accommodations, attractions, campgrounds, outfitters, events, active travel offers, and visitor essentials."
        pathname="/trip-planning"
      />

      <section className="relative overflow-hidden border-b border-gray-200 bg-[#003457] text-white dark:border-[#1E3246]">
        <div className="absolute inset-0">
          <MediaImage
            src={DEMO_IMAGES.ctaBannerBg}
            alt="Plan your Saskatchewan trip across wide open skies and lakes"
            loading="eager"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/55 to-black/35" />
        </div>
        <div className="relative mx-auto max-w-[1440px] px-4 py-16 lg:px-16">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#A5DCF4]">Trip Planning</p>
          <h1 className="tsask-heading-1 mt-2 text-white">
            Plan Your Saskatchewan Adventure
          </h1>
          <p className="mt-3 max-w-2xl text-base text-white/90 sm:text-lg">
            Find listed Saskatchewan Experience Providers, upcoming provincial events, active travel offers, and
            practical Visitor Info.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/trip-planning/experience-providers/events"
              className="inline-flex items-center gap-2 rounded-md bg-white px-5 py-2.5 text-sm font-semibold text-[#00558C] hover:bg-gray-100"
            >
              <Calendar className="h-4 w-4" aria-hidden="true" />
              <span>Browse Events</span>
            </Link>
            <Link
              to="/trip-planning/travel-offers"
              className="inline-flex items-center gap-2 rounded-md border border-white/40 bg-black/25 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/15"
            >
              <Tag className="h-4 w-4" aria-hidden="true" />
              <span>Active Travel Offers</span>
            </Link>
          </div>
        </div>
      </section>

      <section className="py-14">
        <div className="mx-auto max-w-[1440px] space-y-16 px-4 lg:px-16">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.15em] text-[#00558C] dark:text-[#41B6E6]">
              <Compass className="h-4 w-4" aria-hidden="true" />
              <span>Experience Providers</span>
            </div>
            <h2 className="tsask-heading-2 mt-1.5 text-[#212529] dark:text-white">
              Browse by Operator Category
            </h2>
            <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {EXPERIENCE_PROVIDER_CATEGORIES.map((cat) => (
                <Link
                  key={cat.slug}
                  to={cat.route}
                  className="group flex flex-col overflow-hidden rounded-lg border border-gray-200 bg-white transition-shadow hover:shadow-lg dark:border-[#1E3246] dark:bg-[#0D1824]"
                >
                  <div className="aspect-[16/10] overflow-hidden bg-gray-100 dark:bg-[#132232]">
                    <MediaImage
                      src={cat.heroImage}
                      alt={cat.heroAlt}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="text-lg font-semibold text-[#212529] group-hover:text-[#00558C] dark:text-white dark:group-hover:text-[#41B6E6]">
                      {cat.label}
                    </h3>
                    <p className="mt-1.5 flex-1 text-sm text-gray-600 dark:text-slate-300">{cat.description}</p>
                    <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#00558C] dark:text-[#41B6E6]">
                      <span>View directory</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-gray-200 bg-[#F8F9FA] p-6 sm:p-8 dark:border-[#1E3246] dark:bg-[#0D1824]">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.15em] text-[#00558C] dark:text-[#41B6E6]">
              <Info className="h-4 w-4" aria-hidden="true" />
              <span>Visitor Info</span>
            </div>
            <h2 className="tsask-heading-2 mt-1.5 text-[#212529] dark:text-white">
              Essential Travel Information
            </h2>
            <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {VISITOR_INFO_LINKS.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="group overflow-hidden rounded-lg border border-gray-200 bg-white transition-shadow hover:shadow-md dark:border-[#273E54] dark:bg-[#132232]"
                >
                  <div className="aspect-[3/2] overflow-hidden bg-gray-100 dark:bg-[#081018]">
                    <MediaImage
                      src={item.image}
                      alt={item.label}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="flex items-center justify-between px-4 py-3 text-sm font-semibold text-[#212529] group-hover:text-[#00558C] dark:text-slate-100 dark:group-hover:text-[#41B6E6]">
                    <span>{item.label}</span>
                    <ArrowRight className="h-4 w-4 opacity-60" aria-hidden="true" />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
