import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUp, Mail, Lock } from 'lucide-react';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { OfficialFooterLogo } from './OfficialLogos';
import { ViewerDiscretionModal } from './ViewerDiscretionModal';

export function SiteFooter() {
  const { config } = useSiteConfig();
  const [discretionUrl, setDiscretionUrl] = useState<string | null>(null);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="no-print border-t border-slate-200 bg-[#F8F9FA] text-[#212529] dark:border-[#273E54] dark:bg-[#0D1824] dark:text-slate-200">
      {/* Newsletter Ribbon */}
      <div className="bg-[#00558C] text-white dark:bg-[#003457]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-6 sm:flex-row sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15">
              <Mail className="h-5 w-5 text-[#A5DCF4]" />
            </div>
            <div>
              <h2 className="text-lg font-bold">{config.newsletterHeading}</h2>
              <p className="text-xs text-sky-100">
                Receive seasonal Saskatchewan itineraries, festival alerts, and special offers.
              </p>
            </div>
          </div>
          <Link
            to="/newsletter-signup"
            className="rounded-lg bg-[#046A38] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#03552d]"
          >
            {config.newsletterButtonLabel}
          </Link>
        </div>
      </div>

      {/* Main Footer Grid */}
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <OfficialFooterLogo />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Official destination guide for Saskatchewan’s four Travel Zones, parks, Indigenous experiences, events, and local operators.
            </p>
            <div className="mt-5 flex items-center gap-3">
              <a
                href="https://www.facebook.com/TourismSaskatchewan"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Tourism Saskatchewan on Facebook"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#1877F2] text-xs font-bold text-white hover:opacity-90"
              >
                f
              </a>
              <a
                href="https://www.instagram.com/tourismsask"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Tourism Saskatchewan on Instagram"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#E4405F] text-xs font-bold text-white hover:opacity-90"
              >
                ig
              </a>
              <a
                href="https://www.youtube.com/user/TourismSaskatchewan"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Tourism Saskatchewan on YouTube"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#FF0000] text-xs font-bold text-white hover:opacity-90"
              >
                yt
              </a>
            </div>
          </div>

          <div className="md:col-span-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#003457] dark:text-[#41B6E6]">
              Helpful Links
            </h3>
            <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {config.footerHelpfulLinks.map((link) => (
                <li key={link.href}>
                  {link.external ? (
                    <a
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => {
                        if (link.requiresDiscretion) {
                          e.preventDefault();
                          setDiscretionUrl(link.href);
                        }
                      }}
                      className="text-sm font-medium text-slate-700 hover:text-[#00558C] hover:underline dark:text-slate-300 dark:hover:text-[#41B6E6]"
                    >
                      {link.label}
                    </a>
                  ) : (
                    <Link
                      to={link.href}
                      className="text-sm font-medium text-slate-700 hover:text-[#00558C] hover:underline dark:text-slate-300 dark:hover:text-[#41B6E6]"
                    >
                      {link.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-3 flex flex-col justify-between">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#003457] dark:text-[#41B6E6]">
                Visitor Assistance
              </h3>
              <p className="mt-3 text-sm text-slate-700 dark:text-slate-300">
                Toll-free: <strong className="font-semibold">1-877-237-2273</strong>
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                189-1621 Albert Street, Regina, SK S4P 2S5
              </p>
            </div>
            <div className="mt-6">
              <button
                type="button"
                onClick={scrollToTop}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#003457] hover:bg-slate-100 dark:border-[#273E54] dark:bg-[#132232] dark:text-white dark:hover:bg-[#1A2D40]"
              >
                <ArrowUp className="h-3.5 w-3.5" />
                Top
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Treaty Land Acknowledgement Band */}
      <div className="bg-[#343A40] px-4 py-4 text-center text-xs leading-relaxed text-slate-200 sm:px-6">
        <div className="mx-auto max-w-5xl">{config.treatyAcknowledgement}</div>
      </div>

      {/* Legal Bottom Bar */}
      <div className="bg-[#212529] px-4 py-4 text-xs text-slate-300 sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 sm:flex-row">
          <p>© {new Date().getFullYear()} Tourism Saskatchewan. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-4">
            <Link to="/about-us" className="hover:text-white hover:underline">
              About Us
            </Link>
            <Link to="/privacy-policy" className="hover:text-white hover:underline">
              Privacy Policy
            </Link>
            <Link to="/terms-and-conditions" className="hover:text-white hover:underline">
              Terms &amp; Conditions
            </Link>
            <Link to="/accessibility" className="hover:text-white hover:underline">
              Accessibility
            </Link>
            <Link to="/sitemap" className="hover:text-white hover:underline">
              Sitemap
            </Link>
            <Link
              to="/admin"
              className="inline-flex items-center gap-1 font-semibold text-[#41B6E6] hover:text-white"
            >
              <Lock className="h-3 w-3" />
              CMS Admin
            </Link>
          </div>
        </div>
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
    </footer>
  );
}
