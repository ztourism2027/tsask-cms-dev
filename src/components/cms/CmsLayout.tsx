import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Building2,
  Calendar,
  ClipboardList,
  ExternalLink,
  FileText,
  Globe,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Sun,
  Tag,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { BrandLogo } from '../layout/SiteHeader';

const NAV_ITEMS = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { to: '/admin/submissions', label: 'Operator Intake', icon: Inbox, exact: false },
  { to: '/admin/listings', label: 'Operator Listings', icon: Building2, exact: false },
  { to: '/admin/events', label: 'Events', icon: Calendar, exact: false },
  { to: '/admin/offers', label: 'Travel Offers', icon: Tag, exact: false },
  { to: '/admin/content', label: 'Pages & Stories', icon: FileText, exact: false },
  { to: '/admin/navigation', label: 'Site & Navigation', icon: Globe, exact: false },
  { to: '/admin/media', label: 'Media Library', icon: ImageIcon, exact: false },
  { to: '/admin/audit', label: 'Audit Trail', icon: ClipboardList, exact: false },
  { to: '/admin/users', label: 'Users & Roles', icon: Users, exact: false },
];

export function CmsLayout({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { user, logout } = useAuth();
  const { resolvedTheme, toggleTheme } = useTheme();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const isActive = (to: string, exact: boolean) => {
    if (exact) return location.pathname === to;
    return location.pathname === to || location.pathname.startsWith(`${to}/`);
  };

  const renderNav = () => (
    <nav aria-label="CMS Administration" className="flex-1 space-y-1 px-3 py-4">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = isActive(item.to, item.exact);
        return (
          <Link
            key={item.to}
            to={item.to}
            onClick={() => setSidebarOpen(false)}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
              active
                ? 'bg-[#00558C] text-white dark:bg-[#41B6E6] dark:text-slate-950'
                : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-[#132232]'
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen flex bg-[#F5F7FA] text-slate-900 dark:bg-[#081018] dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col border-r border-slate-200 bg-white dark:border-[#1E3246] dark:bg-[#0D1824] shrink-0">
        <div className="flex h-16 items-center border-b border-slate-200 px-5 dark:border-[#1E3246]">
          <Link to="/admin" className="truncate">
            <BrandLogo />
          </Link>
        </div>
        {renderNav()}
        <div className="border-t border-slate-200 p-4 dark:border-[#1E3246] space-y-3">
          {user && (
            <div className="text-xs">
              <p className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                {user.name}
              </p>
              <p className="text-slate-500 dark:text-slate-400 capitalize mt-0.5">
                Role: {user.role}
              </p>
            </div>
          )}
          <div className="flex items-center justify-between gap-2 pt-1">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#00558C] dark:text-slate-300 dark:hover:text-[#41B6E6]"
            >
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              Public Site
            </Link>
            <button
              type="button"
              onClick={() => void logout()}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-red-700 dark:text-slate-300 dark:hover:text-red-400"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-white dark:bg-[#0D1824] border-r border-slate-200 dark:border-[#1E3246]">
            <div className="flex h-16 items-center justify-between border-b border-slate-200 px-4 dark:border-[#1E3246]">
              <BrandLogo />
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close CMS navigation"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 dark:text-slate-300"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            {renderNav()}
            <div className="border-t border-slate-200 p-4 dark:border-[#1E3246] space-y-3">
              {user && (
                <div className="text-xs">
                  <p className="font-semibold text-slate-900 dark:text-slate-100">{user.name}</p>
                  <p className="text-slate-500 dark:text-slate-400 capitalize">{user.role}</p>
                </div>
              )}
              <div className="flex items-center justify-between">
                <Link
                  to="/"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300"
                >
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  Public Site
                </Link>
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 dark:text-red-400"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  Sign Out
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 sm:px-6 backdrop-blur-md dark:border-[#1E3246] dark:bg-[#081018]/95">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open CMS navigation"
              className="inline-flex lg:hidden h-10 w-10 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-[#132232]"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {subtitle || `CMS Administration / ${title}`}
              </p>
              <h1 className="font-display text-lg font-semibold text-slate-900 dark:text-white truncate">
                {title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {actions}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={resolvedTheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title={resolvedTheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 dark:border-[#273E54] dark:text-slate-200 dark:hover:bg-[#132232]"
            >
              {resolvedTheme === 'dark' ? (
                <Sun className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
