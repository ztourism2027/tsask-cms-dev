import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Moon, ShieldCheck, Sun } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { BrandLogo } from '../../components/layout/SiteHeader';
import { SeoHead } from '../../components/public/SeoHead';

export function CmsAuthGate({ children }: { children: React.ReactNode }) {
  const { user, initialized, backendUnavailable, loadingStatus, bootstrapAdmin, login } = useAuth();
  const { resolvedTheme, toggleTheme } = useTheme();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (user) {
    return <>{children}</>;
  }

  const handleBootstrap = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await bootstrapAdmin({ name, email, password });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email, password);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-stone-50 text-stone-900 dark:bg-[#0B1117] dark:text-stone-100">
      <SeoHead
        title="CMS Administration Sign In"
        description="Authenticated Tourism Saskatchewan CMS administration portal."
        pathname="/admin"
        noIndex
      />

      <header className="flex h-16 items-center justify-between border-b border-stone-200 bg-white px-4 sm:px-6 dark:border-[#22303C] dark:bg-[#0E161E]">
        <Link to="/" className="inline-flex items-center gap-3">
          <BrandLogo />
        </Link>
        <div className="flex items-center gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Return to Website
          </Link>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={resolvedTheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-stone-200 text-stone-700 hover:bg-stone-100 dark:border-[#2B3C4B] dark:text-stone-200 dark:hover:bg-[#192632]"
          >
            {resolvedTheme === 'dark' ? (
              <Sun className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-7 sm:p-8 dark:border-[#22303C] dark:bg-[#111A22]">
          <div className="flex items-center gap-2.5 text-[#14532D] dark:text-emerald-400">
            <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            <span className="text-xs font-semibold">Server-Enforced CMS Access</span>
          </div>

          {loadingStatus ? (
            <p className="mt-6 text-sm text-stone-500 dark:text-stone-400">
              Checking CMS authentication status...
            </p>
          ) : backendUnavailable ? (
            <>
              <h1 className="mt-3 font-display text-2xl font-semibold text-stone-900 dark:text-stone-50">
                Static Hosting Mode Detected
              </h1>
              <p className="mt-2 text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                This site is currently served from static hosting (such as GitHub Pages). All
                public Tourism Saskatchewan pages, operator listings, events, travel offers,
                DataTables, and PDF/CSV reports are fully available.
              </p>
              <p className="mt-3 text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                Authenticated CMS sign-in, editorial approvals, version rollback, and persistent
                SQLite writes require running the included Node.js Express server (
                <code className="rounded bg-stone-100 px-1.5 py-0.5 text-xs dark:bg-[#192632]">
                  npm start
                </code>
                ).
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  to="/"
                  className="inline-flex items-center justify-center rounded-lg bg-[#046A38] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#03522b] transition-colors"
                >
                  Browse Public Website
                </Link>
                <Link
                  to="/operator-submission"
                  className="inline-flex items-center justify-center rounded-lg border border-stone-300 px-4 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-100 dark:border-[#2B3C4B] dark:text-stone-200 dark:hover:bg-[#192632] transition-colors"
                >
                  Operator Submission Portal
                </Link>
              </div>
            </>
          ) : initialized === false ? (
            <>
              <h1 className="mt-3 font-display text-2xl font-semibold text-stone-900 dark:text-stone-50">
                Initialize First-Run Administrator
              </h1>
              <p className="mt-2 text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                No hardcoded administrator passwords are stored in this application. Create the
                initial Administrator account below to initialize the local test CMS database.
              </p>

              {error && (
                <div
                  role="alert"
                  className="mt-4 rounded-lg border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
                >
                  {error}
                </div>
              )}

              <form onSubmit={handleBootstrap} className="mt-5 space-y-4">
                <div>
                  <label htmlFor="init-name" className="block text-xs font-semibold text-stone-700 dark:text-stone-200">
                    Administrator Name
                  </label>
                  <input
                    id="init-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Morgan Ellis"
                    className="mt-1.5 w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 dark:border-[#2B3C4B] dark:bg-[#0B1117] dark:text-stone-100"
                  />
                </div>
                <div>
                  <label htmlFor="init-email" className="block text-xs font-semibold text-stone-700 dark:text-stone-200">
                    Work Email
                  </label>
                  <input
                    id="init-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@demo.tourismsask.local"
                    className="mt-1.5 w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 dark:border-[#2B3C4B] dark:bg-[#0B1117] dark:text-stone-100"
                  />
                </div>
                <div>
                  <label htmlFor="init-password" className="block text-xs font-semibold text-stone-700 dark:text-stone-200">
                    Password (minimum 10 characters)
                  </label>
                  <input
                    id="init-password"
                    type="password"
                    required
                    minLength={10}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 dark:border-[#2B3C4B] dark:bg-[#0B1117] dark:text-stone-100"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-lg bg-[#14532D] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0F3F23] disabled:opacity-60 dark:bg-emerald-500 dark:text-[#052E16] dark:hover:bg-emerald-400 transition-colors"
                >
                  {submitting ? 'Creating Administrator...' : 'Claim Administrator Workspace'}
                </button>
              </form>
            </>
          ) : (
            <>
              <h1 className="mt-3 font-display text-2xl font-semibold text-stone-900 dark:text-stone-50">
                Sign In to CMS Administration
              </h1>
              <p className="mt-2 text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                Sign in with your assigned editorial role (Administrator, Editor, Reviewer, or
                Author). Permissions are enforced at every backend route.
              </p>

              {error && (
                <div
                  role="alert"
                  className="mt-4 rounded-lg border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
                >
                  {error}
                </div>
              )}

              <form onSubmit={handleLogin} className="mt-5 space-y-4">
                <div>
                  <label htmlFor="login-email" className="block text-xs font-semibold text-stone-700 dark:text-stone-200">
                    Email Address
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    required
                    autoComplete="username"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 dark:border-[#2B3C4B] dark:bg-[#0B1117] dark:text-stone-100"
                  />
                </div>
                <div>
                  <label htmlFor="login-password" className="block text-xs font-semibold text-stone-700 dark:text-stone-200">
                    Password
                  </label>
                  <input
                    id="login-password"
                    type="password"
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 dark:border-[#2B3C4B] dark:bg-[#0B1117] dark:text-stone-100"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-lg bg-[#14532D] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0F3F23] disabled:opacity-60 dark:bg-emerald-500 dark:text-[#052E16] dark:hover:bg-emerald-400 transition-colors"
                >
                  {submitting ? 'Verifying Credentials...' : 'Sign In'}
                </button>
              </form>
            </>
          )}

          <p className="mt-6 border-t border-stone-200 pt-4 text-[11px] text-stone-500 dark:border-[#22303C] dark:text-stone-400 leading-relaxed">
            Isolated test environment backed by server-side scrypt password hashing and in-memory
            Bearer session verification. Do not enter real production credentials.
          </p>
        </div>
      </main>
    </div>
  );
}
