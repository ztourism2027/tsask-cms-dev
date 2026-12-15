import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Map,
  Menu,
  Moon,
  Search,
  ShieldCheck,
  Sun,
  X,
  XCircle,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { OFFICIAL_MEGA_NAV, type OfficialNavCard, type OfficialNavSection } from '../../data/officialNavData';
import { resolveAssetUrl } from '../../config/site';
import { OfficialHeaderLogo, OfficialLilyIcon } from './OfficialLogos';
import { ViewerDiscretionModal } from './ViewerDiscretionModal';

export function WesternRedLilyMark({ className = 'w-8 h-8' }: { className?: string }) {
  return <OfficialLilyIcon className={className} />;
}

export function BrandLogo() {
  return (
    <div className="flex items-center gap-2.5">
      <OfficialHeaderLogo className="h-auto w-[108px] shrink-0" />
    </div>
  );
}

function isFishHuntLink(card: OfficialNavCard): boolean {
  return Boolean(card.isViewerDiscretion || card.href.includes('fishhunt.tourismsaskatchewan.com'));
}

function getEffectiveCardHref(card: OfficialNavCard): { href: string; external: boolean } {
  if (card.label === 'Regional Parks') {
    return { href: '/places-to-go/parks/regional-parks', external: false };
  }
  return {
    href: card.href || '/',
    external: Boolean(card.external || /^https?:\/\//i.test(card.href)),
  };
}

export function SiteHeader() {
  const { resolvedTheme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [activeSectionIdx, setActiveSectionIdx] = useState<number>(0);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileExpandedTop, setMobileExpandedTop] = useState<string | null>('get-inspired');
  const [mobileExpandedSec, setMobileExpandedSec] = useState<string | null>(null);
  const [fishHuntOpen, setFishHuntOpen] = useState(false);

  const headerRef = useRef<HTMLElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // Close menus on navigation
  useEffect(() => {
    setOpenMenuId(null);
    setSearchOpen(false);
    setMobileOpen(false);
  }, [location.pathname, location.search]);

  // Focus search input when SearchModal opens
  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 40);
    } else {
      setSearchTerm('');
    }
  }, [searchOpen]);

  // Close on Escape or outside click
  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setOpenMenuId(null);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpenMenuId(null);
        setSearchOpen(false);
        setMobileOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const activeTopMenu = OFFICIAL_MEGA_NAV.find((m) => m.id === openMenuId) || null;
  const activeSection: OfficialNavSection | null =
    activeTopMenu && activeTopMenu.sections[activeSectionIdx]
      ? activeTopMenu.sections[activeSectionIdx]
      : activeTopMenu?.sections[0] || null;

  function openTopMenu(menuId: string) {
    setSearchOpen(false);
    if (openMenuId === menuId) {
      setOpenMenuId(null);
      return;
    }
    const target = OFFICIAL_MEGA_NAV.find((m) => m.id === menuId);
    const firstExpandableIdx =
      target?.sections.findIndex((s) => s.links.length > 0 || s.heroLinks.length > 0) ?? 0;
    setActiveSectionIdx(firstExpandableIdx >= 0 ? firstExpandableIdx : 0);
    setOpenMenuId(menuId);
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const q = searchTerm.trim();
    setSearchOpen(false);
    navigate(q ? `/search?q=${encodeURIComponent(q)}` : '/search');
  }

  return (
    <>
      <header
        ref={headerRef}
        data-component="Header"
        className="sticky top-0 z-40 w-full border-b border-gray-200 bg-white dark:border-[#1E3246] dark:bg-[#081018]"
      >
        <div className="mx-auto w-full max-w-[1440px] px-4 lg:px-16">
          <div className="flex w-full flex-row items-center justify-between py-3 lg:justify-start lg:gap-8 lg:py-4">
            {/* Official Tourism Saskatchewan Header Logo (124x59 exact vector) */}
            <Link
              to="/"
              aria-label="Tourism Saskatchewan Home"
              className="z-20 flex shrink-0 items-center focus-visible:outline-offset-4"
            >
              <OfficialHeaderLogo className="h-auto w-[104px] sm:w-[116px] lg:w-[124px]" />
            </Link>

            {/* Official 4 Top-Level Menus matching tourismsaskatchewan.com */}
            <nav
              aria-label="Primary Navigation"
              className="hidden lg:flex items-center gap-2 xl:gap-6 self-end pb-1"
            >
              {OFFICIAL_MEGA_NAV.map((menu) => {
                const isOpen = openMenuId === menu.id;
                return (
                  <button
                    key={menu.id}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={`mega-menu-${menu.id}`}
                    onClick={() => openTopMenu(menu.id)}
                    className={`group relative inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap px-2.5 py-2 text-[16px] font-semibold transition-colors ${
                      isOpen
                        ? 'text-[#00558C] dark:text-[#41B6E6]'
                        : 'text-[#212529] hover:text-[#00558C] dark:text-slate-100 dark:hover:text-[#41B6E6]'
                    }`}
                  >
                    <span>{menu.heading}</span>
                    <ChevronDown
                      className={`h-4 w-4 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-[#00558C] dark:text-[#41B6E6]' : 'text-gray-500 group-hover:text-[#00558C] dark:text-slate-400'
                      }`}
                      aria-hidden="true"
                    />
                    <span
                      className={`absolute inset-x-2 -bottom-1 h-[3px] rounded-full transition-all duration-200 ${
                        isOpen ? 'bg-[#00558C] dark:bg-[#41B6E6] opacity-100' : 'opacity-0'
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
            </nav>

            {/* Right Utility Controls matching tourismsaskatchewan.com (Map, Search, Theme, CMS Admin) */}
            <div className="z-20 ml-auto flex items-center gap-2 sm:gap-3 lg:gap-4 self-center lg:self-end lg:pb-1">
              <a
                href="https://maps.tourismsaskatchewan.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="View Interactive Map"
                title="View Interactive Map"
                className="hidden lg:inline-flex h-10 w-10 items-center justify-center rounded-md text-[#212529] transition-colors hover:bg-gray-100 hover:text-[#00558C] dark:text-slate-200 dark:hover:bg-[#132232] dark:hover:text-[#41B6E6]"
              >
                <Map className="h-5 w-5" aria-hidden="true" />
              </a>

              <button
                type="button"
                onClick={() => {
                  setOpenMenuId(null);
                  setSearchOpen((prev) => !prev);
                }}
                aria-label="Search"
                aria-expanded={searchOpen}
                title="Search Saskatchewan"
                className={`inline-flex h-10 w-10 items-center justify-center rounded-md transition-colors ${
                  searchOpen
                    ? 'bg-[#00558C] text-white dark:bg-[#41B6E6] dark:text-slate-950'
                    : 'text-[#212529] hover:bg-gray-100 hover:text-[#00558C] dark:text-slate-200 dark:hover:bg-[#132232] dark:hover:text-[#41B6E6]'
                }`}
              >
                <Search className="h-5 w-5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={resolvedTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                title={resolvedTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-gray-200 bg-white text-[#212529] transition-colors hover:border-[#00558C] hover:text-[#00558C] dark:border-[#273E54] dark:bg-[#0D1824] dark:text-slate-200 dark:hover:border-[#41B6E6] dark:hover:text-[#41B6E6]"
              >
                {resolvedTheme === 'dark' ? (
                  <Sun className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Moon className="h-4 w-4" aria-hidden="true" />
                )}
              </button>

              <Link
                to="/admin"
                className="hidden sm:inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-[#00558C] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#004878] dark:bg-[#1D9BD0] dark:text-slate-950 dark:hover:bg-[#41B6E6]"
              >
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>CMS Admin</span>
              </Link>

              <button
                type="button"
                onClick={() => {
                  setSearchOpen(false);
                  setMobileOpen((prev) => !prev);
                }}
                aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={mobileOpen}
                className="inline-flex h-10 w-10 items-center justify-center rounded-md text-[#212529] hover:bg-gray-100 lg:hidden dark:text-slate-200 dark:hover:bg-[#132232]"
              >
                {mobileOpen ? <X className="h-6 w-6" aria-hidden="true" /> : <Menu className="h-6 w-6" aria-hidden="true" />}
              </button>
            </div>
          </div>
        </div>

        {/* Official Two-Column Desktop MegaMenu (replicates tourismsaskatchewan.com LeftColumnNav + RightColumnNav) */}
        {activeTopMenu && (
          <div
            id={`mega-menu-${activeTopMenu.id}`}
            data-component="MegaMenu"
            role="dialog"
            aria-label={`${activeTopMenu.heading} Navigation`}
            className="hidden lg:block fixed inset-x-0 top-[88px] bottom-0 z-30"
          >
            {/* Dark backdrop below panel */}
            <div
              className="fixed inset-x-0 top-[88px] bottom-0 bg-black/45 backdrop-blur-[2px]"
              onClick={() => setOpenMenuId(null)}
              aria-hidden="true"
            />

            {/* Full-width two-panel surface */}
            <div className="relative z-10 max-h-[calc(100vh-88px)] w-full overflow-hidden border-t border-gray-200 bg-white shadow-2xl dark:border-[#1E3246] dark:bg-[#081018]">
              <div className="mx-auto flex h-full max-h-[calc(100vh-88px)] w-full max-w-[1440px]">
                {/* LeftColumnNav (white sidebar with active rotated caret) */}
                <div
                  data-component="LeftColumnNav"
                  className="flex w-64 shrink-0 flex-col gap-6 overflow-y-auto bg-white py-10 pl-16 pr-6 dark:bg-[#081018]"
                >
                  <h2 className="tsask-heading-5 text-[#212529] dark:text-white">
                    {activeTopMenu.heading}
                  </h2>

                  <ul className="flex flex-col gap-5">
                    {activeTopMenu.sections.map((sec, idx) => {
                      const hasPanel = sec.links.length > 0 || sec.heroLinks.length > 0;
                      const isActive = activeSectionIdx === idx && hasPanel;

                      if (!hasPanel) {
                        return (
                          <li key={sec.heading} className="w-full">
                            <Link
                              to={sec.href || '/'}
                              onClick={() => setOpenMenuId(null)}
                              className="tsask-heading-6 block text-[#212529] transition-colors hover:text-[#00558C] dark:text-slate-200 dark:hover:text-[#41B6E6]"
                            >
                              {sec.heading}
                            </Link>
                          </li>
                        );
                      }

                      return (
                        <li key={sec.heading} className="relative w-full">
                          <button
                            type="button"
                            onClick={() => setActiveSectionIdx(idx)}
                            className={`tsask-heading-6 relative z-10 flex w-full cursor-pointer items-center justify-between gap-2 text-left transition-colors ${
                              isActive
                                ? 'text-[#00558C] dark:text-[#41B6E6]'
                                : 'text-[#212529] hover:text-[#00558C] dark:text-slate-200 dark:hover:text-[#41B6E6]'
                            }`}
                          >
                            <span>{sec.heading}</span>
                            <ChevronRight
                              className={`h-4 w-4 shrink-0 transition-transform ${
                                isActive ? 'text-[#00558C] dark:text-[#41B6E6]' : 'text-gray-400'
                              }`}
                              aria-hidden="true"
                            />
                          </button>

                          {/* Official white diamond pointer extending into RightColumnNav */}
                          {isActive && (
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute -right-10 -top-2 z-20 h-8 w-8 rotate-45 bg-white dark:bg-[#081018]"
                            />
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>

                {/* RightColumnNav (official #F8F9FA showcase grid with photos + Close button) */}
                <div
                  data-component="RightColumnNav"
                  className="relative flex-1 overflow-y-auto bg-[#F8F9FA] px-12 py-10 lg:pr-16 dark:bg-[#0D1824]"
                >
                  {activeSection && (
                    <div className="w-full">
                      {/* RightColumnHeader */}
                      <div className="mb-8 flex items-center justify-between border-b border-gray-200/80 pb-4 dark:border-[#1E3246]">
                        <h3 className="tsask-heading-5 text-[#212529] dark:text-white">
                          {activeSection.heading}
                        </h3>
                        <button
                          type="button"
                          onClick={() => setOpenMenuId(null)}
                          className="group inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-[#212529] transition-colors hover:text-[#00558C] dark:text-slate-200 dark:hover:text-[#41B6E6]"
                        >
                          <span>Close</span>
                          <XCircle className="h-6 w-6 text-gray-500 transition-colors group-hover:text-[#00558C] dark:text-slate-400 dark:group-hover:text-[#41B6E6]" />
                        </button>
                      </div>

                      <div className="flex flex-col gap-8">
                        {/* Optional HeaderHeroLink banner (e.g. Learn about Travel Zones) */}
                        {activeSection.heroLinks.map((hero) => (
                          <Link
                            key={hero.label}
                            to={hero.href}
                            onClick={() => setOpenMenuId(null)}
                            className="group block"
                          >
                            <div className="relative mb-2.5 h-56 w-full overflow-hidden rounded-lg bg-gray-200 dark:bg-[#132232]">
                              <img
                                src={resolveAssetUrl(hero.image)}
                                alt={hero.alt || hero.label}
                                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                              />
                            </div>
                            <span className="tsask-heading-6 inline-flex items-center gap-1.5 text-[#212529] underline decoration-transparent underline-offset-4 transition-colors duration-200 group-hover:text-[#00558C] group-hover:decoration-[#00558C] dark:text-white dark:group-hover:text-[#41B6E6] dark:group-hover:decoration-[#41B6E6]">
                              <span>{hero.label}</span>
                              <ChevronRight className="h-4 w-4" aria-hidden="true" />
                            </span>
                          </Link>
                        ))}

                        {/* Official 3-Column Photo Card Grid (HeaderLink cards) */}
                        <div className="grid grid-cols-3 gap-x-7 gap-y-8">
                          {activeSection.links.map((card) => {
                            const fishHunt = isFishHuntLink(card);
                            const { href, external } = getEffectiveCardHref(card);

                            const cardBody = (
                              <>
                                <div className="relative mb-2.5 aspect-[3/2] w-full overflow-hidden rounded-lg bg-gray-200 dark:bg-[#132232]">
                                  {card.image && (
                                    <img
                                      src={resolveAssetUrl(card.image)}
                                      alt={card.alt || card.label}
                                      loading="lazy"
                                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                    />
                                  )}
                                </div>
                                <div className="tsask-heading-6 flex items-center gap-1.5 text-[#212529] underline decoration-transparent underline-offset-4 transition-colors duration-200 group-hover:text-[#00558C] group-hover:decoration-[#00558C] dark:text-slate-100 dark:group-hover:text-[#41B6E6] dark:group-hover:decoration-[#41B6E6]">
                                  <span>{card.label}</span>
                                  {(external || fishHunt) && (
                                    <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-65" aria-hidden="true" />
                                  )}
                                </div>
                              </>
                            );

                            if (fishHunt) {
                              return (
                                <button
                                  key={card.label}
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuId(null);
                                    setFishHuntOpen(true);
                                  }}
                                  className="group cursor-pointer text-left"
                                >
                                  {cardBody}
                                </button>
                              );
                            }

                            if (external) {
                              return (
                                <a
                                  key={card.label}
                                  href={href}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={() => setOpenMenuId(null)}
                                  className="group block"
                                >
                                  {cardBody}
                                </a>
                              );
                            }

                            return (
                              <Link
                                key={card.label}
                                to={href}
                                onClick={() => setOpenMenuId(null)}
                                className="group block"
                              >
                                {cardBody}
                              </Link>
                            );
                          })}
                        </div>

                        {/* Optional Section Bottom CTA Link (e.g. View all Outdoor Activities >) */}
                        {activeSection.href && !activeSection.href.includes('#f-type=') && (
                          <div className="pt-2">
                            <Link
                              to={activeSection.href}
                              onClick={() => setOpenMenuId(null)}
                              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#00558C] hover:underline dark:text-[#41B6E6]"
                            >
                              <span>Explore all {activeSection.heading}</span>
                              <ChevronRight className="h-4 w-4" aria-hidden="true" />
                            </Link>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Official Slide-Down SearchModal (replicates tourismsaskatchewan.com MOD 66097) */}
        {searchOpen && (
          <div
            data-component="SearchModal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="tsask-search-modal-title"
            className="fixed inset-x-0 top-[73px] lg:top-[88px] z-30"
          >
            <div
              className="fixed inset-x-0 top-[73px] lg:top-[88px] bottom-0 bg-black/60 backdrop-blur-xs"
              onClick={() => setSearchOpen(false)}
              aria-hidden="true"
            />
            <div className="relative z-10 border-t-2 border-gray-200 bg-[#F8F9FA] shadow-lg dark:border-[#1E3246] dark:bg-[#0D1824]">
              <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-12 sm:py-12">
                <div className="relative flex items-start justify-between">
                  <form onSubmit={handleSearchSubmit} className="mx-auto w-full max-w-2xl">
                    <h2
                      id="tsask-search-modal-title"
                      className="tsask-heading-5 mb-4 text-[#212529] dark:text-white"
                    >
                      Search
                    </h2>
                    <div className="flex flex-col sm:flex-row">
                      <input
                        ref={searchInputRef}
                        type="search"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        aria-label="Search site content"
                        placeholder="Find activities, events, places, and more"
                        className="mb-2 flex-1 rounded-md border border-gray-400 bg-white px-4 py-3 text-base text-[#212529] placeholder:text-gray-500 focus:border-[#00558C] focus:outline-none sm:mb-0 sm:rounded-r-none dark:border-[#273E54] dark:bg-[#081018] dark:text-white dark:placeholder:text-slate-400"
                      />
                      <button
                        type="submit"
                        className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-md bg-[#00558C] px-6 py-3 text-base font-semibold text-white transition-colors hover:bg-[#004878] sm:rounded-l-none dark:bg-[#41B6E6] dark:text-slate-950 dark:hover:bg-[#A5DCF4]"
                      >
                        <span>Search</span>
                        <Search className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </form>

                  <button
                    type="button"
                    onClick={() => setSearchOpen(false)}
                    aria-label="Close search modal"
                    className="group absolute right-0 top-0 inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-[#212529] transition-colors hover:text-[#00558C] dark:text-slate-200 dark:hover:text-[#41B6E6]"
                  >
                    <span className="hidden sm:inline">Close</span>
                    <XCircle className="h-6 w-6 text-gray-500 transition-colors group-hover:text-[#00558C] dark:text-slate-400 dark:group-hover:text-[#41B6E6]" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Mobile Multi-Level Accordion Drawer */}
        {mobileOpen && (
          <div className="lg:hidden max-h-[82vh] overflow-y-auto border-t border-gray-200 bg-white px-4 pb-6 pt-3 dark:border-[#1E3246] dark:bg-[#0D1824]">
            <div className="divide-y divide-gray-200 dark:divide-[#1E3246]">
              {OFFICIAL_MEGA_NAV.map((top) => {
                const topExpanded = mobileExpandedTop === top.id;
                return (
                  <div key={top.id} className="py-2">
                    <button
                      type="button"
                      onClick={() => setMobileExpandedTop(topExpanded ? null : top.id)}
                      aria-expanded={topExpanded}
                      className="flex w-full items-center justify-between py-2.5 text-left text-base font-semibold text-[#212529] dark:text-white"
                    >
                      <span>{top.heading}</span>
                      <ChevronDown
                        className={`h-4 w-4 transition-transform ${
                          topExpanded ? 'rotate-180 text-[#00558C] dark:text-[#41B6E6]' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>

                    {topExpanded && (
                      <div className="space-y-3 pb-3 pl-2">
                        {top.sections.map((sec) => {
                          const hasChildren = sec.links.length > 0 || sec.heroLinks.length > 0;
                          const secKey = `${top.id}-${sec.heading}`;
                          const secExpanded = mobileExpandedSec === secKey;

                          if (!hasChildren) {
                            return (
                              <Link
                                key={sec.heading}
                                to={sec.href || '/'}
                                onClick={() => setMobileOpen(false)}
                                className="block py-1.5 text-sm font-semibold text-[#00558C] dark:text-[#41B6E6]"
                              >
                                {sec.heading}
                              </Link>
                            );
                          }

                          return (
                            <div key={sec.heading} className="rounded-lg bg-[#F8F9FA] p-3 dark:bg-[#132232]">
                              <button
                                type="button"
                                onClick={() => setMobileExpandedSec(secExpanded ? null : secKey)}
                                className="flex w-full items-center justify-between text-left text-sm font-semibold text-[#212529] dark:text-white"
                              >
                                <span>{sec.heading}</span>
                                <ChevronDown
                                  className={`h-4 w-4 transition-transform ${secExpanded ? 'rotate-180' : ''}`}
                                  aria-hidden="true"
                                />
                              </button>

                              {secExpanded && (
                                <div className="mt-3 grid grid-cols-2 gap-3">
                                  {[...sec.heroLinks, ...sec.links].map((card) => {
                                    const fishHunt = isFishHuntLink(card);
                                    const { href, external } = getEffectiveCardHref(card);
                                    const inner = (
                                      <>
                                        {card.image && (
                                          <img
                                            src={resolveAssetUrl(card.image)}
                                            alt={card.alt || card.label}
                                            loading="lazy"
                                            className="mb-1.5 aspect-[3/2] w-full rounded object-cover"
                                          />
                                        )}
                                        <span className="block text-xs font-semibold text-[#212529] dark:text-slate-100">
                                          {card.label}
                                        </span>
                                      </>
                                    );
                                    if (fishHunt) {
                                      return (
                                        <button
                                          key={card.label}
                                          type="button"
                                          onClick={() => {
                                            setMobileOpen(false);
                                            setFishHuntOpen(true);
                                          }}
                                          className="text-left"
                                        >
                                          {inner}
                                        </button>
                                      );
                                    }
                                    if (external) {
                                      return (
                                        <a
                                          key={card.label}
                                          href={href}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          onClick={() => setMobileOpen(false)}
                                        >
                                          {inner}
                                        </a>
                                      );
                                    }
                                    return (
                                      <Link
                                        key={card.label}
                                        to={href}
                                        onClick={() => setMobileOpen(false)}
                                      >
                                        {inner}
                                      </Link>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-gray-200 pt-4 dark:border-[#1E3246]">
              <a
                href="https://maps.tourismsaskatchewan.com"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 px-3 py-2 text-xs font-semibold text-[#212529] dark:border-[#273E54] dark:text-slate-200"
              >
                <Map className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Interactive Map</span>
              </a>
              <Link
                to="/search"
                onClick={() => setMobileOpen(false)}
                className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 px-3 py-2 text-xs font-semibold text-[#212529] dark:border-[#273E54] dark:text-slate-200"
              >
                <Search className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Search</span>
              </Link>
              <Link
                to="/admin"
                onClick={() => setMobileOpen(false)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-md bg-[#00558C] px-3 py-2 text-xs font-semibold text-white dark:bg-[#1D9BD0] dark:text-slate-950"
              >
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>CMS Admin</span>
              </Link>
            </div>
          </div>
        )}
      </header>

      <ViewerDiscretionModal open={fishHuntOpen} onClose={() => setFishHuntOpen(false)} />
    </>
  );
}
