import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { SeoHead } from '../../components/public/SeoHead';
import { MediaImage } from '../../components/public/MediaImage';

const ACTIVITIES = [
  {
    title: 'Outdoor Activities Hub',
    desc: '16 seasonal activities from canoeing, hiking, and golf to dog sledding and snowmobiling.',
    imageUrl: '/official-media/things-to-do-outdoor-act-canoepaddlingheader-22d70efa1b.jpg',
    href: '/things-to-do/outdoor-activities',
  },
  {
    title: 'Biking & Fat Biking',
    desc: 'Cypress Hills singletrack, Meewasin Valley paved paths, and groomed winter snow loops.',
    imageUrl: '/official-media/things-to-do-outdoor-act-biking_remai-medium-d45f29dd5b.jpg',
    href: '/things-to-do/outdoor-activities/biking',
  },
  {
    title: 'Arts, Culture & Heritage',
    desc: 'Remai Modern, Wanuskewin, RCMP Heritage Centre, and prairie community museums.',
    imageUrl: '/official-media/remai-modern-large.jpg',
    href: '/things-to-do/arts-culture-and-heritage',
  },
  {
    title: 'Food & Drink',
    desc: 'Farm-to-table kitchens, craft breweries, berry orchards, and Indigenous culinary showcases.',
    imageUrl: '/official-media/food-and-drink-box-summer.jpg',
    href: '/things-to-do/food-and-drink',
  },
  {
    title: 'Spas & Wellness',
    desc: 'Float in mineral-rich Little Manitou Lake or unwind inside forest Nordic spas.',
    imageUrl: '/official-media/things-to-do-spas-and-we-winter_wellness-80a764d18f.jpg',
    href: '/things-to-do/spas-and-wellness',
  },
  {
    title: 'Festivals, Events & Sports',
    desc: 'Major agricultural expos, summer music festivals, powwows, and winter carnivals.',
    imageUrl: '/official-media/summer-events-box1.jpg',
    href: '/trip-planning/experience-providers/events',
  },
];

export function ThingsToDoPage() {
  return (
    <div className="bg-white dark:bg-[#081018]">
      <SeoHead
        title="Things to Do in Saskatchewan"
        description="Explore four-season outdoor activities, arts, culinary craft, spas, and events across Saskatchewan."
        canonicalPath="/things-to-do"
      />
      <section className="relative overflow-hidden bg-[#003457] py-16 text-white">
        <MediaImage
          src="/official-media/things-to-do-outdoor-act-canoepaddlingheader-22d70efa1b.jpg"
          alt="Paddling in Saskatchewan"
          className="absolute inset-0 h-full w-full object-cover opacity-45"
        />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#A5DCF4]">
            <Compass className="h-4 w-4" />
            Four Seasons of Adventure
          </span>
          <h1 className="mt-2 text-3xl font-extrabold sm:text-5xl">Things to Do in Saskatchewan</h1>
          <p className="mt-2 max-w-2xl text-sm text-sky-100">
            Paddling boreal rivers, riding prairie singletrack, tasting local craft cuisine, and celebrating under living skies.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {ACTIVITIES.map((act) => (
            <Link
              key={act.href}
              to={act.href}
              className="group overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs transition hover:border-[#00558C] hover:shadow-md dark:border-[#273E54] dark:bg-[#132232]"
            >
              <div className="aspect-[16/10] overflow-hidden bg-slate-200 dark:bg-[#1A2D40]">
                <MediaImage
                  src={act.imageUrl}
                  alt={act.title}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <div className="p-5">
                <h2 className="text-lg font-bold text-[#003457] group-hover:text-[#00558C] dark:text-white dark:group-hover:text-[#41B6E6]">
                  {act.title}
                </h2>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">{act.desc}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
