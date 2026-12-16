import { useState, type FormEvent } from 'react';
import { CheckCircle2, Mail, MapPin, Phone } from 'lucide-react';
import { SITE_CONFIG } from '../../config/site';
import { apiFetch } from '../../lib/api';
import { SeoHead } from '../../components/public/SeoHead';

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('General Travel Inquiry');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await apiFetch<{ message: string }>('/api/public/contact', {
        method: 'POST',
        body: JSON.stringify({ name, email, topic, message }),
      });
      setConfirmation(res.message);
      setName('');
      setEmail('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit inquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white dark:bg-[#081018]">
      <SeoHead
        title="Contact Tourism Saskatchewan"
        description="Reach Tourism Saskatchewan travel counsellors by phone, mail, or online inquiry."
        canonicalPath="/contact-us"
      />
      <section className="bg-[#003457] py-14 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h1 className="text-3xl font-extrabold sm:text-5xl">Contact Us</h1>
          <p className="mt-2 max-w-2xl text-sm text-sky-100">
            Have a question about routes, parks, events, or partner listings? Our team is here to help.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 grid grid-cols-1 gap-10 lg:grid-cols-3">
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-[#F8F9FA] p-6 space-y-4 dark:border-[#273E54] dark:bg-[#132232]">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#003457] dark:text-[#41B6E6]">
              Visitor Services
            </h2>
            <div className="flex items-start gap-3 text-sm text-slate-700 dark:text-slate-200">
              <Phone className="mt-0.5 h-4 w-4 text-[#00558C] dark:text-[#41B6E6]" />
              <div>
                <p className="font-bold">Toll-Free: {SITE_CONFIG.tollFreePhone}</p>
                <p className="text-xs text-slate-500">Regina & Direct: {SITE_CONFIG.reginaPhone}</p>
              </div>
            </div>
            <div className="flex items-start gap-3 text-sm text-slate-700 dark:text-slate-200">
              <MapPin className="mt-0.5 h-4 w-4 text-[#00558C] dark:text-[#41B6E6]" />
              <p>{SITE_CONFIG.officeAddress}</p>
            </div>
            <div className="flex items-start gap-3 text-sm text-slate-700 dark:text-slate-200">
              <Mail className="mt-0.5 h-4 w-4 text-[#00558C] dark:text-[#41B6E6]" />
              <p>travel.info@tourismsaskatchewan.com</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2">
          {confirmation ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 dark:border-emerald-900 dark:bg-emerald-950/30">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="h-6 w-6 text-emerald-600" />
                <div>
                  <h2 className="font-bold text-emerald-900 dark:text-emerald-200">Inquiry Received</h2>
                  <p className="mt-1 text-sm text-emerald-800 dark:text-emerald-300">{confirmation}</p>
                </div>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-[#273E54] dark:bg-[#132232]"
            >
              {error && (
                <div className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
                  {error}
                </div>
              )}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Topic
                </label>
                <select
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
                >
                  <option>General Travel Inquiry</option>
                  <option>Parks & Camping</option>
                  <option>Tourism Operator Support</option>
                  <option>Media & Industry</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Message *
                </label>
                <textarea
                  rows={5}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-[#046A38] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#03552d] disabled:opacity-60"
              >
                {submitting ? 'Sending...' : 'Send Inquiry'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
