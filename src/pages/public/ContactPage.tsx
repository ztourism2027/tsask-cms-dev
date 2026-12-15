import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ExternalLink, Mail, MapPin, Phone } from 'lucide-react';
import { SeoHead } from '../../components/public/SeoHead';
import { MediaImage } from '../../components/public/MediaImage';
import { OfficialLilyIcon } from '../../components/layout/OfficialLogos';
import { OFFICIAL_CONTACT } from '../../data/officialPagesData';
import { submitContactInquiry } from '../../lib/api';

export function ContactPage() {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [department, setDepartment] = useState<string>(OFFICIAL_CONTACT.departments[0]);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!consent) {
      setError('Please accept the Terms of Service and Privacy Policy before submitting.');
      return;
    }
    setSubmitting(true);
    setError('');
    setConfirmation('');
    try {
      const fullName = `${firstName} ${lastName}`.trim();
      const formattedMessage = [
        subject ? `Subject: ${subject}` : '',
        postalCode ? `Postal/Zip Code: ${postalCode}` : '',
        message,
      ]
        .filter(Boolean)
        .join('\n\n');
      const res = await submitContactInquiry({
        name: fullName,
        email,
        topic: department,
        message: formattedMessage,
      });
      setConfirmation(res.message);
      setFirstName('');
      setLastName('');
      setEmail('');
      setPostalCode('');
      setSubject('');
      setMessage('');
      setConsent(false);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <SeoHead
        title="Contact Us"
        description="Contact Tourism Saskatchewan by phone (1-877-237-2273 or 1-306-787-9600), email (toursask.info@tourismsask.com), Regina or Saskatoon offices, or online inquiry form."
        pathname="/contact-us"
      />

      {/* Official Full-Bleed Hero Banner */}
      <section className="relative flex min-h-[320px] items-center justify-center overflow-hidden border-b border-gray-200 bg-[#003457] text-white sm:min-h-[380px] dark:border-[#1E3246]">
        <div className="absolute inset-0">
          <MediaImage
            src="/official-media/ts_regina_july2024_0269_hr-large.jpg"
            alt="Tourism Saskatchewan hospitality and visitor services"
            loading="eager"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/45 to-black/70" />
        </div>
        <div className="relative mx-auto flex max-w-4xl flex-col items-center px-4 py-14 text-center sm:px-6 lg:px-8">
          <OfficialLilyIcon className="mb-3 h-10 w-10 text-white drop-shadow" />
          <h1 className="tsask-heading-1 text-white drop-shadow">Contact Us</h1>
          <nav aria-label="Breadcrumb" className="mt-4 text-xs font-semibold text-white/85">
            <Link to="/" className="hover:text-white hover:underline">
              Home
            </Link>
            <span className="mx-2">/</span>
            <span className="text-white">Contact Us</span>
          </nav>
        </div>
      </section>

      <section className="bg-white py-12 sm:py-16 dark:bg-[#081018]">
        <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-16">
          {/* Official Contact Form */}
          <div className="lg:col-span-7">
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8 dark:border-[#1E3246] dark:bg-[#0D1824]">
              <h2 className="font-display text-2xl font-bold text-[#003457] sm:text-3xl dark:text-white">
                {OFFICIAL_CONTACT.formHeading}
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                {OFFICIAL_CONTACT.emailBody}
              </p>

              {confirmation && (
                <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-900 dark:border-emerald-800/50 dark:bg-emerald-950/30 dark:text-emerald-200">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                    <div>
                      <p className="font-bold">{OFFICIAL_CONTACT.successHeading}</p>
                      <p className="mt-1 text-sm">
                        Thank You. We have received your query. A member of our team will endeavour to get back to
                        you within the next 24 hours.
                      </p>
                      <p className="mt-1 text-xs opacity-80">{confirmation}</p>
                    </div>
                  </div>
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900/40 dark:bg-red-950/40 dark:text-red-200"
                >
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="contact-first-name"
                      className="block text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-300"
                    >
                      First Name <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="contact-first-name"
                      type="text"
                      required
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-[#273E54] dark:bg-[#132232] dark:text-white"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="contact-last-name"
                      className="block text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-300"
                    >
                      Last Name <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="contact-last-name"
                      type="text"
                      required
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-[#273E54] dark:bg-[#132232] dark:text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-300"
                    >
                      Email <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-[#273E54] dark:bg-[#132232] dark:text-white"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="contact-postal"
                      className="block text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-300"
                    >
                      Postal / Zip Code
                    </label>
                    <input
                      id="contact-postal"
                      type="text"
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value)}
                      placeholder="e.g. S4P 2S5"
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-[#273E54] dark:bg-[#132232] dark:text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="contact-department"
                      className="block text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-300"
                    >
                      Department <span className="text-red-600">*</span>
                    </label>
                    <select
                      id="contact-department"
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-[#273E54] dark:bg-[#132232] dark:text-white"
                    >
                      {OFFICIAL_CONTACT.departments.map((dept) => (
                        <option key={dept} value={dept}>
                          {dept}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="contact-subject"
                      className="block text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-300"
                    >
                      Subject <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="contact-subject"
                      type="text"
                      required
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-[#273E54] dark:bg-[#132232] dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-300"
                  >
                    Message <span className="text-red-600">*</span>
                  </label>
                  <textarea
                    id="contact-message"
                    rows={5}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-[#273E54] dark:bg-[#132232] dark:text-white"
                  />
                </div>

                <label className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    required
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    className="mt-1 h-4 w-4 rounded border-slate-300 text-[#00558C]"
                  />
                  <span>
                    I have read and agree to the{' '}
                    <Link
                      to="/terms-and-conditions"
                      className="font-semibold text-[#00558C] underline dark:text-[#41B6E6]"
                    >
                      Terms of Service
                    </Link>{' '}
                    and{' '}
                    <Link
                      to="/privacy-policy"
                      className="font-semibold text-[#00558C] underline dark:text-[#41B6E6]"
                    >
                      Privacy Policy
                    </Link>
                    .
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center rounded-md bg-[#00558C] px-7 py-3 text-sm font-bold text-white transition-colors hover:bg-[#003457] disabled:opacity-60 dark:bg-[#41B6E6] dark:text-slate-950"
                >
                  {submitting ? 'Sending...' : 'Submit'}
                </button>
              </form>
            </div>
          </div>

          {/* Official Call Us, Email, Regina & Saskatoon Offices */}
          <aside className="space-y-6 lg:col-span-5">
            <div className="rounded-xl border border-slate-200 bg-[#F5F7FA] p-6 sm:p-8 dark:border-[#1E3246] dark:bg-[#0D1824]">
              <div className="space-y-6">
                <div>
                  <h2 className="flex items-center gap-2 font-display text-xl font-bold text-[#003457] dark:text-white">
                    <Phone className="h-5 w-5 text-[#00558C] dark:text-[#41B6E6]" aria-hidden="true" />
                    <span>{OFFICIAL_CONTACT.callUsSubheading}</span>
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                    For travel advice, speak with one of our experts toll-free at{' '}
                    <a
                      href="tel:18772372273"
                      className="font-bold text-[#00558C] hover:underline dark:text-[#41B6E6]"
                    >
                      1-877-237-2273
                    </a>{' '}
                    during office hours from 8 a.m. to 5 p.m. CST, Monday to Friday.
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                    For general inquiries, call our switchboard at{' '}
                    <a
                      href="tel:13067879600"
                      className="font-bold text-[#00558C] hover:underline dark:text-[#41B6E6]"
                    >
                      1-306-787-9600
                    </a>{' '}
                    during office hours from 8 a.m. to 5 p.m. CST, Monday to Friday.
                  </p>
                </div>

                <div className="border-t border-slate-200 pt-6 dark:border-[#1E3246]">
                  <h2 className="flex items-center gap-2 font-display text-xl font-bold text-[#003457] dark:text-white">
                    <Mail className="h-5 w-5 text-[#00558C] dark:text-[#41B6E6]" aria-hidden="true" />
                    <span>{OFFICIAL_CONTACT.emailSubheading}</span>
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                    Email us anytime at{' '}
                    <a
                      href="mailto:toursask.info@tourismsask.com"
                      className="font-bold text-[#00558C] hover:underline dark:text-[#41B6E6]"
                    >
                      toursask.info@tourismsask.com
                    </a>
                    , or fill out the form on this page, and we will get back to you as soon as we can.
                  </p>
                </div>

                <div className="border-t border-slate-200 pt-6 dark:border-[#1E3246]">
                  <h2 className="flex items-center gap-2 font-display text-xl font-bold text-[#003457] dark:text-white">
                    <MapPin className="h-5 w-5 text-[#00558C] dark:text-[#41B6E6]" aria-hidden="true" />
                    <span>{OFFICIAL_CONTACT.mailSubheading}</span>
                  </h2>
                  <div className="mt-3 grid grid-cols-1 gap-4 text-sm text-slate-700 sm:grid-cols-2 dark:text-slate-300">
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white">Regina Office</p>
                      <p className="mt-1">
                        Tourism Saskatchewan
                        <br />
                        189-1621 Albert Street
                        <br />
                        Regina, SK
                        <br />
                        CANADA S4P 2S5
                      </p>
                    </div>
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white">Saskatoon Office</p>
                      <p className="mt-1">
                        Tourism Saskatchewan
                        <br />
                        410-350 3rd Ave. N
                        <br />
                        Saskatoon, SK
                        <br />
                        CANADA S7K 6G7
                      </p>
                    </div>
                  </div>
                </div>

                <div className="border-t border-slate-200 pt-5 dark:border-[#1E3246]">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Helpful Visitor Resources
                  </p>
                  <div className="mt-2.5 flex flex-col gap-2 text-sm">
                    <Link
                      to="/operator-submission"
                      className="font-semibold text-[#046A38] hover:underline dark:text-emerald-400"
                    >
                      Tourism Operator Listing &amp; Travel Offer Form &rarr;
                    </Link>
                    <Link
                      to="/trip-planning/visitor-info/visitor-centres"
                      className="font-semibold text-[#00558C] hover:underline dark:text-[#41B6E6]"
                    >
                      Saskatchewan Visitor Centres &rarr;
                    </Link>
                    <a
                      href="https://maps.tourismsaskatchewan.com"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[#00558C] hover:underline dark:text-[#41B6E6]"
                    >
                      <span>Interactive Saskatchewan Map</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
