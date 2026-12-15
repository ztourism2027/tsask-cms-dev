import { Link } from 'react-router-dom';
import { ArrowRight, ExternalLink, Trees } from 'lucide-react';
import { SeoHead } from '../../components/public/SeoHead';
import { MediaImage } from '../../components/public/MediaImage';
import { TRAVEL_ZONES } from '../../config/site';

export function PlacesPage() {
  return (
    <>
      <SeoHead
        title="Places to Go | Travel Zones & Parks"
        description="Explore Saskatchewan’s four Travel Zones, National Parks, Provincial Parks, Regional Parks, and vibrant cities and towns."
        pathname="/places-to-go"
      />

      <section className="relative overflow-hidden border-b border-gray-200 bg-[#003457] text-white dark:border-[#1E3246]">
        <div className="absolute inset-0">
          <MediaImage
            src="/official-media/oa02960-large.jpg"
            alt="Saskatchewan Travel Zones panoramic vista"
            loading="eager"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/55 to-black/35" />
        </div>
        <div className="relative mx-auto max-w-[1440px] px-4 py-16 lg:px-16">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#A5DCF4]">Places to Go</p>
          <h1 className="tsask-heading-1 mt-2 text-white">
            Explore Saskatchewan Travel Zones
          </h1>
          <p className="mt-3 max-w-2xl text-base text-white/90 sm:text-lg">
            Here, every step is a story. Each zone is unique. What will you find?
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/places-to-go/travel-zones/learn-about-travel-zones"
              className="inline-flex items-center gap-1.5 rounded-md bg-[#00558C] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#004878] dark:bg-[#41B6E6] dark:text-slate-950"
            >
              <span>Learn about Travel Zones</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/places-to-go/parks/national-parks"
              className="inline-flex items-center gap-1.5 rounded-md border border-white/40 bg-black/25 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/15"
            >
              <Trees className="h-4 w-4" aria-hidden="true" />
              <span>National Parks</span>
            </Link>
            <Link
              to="/places-to-go/parks/provincial-parks"
              className="inline-flex items-center gap-1.5 rounded-md border border-white/40 bg-black/25 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/15"
            >
              <Trees className="h-4 w-4" aria-hidden="true" />
              <span>Provincial Parks</span>
            </Link>
            <Link
              to="/places-to-go/parks/regional-parks"
              className="inline-flex items-center gap-1.5 rounded-md border border-white/40 bg-black/25 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/15"
            >
              <Trees className="h-4 w-4" aria-hidden="true" />
              <span>Regional Parks</span>
            </Link>
          </div>
        </div>
      </section>

      <section className="py-14">
        <div className="mx-auto max-w-[1440px] px-4 lg:px-16">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            {TRAVEL_ZONES.map((zone) => (
              <Link
                key={zone.slug}
                to={zone.route}
                className="group flex flex-col overflow-hidden rounded-lg border border-gray-200 bg-white transition-shadow hover:shadow-lg dark:border-[#1E3246] dark:bg-[#0D1824]"
              >
                <div className="aspect-[16/9] overflow-hidden bg-gray-100 dark:bg-[#132232]">
                  <MediaImage
                    src={zone.imageUrl}
                    alt={zone.imageAlt}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#00558C] dark:text-[#41B6E6]">
                    Travel Zone
                  </p>
                  <h2 className="mt-1.5 text-2xl font-semibold text-[#212529] group-hover:text-[#00558C] dark:text-white dark:group-hover:text-[#41B6E6]">
                    {zone.name}
                  </h2>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-gray-600 dark:text-slate-300">
                    {zone.tagline}
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#00558C] dark:text-[#41B6E6]">
                    <span>Explore {zone.name}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            ))}
          </div>

          <div className="mt-14 rounded-lg border border-gray-200 bg-[#F8F9FA] p-6 sm:p-8 dark:border-[#1E3246] dark:bg-[#0D1824]">
            <h2 className="tsask-heading-5 text-[#212529] dark:text-white">
              Cities &amp; Towns
            </h2>
            <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {[
                { label: 'Manitou Beach', href: 'https://watrousmanitou.com/', img: '/official-media/at00004-small.jpg' },
                { label: 'Moose Jaw', href: 'https://www.tourismmoosejaw.com/', img: '/official-media/co00045-small.jpg' },
                { label: 'Prince Albert', href: 'https://www.citypa.ca/en/tourism/index.aspx', img: '/official-media/oa00009-small.jpg' },
                { label: 'Regina', href: 'https://tourismregina.com/', img: '/official-media/at00043-small.jpg' },
                { label: 'Saskatoon', href: 'https://www.discoversaskatoon.com/', img: '/official-media/co00208-small.jpg' },
                { label: 'Swift Current', href: 'https://www.tourismswiftcurrent.ca/', img: '/official-media/ev00043-small.jpg' },
                { label: 'The Battlefords', href: 'https://battlefords.ca/', img: '/official-media/battlefords-small.jpg' },
                { label: 'Waskesiu', href: 'https://www.waskesiu.org/', img: '/official-media/np00194-small.jpg' },
              ].map((city) => (
                <a
                  key={city.label}
                  href={city.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group block overflow-hidden rounded-lg border border-gray-200 bg-white transition-shadow hover:shadow-md dark:border-[#273E54] dark:bg-[#132232]"
                >
                  <div className="aspect-[3/2] overflow-hidden bg-gray-100 dark:bg-[#081018]">
                    <MediaImage
                      src={city.img}
                      alt={city.label}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="flex items-center justify-between p-3 text-sm font-semibold text-[#212529] group-hover:text-[#00558C] dark:text-slate-100 dark:group-hover:text-[#41B6E6]">
                    <span>{city.label}</span>
                    <ExternalLink className="h-3.5 w-3.5 opacity-60" aria-hidden="true" />
                  </div>
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
