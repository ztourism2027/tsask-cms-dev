import { useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, CheckCircle2, ExternalLink } from 'lucide-react';
import { resolveGuidePage } from '../../data/officialGuidePagesData';
import { EXPERIENCE_PROVIDER_CATEGORIES, TRAVEL_ZONES } from '../../config/site';
import { apiFetch } from '../../lib/api';
import { SeoHead } from '../../components/public/SeoHead';
import { MediaImage } from '../../components/public/MediaImage';
import { ViewerDiscretionModal } from '../../components/layout/ViewerDiscretionModal';

interface CategoryGuidePageProps {
  guideKey?: string;
  fallbackTitle?: string;
}

export function CategoryGuidePage({ guideKey, fallbackTitle }: CategoryGuidePageProps) {
  const location = useLocation();
  const cleanPath = location.pathname.replace(/^\/+/, '');
  const resolvedKey =
    guideKey ||
    cleanPath
      .replace(/^get-inspired\//, '')
      .replace(/^things-to-do\//, '')
      .replace(/^places-to-go\//, '')
      .replace(/^trip-planning\//, '');

  const guide = resolveGuidePage(resolvedKey, fallbackTitle);
  const [discretionUrl, setDiscretionUrl] = useState<string | null>(null);

  return (
    <div className="bg-white dark:bg-[#081018]">
      <SeoHead title={guide.title} description={guide.subtitle} canonicalPath={location.pathname} />

      <section className="relative overflow-hidden bg-[#003457] text-white">
        <MediaImage
          src={guide.heroImageUrl}
          alt={guide.heroImageAlt}
          className="absolute inset-0 h-full w-full object-cover opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#002138]/90 via-[#003457]/60 to-transparent" />
        <div className="relative z-10 mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24">
          <p className="text-xs font-bold uppercase tracking-widest text-[#A5DCF4]">{guide.eyebrow}</p>
          <h1 className="mt-2 max-w-3xl text-3xl font-extrabold tracking-tight sm:text-5xl">{guide.title}</h1>
          <p className="mt-3 max-w-2xl text-base text-slate-100">{guide.subtitle}</p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 space-y-12">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-4">
            {guide.introParagraphs.map((para, i) => (
              <p key={i} className="text-base leading-relaxed text-slate-700 dark:text-slate-300">
                {para}
              </p>
            ))}
            {guide.ctaLabel && guide.ctaHref && (
              <div className="pt-2">
                <Link
                  to={guide.ctaHref}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#046A38] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#03552d]"
                >
                  {guide.ctaLabel}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            )}
          </div>

          <aside className="space-y-4 rounded-2xl border border-slate-200 bg-[#F8F9FA] p-6 dark:border-[#273E54] dark:bg-[#132232]">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#003457] dark:text-[#41B6E6]">
              Highlights
            </h2>
            {guide.highlights.map((h) => (
              <div key={h.heading} className="border-t border-slate-200 pt-3 first:border-t-0 first:pt-0 dark:border-[#273E54]">
                <h3 className="text-sm font-bold text-[#003457] dark:text-white">{h.heading}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">{h.text}</p>
              </div>
            ))}
          </aside>
        </div>

        {guide.cards && guide.cards.length > 0 && (
          <section>
            <h2 className="mb-6 text-2xl font-extrabold text-[#003457] dark:text-white">Explore Featured Topics</h2>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {guide.cards.map((card) => {
                const inner = (
                  <div className="group flex h-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs transition hover:border-[#00558C] hover:shadow-md dark:border-[#273E54] dark:bg-[#132232]">
                    <div className="aspect-[4/3] overflow-hidden bg-slate-200 dark:bg-[#1A2D40]">
                      <MediaImage
                        src={card.imageUrl}
                        alt={card.imageAlt}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                    <div className="flex flex-1 flex-col p-4">
                      <h3 className="flex items-center gap-1.5 text-base font-bold text-[#003457] group-hover:text-[#00558C] dark:text-white dark:group-hover:text-[#41B6E6]">
                        {card.title}
                        {card.external && <ExternalLink className="h-3.5 w-3.5" />}
                      </h3>
                      <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">{card.description}</p>
                    </div>
                  </div>
                );

                if (card.external && card.requiresDiscretion) {
                  return (
                    <button
                      key={card.title}
                      type="button"
                      onClick={() => setDiscretionUrl(card.href)}
                      className="text-left"
                    >
                      {inner}
                    </button>
                  );
                }

                if (card.external) {
                  return (
                    <a key={card.title} href={card.href} target="_blank" rel="noopener noreferrer">
                      {inner}
                    </a>
                  );
                }

                return (
                  <Link key={card.title} to={card.href}>
                    {inner}
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {guide.youtubeEmbedId && (
          <section className="rounded-2xl border border-slate-200 bg-[#F8F9FA] p-6 dark:border-[#273E54] dark:bg-[#132232]">
            <h2 className="mb-4 text-xl font-extrabold text-[#003457] dark:text-white">Featured Video</h2>
            <div className="aspect-video overflow-hidden rounded-xl bg-black">
              <iframe
                title={`${guide.title} Video`}
                src={`https://www.youtube-nocookie.com/embed/${guide.youtubeEmbedId}`}
                className="h-full w-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                loading="lazy"
              />
            </div>
          </section>
        )}
      </div>

      <ViewerDiscretionModal
        open={Boolean(discretionUrl)}
        targetUrl={discretionUrl}
        onCancel={() => setDiscretionUrl(null)}
        onConfirm={() => {
          if (discretionUrl) {
            const a = document.createElement('a');
            a.href = discretionUrl;
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
            a.click();
          }
          setDiscretionUrl(null);
        }}
      />
    </div>
  );
}

export function NewsletterSignupPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [interests, setInterests] = useState<string[]>(['Seasonal Stories']);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const toggleInterest = (label: string) => {
    setInterests((prev) => (prev.includes(label) ? prev.filter((x) => x !== label) : [...prev, label]));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await apiFetch<{ message: string }>('/api/public/newsletter', {
        method: 'POST',
        body: JSON.stringify({ name, email, interests }),
      });
      setDone(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to subscribe right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <SeoHead
        title="Newsletter Signup"
        description="Subscribe to Tourism Saskatchewan seasonal inspiration, events, and travel offers."
        canonicalPath="/newsletter-signup"
      />
      <h1 className="text-3xl font-extrabold text-[#003457] dark:text-white">
        Subscribe to Tourism Saskatchewan Newsletters
      </h1>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
        Receive seasonal trip ideas, northern lights viewing tips, park news, and special operator packages.
      </p>

      {done ? (
        <div className="mt-8 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 dark:border-emerald-900 dark:bg-emerald-950/30">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="h-6 w-6 text-emerald-600" />
            <div>
              <h2 className="font-bold text-emerald-900 dark:text-emerald-200">Subscription Confirmed</h2>
              <p className="mt-1 text-sm text-emerald-800 dark:text-emerald-300">{done}</p>
            </div>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="mt-8 space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-[#273E54] dark:bg-[#132232]"
        >
          {error && (
            <div className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
              {error}
            </div>
          )}
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Your Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Optional full name"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Email Address *
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
            />
          </div>
          <div>
            <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Topics of Interest
            </span>
            <div className="flex flex-wrap gap-2">
              {['Seasonal Stories', 'Parks & Camping', 'Events & Festivals', 'Travel Offers', 'Dark Skies & Aurora'].map(
                (label) => {
                  const active = interests.includes(label);
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() => toggleInterest(label)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                        active
                          ? 'border-[#00558C] bg-[#ECF8FD] text-[#00558C] dark:border-[#41B6E6] dark:bg-[#1A2D40] dark:text-[#41B6E6]'
                          : 'border-slate-300 text-slate-600 dark:border-[#273E54] dark:text-slate-300'
                      }`}
                    >
                      {label}
                    </button>
                  );
                }
              )}
            </div>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-[#046A38] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#03552d] disabled:opacity-60"
          >
            {submitting ? 'Subscribing...' : 'Subscribe Now'}
          </button>
        </form>
      )}
    </div>
  );
}

export function HtmlSitemapPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <SeoHead
        title="Site Map"
        description="Complete navigation directory for Tourism Saskatchewan."
        canonicalPath="/sitemap"
      />
      <h1 className="text-3xl font-extrabold text-[#003457] dark:text-white">Tourism Saskatchewan Site Map</h1>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
        Browse every public section, travel zone, experience directory, and informational page.
      </p>

      <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
        <div>
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#046A38] dark:text-[#41B6E6]">
            Get Inspired & Things to Do
          </h2>
          <ul className="mt-3 space-y-2 text-sm text-slate-700 dark:text-slate-300">
            <li><Link to="/get-inspired" className="hover:underline">Get Inspired Hub</Link></li>
            <li><Link to="/blog" className="hover:underline">Sask Stories (Blog)</Link></li>
            <li><Link to="/photo-contest" className="hover:underline">ExploreSask Photo Contest</Link></li>
            <li><Link to="/videos" className="hover:underline">Videos</Link></li>
            <li><Link to="/explore-living-skies" className="hover:underline">Explore Living Skies</Link></li>
            <li><Link to="/things-to-do" className="hover:underline">Things to Do Hub</Link></li>
            <li><Link to="/things-to-do/outdoor-activities" className="hover:underline">Outdoor Activities</Link></li>
            <li><Link to="/things-to-do/outdoor-activities/biking" className="hover:underline">Biking Guide</Link></li>
          </ul>
        </div>

        <div>
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#046A38] dark:text-[#41B6E6]">
            Places to Go & Travel Zones
          </h2>
          <ul className="mt-3 space-y-2 text-sm text-slate-700 dark:text-slate-300">
            <li><Link to="/places-to-go" className="hover:underline">Places to Go</Link></li>
            {TRAVEL_ZONES.map((z) => (
              <li key={z.slug}>
                <Link to={`/places-to-go/travel-zones/${z.slug}`} className="hover:underline">
                  {z.name}
                </Link>
              </li>
            ))}
            <li><Link to="/places-to-go/parks/provincial-parks" className="hover:underline">Provincial Parks</Link></li>
            <li><Link to="/places-to-go/parks/national-parks" className="hover:underline">National Parks</Link></li>
            <li><Link to="/places-to-go/parks/regional-parks" className="hover:underline">Regional Parks</Link></li>
          </ul>
        </div>

        <div>
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#046A38] dark:text-[#41B6E6]">
            Trip Planning & Directories
          </h2>
          <ul className="mt-3 space-y-2 text-sm text-slate-700 dark:text-slate-300">
            <li><Link to="/trip-planning" className="hover:underline">Trip Planning Hub</Link></li>
            {EXPERIENCE_PROVIDER_CATEGORIES.map((c) => (
              <li key={c.slug}>
                <Link to={`/trip-planning/experience-providers/${c.slug}`} className="hover:underline">
                  {c.label}
                </Link>
              </li>
            ))}
            <li><Link to="/trip-planning/experience-providers/events" className="hover:underline">Events Calendar</Link></li>
            <li><Link to="/trip-planning/travel-offers" className="hover:underline">Travel Offers</Link></li>
            <li><Link to="/operator-submission" className="hover:underline">Submit Listing / Travel Offer</Link></li>
            <li><Link to="/contact-us" className="hover:underline">Contact Us</Link></li>
            <li><Link to="/newsletter-signup" className="hover:underline">Newsletter Signup</Link></li>
            <li><Link to="/privacy-policy" className="hover:underline">Privacy Policy</Link></li>
          </ul>
        </div>
      </div>
    </div>
  );
}
