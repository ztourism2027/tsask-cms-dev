import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  Activity,
  Building2,
  Calendar,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Settings,
  Sun,
  Tag,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { TourismSaskLogo } from '../layout/OfficialLogos';

export function CmsLayout() {
  const { user, capabilities, logout } = useAuth();
  const { resolvedTheme, toggleTheme } = useTheme();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems = [
    { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/admin/submissions', label: 'Operator Submissions', icon: Inbox },
    { to: '/admin/listings', label: 'Business Listings', icon: Building2 },
    { to: '/admin/events', label: 'Events Calendar', icon: Calendar },
    { to: '/admin/offers', label: 'Travel Offers', icon: Tag },
    { to: '/admin/content', label: 'Pages & Articles', icon: FileText },
    { to: '/admin/navigation', label: 'Homepage & Footer', icon: Settings, show: Boolean(capabilities?.canManageSiteConfig) },
    { to: '/admin/media', label: 'Media Library', icon: ImageIcon },
    { to: '/admin/audit', label: 'Audit Log', icon: Activity, show: user?.role !== 'author' },
    { to: '/admin/users', label: 'Users & Roles', icon: Users, show: Boolean(capabilities?.canManageUsers) },
  ].filter((item) => item.show !== false);

  const renderLinks = () => (
    <nav className="flex-1 space-y-1 p-3">
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${
                isActive
                  ? 'bg-[#00558C] text-white dark:bg-[#41B6E6] dark:text-[#081018]'
                  : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-[#1A2D40]'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-[#F8F9FA] text-slate-900 dark:bg-[#081018] dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex dark:border-[#273E54] dark:bg-[#0D1824]">
        <div className="border-b border-slate-200 px-4 py-4 dark:border-[#273E54]">
          <Link to="/" className="block">
            <TourismSaskLogo className="h-8 w-auto" />
          </Link>
          <p className="mt-1 text-[11px] font-bold uppercase tracking-wider text-[#046A38] dark:text-[#41B6E6]">
            Enterprise CMS Portal
          </p>
        </div>

        {renderLinks()}

        <div className="border-t border-slate-200 p-4 space-y-3 dark:border-[#273E54]">
          {user && (
            <div className="rounded-lg bg-[#F8F9FA] p-2.5 text-xs dark:bg-[#132232]">
              <p className="font-bold text-[#003457] dark:text-white">{user.name}</p>
              <p className="truncate text-slate-500 dark:text-slate-400">{user.email}</p>
              <span className="mt-1 inline-block rounded bg-[#00558C]/10 px-2 py-0.5 text-[10px] font-bold uppercase text-[#00558C] dark:bg-[#41B6E6]/20 dark:text-[#41B6E6]">
                {user.role}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold hover:bg-slate-100 dark:border-[#273E54] dark:hover:bg-[#132232]"
            >
              {resolvedTheme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              {resolvedTheme === 'dark' ? 'Light' : 'Dark'}
            </button>

            <button
              type="button"
              onClick={() => void logout()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950/40"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-950/60" onClick={() => setSidebarOpen(false)} />
          <div className="relative z-10 flex w-64 flex-col bg-white dark:bg-[#0D1824]">
            <div className="flex items-center justify-between border-b border-slate-200 p-4 dark:border-[#273E54]">
              <span className="font-extrabold text-[#003457] dark:text-white">CMS Navigation</span>
              <button type="button" onClick={() => setSidebarOpen(false)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderLinks()}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 sm:px-6 dark:border-[#273E54] dark:bg-[#0D1824]">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg border border-slate-300 p-1.5 lg:hidden dark:border-[#273E54]"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Tourism Saskatchewan Editorial Workspace
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-bold text-[#00558C] hover:bg-slate-50 dark:border-[#273E54] dark:text-[#41B6E6] dark:hover:bg-[#132232]"
            >
              View Live Site
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
