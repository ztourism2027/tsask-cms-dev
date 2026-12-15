import { AlertTriangle, ExternalLink, X } from 'lucide-react';
import { useEffect } from 'react';

interface ViewerDiscretionModalProps {
  open: boolean;
  onClose: () => void;
  targetUrl?: string;
}

export function ViewerDiscretionModal({
  open,
  onClose,
  targetUrl = 'https://www.tourismsaskatchewan.com/fish-and-hunt',
}: ViewerDiscretionModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="viewer-discretion-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-[#273E54] dark:bg-[#0D1824]">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="viewer-discretion-title"
                className="font-display text-lg font-semibold text-slate-900 dark:text-white"
              >
                Viewer Discretion Advised
              </h2>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Fish &amp; Hunt Saskatchewan
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close notice"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-[#1A2D40] dark:hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          You are about to visit the Fish &amp; Hunt Saskatchewan portal. The destination pages include imagery and
          descriptions of sport fishing and licensed hunting activities in Saskatchewan that may not be suitable for all
          viewers.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#273E54] dark:text-slate-200 dark:hover:bg-[#1A2D40]"
          >
            Return to site
          </button>
          <a
            href={targetUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onClose}
            className="inline-flex items-center gap-2 rounded-lg bg-[#00558C] px-4 py-2 text-sm font-semibold text-white hover:bg-[#004878] dark:bg-[#1D9BD0] dark:text-slate-950 dark:hover:bg-[#41B6E6]"
          >
            <span>Continue to Fish &amp; Hunt</span>
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
      </div>
    </div>
  );
}
