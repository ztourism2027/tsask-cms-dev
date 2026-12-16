import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  Lock,
  MapPin,
  Menu,
  Moon,
  Search,
  Sun,
  X,
} from 'lucide-react';
import { MEGA_MENUS, type NavLinkItem } from '../../data/officialNavData';
import { resolveAssetUrl } from '../../config/site';
import { useTheme } from '../../context/ThemeContext';
import { OfficialHeaderLogo } from './OfficialLogos';
import { ViewerDiscretionModal } from './ViewerDiscretionModal';

export function SiteHeader() {
  const { resolvedTheme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();

  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileSection, setMobileSection] = useState<string | null>('Get Inspired');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [discretionUrl, setDiscretionUrl] = useState<string | null>(null);

  useEffect(() => {
    setActiveMenu(null);
    setMobileOpen(false);
    setSearchOpen(false);
  }, [location.pathname, location.search]);

  const handleLinkClick = (item: NavLinkItem, e: React.MouseEvent) => {
    if (item.requiresDiscretion) {
      e.preventDefault();
      setDiscretionUrl(item.href);
      setActiveMenu(null);
      setMobileOpen(false);
    }
  };

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/search?q=${encodeURIComponent(q)}` : '/search');
    setSearchOpen(false);
  };

  const activeGroup = MEGA_MENUS.find((m) => m.title === activeMenu);

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-[#00558C] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      <header
        className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md dark:border-[#273E54] dark:bg-[#0D1824]/95"
        onMouseLeave={() => setActiveMenu(null)}
      >
        {/* Top Utility Strip */}
        <div className="border-b border-slate-100 bg-[#F8F9FA] dark:border-[#1A2D40] dark:bg-[#081018]">
          <div className="mx-auto flex max-w-7xl items-center justify-end gap-4 px-4 py-1.5 text-xs font-medium text-slate-600 sm:px-6 dark:text-slate-300">
            <a
              href="https://maps.tourismsaskatchewan.com"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 hover:text-[#00558C] dark:hover:text-[#41B6E6]"
            >
              <MapPin className="h-3.5 w-3.5" />
              <span>Map</span>
            </a>

            <button
              type="button"
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-expanded={searchOpen}
              className="inline-flex items-center gap-1 hover:text-[#00558C] dark:hover:text-[#41B6E6]"
            >
              <Search className="h-3.5 w-3.5" />
              <span>Search</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} theme`}
              title={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} theme`}
              className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 hover:border-[#00558C] hover:text-[#00558C] dark:border-[#273E54] dark:bg-[#132232] dark:text-slate-200 dark:hover:border-[#41B6E6] dark:hover:text-[#41B6E6]"
            >
              {resolvedTheme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>

            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 rounded-md bg-[#00558C] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#003457] dark:bg-[#41B6E6] dark:text-[#081018] dark:hover:bg-[#A5DCF4]"
            >
              <Lock className="h-3 w-3" />
              <span>CMS Admin</span>
            </Link>
          </div>
        </div>

        {/* Main Header Bar */}
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <Link to="/" aria-label="Tourism Saskatchewan Home" className="shrink-0">
            <OfficialHeaderLogo />
          </Link>

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary Navigation">
            {MEGA_MENUS.map((group) => {
              const isOpen = activeMenu === group.title;
              return (
                <div
                  key={group.title}
                  onMouseEnter={() => setActiveMenu(group.title)}
                  className="relative"
                >
                  <button
                    type="button"
                    onClick={() => setActiveMenu(isOpen ? null : group.title)}
                    aria-expanded={isOpen}
                    className={`inline-flex items-center gap-1 rounded-md px-3.5 py-2 text-[15px] font-bold transition ${
                      isOpen
                        ? 'bg-[#ECF8FD] text-[#00558C] dark:bg-[#1A2D40] dark:text-[#41B6E6]'
                        : 'text-[#003457] hover:text-[#00558C] dark:text-slate-100 dark:hover:text-[#41B6E6]'
                    }`}
                  >
                    <span>{group.title}</span>
                    <ChevronDown
                      className={`h-4 w-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                    />
                  </button>
                </div>
              );
            })}
            <Link
              to="/trip-planning/travel-offers"
              className="rounded-md px-3.5 py-2 text-[15px] font-bold text-[#046A38] hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-[#1A2D40]"
            >
              Travel Offers
            </Link>
          </nav>

          <div className="flex items-center gap-2 lg:hidden">
            <button
              type="button"
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-label="Toggle search"
              className="rounded-lg border border-slate-200 p-2 text-slate-700 dark:border-[#273E54] dark:text-slate-200"
            >
              <Search className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileOpen}
              className="rounded-lg border border-slate-200 p-2 text-slate-700 dark:border-[#273E54] dark:text-slate-200"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Slide-down Search Overlay */}
        {searchOpen && (
          <div className="border-t border-slate-200 bg-[#ECF8FD] py-4 dark:border-[#273E54] dark:bg-[#132232]">
            <form
              onSubmit={handleSearchSubmit}
              className="mx-auto flex max-w-4xl items-center gap-3 px-4 sm:px-6"
            >
              <Search className="h-5 w-5 shrink-0 text-[#00558C] dark:text-[#41B6E6]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search destinations, accommodations, events, travel offers, or stories..."
                autoFocus
                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#00558C] focus:outline-none dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
              />
              <button
                type="submit"
                className="shrink-0 rounded-lg bg-[#00558C] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#003457]"
              >
                Search
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className="rounded-lg p-2 text-slate-500 hover:bg-white/70 dark:text-slate-300 dark:hover:bg-[#1A2D40]"
              >
                <X className="h-5 w-5" />
              </button>
            </form>
          </div>
        )}

        {/* Desktop Mega-Menu Panel */}
        {activeGroup && (
          <div className="hidden border-t border-slate-200 bg-white shadow-xl lg:block dark:border-[#273E54] dark:bg-[#0D1824]">
            <div className="mx-auto grid max-w-7xl grid-cols-12 gap-8 px-6 py-7">
              <div className="col-span-4 border-r border-slate-200 pr-6 dark:border-[#273E54]">
                <p className="text-xs font-bold uppercase tracking-wider text-[#046A38] dark:text-[#41B6E6]">
                  {activeGroup.title}
                </p>
                <ul className="mt-3 space-y-1.5">
                  {activeGroup.links.map((link) => (
                    <li key={link.href}>
                      {link.external ? (
                        <a
                          href={link.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => handleLinkClick(link, e)}
                          className="block rounded-md px-2.5 py-1.5 text-sm font-semibold text-slate-700 hover:bg-[#ECF8FD] hover:text-[#00558C] dark:text-slate-200 dark:hover:bg-[#1A2D40] dark:hover:text-[#41B6E6]"
                        >
                          {link.label}
                        </a>
                      ) : (
                        <Link
                          to={link.href}
                          onClick={() => setActiveMenu(null)}
                          className="block rounded-md px-2.5 py-1.5 text-sm font-semibold text-slate-700 hover:bg-[#ECF8FD] hover:text-[#00558C] dark:text-slate-200 dark:hover:bg-[#1A2D40] dark:hover:text-[#41B6E6]"
                        >
                          {link.label}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="col-span-8">
                <div className="grid grid-cols-3 gap-4">
                  {activeGroup.featuredCards.map((card) => (
                    <Link
                      key={card.href}
                      to={card.href}
                      onClick={() => setActiveMenu(null)}
                      className="group overflow-hidden rounded-lg border border-slate-200 bg-[#F8F9FA] transition hover:border-[#00558C] dark:border-[#273E54] dark:bg-[#132232] dark:hover:border-[#41B6E6]"
                    >
                      <div className="aspect-[16/10] overflow-hidden bg-slate-200 dark:bg-[#1A2D40]">
                        <img
                          src={resolveAssetUrl(card.imageUrl)}
                          alt={card.label}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      </div>
                      <div className="p-3">
                        <p className="text-sm font-bold text-[#003457] group-hover:text-[#00558C] dark:text-white dark:group-hover:text-[#41B6E6]">
                          {card.label}
                        </p>
                        {card.description && (
                          <p className="mt-1 line-clamp-2 text-xs text-slate-600 dark:text-slate-300">
                            {card.description}
                          </p>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="max-h-[80vh] overflow-y-auto border-t border-slate-200 bg-white px-4 py-4 lg:hidden dark:border-[#273E54] dark:bg-[#0D1824]">
            <div className="space-y-2">
              {MEGA_MENUS.map((group) => {
                const expanded = mobileSection === group.title;
                return (
                  <div
                    key={group.title}
                    className="rounded-lg border border-slate-200 dark:border-[#273E54]"
                  >
                    <button
                      type="button"
                      onClick={() => setMobileSection(expanded ? null : group.title)}
                      className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-bold text-[#003457] dark:text-white"
                    >
                      <span>{group.title}</span>
                      <ChevronDown
                        className={`h-4 w-4 transition-transform ${expanded ? 'rotate-180' : ''}`}
                      />
                    </button>
                    {expanded && (
                      <div className="border-t border-slate-100 bg-[#F8F9FA] px-4 py-2 dark:border-[#1A2D40] dark:bg-[#132232]">
                        {group.links.map((link) =>
                          link.external ? (
                            <a
                              key={link.href}
                              href={link.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => handleLinkClick(link, e)}
                              className="block py-2 text-sm text-slate-700 dark:text-slate-200"
                            >
                              {link.label}
                            </a>
                          ) : (
                            <Link
                              key={link.href}
                              to={link.href}
                              onClick={() => setMobileOpen(false)}
                              className="block py-2 text-sm text-slate-700 dark:text-slate-200"
                            >
                              {link.label}
                            </Link>
                          )
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
              <Link
                to="/trip-planning/travel-offers"
                onClick={() => setMobileOpen(false)}
                className="block rounded-lg bg-[#046A38] px-4 py-3 text-center text-sm font-bold text-white"
              >
                Travel Offers &amp; Packages
              </Link>
            </div>
          </div>
        )}
      </header>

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
    </>
  );
}
