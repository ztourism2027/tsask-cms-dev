import { Link, useNavigate } from 'react-router-dom';
import { SeoHead } from '../../components/public/SeoHead';
import { MediaImage } from '../../components/public/MediaImage';
import { OfficialLilyIcon } from '../../components/layout/OfficialLogos';
import {
  OFFICIAL_ABOUT_US,
  OFFICIAL_ACCESSIBILITY,
  OFFICIAL_PRIVACY_POLICY,
  OFFICIAL_TERMS,
} from '../../data/officialPagesData';

interface InformationalPageProps {
  variant: 'about' | 'accessibility' | 'privacy' | 'terms';
}

const PAGE_MAP = {
  about: {
    pathname: '/about-us',
    description:
      'Tourism Saskatchewan is a Treasury Board Crown Corporation responsible for developing and promoting tourism in Saskatchewan.',
    data: OFFICIAL_ABOUT_US,
  },
  accessibility: {
    pathname: '/accessibility',
    description:
      'Tourism Saskatchewan is committed to ensuring digital accessibility for all visitors in conformance with WCAG 2.1 Level AA.',
    data: OFFICIAL_ACCESSIBILITY,
  },
  privacy: {
    pathname: '/privacy-policy',
    description:
      'Tourism Saskatchewan privacy policy and commitment under The Freedom of Information and Protection of Privacy Act.',
    data: OFFICIAL_PRIVACY_POLICY,
  },
  terms: {
    pathname: '/terms-and-conditions',
    description:
      'Tourism Saskatchewan website Terms & Conditions governing content ownership, trademarks, external links, and privacy.',
    data: OFFICIAL_TERMS,
  },
} as const;

export function InformationalPage({ variant }: InformationalPageProps) {
  const navigate = useNavigate();
  const page = PAGE_MAP[variant];

  function handleRichTextClick(e: React.MouseEvent<HTMLDivElement>) {
    const anchor = (e.target as HTMLElement).closest('a');
    if (!anchor) return;
    const href = anchor.getAttribute('href');
    if (href && href.startsWith('/') && !href.startsWith('//')) {
      e.preventDefault();
      navigate(href);
    }
  }

  return (
    <>
      <SeoHead title={page.data.heading} description={page.description} pathname={page.pathname} />

      {/* Official Full-Bleed Hero Banner with Western Red Lily emblem */}
      <section className="relative flex min-h-[320px] items-center justify-center overflow-hidden border-b border-gray-200 bg-[#003457] text-white sm:min-h-[380px] dark:border-[#1E3246]">
        <div className="absolute inset-0">
          <MediaImage
            src={page.data.heroImage}
            alt={page.data.heroAlt}
            loading="eager"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/45 to-black/70" />
        </div>
        <div className="relative mx-auto flex max-w-4xl flex-col items-center px-4 py-14 text-center sm:px-6 lg:px-8">
          <OfficialLilyIcon className="mb-3 h-10 w-10 text-white drop-shadow" />
          <h1 className="tsask-heading-1 text-white drop-shadow">{page.data.heading}</h1>
          <nav aria-label="Breadcrumb" className="mt-4 text-xs font-semibold text-white/85">
            <Link to="/" className="hover:text-white hover:underline">
              Home
            </Link>
            <span className="mx-2">/</span>
            <span className="text-white">{page.data.heading}</span>
          </nav>
        </div>
      </section>

      {/* Verbatim Official Body Copy */}
      <section className="bg-white py-12 sm:py-16 dark:bg-[#081018]">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div
            onClick={handleRichTextClick}
            className="ts-prose text-slate-800 dark:text-slate-200 [&_a]:font-semibold [&_a]:text-[#00558C] [&_a]:underline hover:[&_a]:text-[#003457] dark:[&_a]:text-[#41B6E6] [&_h1]:mb-4 [&_h1]:font-display [&_h1]:text-3xl [&_h1]:font-bold [&_h1]:text-[#003457] dark:[&_h1]:text-white [&_h2]:mb-3 [&_h2]:mt-8 [&_h2]:font-display [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:text-[#003457] dark:[&_h2]:text-white [&_p]:mb-4 [&_p]:leading-relaxed [&_ul]:mb-5 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-6"
            dangerouslySetInnerHTML={{ __html: page.data.bodyHtml }}
          />

          <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-6 text-sm dark:border-[#1E3246]">
            <Link
              to="/contact-us"
              className="font-semibold text-[#00558C] hover:underline dark:text-[#41B6E6]"
            >
              Have questions? Contact Tourism Saskatchewan &rarr;
            </Link>
            <div className="flex flex-wrap gap-4 text-xs font-semibold text-slate-600 dark:text-slate-300">
              {variant !== 'about' && (
                <Link to="/about-us" className="hover:text-[#00558C] hover:underline dark:hover:text-[#41B6E6]">
                  About Us
                </Link>
              )}
              {variant !== 'terms' && (
                <Link to="/terms-and-conditions" className="hover:text-[#00558C] hover:underline dark:hover:text-[#41B6E6]">
                  Terms &amp; Conditions
                </Link>
              )}
              {variant !== 'privacy' && (
                <Link to="/privacy-policy" className="hover:text-[#00558C] hover:underline dark:hover:text-[#41B6E6]">
                  Privacy Policy
                </Link>
              )}
              {variant !== 'accessibility' && (
                <Link to="/accessibility" className="hover:text-[#00558C] hover:underline dark:hover:text-[#41B6E6]">
                  Accessibility
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
