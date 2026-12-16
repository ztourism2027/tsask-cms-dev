import { SeoHead } from '../../components/public/SeoHead';
import { SITE_CONFIG } from '../../config/site';

interface InformationalPageProps {
  title: string;
  subtitle: string;
  canonicalPath: string;
  sections: Array<{ heading: string; body: string }>;
}

export function InformationalPage({ title, subtitle, canonicalPath, sections }: InformationalPageProps) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <SeoHead title={title} description={subtitle} canonicalPath={canonicalPath} />
      <h1 className="text-3xl font-extrabold text-[#003457] dark:text-white">{title}</h1>
      <p className="mt-2 text-base text-slate-600 dark:text-slate-300">{subtitle}</p>
      <div className="mt-8 space-y-6">
        {sections.map((s) => (
          <section
            key={s.heading}
            className="rounded-xl border border-slate-200 bg-white p-6 dark:border-[#273E54] dark:bg-[#132232]"
          >
            <h2 className="text-lg font-bold text-[#003457] dark:text-[#41B6E6]">{s.heading}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">{s.body}</p>
          </section>
        ))}
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {SITE_CONFIG.brandName} • {SITE_CONFIG.officeAddress} • Toll-Free {SITE_CONFIG.tollFreePhone}
        </p>
      </div>
    </div>
  );
}
