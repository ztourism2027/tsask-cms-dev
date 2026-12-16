import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Lock, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { TourismSaskLogo } from '../../components/layout/OfficialLogos';
import { CmsLayout } from '../../components/cms/CmsLayout';
import { SeoHead } from '../../components/public/SeoHead';

export function CmsAuthGate() {
  const { user, initialized, loading, login, bootstrapAdmin } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (loading && initialized === null) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F9FA] text-sm text-slate-600 dark:bg-[#081018] dark:text-slate-300">
        Checking CMS session status...
      </div>
    );
  }

  if (user) {
    return <CmsLayout />;
  }

  const isBootstrap = initialized === false;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (isBootstrap) {
        await bootstrapAdmin(name, email, password);
      } else {
        await login(email, password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8F9FA] px-4 py-12 dark:bg-[#081018]">
      <SeoHead title="CMS Sign In" noindex />
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm dark:border-[#273E54] dark:bg-[#132232]">
        <div className="mb-6 text-center">
          <TourismSaskLogo className="mx-auto h-10 w-auto" />
          <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#ECF8FD] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#00558C] dark:bg-[#1A2D40] dark:text-[#41B6E6]">
            {isBootstrap ? <ShieldCheck className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
            {isBootstrap ? 'First-Run Admin Setup' : 'Enterprise CMS Sign In'}
          </div>
          <h1 className="mt-3 text-2xl font-extrabold text-[#003457] dark:text-white">
            {isBootstrap ? 'Create Primary Administrator' : 'Sign In to CMS'}
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-300">
            {isBootstrap
              ? 'No administrator account exists yet. Create the initial Administrator credentials to initialize the CMS.'
              : 'Enter your Tourism Saskatchewan editorial credentials to manage content, listings, and submissions.'}
          </p>
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-red-300 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {isBootstrap && (
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jane Doe"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Email Address *
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="editor@tourismsaskatchewan.com"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Password *
            </label>
            <input
              type="password"
              required
              minLength={isBootstrap ? 10 : 1}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isBootstrap ? 'Minimum 10 characters' : '••••••••••••'}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-[#046A38] py-2.5 text-sm font-bold text-white hover:bg-[#03552d] disabled:opacity-60"
          >
            {submitting
              ? 'Authenticating...'
              : isBootstrap
                ? 'Initialize Administrator & Enter CMS'
                : 'Sign In'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <Link to="/" className="text-xs font-semibold text-[#00558C] hover:underline dark:text-[#41B6E6]">
            ← Return to Public Website
          </Link>
        </div>
      </div>
    </div>
  );
}
