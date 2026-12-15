import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronUp, ExternalLink, Mail } from 'lucide-react';
import { OfficialFooterLogo } from './OfficialLogos';
import { ViewerDiscretionModal } from './ViewerDiscretionModal';
import { isSafeHref } from '../../config/site';
import { useSiteConfig } from '../../context/SiteConfigContext';

const OFFICIAL_SOCIAL_LINKS = [
  {
    name: 'Facebook',
    href: 'https://www.facebook.com/TourismSaskatchewan',
    viewBox: '0 0 512 512',
    path: 'M512 256C512 114.6 397.4 0 256 0S0 114.6 0 256C0 376 82.7 476.8 194.2 504.5V334.2H141.4V256h52.8V222.3c0-87.1 39.4-127.5 125-127.5c16.2 0 44.2 3.2 55.7 6.4V172c-6-.6-16.5-1-29.6-1c-42 0-58.2 15.9-58.2 57.2V256h83.6l-14.4 78.2H287V510.1C413.8 494.8 512 386.9 512 256h0z',
  },
  {
    name: 'Instagram',
    href: 'https://www.instagram.com/tourismsask',
    viewBox: '0 0 448 512',
    path: 'M224.1 141c-63.6 0-114.9 51.3-114.9 114.9s51.3 114.9 114.9 114.9S339 319.5 339 255.9 287.7 141 224.1 141zm0 189.6c-41.1 0-74.7-33.5-74.7-74.7s33.5-74.7 74.7-74.7 74.7 33.5 74.7 74.7-33.6 74.7-74.7 74.7zm146.4-194.3c0 14.9-12 26.8-26.8 26.8-14.9 0-26.8-12-26.8-26.8s12-26.8 26.8-26.8 26.8 12 26.8 26.8zm76.1 27.2c-1.7-35.9-9.9-67.7-36.2-93.9-26.2-26.2-58-34.4-93.9-36.2-37-2.1-147.9-2.1-184.9 0-35.8 1.7-67.6 9.9-93.9 36.1s-34.4 58-36.2 93.9c-2.1 37-2.1 147.9 0 184.9 1.7 35.9 9.9 67.7 36.2 93.9s58 34.4 93.9 36.2c37 2.1 147.9 2.1 184.9 0 35.9-1.7 67.7-9.9 93.9-36.2 26.2-26.2 34.4-58 36.2-93.9 2.1-37 2.1-147.8 0-184.8zM398.8 388c-7.8 19.6-22.9 34.7-42.6 42.6-29.5 11.7-99.5 9-132.1 9s-102.7 2.6-132.1-9c-19.6-7.8-34.7-22.9-42.6-42.6-11.7-29.5-9-99.5-9-132.1s-2.6-102.7 9-132.1c7.8-19.6 22.9-34.7 42.6-42.6 29.5-11.7 99.5-9 132.1-9s102.7-2.6 132.1 9c19.6 7.8 34.7 22.9 42.6 42.6 11.7 29.5 9 99.5 9 132.1s2.7 102.7-9 132.1z',
  },
  {
    name: 'YouTube',
    href: 'https://www.youtube.com/user/TourismSaskatchewan',
    viewBox: '0 0 576 512',
    path: 'M549.655 124.083c-6.281-23.65-24.787-42.276-48.284-48.597C458.781 64 288 64 288 64S117.22 64 74.629 75.486c-23.497 6.322-42.003 24.947-48.284 48.597-11.412 42.867-11.412 132.305-11.412 132.305s0 89.438 11.412 132.305c6.281 23.65 24.787 41.5 48.284 47.821C117.22 448 288 448 288 448s170.78 0 213.371-11.486c23.497-6.321 42.003-24.171 48.284-47.821 11.412-42.867 11.412-132.305 11.412-132.305s0-89.438-11.412-132.305zm-317.51 213.508V175.185l142.739 81.205-142.739 81.201z',
  },
];

