import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import { TRAVEL_ZONES } from '../../config/site';
import { SeoHead } from '../../components/public/SeoHead';
import { MediaImage } from '../../components/public/MediaImage';

const PARKS = [
  {
    title: 'Provincial Parks',
    desc: 'More than 35 provincial parks with beaches, backcountry hiking, campgrounds, and year-round cabins.',
    imageUrl: '/official-media/provincial-parks-summer-box.jpg',
    href: '/places-to-go/parks/provincial-parks',
  },
  {
    title: 'National Parks',
    desc: 'Prince Albert National Park in the boreal forest and Grasslands National Park in the southern badlands.',
    imageUrl: '/official-media/national-parks-summer-box.jpg',
    href: '/places-to-go/parks/national-parks',
  },
  {
    title: 'Regional Parks',
    desc: 'Nearly 100 community-run parks welcoming campers, boaters, and golfers across Saskatchewan.',
    imageUrl: '/official-media/regional-parks-summer-box.jpg',
    href: '/places-to-go/parks/regional-parks',
  },
];

export function PlacesPage() {
  return (
    <div className="bg-white dark:bg-[#081018]">
      <SeoHead
        title="Places to Go in Saskatchewan"
        description="Explore Saskatchewan’s four Travel Zones and Provincial, National, and Regional Parks."
        canonicalPath="/places-to-go"
      />

      <section className="bg-[#003457] py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#A5DCF4]">
            <MapPin className="h-4 w-4" />
            Regions & Protected Landscapes
          </span>
          <h1 className="mt-2 text-3xl font-extrabold sm:text-5xl">Places to Go</h1>
          <p className="mt-2 max-w-2xl text-sm text-sky-100">
            Journey from northern shield lakes and sand dunes to vibrant prairie cities and dramatic southern coulees.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 space-y-14">
        <section>
          <h2 className="text-2xl font-extrabold text-[#003457] dark:text-white">Four Travel Zones</h2>
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {TRAVEL_ZONES.map((z) => (
              <Link
                key={z.slug}
                to={`/places-to-go/travel-zones/${z.slug}`}
                className="group overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs transition hover:border-[#00558C] hover:shadow-md dark:border-[#273E54] dark:bg-[#132232]"
              >
                <div className="aspect-[4/3] overflow-hidden bg-slate-200 dark:bg-[#1A2D40]">
                  <MediaImage
                    src={z.imageUrl}
                    alt={z.imageAlt}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="p-5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#046A38] dark:text-[#41B6E6]">
                    {z.tagline}
                  </p>
                  <h3 className="mt-1 text-lg font-bold text-[#003457] group-hover:text-[#00558C] dark:text-white dark:group-hover:text-[#41B6E6]">
                    {z.name}
                  </h3>
                  <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">{z.description}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>

        <section>
          <h2 className="text-2xl font-extrabold text-[#003457] dark:text-white">Parks & Preserves</h2>
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
            {PARKS.map((p) => (
              <Link
                key={p.href}
                to={p.href}
                className="group overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs transition hover:border-[#00558C] hover:shadow-md dark:border-[#273E54] dark:bg-[#132232]"
              >
                <div className="aspect-[16/10] overflow-hidden bg-slate-200 dark:bg-[#1A2D40]">
                  <MediaImage
                    src={p.imageUrl}
                    alt={p.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="p-5">
                  <h3 className="text-lg font-bold text-[#003457] group-hover:text-[#00558C] dark:text-white dark:group-hover:text-[#41B6E6]">
                    {p.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">{p.desc}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
