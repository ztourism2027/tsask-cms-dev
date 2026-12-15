import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ExternalLink } from 'lucide-react';
import { SeoHead } from '../../components/public/SeoHead';
import { MediaImage } from '../../components/public/MediaImage';
import { ViewerDiscretionModal } from '../../components/layout/ViewerDiscretionModal';

const ACTIVITY_CATEGORIES = [
  {
    title: 'Outdoor Activities',
    description: 'Biking, birdwatching, camping, canoe & paddling, hiking, golf, snowmobiling, stargazing, and wildlife viewing.',
    to: '/things-to-do/outdoor-activities',
    imageUrl: '/official-media/screenshot-2025-02-19-at-43305-pm.png',
    imageAlt: 'Outdoor activities across Saskatchewan lakes and trails',
  },
  {
    title: 'Attractions & Sightseeing',
    description: 'Games and recreation, natural attractions, shopping, and guided tours across the province.',
    to: '/things-to-do/attractions-and-sightseeing',
    imageUrl: '/official-media/ch00586-large.jpg',
    imageAlt: 'Attractions and sightseeing landmarks in Saskatchewan',
  },
  {
    title: 'Arts & Heritage',
    description: 'Art galleries, museums & heritage sites, theatre & performing arts, and Indigenous heritage.',
    to: '/things-to-do/arts-and-heritage',
    imageUrl: '/official-media/rcmp-2019-0010-large.jpg',
    imageAlt: 'Saskatchewan arts, museums, and heritage sites',
  },
  {
    title: 'Sports',
    description: 'Roughriders game days, curling, junior hockey, and provincial sporting tournaments.',
    to: '/things-to-do/sports',
    imageUrl: '/official-media/at00043-large.jpg',
    imageAlt: 'Saskatchewan sports stadiums and spectator venues',
  },
  {
    title: 'Food & Drink',
    description: 'Prairie-to-plate restaurants, craft breweries, distilleries, and local culinary experiences.',
    to: '/things-to-do/food-and-drink',
    imageUrl: '/official-media/fd00039-large.jpg',
    imageAlt: 'Saskatchewan culinary restaurants and craft beverages',
  },
  {
    title: 'Spas & Wellness',
    description: 'Buoyant mineral waters at Manitou Beach, Nordic thermal spas, and tranquil retreats.',
    to: '/things-to-do/spas-and-wellness',
    imageUrl: '/official-media/ss00181-large.jpg',
    imageAlt: 'Restorative spa and wellness sanctuary in Saskatchewan',
  },
];

export function ThingsToDoPage() {
  const [fishHuntOpen, setFishHuntOpen] = useState(false);

  return (
    <>
      <SeoHead
        title="Things to Do"
        description="Discover outdoor activities, attractions, arts & heritage, sports, food & drink, spas & wellness, and fishing & hunting across Saskatchewan."
        pathname="/things-to-do"
      />

      <section className="relative overflow-hidden border-b border-gray-200 bg-[#003457] text-white dark:border-[#1E3246]">
        <div className="absolute inset-0">
          <MediaImage
            src="/official-media/canoepaddlingheader.jpg"
            alt="Paddling across Saskatchewan wilderness waters"
            loading="eager"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/55 to-black/35" />
        </div>
        <div className="relative mx-auto max-w-[1440px] px-4 py-16 lg:px-16">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#A5DCF4]">Things to Do</p>
          <h1 className="tsask-heading-1 mt-2 text-white">
            Four-Season Experiences Across Saskatchewan
          </h1>
          <p className="mt-3 max-w-2xl text-base text-white/90 sm:text-lg">
            Explore outdoor recreation, Indigenous heritage, urban food scenes, and restorative spas across all four
            Saskatchewan Travel Zones.
          </p>
        </div>
      </section>

      <section className="py-14">
        <div className="mx-auto max-w-[1440px] px-4 lg:px-16">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
            {ACTIVITY_CATEGORIES.map((cat) => (
              <Link
                key={cat.title}
                to={cat.to}
                className="group flex flex-col overflow-hidden rounded-lg border border-gray-200 bg-white transition-shadow hover:shadow-lg dark:border-[#1E3246] dark:bg-[#0D1824]"
              >
                <div className="aspect-[16/10] overflow-hidden bg-gray-100 dark:bg-[#132232]">
                  <MediaImage
                    src={cat.imageUrl}
                    alt={cat.imageAlt}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <h2 className="text-xl font-semibold text-[#212529] group-hover:text-[#00558C] dark:text-white dark:group-hover:text-[#41B6E6]">
                    {cat.title}
                  </h2>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-gray-600 dark:text-slate-300">
                    {cat.description}
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#00558C] dark:text-[#41B6E6]">
                    <span>Explore {cat.title}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            ))}
          </div>

          <div className="mt-12 grid grid-cols-1 items-center gap-6 overflow-hidden rounded-lg border border-gray-200 bg-[#F8F9FA] md:grid-cols-12 dark:border-[#1E3246] dark:bg-[#0D1824]">
            <div className="h-52 md:col-span-4 md:h-full">
              <MediaImage
                src="/official-media/scott-lake-lodge-edit-a-459-large.jpeg"
                alt="Northern Saskatchewan fishing at Scott Lake Lodge"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center md:col-span-8">
              <div>
                <h2 className="tsask-heading-5 text-[#212529] dark:text-white">
                  Fishing &amp; Hunting in Saskatchewan
                </h2>
                <p className="mt-1.5 text-sm text-gray-600 dark:text-slate-300">
                  Dedicated sport fishing and licensed hunting portal (viewer discretion notice applies).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFishHuntOpen(true)}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md bg-[#00558C] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#004878] dark:bg-[#41B6E6] dark:text-slate-950"
              >
                <span>Fish &amp; Hunt Saskatchewan</span>
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>

      <ViewerDiscretionModal open={fishHuntOpen} onClose={() => setFishHuntOpen(false)} />
    </>
  );
}