export function SiteFooter() {
  const { siteConfig } = useSiteConfig();
  const [fishHuntOpen, setFishHuntOpen] = useState(false);

  function scrollToTop() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <>
      <footer className="w-full border-t border-[#DEE2E6] dark:border-[#1E3246]">
        {/* Official FooterMain — 3-column light gray (#F8F9FA / rgb(248,249,250)) band */}
        <div
          data-component="FooterMain"
          className="w-full bg-[#F8F9FA] px-4 text-[#212529] lg:px-16 dark:bg-[#0D1824] dark:text-slate-100"
        >
          <div className="mx-auto flex w-full max-w-[1440px] flex-col items-center justify-between lg:flex-row lg:items-stretch">
            {/* Column 1: Official Tourism Saskatchewan Footer Logo */}
            <div className="flex w-full flex-col items-center justify-center gap-6 pb-10 pt-6 lg:my-auto lg:w-1/4 lg:items-center lg:justify-center lg:py-10">
              <button
                type="button"
                onClick={scrollToTop}
                className="ml-auto inline-flex cursor-pointer items-center gap-2 rounded-xs bg-[#00558C] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#004878] lg:hidden"
              >
                <span>Top</span>
                <ChevronUp className="h-4 w-4" aria-hidden="true" />
              </button>

              <Link to="/" aria-label="Tourism Saskatchewan Home" className="block p-1">
                <OfficialFooterLogo className="h-auto w-[160px]" />
              </Link>
            </div>

            {/* Hairline Divider */}
            <div className="w-full px-4 lg:w-auto lg:px-0 lg:py-12">
              <div className="h-px w-full bg-[#DEE2E6] lg:h-full lg:w-px dark:bg-[#1E3246]" />
            </div>

            {/* Column 2: Centered NewsletterColumn with Top Flush Primary Bookmark Envelope Badge */}
            <div
              data-component="NewsletterColumn"
              className="flex w-full shrink-0 flex-col items-center justify-start gap-6 self-start px-2 lg:w-1/2 lg:gap-8 lg:px-14"
            >
              <div
                aria-hidden="true"
                className="rounded-b-md bg-[#00558C] px-7 py-3.5 text-white shadow-xs"
              >
                <Mail className="h-6 w-6" />
              </div>

              <div className="flex w-full flex-col items-center justify-start gap-3 text-center">
                <h3 className="tsask-heading-5 text-[#212529] dark:text-white">
                  {siteConfig.newsletterHeading}
                </h3>
                <p className="max-w-md text-sm text-[#495057] sm:text-base dark:text-slate-300">
                  {siteConfig.newsletterBody}
                </p>
                <Link
                  to="/newsletter-signup"
                  className="mb-10 mt-2 inline-flex items-center justify-center rounded-xs border border-[#00558C] px-9 py-2.5 text-sm font-semibold text-[#00558C] transition-colors hover:bg-[#00558C] hover:text-white dark:border-[#41B6E6] dark:text-[#41B6E6] dark:hover:bg-[#41B6E6] dark:hover:text-slate-950"
                >
                  {siteConfig.newsletterButtonLabel}
                </Link>
              </div>
            </div>

            {/* Hairline Divider */}
            <div className="w-full px-4 lg:w-auto lg:px-0 lg:py-12">
              <div className="h-px w-full bg-[#DEE2E6] lg:h-full lg:w-px dark:bg-[#1E3246]" />
            </div>

            {/* Column 3: Official LinkColumn with Solid Blue Top ^ Button + Helpful links */}
            <div
              data-component="LinkColumn"
              className="flex w-full flex-col items-start gap-5 py-8 lg:ml-8 lg:w-1/4 lg:pb-10 lg:pt-6"
            >
              <button
                type="button"
                onClick={scrollToTop}
                className="ml-auto hidden cursor-pointer items-center gap-2 rounded-xs bg-[#00558C] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#004878] lg:inline-flex"
              >
                <span>Top</span>
                <ChevronUp className="h-4 w-4" aria-hidden="true" />
              </button>

              <div className="w-full">
                <h3 className="tsask-heading-6 mb-3 text-[#212529] dark:text-white">
                  Helpful links
                </h3>
                <ul className="space-y-2.5 text-sm text-[#212529] dark:text-slate-300">
                  {siteConfig.footerHelpfulLinks.map((lnk) => {
                    const safeHref = isSafeHref(lnk.href) ? lnk.href : '/';
                    return (
                      <li key={`${lnk.label}-${lnk.href}`}>
                        {lnk.requiresDiscretion ? (
                          <button
                            type="button"
                            onClick={() => setFishHuntOpen(true)}
                            className="inline-flex cursor-pointer items-center gap-1.5 text-left transition-colors hover:text-[#00558C] hover:underline dark:hover:text-[#41B6E6]"
                          >
                            <span>{lnk.label}</span>
                            <ExternalLink className="h-3.5 w-3.5 opacity-65" aria-hidden="true" />
                          </button>
                        ) : lnk.external || /^https?:\/\//i.test(safeHref) ? (
                          <a
                            href={safeHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 transition-colors hover:text-[#00558C] hover:underline dark:hover:text-[#41B6E6]"
                          >
                            <span>{lnk.label}</span>
                            <ExternalLink className="h-3.5 w-3.5 opacity-65" aria-hidden="true" />
                          </a>
                        ) : (
                          <Link
                            to={safeHref}
                            className="transition-colors hover:text-[#00558C] hover:underline dark:hover:text-[#41B6E6]"
                          >
                            {lnk.label}
                          </Link>
                        )}
                      </li>
                    );
                  })}
                  <li>
                    <Link
                      to="/operator-submission"
                      className="transition-colors hover:text-[#00558C] hover:underline dark:hover:text-[#41B6E6]"
                    >
                      Operator Listing &amp; Offer Form
                    </Link>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Official FooterLegal — Dark Charcoal (#212529 / rgb(33,37,41)) Legal & Social Row + (#343A40 / rgb(52,58,64)) Treaty Land Acknowledgement */}
        <div data-component="FooterLegal" className="w-full bg-[#212529] text-white">
          <div className="w-full px-6 lg:px-16">
            <div className="mx-auto flex w-full max-w-[1440px] flex-col items-center justify-between gap-6 py-6 lg:flex-row">
              {/* Copyright */}
              <div data-component="Copyright" className="order-3 shrink-0 text-xs text-white lg:order-1">
                &copy; Tourism Saskatchewan {new Date().getFullYear()}. All Rights Reserved.
              </div>

              {/* Legal Links + CMS Admin right next to Site Map */}
              <nav
                data-component="LegalRow"
                aria-label="Footer Legal Links"
                className="order-1 flex flex-wrap items-center justify-center gap-x-6 gap-y-2.5 text-xs text-white lg:order-2"
              >
                <Link to="/about-us" className="text-white transition-opacity hover:underline hover:opacity-85">
                  About Us
                </Link>
                <Link to="/terms-and-conditions" className="text-white transition-opacity hover:underline hover:opacity-85">
                  Terms &amp; Conditions
                </Link>
                <Link to="/privacy-policy" className="text-white transition-opacity hover:underline hover:opacity-85">
                  Privacy Policy
                </Link>
                <Link to="/accessibility" className="text-white transition-opacity hover:underline hover:opacity-85">
                  Accessibility
                </Link>
                <Link to="/sitemap" className="text-white transition-opacity hover:underline hover:opacity-85">
                  Site Map
                </Link>
                <Link to="/admin" className="text-white transition-opacity hover:underline hover:opacity-85">
                  CMS Admin
                </Link>
              </nav>

              {/* Official White Social Media Icons on Dark Charcoal */}
              <div
                data-component="SocialRow"
                aria-label="Tourism Saskatchewan Social Media"
                className="order-2 flex flex-row items-center justify-center gap-6 lg:order-3 lg:justify-end"
              >
                {OFFICIAL_SOCIAL_LINKS.map((soc) => (
                  <a
                    key={soc.name}
                    data-component="SocialIconLink"
                    href={soc.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={soc.name}
                    className="flex h-6 w-6 items-center justify-center text-white transition-opacity duration-300 hover:opacity-75"
                  >
                    <svg
                      viewBox={soc.viewBox}
                      className="h-4 w-4 fill-current text-white"
                      aria-hidden="true"
                    >
                      <path d={soc.path} />
                    </svg>
                  </a>
                ))}
              </div>
            </div>
          </div>

          {/* Official Treaty Land Acknowledgement Band (#343A40 / rgb(52,58,64)) */}
          <div className="w-full bg-[#343A40] px-6 lg:px-16">
            <div className="mx-auto w-full max-w-[1440px] py-6 lg:px-24">
              <p className="text-center text-xs leading-relaxed text-white">
                {siteConfig.treatyLandAcknowledgement}
              </p>
            </div>
          </div>
        </div>
      </footer>

      <ViewerDiscretionModal open={fishHuntOpen} onClose={() => setFishHuntOpen(false)} />
    </>
  );
}
